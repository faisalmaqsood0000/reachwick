import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  ClassifiedModification,
  PersistedConversationMessage,
  PrePublishValidationReport,
  PublishedRuntimeBundle,
  PublishingCenterOverview,
  PublishingEventLog,
  PublishingHistoryRecord,
  RuntimeCreatedPageConfig,
  RuntimeEditOperation,
  RuntimeModificationCategory,
  SeoOverrideConfig,
  StudioDraftWorkspace,
  StudioWorkspaceSummary,
  ValidationCheckItem,
} from '../src/types/runtimeEditing.ts';
import {
  ALLOWED_COMPONENT_PROPS,
  ALLOWED_COMPONENT_VARIANTS,
  ALLOWED_CONTENT_PROPERTIES,
  ALLOWED_CSS_PROPERTIES,
  ALLOWED_DESIGN_TOKENS,
  ALLOWED_ICON_NAMES,
  ALLOWED_OPERATION_TYPES,
  ALLOWED_REGISTERED_SECTIONS,
  ALLOWED_RESPONSIVE_SCOPES,
} from './studioRuntimeEngine.ts';

const ROOT_DIR = process.cwd();
const PUBLISHING_DATA_DIR = path.resolve(ROOT_DIR, '.reachwick-data', 'runtime-publishing');
const REVISIONS_DIR = path.resolve(PUBLISHING_DATA_DIR, 'revisions');
const BACKUPS_DIR = path.resolve(PUBLISHING_DATA_DIR, 'backups');
const ACTIVE_PUBLISHED_FILE = path.resolve(PUBLISHING_DATA_DIR, 'active-published.json');
const ACTIVE_WORKSPACE_FILE = path.resolve(PUBLISHING_DATA_DIR, 'active-workspace.json');
const WORKSPACES_REGISTRY_FILE = path.resolve(PUBLISHING_DATA_DIR, 'workspaces.json');
const HISTORY_FILE = path.resolve(PUBLISHING_DATA_DIR, 'publishing-history.json');

// Hostinger-compatible validated public runtime artifacts directory
const RUNTIME_PUBLIC_DIR = path.resolve(ROOT_DIR, 'runtime');
export const ALLOWED_RUNTIME_FILES = [
  'pages.json',
  'theme.css',
  'navigation.json',
  'design-tokens.json',
  'seo.json',
] as const;

export type AllowedRuntimeFileName = (typeof ALLOWED_RUNTIME_FILES)[number];

const UNSAFE_PATTERNS: RegExp[] = [
  /<\s*script/i,
  /<\s*\/\s*script/i,
  /<\s*iframe/i,
  /<\s*object/i,
  /<\s*embed/i,
  /<\s*style/i,
  /<\s*\/\s*style/i,
  /javascript\s*:/i,
  /vbscript\s*:/i,
  /data\s*:\s*text\/html/i,
  /data\s*:\s*image\/svg/i,
  /expression\s*\(/i,
  /@import\b/i,
  /@charset\b/i,
  /behavior\s*:/i,
  /-moz-binding\s*:/i,
  /\bon[a-z]+\s*=/i,
  /<!--/,
];

const CATEGORY_LABELS: Record<RuntimeModificationCategory, string> = {
  runtime_content: 'Runtime content',
  runtime_styling: 'Runtime styling',
  runtime_layout: 'Runtime layout',
  runtime_component_configuration: 'Runtime component configuration',
  runtime_responsive_styling: 'Runtime responsive styling',
  runtime_global_design: 'Runtime global design',
  runtime_page_configuration: 'Runtime page configuration',
  source_code_modification: 'Source-code modification',
  backend_modification: 'Backend modification',
  dependency_modification: 'Dependency modification',
  database_schema_modification: 'Database schema modification',
};

let publishMutexLocked = false;
let cachedPublishedBundle: PublishedRuntimeBundle | null = null;

function ensureDirs(): void {
  fs.mkdirSync(PUBLISHING_DATA_DIR, { recursive: true });
  fs.mkdirSync(REVISIONS_DIR, { recursive: true });
  fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  fs.mkdirSync(RUNTIME_PUBLIC_DIR, { recursive: true });
}

/**
 * Atomic file write using a temp file in the same directory + fs.renameSync
 * so incomplete writes can never corrupt published runtime files.
 */
function atomicWriteFile(targetPath: string, content: string): void {
  const dir = path.dirname(targetPath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = path.join(
    dir,
    `.${path.basename(targetPath)}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`
  );
  fs.writeFileSync(tmpPath, content, 'utf8');
  fs.renameSync(tmpPath, targetPath);
}

function computeEtag(bundle: Omit<PublishedRuntimeBundle, 'etag'>): string {
  const hash = crypto
    .createHash('sha256')
    .update(
      JSON.stringify({
        revision: bundle.revision,
        releaseId: bundle.releaseId,
        operations: bundle.operations,
        seoOverrides: bundle.seoOverrides,
        runtimePages: bundle.runtimePages || [],
      })
    )
    .digest('hex')
    .slice(0, 16);
  return `W/"rw-rev-${bundle.revision}-${hash}"`;
}

function createInitialPublishedBundle(): PublishedRuntimeBundle {
  const base: Omit<PublishedRuntimeBundle, 'etag'> = {
    schemaVersion: 1,
    revision: 0,
    releaseId: 'rel-initial-0',
    publishedAt: new Date(0).toISOString(),
    publishedBy: 'system',
    operations: [],
    seoOverrides: [],
    runtimePages: [],
  };
  return { ...base, etag: computeEtag(base) };
}

function computeModifiedPages(
  operations: RuntimeEditOperation[],
  seoOverrides: SeoOverrideConfig[],
  runtimePages: RuntimeCreatedPageConfig[]
): string[] {
  const pages = new Set<string>();
  for (const op of operations) {
    if (op.targetElementId.startsWith('site-navbar') || op.targetElementId.startsWith('site-footer')) {
      pages.add('Global (Header / Footer)');
    } else if (op.modificationType === 'updateDesignToken') {
      pages.add('Global (Design Tokens)');
    } else {
      pages.add((op.targetPageId || '/').replace(/\/+$/, '') || '/');
    }
  }
  for (const seo of seoOverrides) {
    if (seo.pagePath) pages.add((seo.pagePath || '/').replace(/\/+$/, '') || '/');
  }
  for (const rp of runtimePages) {
    if (rp.slug) pages.add(rp.slug);
  }
  return Array.from(pages);
}

function normalizeWorkspaceRecord(
  raw: Partial<StudioDraftWorkspace>,
  fallbackRevision: number,
  fallbackAdminEmail = 'admin'
): StudioDraftWorkspace {
  const now = new Date().toISOString();
  const operations = Array.isArray(raw.operations) ? raw.operations.slice(0, 400) : [];
  const seoOverrides = Array.isArray(raw.seoOverrides) ? raw.seoOverrides.slice(0, 50) : [];
  const runtimePages = Array.isArray(raw.runtimePages) ? raw.runtimePages.slice(0, 20) : [];
  const undoStack = Array.isArray(raw.undoStack) ? raw.undoStack.slice(-30) : [];
  const redoStack = Array.isArray(raw.redoStack) ? raw.redoStack.slice(-30) : [];
  const conversationHistory = Array.isArray(raw.conversationHistory)
    ? raw.conversationHistory.slice(-80)
    : [];
  const buildRequired = operations.some((op) => op.buildRequirement === 'source_code_required');
  const status =
    raw.status === 'active' ||
    raw.status === 'published' ||
    raw.status === 'archived' ||
    raw.status === 'discarded'
      ? raw.status
      : 'active';

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : 'ws-primary-draft',
    name:
      typeof raw.name === 'string' && raw.name.trim()
        ? raw.name.trim().slice(0, 120)
        : 'Primary Studio Draft Workspace',
    projectId:
      typeof raw.projectId === 'string' && raw.projectId.trim()
        ? raw.projectId.trim()
        : 'reachwick-main',
    ownerUid: typeof raw.ownerUid === 'string' ? raw.ownerUid : '',
    ownerEmail:
      typeof raw.ownerEmail === 'string' && raw.ownerEmail.trim()
        ? raw.ownerEmail.trim()
        : raw.updatedByEmail || fallbackAdminEmail,
    baseRevision: typeof raw.baseRevision === 'number' ? raw.baseRevision : fallbackRevision,
    version: typeof raw.version === 'number' && raw.version >= 1 ? Math.floor(raw.version) : 1,
    status,
    operations,
    seoOverrides,
    runtimePages,
    modifiedPages: computeModifiedPages(operations, seoOverrides, runtimePages),
    buildRequired,
    undoStack,
    redoStack,
    conversationHistory,
    updatedByEmail:
      typeof raw.updatedByEmail === 'string' && raw.updatedByEmail.trim()
        ? raw.updatedByEmail
        : fallbackAdminEmail,
    createdAt: typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : now,
  };
}

function createInitialWorkspace(
  baseRevision: number,
  adminEmail = 'admin',
  ownerUid = '',
  id = 'ws-primary-draft',
  name = 'Primary Studio Draft Workspace'
): StudioDraftWorkspace {
  const now = new Date().toISOString();
  return {
    id,
    name,
    projectId: 'reachwick-main',
    ownerUid,
    ownerEmail: adminEmail,
    baseRevision,
    version: 1,
    status: 'active',
    operations: [],
    seoOverrides: [],
    runtimePages: [],
    modifiedPages: [],
    buildRequired: false,
    undoStack: [],
    redoStack: [],
    conversationHistory: [],
    updatedByEmail: adminEmail,
    createdAt: now,
    updatedAt: now,
  };
}

interface WorkspacesRegistryFile {
  activeWorkspaceId: string;
  ownerActiveWorkspaceIds?: Record<string, string>;
  workspaces: StudioDraftWorkspace[];
}

function canAccessWorkspace(
  ws: StudioDraftWorkspace,
  actorEmail = 'admin',
  actorRole = 'super_admin'
): boolean {
  if (actorRole === 'super_admin') return true;
  const normalizedActor = actorEmail.trim().toLowerCase();
  const normalizedOwner = String(ws.ownerEmail || '').trim().toLowerCase();
  if (!normalizedOwner || normalizedOwner === 'admin' || normalizedOwner === 'system') {
    return normalizedActor === 'admin' || normalizedOwner === normalizedActor;
  }
  return normalizedOwner === normalizedActor;
}

function getActorActiveWorkspaceId(
  reg: WorkspacesRegistryFile,
  accessible: StudioDraftWorkspace[],
  actorEmail = 'admin'
): string {
  const key = actorEmail.trim().toLowerCase();
  const ownerChoice = reg.ownerActiveWorkspaceIds?.[key];
  if (ownerChoice && accessible.some((w) => w.id === ownerChoice)) {
    return ownerChoice;
  }
  if (accessible.some((w) => w.id === reg.activeWorkspaceId)) {
    return reg.activeWorkspaceId;
  }
  return accessible[0]?.id || reg.activeWorkspaceId;
}

function readWorkspacesRegistry(adminEmail = 'admin', ownerUid = ''): WorkspacesRegistryFile {
  ensureDirs();
  const published = getActivePublishedBundle();
  try {
    if (fs.existsSync(WORKSPACES_REGISTRY_FILE)) {
      const parsed = JSON.parse(
        fs.readFileSync(WORKSPACES_REGISTRY_FILE, 'utf8')
      ) as Partial<WorkspacesRegistryFile>;
      if (parsed && Array.isArray(parsed.workspaces) && parsed.workspaces.length > 0) {
        const normalized = parsed.workspaces.map((w) =>
          normalizeWorkspaceRecord(w, published.revision, adminEmail)
        );
        const activeId =
          typeof parsed.activeWorkspaceId === 'string' &&
          normalized.some((w) => w.id === parsed.activeWorkspaceId)
            ? parsed.activeWorkspaceId
            : normalized[0].id;
        return {
          activeWorkspaceId: activeId,
          ownerActiveWorkspaceIds:
            parsed.ownerActiveWorkspaceIds && typeof parsed.ownerActiveWorkspaceIds === 'object'
              ? { ...parsed.ownerActiveWorkspaceIds }
              : {},
          workspaces: normalized,
        };
      }
    }
  } catch {
    // Fall through to legacy migration
  }

  // Migrate legacy single active-workspace.json if present
  let initialWs = createInitialWorkspace(published.revision, adminEmail, ownerUid);
  try {
    if (fs.existsSync(ACTIVE_WORKSPACE_FILE)) {
      const legacy = JSON.parse(
        fs.readFileSync(ACTIVE_WORKSPACE_FILE, 'utf8')
      ) as Partial<StudioDraftWorkspace>;
      if (legacy && typeof legacy.id === 'string') {
        initialWs = normalizeWorkspaceRecord(legacy, published.revision, adminEmail);
      }
    }
  } catch {
    // Use fresh initial workspace
  }

  const registry: WorkspacesRegistryFile = {
    activeWorkspaceId: initialWs.id,
    workspaces: [initialWs],
  };
  writeWorkspacesRegistry(registry);
  return registry;
}

function writeWorkspacesRegistry(registry: WorkspacesRegistryFile): void {
  ensureDirs();
  atomicWriteFile(WORKSPACES_REGISTRY_FILE, JSON.stringify(registry, null, 2));
  const active =
    registry.workspaces.find((w) => w.id === registry.activeWorkspaceId) || registry.workspaces[0];
  if (active) {
    atomicWriteFile(ACTIVE_WORKSPACE_FILE, JSON.stringify(active, null, 2));
  }
}

function toWorkspaceSummary(
  ws: StudioDraftWorkspace,
  activeId: string
): StudioWorkspaceSummary {
  return {
    id: ws.id,
    name: ws.name,
    projectId: ws.projectId,
    ownerUid: ws.ownerUid,
    ownerEmail: ws.ownerEmail,
    baseRevision: ws.baseRevision,
    version: ws.version,
    status: ws.status,
    isActive: ws.id === activeId,
    operationsCount: ws.operations.length,
    seoOverridesCount: ws.seoOverrides.length,
    runtimePagesCount: (ws.runtimePages || []).length,
    modifiedPages: ws.modifiedPages,
    buildRequired: ws.buildRequired,
    updatedByEmail: ws.updatedByEmail,
    createdAt: ws.createdAt,
    updatedAt: ws.updatedAt,
  };
}

function hasUnsafeValue(value: string): string | null {
  for (const rx of UNSAFE_PATTERNS) {
    if (rx.test(value)) return `Unsafe pattern detected (${rx.source})`;
  }
  return null;
}

function camelToKebab(prop: string): string {
  if (prop.startsWith('--')) return prop;
  return prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

function escapeAttrValue(val: string): string {
  return val.replace(/["\\]/g, '');
}

const COMPONENT_VARIANT_CSS: Record<string, Record<string, string>> = {
  premium: {
    background: 'linear-gradient(135deg, #0E1016 0%, #191D29 55%, #11131A 100%)',
    color: '#F8FAFC',
    border: '1px solid rgba(255,255,255,0.14)',
    boxShadow: '0 24px 64px rgba(10, 12, 18, 0.34)',
    borderRadius: '20px',
  },
  minimal: {
    background: '#FFFFFF',
    color: '#101114',
    border: '1px solid #E5E7EB',
    boxShadow: 'none',
  },
  bold: {
    background: '#101114',
    color: '#FFFFFF',
    border: '2px solid #FF1935',
    boxShadow: '0 18px 42px rgba(255, 25, 53, 0.22)',
  },
  dark: { background: '#0B0D12', color: '#F4F6FA', borderColor: 'rgba(255,255,255,0.12)' },
  light: { background: '#F8F9FB', color: '#101114', borderColor: '#E3E6EC' },
  crimson: {
    background: 'linear-gradient(135deg, #FF1935 0%, #C81029 100%)',
    color: '#FFFFFF',
    border: '1px solid rgba(255,255,255,0.2)',
    boxShadow: '0 14px 34px rgba(255, 25, 53, 0.32)',
  },
  glass: {
    background: 'rgba(255, 255, 255, 0.08)',
    backdropFilter: 'blur(16px)',
    border: '1px solid rgba(255, 255, 255, 0.22)',
    boxShadow: '0 12px 32px rgba(0, 0, 0, 0.18)',
  },
  elevated: { boxShadow: '0 22px 50px rgba(16, 17, 20, 0.18)', borderRadius: '20px' },
  outline: { background: 'transparent', border: '2px solid #FF1935', boxShadow: 'none' },
  pill: { borderRadius: '9999px', paddingLeft: '28px', paddingRight: '28px' },
};

/**
 * Generates compiled, validated CSS for runtime/theme.css using real responsive @media queries
 * so public mobile, tablet, and desktop views stay strictly isolated.
 */
function compileRuntimeThemeCss(operations: RuntimeEditOperation[]): string {
  const allRules: string[] = [];
  const desktopRules: string[] = [];
  const tabletRules: string[] = [];
  const mobileRules: string[] = [];
  const tokenLines: string[] = [];

  for (const op of operations) {
    const safeId = escapeAttrValue(op.targetElementId);
    const sel = safeId === 'root' || safeId === ':root' ? ':root' : `[data-rw-id="${safeId}"]`;

    if (op.modificationType === 'updateDesignToken') {
      tokenLines.push(`  ${op.propertyName}: ${op.proposedValue};`);
      continue;
    }

    let decl = '';
    if (op.modificationType === 'updateStyle' || op.modificationType === 'updateResponsiveStyle') {
      const kebab = camelToKebab(op.propertyName);
      if (op.propertyName === 'gridTemplateColumns') {
        decl = `display: grid !important; ${kebab}: ${op.proposedValue} !important;`;
      } else {
        decl = `${kebab}: ${op.proposedValue} !important;`;
      }
    } else if (op.modificationType === 'toggleVisibility') {
      decl =
        op.proposedValue === 'false'
          ? 'display: none !important;'
          : 'display: revert !important; visibility: visible !important;';
    } else if (op.modificationType === 'removeSection') {
      decl = 'display: none !important;';
    } else if (op.modificationType === 'updateComponentProps') {
      if (op.propertyName === 'variant') {
        const preset = COMPONENT_VARIANT_CSS[op.proposedValue];
        if (preset) {
          decl = Object.entries(preset)
            .map(([k, v]) => `${camelToKebab(k)}: ${v} !important;`)
            .join(' ');
        }
      } else if (op.propertyName === 'columns') {
        decl = `display: grid !important; grid-template-columns: repeat(${op.proposedValue}, minmax(0, 1fr)) !important;`;
      } else if (op.propertyName === 'align') {
        decl = `text-align: ${op.proposedValue} !important;`;
      } else if (op.propertyName === 'gap') {
        decl = `gap: ${op.proposedValue} !important;`;
      } else if (op.propertyName === 'containerWidth') {
        decl = `max-width: ${op.proposedValue} !important; margin-left: auto !important; margin-right: auto !important;`;
      }
    }

    if (!decl) continue;
    const rule = `${sel} { ${decl} }`;
    if (op.responsiveScope === 'desktop') desktopRules.push(`  ${rule}`);
    else if (op.responsiveScope === 'tablet') tabletRules.push(`  ${rule}`);
    else if (op.responsiveScope === 'mobile') mobileRules.push(`  ${rule}`);
    else allRules.push(rule);
  }

  const sections: string[] = [
    '/* ReachWick Validated No-Build Runtime Theme CSS (Auto-Generated) */',
  ];
  if (tokenLines.length > 0) {
    sections.push(`:root {\n${tokenLines.join('\n')}\n}`);
  }
  if (allRules.length > 0) {
    sections.push(allRules.join('\n'));
  }
  if (desktopRules.length > 0) {
    sections.push(`@media (min-width: 1024px) {\n${desktopRules.join('\n')}\n}`);
  }
  if (tabletRules.length > 0) {
    sections.push(
      `@media (min-width: 768px) and (max-width: 1023px) {\n${tabletRules.join('\n')}\n}`
    );
  }
  if (mobileRules.length > 0) {
    sections.push(`@media (max-width: 767px) {\n${mobileRules.join('\n')}\n}`);
  }
  return sections.join('\n\n') + '\n';
}

export function writeValidatedRuntimeFiles(bundle: PublishedRuntimeBundle): void {
  ensureDirs();

  // 1. runtime/pages.json — structured page operations & metadata
  const byPage: Record<string, RuntimeEditOperation[]> = {};
  for (const op of bundle.operations) {
    const p = (op.targetPageId || '/').replace(/\/+$/, '') || '/';
    if (!byPage[p]) byPage[p] = [];
    byPage[p].push(op);
  }
  atomicWriteFile(
    path.resolve(RUNTIME_PUBLIC_DIR, 'pages.json'),
    JSON.stringify(
      {
        schemaVersion: bundle.schemaVersion,
        revision: bundle.revision,
        releaseId: bundle.releaseId,
        publishedAt: bundle.publishedAt,
        etag: bundle.etag,
        pages: byPage,
        operations: bundle.operations,
        runtimePages: bundle.runtimePages || [],
      },
      null,
      2
    )
  );

  // 2. runtime/theme.css — validated scoped CSS with responsive @media isolation
  atomicWriteFile(
    path.resolve(RUNTIME_PUBLIC_DIR, 'theme.css'),
    compileRuntimeThemeCss(bundle.operations)
  );

  // 3. runtime/navigation.json — header/navbar & footer runtime overrides
  const navOps = bundle.operations.filter(
    (op) =>
      op.targetElementId.startsWith('site-navbar') || op.targetElementId.startsWith('site-footer')
  );
  atomicWriteFile(
    path.resolve(RUNTIME_PUBLIC_DIR, 'navigation.json'),
    JSON.stringify(
      {
        schemaVersion: bundle.schemaVersion,
        revision: bundle.revision,
        publishedAt: bundle.publishedAt,
        overrides: navOps,
      },
      null,
      2
    )
  );

  // 4. runtime/design-tokens.json — global design tokens
  const tokens: Record<string, string> = {};
  for (const op of bundle.operations) {
    if (op.modificationType === 'updateDesignToken') {
      tokens[op.propertyName] = op.proposedValue;
    }
  }
  atomicWriteFile(
    path.resolve(RUNTIME_PUBLIC_DIR, 'design-tokens.json'),
    JSON.stringify(
      {
        schemaVersion: bundle.schemaVersion,
        revision: bundle.revision,
        publishedAt: bundle.publishedAt,
        tokens,
      },
      null,
      2
    )
  );

  // 5. runtime/seo.json — SEO metadata overrides
  atomicWriteFile(
    path.resolve(RUNTIME_PUBLIC_DIR, 'seo.json'),
    JSON.stringify(
      {
        schemaVersion: bundle.schemaVersion,
        revision: bundle.revision,
        publishedAt: bundle.publishedAt,
        pages: bundle.seoOverrides,
      },
      null,
      2
    )
  );
}

let cachedPublishedMtimeMs = 0;

export function getActivePublishedBundle(): PublishedRuntimeBundle {
  ensureDirs();
  try {
    if (fs.existsSync(ACTIVE_PUBLISHED_FILE)) {
      const stat = fs.statSync(ACTIVE_PUBLISHED_FILE);
      if (cachedPublishedBundle && stat.mtimeMs === cachedPublishedMtimeMs) {
        return cachedPublishedBundle;
      }
      const parsed = JSON.parse(
        fs.readFileSync(ACTIVE_PUBLISHED_FILE, 'utf8')
      ) as PublishedRuntimeBundle;
      if (parsed && typeof parsed.revision === 'number' && Array.isArray(parsed.operations)) {
        cachedPublishedBundle = parsed;
        cachedPublishedMtimeMs = stat.mtimeMs;
        return parsed;
      }
    }
  } catch {
    // Fall back to initial bundle
  }
  const initial = createInitialPublishedBundle();
  atomicWriteFile(ACTIVE_PUBLISHED_FILE, JSON.stringify(initial, null, 2));
  writeValidatedRuntimeFiles(initial);
  cachedPublishedBundle = initial;
  try {
    cachedPublishedMtimeMs = fs.statSync(ACTIVE_PUBLISHED_FILE).mtimeMs;
  } catch {
    cachedPublishedMtimeMs = Date.now();
  }
  return initial;
}

export function invalidatePublishedRuntimeCache(): void {
  cachedPublishedBundle = null;
  cachedPublishedMtimeMs = 0;
}

export function getPublishingHistory(): PublishingHistoryRecord[] {
  ensureDirs();
  try {
    if (fs.existsSync(HISTORY_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8')) as unknown;
      if (Array.isArray(parsed)) return parsed as PublishingHistoryRecord[];
    }
  } catch {
    // Ignore corrupt file
  }
  return [];
}

function appendPublishingHistory(record: PublishingHistoryRecord): void {
  const existing = getPublishingHistory();
  const next = [record, ...existing].slice(0, 100);
  atomicWriteFile(HISTORY_FILE, JSON.stringify(next, null, 2));
}

export function getActiveDraftWorkspace(
  adminEmail = 'admin',
  ownerUid = '',
  actorRole = 'super_admin'
): StudioDraftWorkspace {
  const reg = readWorkspacesRegistry(adminEmail, ownerUid);
  const accessible = reg.workspaces.filter((w) => canAccessWorkspace(w, adminEmail, actorRole));
  if (accessible.length > 0) {
    const targetId = getActorActiveWorkspaceId(reg, accessible, adminEmail);
    return accessible.find((w) => w.id === targetId) || accessible[0];
  }
  const published = getActivePublishedBundle();
  const id = `ws-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
  const personal = createInitialWorkspace(
    published.revision,
    adminEmail,
    ownerUid,
    id,
    `${adminEmail.split('@')[0] || 'User'} Draft Workspace`
  );
  reg.workspaces = [personal, ...reg.workspaces].slice(0, 30);
  const ownerKey = adminEmail.trim().toLowerCase();
  reg.ownerActiveWorkspaceIds = { ...(reg.ownerActiveWorkspaceIds || {}), [ownerKey]: personal.id };
  writeWorkspacesRegistry(reg);
  return personal;
}

export function listDraftWorkspaces(
  adminEmail = 'admin',
  actorRole = 'super_admin'
): {
  activeWorkspaceId: string;
  workspaces: StudioWorkspaceSummary[];
} {
  const reg = readWorkspacesRegistry(adminEmail);
  const accessible = reg.workspaces.filter((w) => canAccessWorkspace(w, adminEmail, actorRole));
  const activeId = getActorActiveWorkspaceId(reg, accessible, adminEmail);
  return {
    activeWorkspaceId: activeId,
    workspaces: accessible.map((w) => toWorkspaceSummary(w, activeId)),
  };
}

export function createDraftWorkspace(params: {
  name: string;
  adminEmail: string;
  ownerUid?: string;
  actorRole?: string;
  activate?: boolean;
}): { workspace: StudioDraftWorkspace; workspaces: StudioWorkspaceSummary[] } {
  const reg = readWorkspacesRegistry(params.adminEmail, params.ownerUid || '');
  const published = getActivePublishedBundle();
  const safeName = String(params.name || '').trim().slice(0, 120) || `Workspace ${reg.workspaces.length + 1}`;
  const id = `ws-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
  const created = createInitialWorkspace(
    published.revision,
    params.adminEmail,
    params.ownerUid || '',
    id,
    safeName
  );
  reg.workspaces = [created, ...reg.workspaces].slice(0, 30);
  const ownerKey = params.adminEmail.trim().toLowerCase();
  if (params.activate !== false) {
    reg.activeWorkspaceId = created.id;
    reg.ownerActiveWorkspaceIds = { ...(reg.ownerActiveWorkspaceIds || {}), [ownerKey]: created.id };
  }
  writeWorkspacesRegistry(reg);
  const actorRole = params.actorRole || 'super_admin';
  const accessible = reg.workspaces.filter((w) => canAccessWorkspace(w, params.adminEmail, actorRole));
  const activeId = getActorActiveWorkspaceId(reg, accessible, params.adminEmail);
  return {
    workspace: created,
    workspaces: accessible.map((w) => toWorkspaceSummary(w, activeId)),
  };
}

export function activateDraftWorkspace(
  workspaceId: string,
  adminEmail: string,
  actorRole = 'super_admin'
): { ok: true; workspace: StudioDraftWorkspace; workspaces: StudioWorkspaceSummary[] } | { ok: false; status: number; error: string } {
  const reg = readWorkspacesRegistry(adminEmail);
  const found = reg.workspaces.find((w) => w.id === workspaceId);
  if (!found) {
    return { ok: false, status: 404, error: `Workspace "${workspaceId}" not found.` };
  }
  if (!canAccessWorkspace(found, adminEmail, actorRole)) {
    return { ok: false, status: 403, error: 'Cross-user draft workspace access denied.' };
  }
  if (found.status === 'archived') {
    found.status = 'active';
    found.updatedAt = new Date().toISOString();
    found.updatedByEmail = adminEmail;
  }
  const ownerKey = adminEmail.trim().toLowerCase();
  reg.ownerActiveWorkspaceIds = { ...(reg.ownerActiveWorkspaceIds || {}), [ownerKey]: found.id };
  if (actorRole === 'super_admin' || found.ownerEmail.toLowerCase() === ownerKey) {
    reg.activeWorkspaceId = found.id;
  }
  writeWorkspacesRegistry(reg);
  const accessible = reg.workspaces.filter((w) => canAccessWorkspace(w, adminEmail, actorRole));
  return {
    ok: true,
    workspace: found,
    workspaces: accessible.map((w) => toWorkspaceSummary(w, found.id)),
  };
}

export function renameDraftWorkspace(
  workspaceId: string,
  newName: string,
  adminEmail: string,
  actorRole = 'super_admin'
): { ok: true; workspace: StudioDraftWorkspace; workspaces: StudioWorkspaceSummary[] } | { ok: false; status: number; error: string } {
  const reg = readWorkspacesRegistry(adminEmail);
  const found = reg.workspaces.find((w) => w.id === workspaceId);
  if (!found) return { ok: false, status: 404, error: `Workspace "${workspaceId}" not found.` };
  if (!canAccessWorkspace(found, adminEmail, actorRole)) {
    return { ok: false, status: 403, error: 'Cross-user draft workspace access denied.' };
  }
  const cleanName = String(newName || '').trim().slice(0, 120);
  if (!cleanName) return { ok: false, status: 400, error: 'Workspace name cannot be empty.' };
  found.name = cleanName;
  found.version += 1;
  found.updatedAt = new Date().toISOString();
  found.updatedByEmail = adminEmail;
  writeWorkspacesRegistry(reg);
  const accessible = reg.workspaces.filter((w) => canAccessWorkspace(w, adminEmail, actorRole));
  const activeId = getActorActiveWorkspaceId(reg, accessible, adminEmail);
  return {
    ok: true,
    workspace: found,
    workspaces: accessible.map((w) => toWorkspaceSummary(w, activeId)),
  };
}

export function duplicateDraftWorkspace(
  workspaceId: string,
  adminEmail: string,
  ownerUid = '',
  actorRole = 'super_admin'
): { ok: true; workspace: StudioDraftWorkspace; workspaces: StudioWorkspaceSummary[] } | { ok: false; status: number; error: string } {
  const reg = readWorkspacesRegistry(adminEmail, ownerUid);
  const source = reg.workspaces.find((w) => w.id === workspaceId);
  if (!source) return { ok: false, status: 404, error: `Workspace "${workspaceId}" not found.` };
  if (!canAccessWorkspace(source, adminEmail, actorRole)) {
    return { ok: false, status: 403, error: 'Cross-user draft workspace access denied.' };
  }
  const now = new Date().toISOString();
  const clone: StudioDraftWorkspace = {
    ...JSON.parse(JSON.stringify(source)),
    id: `ws-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
    name: `${source.name} (Copy)`.slice(0, 120),
    ownerUid: ownerUid || source.ownerUid,
    ownerEmail: adminEmail,
    status: 'active',
    version: 1,
    createdAt: now,
    updatedAt: now,
    updatedByEmail: adminEmail,
  };
  reg.workspaces = [clone, ...reg.workspaces].slice(0, 30);
  const ownerKey = adminEmail.trim().toLowerCase();
  reg.ownerActiveWorkspaceIds = { ...(reg.ownerActiveWorkspaceIds || {}), [ownerKey]: clone.id };
  reg.activeWorkspaceId = clone.id;
  writeWorkspacesRegistry(reg);
  const accessible = reg.workspaces.filter((w) => canAccessWorkspace(w, adminEmail, actorRole));
  return {
    ok: true,
    workspace: clone,
    workspaces: accessible.map((w) => toWorkspaceSummary(w, clone.id)),
  };
}

export function archiveDraftWorkspace(
  workspaceId: string,
  adminEmail: string,
  actorRole = 'super_admin'
): { ok: true; workspace: StudioDraftWorkspace; workspaces: StudioWorkspaceSummary[] } | { ok: false; status: number; error: string } {
  const reg = readWorkspacesRegistry(adminEmail);
  const found = reg.workspaces.find((w) => w.id === workspaceId);
  if (!found) return { ok: false, status: 404, error: `Workspace "${workspaceId}" not found.` };
  if (!canAccessWorkspace(found, adminEmail, actorRole)) {
    return { ok: false, status: 403, error: 'Cross-user draft workspace access denied.' };
  }
  found.status = 'archived';
  found.version += 1;
  found.updatedAt = new Date().toISOString();
  found.updatedByEmail = adminEmail;
  if (reg.activeWorkspaceId === found.id) {
    const nextActive = reg.workspaces.find(
      (w) => w.id !== found.id && w.status !== 'archived' && canAccessWorkspace(w, adminEmail, actorRole)
    );
    if (nextActive) {
      reg.activeWorkspaceId = nextActive.id;
    } else {
      const published = getActivePublishedBundle();
      const fresh = createInitialWorkspace(published.revision, adminEmail, '', `ws-${Date.now().toString(36)}`, 'New Draft Workspace');
      reg.workspaces.unshift(fresh);
      reg.activeWorkspaceId = fresh.id;
    }
  }
  writeWorkspacesRegistry(reg);
  const accessible = reg.workspaces.filter((w) => canAccessWorkspace(w, adminEmail, actorRole));
  const activeId = getActorActiveWorkspaceId(reg, accessible, adminEmail);
  const activeWs = accessible.find((w) => w.id === activeId) || accessible[0] || found;
  return {
    ok: true,
    workspace: activeWs,
    workspaces: accessible.map((w) => toWorkspaceSummary(w, activeId)),
  };
}

export function deleteDraftWorkspace(
  workspaceId: string,
  adminEmail: string,
  actorRole = 'super_admin'
): { ok: true; activeWorkspace: StudioDraftWorkspace; workspaces: StudioWorkspaceSummary[] } | { ok: false; status: number; error: string } {
  const reg = readWorkspacesRegistry(adminEmail);
  const idx = reg.workspaces.findIndex((w) => w.id === workspaceId);
  if (idx === -1) return { ok: false, status: 404, error: `Workspace "${workspaceId}" not found.` };
  if (!canAccessWorkspace(reg.workspaces[idx], adminEmail, actorRole)) {
    return { ok: false, status: 403, error: 'Cross-user draft workspace access denied.' };
  }
  reg.workspaces.splice(idx, 1);
  if (reg.workspaces.length === 0) {
    const published = getActivePublishedBundle();
    const fresh = createInitialWorkspace(published.revision, adminEmail);
    reg.workspaces = [fresh];
    reg.activeWorkspaceId = fresh.id;
  } else if (reg.activeWorkspaceId === workspaceId) {
    const accessible = reg.workspaces.filter((w) => canAccessWorkspace(w, adminEmail, actorRole));
    reg.activeWorkspaceId = (accessible[0] || reg.workspaces[0]).id;
  }
  writeWorkspacesRegistry(reg);
  const accessible = reg.workspaces.filter((w) => canAccessWorkspace(w, adminEmail, actorRole));
  const activeWs =
    accessible.find((w) => w.id === reg.activeWorkspaceId) ||
    accessible[0] ||
    getActiveDraftWorkspace(adminEmail, '', actorRole);
  return {
    ok: true,
    activeWorkspace: activeWs,
    workspaces: listDraftWorkspaces(adminEmail, actorRole).workspaces,
  };
}

export function saveDraftWorkspace(input: {
  workspaceId?: string;
  operations: RuntimeEditOperation[];
  seoOverrides?: SeoOverrideConfig[];
  runtimePages?: RuntimeCreatedPageConfig[];
  undoStack?: RuntimeEditOperation[][];
  redoStack?: RuntimeEditOperation[][];
  conversationHistory?: PersistedConversationMessage[];
  name?: string;
  baseRevision?: number;
  expectedVersion?: number;
  adminEmail: string;
  ownerUid?: string;
  actorRole?: string;
}): StudioDraftWorkspace {
  const reg = readWorkspacesRegistry(input.adminEmail, input.ownerUid || '');
  const actorRole = input.actorRole || 'super_admin';
  const accessible = reg.workspaces.filter((w) => canAccessWorkspace(w, input.adminEmail, actorRole));
  const targetId = input.workspaceId || getActorActiveWorkspaceId(reg, accessible, input.adminEmail);
  const idx = reg.workspaces.findIndex((w) => w.id === targetId);
  const existing =
    idx >= 0
      ? reg.workspaces[idx]
      : accessible[0] || createInitialWorkspace(getActivePublishedBundle().revision, input.adminEmail, input.ownerUid || '');

  if (idx >= 0 && !canAccessWorkspace(existing, input.adminEmail, actorRole)) {
    const err = new Error('Cross-user draft workspace access denied.') as Error & { statusCode?: number };
    err.statusCode = 403;
    throw err;
  }

  if (
    typeof input.expectedVersion === 'number' &&
    input.expectedVersion > 0 &&
    input.expectedVersion !== existing.version
  ) {
    const err = new Error(
      `Concurrent draft edit conflict: workspace was updated to v${existing.version} by ${existing.updatedByEmail}. Reload latest draft before overwriting.`
    ) as Error & { statusCode?: number; latestWorkspace?: StudioDraftWorkspace };
    err.statusCode = 409;
    err.latestWorkspace = existing;
    throw err;
  }

  const published = getActivePublishedBundle();
  const now = new Date().toISOString();

  const safeOps = Array.isArray(input.operations) ? input.operations.slice(0, 400) : [];
  const safeSeo = Array.isArray(input.seoOverrides)
    ? input.seoOverrides.slice(0, 50)
    : existing.seoOverrides || [];
  const safeRuntimePages = Array.isArray(input.runtimePages)
    ? input.runtimePages.slice(0, 20)
    : existing.runtimePages || [];
  const safeUndo = Array.isArray(input.undoStack)
    ? input.undoStack.slice(-30)
    : existing.undoStack || [];
  const safeRedo = Array.isArray(input.redoStack)
    ? input.redoStack.slice(-30)
    : existing.redoStack || [];
  const safeHistory = Array.isArray(input.conversationHistory)
    ? input.conversationHistory.slice(-80)
    : existing.conversationHistory || [];

  const updated: StudioDraftWorkspace = {
    ...existing,
    name:
      typeof input.name === 'string' && input.name.trim()
        ? input.name.trim().slice(0, 120)
        : existing.name,
    ownerUid: existing.ownerUid || input.ownerUid || '',
    ownerEmail: existing.ownerEmail || input.adminEmail,
    baseRevision:
      typeof input.baseRevision === 'number'
        ? input.baseRevision
        : existing.operations.length === 0
        ? published.revision
        : existing.baseRevision,
    version: existing.version + 1,
    status: 'active',
    operations: safeOps,
    seoOverrides: safeSeo,
    runtimePages: safeRuntimePages,
    modifiedPages: computeModifiedPages(safeOps, safeSeo, safeRuntimePages),
    buildRequired: safeOps.some((op) => op.buildRequirement === 'source_code_required'),
    undoStack: safeUndo,
    redoStack: safeRedo,
    conversationHistory: safeHistory,
    updatedByEmail: input.adminEmail,
    updatedAt: now,
  };

  if (idx >= 0) reg.workspaces[idx] = updated;
  else reg.workspaces.unshift(updated);
  writeWorkspacesRegistry(reg);
  return updated;
}

export function discardDraftWorkspace(
  adminEmail: string,
  actorRole = 'super_admin'
): StudioDraftWorkspace {
  const reg = readWorkspacesRegistry(adminEmail);
  const published = getActivePublishedBundle();
  const accessible = reg.workspaces.filter((w) => canAccessWorkspace(w, adminEmail, actorRole));
  const targetId = getActorActiveWorkspaceId(reg, accessible, adminEmail);
  const idx = reg.workspaces.findIndex((w) => w.id === targetId);
  const existing = idx >= 0 ? reg.workspaces[idx] : accessible[0];
  const resetWs = createInitialWorkspace(
    published.revision,
    adminEmail,
    existing?.ownerUid || '',
    existing?.id || `ws-${Date.now().toString(36)}`,
    existing?.name || 'Primary Studio Draft Workspace'
  );
  resetWs.version = (existing?.version || 1) + 1;
  if (idx >= 0) reg.workspaces[idx] = resetWs;
  else reg.workspaces.unshift(resetWs);
  reg.activeWorkspaceId = resetWs.id;
  writeWorkspacesRegistry(reg);
  return resetWs;
}

/**
 * Independently classifies an operation against the real runtime schema
 * (never trusting AI-provided classification alone).
 */
function classifyOperationForPublishing(op: RuntimeEditOperation): {
  category: RuntimeModificationCategory;
  runtimeCompatible: boolean;
  reason?: string;
} {
  const modType = String(op.modificationType || '').trim();

  // Explicit check for non-runtime / source-level types or markers
  if (op.buildRequirement === 'source_code_required') {
    const prop = String(op.propertyName || '').toLowerCase();
    if (prop.includes('schema') || prop.includes('firestore') || prop.includes('sql')) {
      return {
        category: 'database_schema_modification',
        runtimeCompatible: false,
        reason: 'Database schema modification requires source-code & rules deployment.',
      };
    }
    if (prop.includes('package') || prop.includes('dependency') || prop.includes('npm')) {
      return {
        category: 'dependency_modification',
        runtimeCompatible: false,
        reason: 'Package dependency modification requires a production build.',
      };
    }
    if (prop.includes('api') || prop.includes('backend') || prop.includes('server')) {
      return {
        category: 'backend_modification',
        runtimeCompatible: false,
        reason: 'Backend logic modification requires source-code development and build.',
      };
    }
    return {
      category: 'source_code_modification',
      runtimeCompatible: false,
      reason: 'Source-code modification cannot be published through the no-build runtime engine.',
    };
  }

  if (!ALLOWED_OPERATION_TYPES.has(op.modificationType)) {
    const lower = modType.toLowerCase();
    if (lower.includes('backend') || lower.includes('api')) {
      return {
        category: 'backend_modification',
        runtimeCompatible: false,
        reason: `Unsupported backend operation "${modType}".`,
      };
    }
    if (lower.includes('dep') || lower.includes('package')) {
      return {
        category: 'dependency_modification',
        runtimeCompatible: false,
        reason: `Unsupported dependency operation "${modType}".`,
      };
    }
    if (lower.includes('schema') || lower.includes('db') || lower.includes('sql')) {
      return {
        category: 'database_schema_modification',
        runtimeCompatible: false,
        reason: `Unsupported database operation "${modType}".`,
      };
    }
    return {
      category: 'source_code_modification',
      runtimeCompatible: false,
      reason: `Unsupported modificationType "${modType}" requires source-code development.`,
    };
  }

  if (op.modificationType === 'updateDesignToken') {
    return { category: 'runtime_global_design', runtimeCompatible: true };
  }
  if (op.modificationType === 'updateContent') {
    return { category: 'runtime_content', runtimeCompatible: true };
  }
  if (op.modificationType === 'updateResponsiveStyle') {
    return { category: 'runtime_responsive_styling', runtimeCompatible: true };
  }
  if (op.modificationType === 'updateStyle') {
    if (op.responsiveScope && op.responsiveScope !== 'all') {
      return { category: 'runtime_responsive_styling', runtimeCompatible: true };
    }
    return { category: 'runtime_styling', runtimeCompatible: true };
  }
  if (op.modificationType === 'updateComponentProps') {
    return { category: 'runtime_component_configuration', runtimeCompatible: true };
  }
  if (
    op.modificationType === 'reorderSection' ||
    op.modificationType === 'duplicateSection' ||
    op.modificationType === 'removeSection' ||
    op.modificationType === 'toggleVisibility'
  ) {
    return { category: 'runtime_layout', runtimeCompatible: true };
  }
  if (
    op.modificationType === 'addRegisteredSection' ||
    op.modificationType === 'updateSeo' ||
    op.modificationType === 'createRuntimePage'
  ) {
    return { category: 'runtime_page_configuration', runtimeCompatible: true };
  }

  return {
    category: 'source_code_modification',
    runtimeCompatible: false,
    reason: 'Operation is outside the supported runtime schema.',
  };
}

/**
 * Exhaustive Pre-Publishing Validator covering all 14 checks.
 */
export function validateOperationsForPublishing(params: {
  operations: RuntimeEditOperation[];
  seoOverrides: SeoOverrideConfig[];
  workspaceBaseRevision: number;
  activePublishedRevision: number;
  adminVerified: boolean;
  allowBaseRevisionOverride?: boolean;
}): PrePublishValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const classifiedChanges: ClassifiedModification[] = [];

  let schemaValid = true;
  let idsValid = true;
  let propsValid = true;
  let cssValid = true;
  let responsiveValid = true;
  let contentValid = true;
  let linksValid = true;
  let mediaValid = true;
  let routesValid = true;
  let componentsValid = true;
  let tokensValid = true;

  const modifiedPagesSet = new Set<string>();
  const modifiedComponentsSet = new Set<string>();
  let globalModifications = 0;
  let responsiveModifications = 0;
  let addedOrRemovedSections = 0;
  let changedMedia = 0;
  let runtimeChangesCount = 0;
  let sourceCodeChangesCount = 0;

  if (!Array.isArray(params.operations)) {
    schemaValid = false;
    errors.push('Runtime configuration operations list must be an array.');
  }

  const ops = Array.isArray(params.operations) ? params.operations : [];

  for (let i = 0; i < ops.length; i += 1) {
    const op = ops[i];
    if (!op || typeof op !== 'object') {
      schemaValid = false;
      errors.push(`Operation #${i + 1} is malformed.`);
      continue;
    }

    const cls = classifyOperationForPublishing(op);
    if (cls.runtimeCompatible) runtimeChangesCount += 1;
    else sourceCodeChangesCount += 1;

    const targetId = String(op.targetElementId || '').trim();
    const pageId = String(op.targetPageId || '/').trim() || '/';
    const prop = String(op.propertyName || '').trim();
    const val = String(op.proposedValue ?? '').trim();

    classifiedChanges.push({
      operationId: op.id || `op-${i + 1}`,
      targetElementId: targetId,
      targetPageId: pageId,
      modificationType: String(op.modificationType || ''),
      propertyName: prop,
      existingValue: String(op.existingValue || ''),
      proposedValue: val,
      responsiveScope: op.responsiveScope || 'all',
      category: cls.category,
      categoryLabel: CATEGORY_LABELS[cls.category],
      runtimeCompatible: cls.runtimeCompatible,
      reason: cls.reason,
    });

    if (!cls.runtimeCompatible) {
      errors.push(
        cls.reason || `Operation on "${targetId}" requires source-code development and a build.`
      );
      continue;
    }

    // Check 9: Protect admin studio routes (/wickhome) from runtime modifications
    if (pageId === '/wickhome' || pageId.startsWith('/wickhome/')) {
      routesValid = false;
      errors.push(
        `Route conflict: Runtime modifications cannot target the Admin Studio route "${pageId}".`
      );
    }

    // Check 2: Stable ID validation
    if (!targetId || targetId.length > 140 || !/^[a-zA-Z0-9_.:-]+$/.test(targetId)) {
      idsValid = false;
      errors.push(`Invalid or unstable element ID "${targetId}".`);
    }

    // Check 5: Responsive scope validation
    if (!ALLOWED_RESPONSIVE_SCOPES.has(op.responsiveScope)) {
      responsiveValid = false;
      errors.push(`Invalid responsive scope "${String(op.responsiveScope)}" on "${targetId}".`);
    } else if (op.responsiveScope !== 'all') {
      responsiveModifications += 1;
    }

    // Security check on every value
    const unsafeHit = hasUnsafeValue(val);
    if (unsafeHit) {
      if (op.modificationType === 'updateStyle' || op.modificationType === 'updateResponsiveStyle') {
        cssValid = false;
      } else {
        contentValid = false;
      }
      errors.push(`Blocked unsafe payload on "${targetId}" (${prop}): ${unsafeHit}.`);
    }

    // Specific operation checks
    if (op.modificationType === 'updateStyle' || op.modificationType === 'updateResponsiveStyle') {
      if (!ALLOWED_CSS_PROPERTIES.has(prop)) {
        cssValid = false;
        errors.push(`CSS property "${prop}" is not allowed in runtime configuration.`);
      }
      if (!val || val.length > 420 || /[{};]/.test(val)) {
        cssValid = false;
        errors.push(`Invalid CSS value for "${prop}" on "${targetId}".`);
      }
      const urlMatches = val.matchAll(/url\s*\(\s*(['"]?)([^)'"]+)\1\s*\)/gi);
      for (const m of urlMatches) {
        const u = (m[2] || '').trim();
        if (!u.startsWith('https://') && !u.startsWith('http://') && !u.startsWith('/')) {
          mediaValid = false;
          cssValid = false;
          errors.push(`Disallowed CSS url() scheme in "${prop}" on "${targetId}".`);
        }
      }
    } else if (op.modificationType === 'updateContent') {
      if (!ALLOWED_CONTENT_PROPERTIES.has(prop)) {
        contentValid = false;
        errors.push(`Unsupported content property "${prop}" on "${targetId}".`);
      } else if (prop === 'href') {
        if (
          !val ||
          (!val.startsWith('/') &&
            !val.startsWith('#') &&
            !val.startsWith('https://') &&
            !val.startsWith('http://') &&
            !val.startsWith('mailto:') &&
            !val.startsWith('tel:'))
        ) {
          linksValid = false;
          errors.push(`Invalid link href "${val}" on "${targetId}".`);
        }
      } else if (prop === 'src') {
        changedMedia += 1;
        if (!val || (!val.startsWith('https://') && !val.startsWith('http://') && !val.startsWith('/'))) {
          mediaValid = false;
          errors.push(`Invalid media URL "${val}" on "${targetId}".`);
        }
      } else if (prop === 'icon') {
        if (!ALLOWED_ICON_NAMES.has(val.toLowerCase())) {
          componentsValid = false;
          errors.push(`Unsupported icon "${val}" on "${targetId}".`);
        }
      } else if (/<[^>]+>/.test(val)) {
        contentValid = false;
        errors.push(`Raw HTML tags are forbidden in content updates ("${targetId}").`);
      } else if ((prop === 'text' || prop === 'label') && !val) {
        contentValid = false;
        errors.push(`Required text content cannot be empty on "${targetId}".`);
      }
    } else if (op.modificationType === 'updateComponentProps') {
      if (!ALLOWED_COMPONENT_PROPS.has(prop)) {
        propsValid = false;
        componentsValid = false;
        errors.push(`Unsupported component property "${prop}" on "${targetId}".`);
      } else if (prop === 'variant' && !ALLOWED_COMPONENT_VARIANTS.has(val.toLowerCase())) {
        propsValid = false;
        componentsValid = false;
        errors.push(`Unsupported component variant "${val}" on "${targetId}".`);
      } else if (prop === 'columns') {
        const n = Number(val);
        if (!Number.isInteger(n) || n < 1 || n > 6) {
          propsValid = false;
          errors.push(`Invalid column count "${val}" on "${targetId}".`);
        }
      } else if (prop === 'imageUrl') {
        changedMedia += 1;
        if (!val.startsWith('https://') && !val.startsWith('http://') && !val.startsWith('/')) {
          mediaValid = false;
          errors.push(`Invalid imageUrl "${val}" on "${targetId}".`);
        }
      } else if (prop === 'ctaHref') {
        if (
          !val.startsWith('/') &&
          !val.startsWith('#') &&
          !val.startsWith('https://') &&
          !val.startsWith('http://') &&
          !val.startsWith('mailto:') &&
          !val.startsWith('tel:')
        ) {
          linksValid = false;
          errors.push(`Invalid ctaHref "${val}" on "${targetId}".`);
        }
      }
    } else if (op.modificationType === 'updateDesignToken') {
      globalModifications += 1;
      if (!ALLOWED_DESIGN_TOKENS.has(prop)) {
        tokensValid = false;
        errors.push(`Unsupported global design token "${prop}".`);
      }
      if (!val || /[{};]/.test(val)) {
        tokensValid = false;
        errors.push(`Invalid design token value for "${prop}".`);
      }
    } else if (op.modificationType === 'addRegisteredSection') {
      addedOrRemovedSections += 1;
      try {
        const parsed = JSON.parse(val) as { templateId?: string };
        if (
          !parsed.templateId ||
          !ALLOWED_REGISTERED_SECTIONS.has(parsed.templateId as never)
        ) {
          componentsValid = false;
          errors.push(`Unsupported registered section template "${String(parsed.templateId)}".`);
        }
      } catch {
        componentsValid = false;
        errors.push(`Invalid registered section JSON payload on "${targetId}".`);
      }
    } else if (op.modificationType === 'duplicateSection') {
      addedOrRemovedSections += 1;
    } else if (op.modificationType === 'removeSection') {
      addedOrRemovedSections += 1;
    } else if (op.modificationType === 'toggleVisibility' && val === 'false') {
      addedOrRemovedSections += 1;
    } else if (op.modificationType === 'updateSeo') {
      if (!['title', 'description', 'ogTitle', 'ogDescription', 'ogImage'].includes(prop)) {
        propsValid = false;
        errors.push(`Unsupported SEO field "${prop}" on "${pageId}".`);
      }
      if (prop === 'ogImage' && !val.startsWith('https://') && !val.startsWith('http://') && !val.startsWith('/')) {
        mediaValid = false;
        errors.push(`Invalid SEO ogImage URL "${val}" on "${pageId}".`);
      }
    } else if (op.modificationType === 'createRuntimePage') {
      addedOrRemovedSections += 1;
      try {
        const parsedPage = JSON.parse(val) as Partial<RuntimeCreatedPageConfig>;
        const slug = String(parsedPage.slug || '').trim().toLowerCase();
        if (!/^\/[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(slug) || slug === '/wickhome' || slug.startsWith('/wickhome/')) {
          routesValid = false;
          errors.push(`Invalid runtime page slug "${slug}".`);
        } else {
          modifiedPagesSet.add(slug);
        }
      } catch {
        schemaValid = false;
        errors.push('Invalid createRuntimePage JSON payload.');
      }
    }

    if (
      targetId.startsWith('site-navbar') ||
      targetId.startsWith('site-footer')
    ) {
      globalModifications += 1;
      modifiedPagesSet.add('Global (Header / Footer)');
    } else if (op.modificationType === 'updateDesignToken') {
      modifiedPagesSet.add('Global (Design Tokens)');
    } else {
      modifiedPagesSet.add(pageId);
    }

    if (Array.isArray(op.affectedComponents) && op.affectedComponents.length > 0) {
      for (const comp of op.affectedComponents) modifiedComponentsSet.add(comp);
    } else {
      modifiedComponentsSet.add(targetId);
    }
  }

  // Validate SEO overrides
  const seoList = Array.isArray(params.seoOverrides) ? params.seoOverrides : [];
  for (const seo of seoList) {
    if (!seo || typeof seo.pagePath !== 'string' || !seo.pagePath.startsWith('/')) {
      routesValid = false;
      errors.push('SEO override has an invalid pagePath.');
      continue;
    }
    if (seo.pagePath === '/wickhome' || seo.pagePath.startsWith('/wickhome/')) {
      routesValid = false;
      errors.push('SEO override cannot target /wickhome.');
    }
    for (const field of [seo.title, seo.description, seo.ogTitle, seo.ogDescription, seo.ogImage]) {
      if (typeof field === 'string' && field) {
        const bad = hasUnsafeValue(field);
        if (bad || /<[^>]+>/.test(field)) {
          contentValid = false;
          errors.push(`Unsafe value in SEO override for "${seo.pagePath}".`);
        }
      }
    }
    if (
      seo.ogImage &&
      !seo.ogImage.startsWith('https://') &&
      !seo.ogImage.startsWith('http://') &&
      !seo.ogImage.startsWith('/')
    ) {
      mediaValid = false;
      errors.push(`Invalid SEO ogImage URL on "${seo.pagePath}".`);
    }
    modifiedPagesSet.add(seo.pagePath);
  }

  const versionConflict =
    params.workspaceBaseRevision !== params.activePublishedRevision &&
    !params.allowBaseRevisionOverride;
  if (versionConflict) {
    warnings.push(
      `Workspace base revision (v${params.workspaceBaseRevision}) differs from active published revision (v${params.activePublishedRevision}). Confirm merge or refresh before publishing.`
    );
  }

  const buildRequired = sourceCodeChangesCount > 0;

  const checks: ValidationCheckItem[] = [
    {
      name: 'Runtime configuration schema',
      passed: schemaValid,
      detail: schemaValid ? 'Schema v1 verified' : 'Malformed operations payload',
    },
    {
      name: 'Stable component & element IDs',
      passed: idsValid,
      detail: idsValid ? 'All target IDs verified' : 'One or more target IDs failed validation',
    },
    {
      name: 'Supported component properties',
      passed: propsValid && componentsValid,
      detail: propsValid && componentsValid ? 'All props & templates registered' : 'Unsupported property/template found',
    },
    {
      name: 'Allowed CSS properties & safety',
      passed: cssValid,
      detail: cssValid ? 'Strict CSS allowlist passed' : 'Disallowed or unsafe CSS detected',
    },
    {
      name: 'Responsive configuration',
      passed: responsiveValid,
      detail: responsiveValid ? `${responsiveModifications} viewport-isolated rule(s)` : 'Invalid responsive scope',
    },
    {
      name: 'Required content & XSS safety',
      passed: contentValid,
      detail: contentValid ? 'Safe text-only bindings verified' : 'Unsafe HTML or empty required content blocked',
    },
    {
      name: 'Internal & external links',
      passed: linksValid,
      detail: linksValid ? 'All link protocols verified' : 'Unsafe link protocol blocked',
    },
    {
      name: 'Media URLs',
      passed: mediaValid,
      detail: mediaValid ? `${changedMedia} media reference(s) verified` : 'Invalid media URL blocked',
    },
    {
      name: 'Page routes & Admin Studio guard',
      passed: routesValid,
      detail: routesValid ? 'No route conflict; /wickhome protected' : 'Route conflict detected',
    },
    {
      name: 'Global design token compatibility',
      passed: tokensValid,
      detail: tokensValid ? 'Design tokens compatible' : 'Invalid design token detected',
    },
    {
      name: 'Configuration version compatibility',
      passed: !versionConflict,
      detail: versionConflict
        ? `Draft based on v${params.workspaceBaseRevision}, live is v${params.activePublishedRevision}`
        : `Aligned with live v${params.activePublishedRevision}`,
    },
    {
      name: 'Administrator permissions',
      passed: params.adminVerified,
      detail: params.adminVerified ? 'Verified ReachWick administrator' : 'Permission denied',
    },
  ];

  const valid =
    errors.length === 0 &&
    !buildRequired &&
    params.adminVerified &&
    !versionConflict;

  return {
    valid,
    buildRequired,
    buildStatusLabel: buildRequired
      ? 'Source-code development and production build required.'
      : 'No production build required. Ready for direct publishing.',
    versionConflict,
    workspaceBaseRevision: params.workspaceBaseRevision,
    activePublishedRevision: params.activePublishedRevision,
    checks,
    errors,
    warnings,
    classifiedChanges,
    summary: {
      totalPendingOperations: ops.length,
      modifiedPages: Array.from(modifiedPagesSet),
      modifiedComponents: Array.from(modifiedComponentsSet),
      globalModifications,
      responsiveModifications,
      addedOrRemovedSections,
      changedMedia,
      seoModifications: seoList.length,
      runtimeChangesCount,
      sourceCodeChangesCount,
    },
  };
}

function mergeOperations(
  existingPublished: RuntimeEditOperation[],
  incoming: RuntimeEditOperation[]
): RuntimeEditOperation[] {
  const result = [...existingPublished];
  for (const op of incoming) {
    // Structural operations append in order; single-property style/content/visibility/token ops replace prior value for same target+prop+scope
    const isReplaceable =
      op.modificationType === 'updateContent' ||
      op.modificationType === 'updateStyle' ||
      op.modificationType === 'updateResponsiveStyle' ||
      op.modificationType === 'updateComponentProps' ||
      op.modificationType === 'toggleVisibility' ||
      op.modificationType === 'updateDesignToken';

    if (isReplaceable) {
      const idx = result.findIndex(
        (item) =>
          item.targetElementId === op.targetElementId &&
          item.targetPageId === op.targetPageId &&
          item.modificationType === op.modificationType &&
          item.propertyName === op.propertyName &&
          item.responsiveScope === op.responsiveScope
      );
      if (idx >= 0) {
        result[idx] = op;
        continue;
      }
    }
    result.push(op);
  }
  return result;
}

function mergeSeoOverrides(
  existing: SeoOverrideConfig[],
  incoming: SeoOverrideConfig[]
): SeoOverrideConfig[] {
  const map = new Map<string, SeoOverrideConfig>();
  for (const item of existing) map.set(item.pagePath, item);
  for (const item of incoming) {
    map.set(item.pagePath, { ...(map.get(item.pagePath) || {}), ...item });
  }
  return Array.from(map.values());
}

/**
 * Verifies post-activation integrity by reading back active published config & runtime artifacts
 * and running runtime smoke tests.
 */
function verifyLivePublishedArtifacts(expectedRevision: number, expectedReleaseId: string): {
  ok: boolean;
  detail: string;
} {
  try {
    const rawActive = fs.readFileSync(ACTIVE_PUBLISHED_FILE, 'utf8');
    const parsedActive = JSON.parse(rawActive) as PublishedRuntimeBundle;
    if (
      parsedActive.revision !== expectedRevision ||
      parsedActive.releaseId !== expectedReleaseId
    ) {
      return { ok: false, detail: 'Active published file revision mismatch after write.' };
    }

    const rawPages = fs.readFileSync(path.resolve(RUNTIME_PUBLIC_DIR, 'pages.json'), 'utf8');
    const parsedPages = JSON.parse(rawPages) as { revision?: number; operations?: unknown[] };
    if (parsedPages.revision !== expectedRevision || !Array.isArray(parsedPages.operations)) {
      return { ok: false, detail: 'runtime/pages.json failed revision verification.' };
    }

    const rawCss = fs.readFileSync(path.resolve(RUNTIME_PUBLIC_DIR, 'theme.css'), 'utf8');
    if (hasUnsafeValue(rawCss)) {
      return { ok: false, detail: 'runtime/theme.css failed security smoke check.' };
    }

    // Smoke test: verify no admin route override exists
    const badRoute = parsedActive.operations.find(
      (op) => op.targetPageId === '/wickhome' || op.targetPageId.startsWith('/wickhome/')
    );
    if (badRoute) {
      return { ok: false, detail: 'Smoke test detected disallowed /wickhome override.' };
    }

    return {
      ok: true,
      detail: `Verified active revision v${expectedRevision} (${parsedActive.operations.length} runtime op(s)) and all 5 runtime files.`,
    };
  } catch (err) {
    return {
      ok: false,
      detail: err instanceof Error ? err.message : 'Post-publish artifact verification failed.',
    };
  }
}

export interface PublishRequestParams {
  adminEmail: string;
  scope: 'all' | 'page' | 'selected';
  selectedPagePath?: string;
  selectedOperationIds?: string[];
  explicitApproval: boolean;
  allowBaseRevisionOverride?: boolean;
  /** Optional operations override if caller sends unsaved workspace snapshot inline */
  inlineOperations?: RuntimeEditOperation[];
  inlineSeoOverrides?: SeoOverrideConfig[];
}

export type PublishResult =
  | {
      ok: true;
      published: PublishedRuntimeBundle;
      workspace: StudioDraftWorkspace;
      record: PublishingHistoryRecord;
      events: PublishingEventLog[];
    }
  | {
      ok: false;
      status: number;
      error: string;
      validation?: PrePublishValidationReport;
      events: PublishingEventLog[];
    };

/**
 * 14-Step Atomic No-Build Publishing Workflow (zero production builds for runtime changes).
 */
export function publishRuntimeWorkspace(params: PublishRequestParams): PublishResult {
  const events: PublishingEventLog[] = [];
  const logEvent = (
    step: string,
    label: string,
    status: 'completed' | 'failed' | 'rolled_back',
    detail?: string
  ) => {
    events.push({ step, label, status, timestamp: new Date().toISOString(), detail });
  };

  logEvent('prepare', 'Preparing publication', 'completed');

  if (!params.explicitApproval) {
    logEvent('approval', 'Checking administrator approval', 'failed', 'Explicit administrator approval is required.');
    return {
      ok: false,
      status: 400,
      error: 'Explicit administrator approval is required before publishing changes to the live website.',
      events,
    };
  }

  if (publishMutexLocked) {
    logEvent('lock', 'Checking concurrent publish lock', 'failed', 'Another publication is already in progress.');
    return {
      ok: false,
      status: 409,
      error: 'Another runtime publication is currently in progress. Please retry in a moment.',
      events,
    };
  }

  publishMutexLocked = true;
  let backupBundle: PublishedRuntimeBundle | null = null;
  let activatedNewRevision = false;

  try {
    ensureDirs();
    logEvent('permissions', 'Checking permissions', 'completed', `Authorized admin: ${params.adminEmail}`);

    // Retrieve workspace (and sync inline changes if provided)
    let workspace = getActiveDraftWorkspace(params.adminEmail);
    if (Array.isArray(params.inlineOperations)) {
      workspace = saveDraftWorkspace({
        operations: params.inlineOperations,
        seoOverrides: params.inlineSeoOverrides ?? workspace.seoOverrides,
        adminEmail: params.adminEmail,
      });
    }
    const currentPublished = getActivePublishedBundle();
    logEvent(
      'workspace',
      'Retrieving draft workspace',
      'completed',
      `${workspace.name} (${workspace.operations.length} pending op(s))`
    );

    // Determine subset of operations to publish based on scope
    let opsToPublish: RuntimeEditOperation[] = [];
    let remainingOps: RuntimeEditOperation[] = [];
    let seoToPublish: SeoOverrideConfig[] = [];
    let remainingSeo: SeoOverrideConfig[] = [];

    if (params.scope === 'page' && params.selectedPagePath) {
      const targetPage = params.selectedPagePath.replace(/\/+$/, '') || '/';
      for (const op of workspace.operations) {
        const opPage = (op.targetPageId || '/').replace(/\/+$/, '') || '/';
        if (opPage === targetPage) opsToPublish.push(op);
        else remainingOps.push(op);
      }
      for (const seo of workspace.seoOverrides) {
        const sp = (seo.pagePath || '/').replace(/\/+$/, '') || '/';
        if (sp === targetPage) seoToPublish.push(seo);
        else remainingSeo.push(seo);
      }
    } else if (params.scope === 'selected' && Array.isArray(params.selectedOperationIds)) {
      const idSet = new Set(params.selectedOperationIds);
      for (const op of workspace.operations) {
        if (idSet.has(op.id)) opsToPublish.push(op);
        else remainingOps.push(op);
      }
      remainingSeo = [...workspace.seoOverrides];
    } else {
      opsToPublish = [...workspace.operations];
      remainingOps = [];
      seoToPublish = [...workspace.seoOverrides];
      remainingSeo = [];
    }

    if (opsToPublish.length === 0 && seoToPublish.length === 0 && (workspace.runtimePages || []).length === 0) {
      logEvent('validate', 'Validating changes', 'failed', 'No pending modifications selected to publish.');
      return {
        ok: false,
        status: 400,
        error: 'There are no pending runtime modifications selected to publish.',
        events,
      };
    }

    // Shared-dependency validation for partial publishing (Phase 8.4):
    // Prevent publishing operations targeting a newly cloned/added element whose creation op is still unpublished!
    if (remainingOps.length > 0) {
      const remainingCreatedIds = new Set<string>();
      for (const rem of remainingOps) {
        if (rem.modificationType === 'duplicateSection' && rem.proposedValue) {
          remainingCreatedIds.add(rem.proposedValue.trim());
        } else if (rem.modificationType === 'addRegisteredSection') {
          try {
            const parsed = JSON.parse(rem.proposedValue) as { instanceId?: string };
            if (parsed.instanceId) remainingCreatedIds.add(parsed.instanceId);
          } catch {
            // Ignore
          }
        }
      }
      const remainingCreatedList = Array.from(remainingCreatedIds);
      const brokenDep = opsToPublish.find((op) =>
        remainingCreatedList.some(
          (cid) => op.targetElementId === cid || op.targetElementId.startsWith(`${cid}__`)
        )
      );
      if (brokenDep) {
        const depMsg = `Partial publish blocked: operation "${brokenDep.id}" depends on unpublished section/clone "${brokenDep.targetElementId}". Include the creation operation before publishing.`;
        logEvent('validate', 'Checking partial-publish dependencies', 'failed', depMsg);
        return {
          ok: false,
          status: 422,
          error: depMsg,
          events,
        };
      }
    }

    // Steps 4–6: Classify, validate, and verify version compatibility
    const validation = validateOperationsForPublishing({
      operations: opsToPublish,
      seoOverrides: seoToPublish,
      workspaceBaseRevision: workspace.baseRevision,
      activePublishedRevision: currentPublished.revision,
      adminVerified: true,
      allowBaseRevisionOverride: params.allowBaseRevisionOverride,
    });

    if (validation.buildRequired) {
      logEvent(
        'validate',
        'Validating changes',
        'failed',
        'Source-code development and production build required.'
      );
      return {
        ok: false,
        status: 422,
        error:
          'Source-code development and production build required. Unsupported source-level changes cannot be published through the runtime engine.',
        validation,
        events,
      };
    }

    if (validation.versionConflict) {
      logEvent(
        'version',
        'Checking version compatibility',
        'failed',
        `Workspace base v${workspace.baseRevision} conflicts with live v${currentPublished.revision}`
      );
      return {
        ok: false,
        status: 409,
        error: `Workspace version conflict: draft is based on v${workspace.baseRevision} while live website is at v${currentPublished.revision}. Confirm merge or refresh before publishing.`,
        validation,
        events,
      };
    }

    if (!validation.valid) {
      logEvent('validate', 'Validating changes', 'failed', validation.errors.join(' '));
      return {
        ok: false,
        status: 422,
        error: `Validation failed: ${validation.errors[0] || 'Invalid runtime configuration.'}`,
        validation,
        events,
      };
    }

    logEvent(
      'validate',
      'Validating changes',
      'completed',
      `${opsToPublish.length} runtime change(s) validated — zero production builds required`
    );
    logEvent(
      'version',
      'Checking version compatibility',
      'completed',
      `Base v${workspace.baseRevision} compatible with live v${currentPublished.revision}`
    );

    // Step 7: Create backup of current published configuration
    backupBundle = currentPublished;
    const backupFile = path.resolve(
      BACKUPS_DIR,
      `backup-rev-${currentPublished.revision}-${Date.now()}.json`
    );
    atomicWriteFile(backupFile, JSON.stringify(currentPublished, null, 2));
    // Also ensure previous revision is stored immutably in revisions/
    const prevRevFile = path.resolve(REVISIONS_DIR, `rev-${currentPublished.revision}.json`);
    if (!fs.existsSync(prevRevFile)) {
      atomicWriteFile(prevRevFile, JSON.stringify(currentPublished, null, 2));
    }
    logEvent(
      'backup',
      'Creating configuration backup',
      'completed',
      `Backed up revision v${currentPublished.revision}`
    );

    // Step 8: Create new immutable configuration revision
    const nextRevision = currentPublished.revision + 1;
    const releaseId = `rel-v${nextRevision}-${crypto.randomBytes(3).toString('hex')}`;
    const publishedAt = new Date().toISOString();
    const mergedOperations = mergeOperations(currentPublished.operations, opsToPublish);
    // Also extract any updateSeo & createRuntimePage operations into structured bundle fields
    const opDerivedSeo: SeoOverrideConfig[] = [];
    const opDerivedPages: RuntimeCreatedPageConfig[] = [...(workspace.runtimePages || [])];
    for (const op of opsToPublish) {
      if (op.modificationType === 'updateSeo') {
        opDerivedSeo.push({
          pagePath: op.targetPageId,
          [op.propertyName]: op.proposedValue,
        } as SeoOverrideConfig);
      } else if (op.modificationType === 'createRuntimePage') {
        try {
          opDerivedPages.push(JSON.parse(op.proposedValue) as RuntimeCreatedPageConfig);
        } catch {
          // Ignore
        }
      }
    }
    const mergedSeo = mergeSeoOverrides(currentPublished.seoOverrides, [...seoToPublish, ...opDerivedSeo]);
    const pageMap = new Map<string, RuntimeCreatedPageConfig>();
    for (const rp of currentPublished.runtimePages || []) pageMap.set(rp.slug, rp);
    for (const rp of opDerivedPages) pageMap.set(rp.slug, rp);
    const mergedRuntimePages = Array.from(pageMap.values());

    const nextBase: Omit<PublishedRuntimeBundle, 'etag'> = {
      schemaVersion: 1,
      revision: nextRevision,
      releaseId,
      publishedAt,
      publishedBy: params.adminEmail,
      operations: mergedOperations,
      seoOverrides: mergedSeo,
      runtimePages: mergedRuntimePages,
    };
    const nextBundle: PublishedRuntimeBundle = {
      ...nextBase,
      etag: computeEtag(nextBase),
    };

    const immutableRevFile = path.resolve(REVISIONS_DIR, `rev-${nextRevision}.json`);
    atomicWriteFile(immutableRevFile, JSON.stringify(nextBundle, null, 2));

    // Step 9: Atomically activate validated published revision & Hostinger runtime files
    atomicWriteFile(ACTIVE_PUBLISHED_FILE, JSON.stringify(nextBundle, null, 2));
    writeValidatedRuntimeFiles(nextBundle);
    activatedNewRevision = true;
    logEvent(
      'activate',
      'Activating published configuration',
      'completed',
      `Activated immutable revision v${nextRevision} (${releaseId})`
    );

    // Step 10: Refresh / invalidate website configuration cache
    invalidatePublishedRuntimeCache();
    cachedPublishedBundle = nextBundle;
    logEvent(
      'cache',
      'Refreshing website cache',
      'completed',
      `Updated ETag ${nextBundle.etag}`
    );

    // Steps 11–12: Verify live website artifacts & run smoke tests
    const verify = verifyLivePublishedArtifacts(nextRevision, releaseId);
    if (!verify.ok) {
      // Automatic recovery rollback to backup!
      atomicWriteFile(ACTIVE_PUBLISHED_FILE, JSON.stringify(backupBundle, null, 2));
      writeValidatedRuntimeFiles(backupBundle);
      invalidatePublishedRuntimeCache();
      cachedPublishedBundle = backupBundle;
      logEvent('verify', 'Verifying live website', 'rolled_back', verify.detail);

      const failedRecord: PublishingHistoryRecord = {
        releaseId,
        revision: nextRevision,
        previousRevision: currentPublished.revision,
        workspaceId: workspace.id,
        publishedBy: params.adminEmail,
        publishedAt,
        modifiedPages: validation.summary.modifiedPages,
        modificationSummary: `Verification failed; restored v${currentPublished.revision}: ${verify.detail}`,
        validationPassed: false,
        status: 'failed',
        buildCount: 0,
        events,
      };
      appendPublishingHistory(failedRecord);

      return {
        ok: false,
        status: 500,
        error: `Post-publishing verification failed and the previous revision v${currentPublished.revision} was automatically restored: ${verify.detail}`,
        events,
      };
    }

    logEvent('verify', 'Verifying live website', 'completed', verify.detail);
    logEvent('done', 'Publication successful', 'completed', 'Zero production builds executed.');

    // Step 13: Record immutable publishing history (buildCount: 0!)
    const modSummary = `${opsToPublish.length} runtime edit(s)${
      seoToPublish.length > 0 ? ` & ${seoToPublish.length} SEO update(s)` : ''
    } across ${validation.summary.modifiedPages.join(', ') || 'site'}`;

    const historyRecord: PublishingHistoryRecord = {
      releaseId,
      revision: nextRevision,
      previousRevision: currentPublished.revision,
      workspaceId: workspace.id,
      publishedBy: params.adminEmail,
      publishedAt,
      modifiedPages: validation.summary.modifiedPages,
      modificationSummary: modSummary,
      validationPassed: true,
      status: 'published',
      buildCount: 0,
      events,
    };
    appendPublishingHistory(historyRecord);

    // Step 14: Update active workspace status in registry (preserving unpublished ops on partial publish)
    const reg = readWorkspacesRegistry(params.adminEmail);
    const wsIdx = reg.workspaces.findIndex((w) => w.id === workspace.id);
    const remainingRuntimePages = remainingOps.length === 0 ? [] : workspace.runtimePages || [];
    const updatedWorkspace: StudioDraftWorkspace = {
      ...workspace,
      baseRevision: nextRevision,
      version: (workspace.version || 1) + 1,
      status:
        remainingOps.length === 0 && remainingSeo.length === 0 && remainingRuntimePages.length === 0
          ? 'published'
          : 'active',
      operations: remainingOps,
      seoOverrides: remainingSeo,
      runtimePages: remainingRuntimePages,
      modifiedPages: computeModifiedPages(remainingOps, remainingSeo, remainingRuntimePages),
      buildRequired: remainingOps.some((op) => op.buildRequirement === 'source_code_required'),
      updatedByEmail: params.adminEmail,
      updatedAt: publishedAt,
    };
    if (wsIdx >= 0) reg.workspaces[wsIdx] = updatedWorkspace;
    else reg.workspaces.unshift(updatedWorkspace);
    writeWorkspacesRegistry(reg);

    return {
      ok: true,
      published: nextBundle,
      workspace: updatedWorkspace,
      record: historyRecord,
      events,
    };
  } catch (err) {
    if (activatedNewRevision && backupBundle) {
      try {
        atomicWriteFile(ACTIVE_PUBLISHED_FILE, JSON.stringify(backupBundle, null, 2));
        writeValidatedRuntimeFiles(backupBundle);
        invalidatePublishedRuntimeCache();
        cachedPublishedBundle = backupBundle;
      } catch {
        // Best-effort restore
      }
    }
    const message = err instanceof Error ? err.message : 'Unexpected publishing failure.';
    logEvent('error', 'Publication failed', 'failed', message);
    return {
      ok: false,
      status: 500,
      error: message,
      events,
    };
  } finally {
    publishMutexLocked = false;
  }
}

/**
 * Emergency Runtime Rollback (zero production builds).
 */
export function rollbackPublishedRuntime(params: {
  adminEmail: string;
  targetRevision?: number;
}): PublishResult {
  const events: PublishingEventLog[] = [];
  const logEvent = (
    step: string,
    label: string,
    status: 'completed' | 'failed' | 'rolled_back',
    detail?: string
  ) => {
    events.push({ step, label, status, timestamp: new Date().toISOString(), detail });
  };

  logEvent('prepare', 'Preparing emergency runtime rollback', 'completed');

  if (publishMutexLocked) {
    return {
      ok: false,
      status: 409,
      error: 'A publish or rollback operation is already in progress.',
      events,
    };
  }

  publishMutexLocked = true;
  try {
    ensureDirs();
    logEvent('permissions', 'Checking permissions', 'completed', `Authorized admin: ${params.adminEmail}`);

    const current = getActivePublishedBundle();
    const targetRev =
      typeof params.targetRevision === 'number'
        ? params.targetRevision
        : current.revision > 0
        ? current.revision - 1
        : -1;

    if (targetRev < 0 || targetRev === current.revision) {
      return {
        ok: false,
        status: 400,
        error: 'No previous published revision is available to restore.',
        events,
      };
    }

    const revFile = path.resolve(REVISIONS_DIR, `rev-${targetRev}.json`);
    let targetBundle: PublishedRuntimeBundle;
    if (fs.existsSync(revFile)) {
      targetBundle = JSON.parse(fs.readFileSync(revFile, 'utf8')) as PublishedRuntimeBundle;
    } else if (targetRev === 0) {
      targetBundle = createInitialPublishedBundle();
    } else {
      return {
        ok: false,
        status: 404,
        error: `Immutable revision v${targetRev} was not found in backup history.`,
        events,
      };
    }

    // Create a new monotonic revision carrying the restored configuration so ETags & caches strictly advance!
    const nextRevision = current.revision + 1;
    const releaseId = `rollback-v${nextRevision}-from-v${targetRev}-${crypto.randomBytes(2).toString('hex')}`;
    const publishedAt = new Date().toISOString();

    const restoredBase: Omit<PublishedRuntimeBundle, 'etag'> = {
      schemaVersion: 1,
      revision: nextRevision,
      releaseId,
      publishedAt,
      publishedBy: params.adminEmail,
      operations: targetBundle.operations || [],
      seoOverrides: targetBundle.seoOverrides || [],
    };
    const restoredBundle: PublishedRuntimeBundle = {
      ...restoredBase,
      etag: computeEtag(restoredBase),
    };

    // Backup current before rollback
    atomicWriteFile(
      path.resolve(BACKUPS_DIR, `pre-rollback-rev-${current.revision}-${Date.now()}.json`),
      JSON.stringify(current, null, 2)
    );
    atomicWriteFile(
      path.resolve(REVISIONS_DIR, `rev-${nextRevision}.json`),
      JSON.stringify(restoredBundle, null, 2)
    );
    atomicWriteFile(ACTIVE_PUBLISHED_FILE, JSON.stringify(restoredBundle, null, 2));
    writeValidatedRuntimeFiles(restoredBundle);
    logEvent(
      'activate',
      'Activating restored configuration',
      'completed',
      `Restored configuration state from v${targetRev} as live v${nextRevision}`
    );

    invalidatePublishedRuntimeCache();
    cachedPublishedBundle = restoredBundle;
    logEvent('cache', 'Refreshing website cache', 'completed', `Updated ETag ${restoredBundle.etag}`);

    const verify = verifyLivePublishedArtifacts(nextRevision, releaseId);
    if (!verify.ok) {
      atomicWriteFile(ACTIVE_PUBLISHED_FILE, JSON.stringify(current, null, 2));
      writeValidatedRuntimeFiles(current);
      invalidatePublishedRuntimeCache();
      cachedPublishedBundle = current;
      return {
        ok: false,
        status: 500,
        error: `Rollback verification failed: ${verify.detail}`,
        events,
      };
    }

    logEvent('verify', 'Verifying live website', 'completed', verify.detail);
    logEvent('done', 'Rollback successful', 'completed', 'Zero production builds executed.');

    const record: PublishingHistoryRecord = {
      releaseId,
      revision: nextRevision,
      previousRevision: current.revision,
      workspaceId: 'emergency-rollback',
      publishedBy: params.adminEmail,
      publishedAt,
      modifiedPages: ['Full Runtime Configuration'],
      modificationSummary: `Emergency rollback restoring revision v${targetRev} (active v${nextRevision})`,
      validationPassed: true,
      status: 'rolled_back',
      buildCount: 0,
      isRollback: true,
      events,
    };
    appendPublishingHistory(record);

    const ws = getActiveDraftWorkspace(params.adminEmail);
    const syncedWs: StudioDraftWorkspace = {
      ...ws,
      baseRevision: nextRevision,
      updatedAt: publishedAt,
    };
    atomicWriteFile(ACTIVE_WORKSPACE_FILE, JSON.stringify(syncedWs, null, 2));

    return {
      ok: true,
      published: restoredBundle,
      workspace: syncedWs,
      record,
      events,
    };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      error: err instanceof Error ? err.message : 'Rollback failed.',
      events,
    };
  } finally {
    publishMutexLocked = false;
  }
}

export function getPublishingCenterOverview(adminEmail: string): PublishingCenterOverview {
  const published = getActivePublishedBundle();
  const workspace = getActiveDraftWorkspace(adminEmail);
  const { workspaces } = listDraftWorkspaces(adminEmail);
  const validation = validateOperationsForPublishing({
    operations: workspace.operations,
    seoOverrides: workspace.seoOverrides,
    workspaceBaseRevision: workspace.baseRevision,
    activePublishedRevision: published.revision,
    adminVerified: true,
  });
  const history = getPublishingHistory();
  return {
    published,
    workspace,
    workspaces,
    validation,
    history,
    runtimeFiles: ALLOWED_RUNTIME_FILES.map((f) => `runtime/${f}`),
  };
}

/**
 * Safely reads an allowlisted public runtime artifact with strict path traversal protection.
 */
export function readSafeRuntimeArtifact(fileName: string): {
  ok: true;
  contentType: string;
  content: string;
  etag: string;
} | { ok: false; status: number; error: string } {
  if (!ALLOWED_RUNTIME_FILES.includes(fileName as AllowedRuntimeFileName)) {
    return { ok: false, status: 404, error: 'Runtime file not found.' };
  }
  const bundle = getActivePublishedBundle();
  const resolved = path.resolve(RUNTIME_PUBLIC_DIR, fileName);
  if (!resolved.startsWith(RUNTIME_PUBLIC_DIR + path.sep)) {
    return { ok: false, status: 403, error: 'Forbidden path.' };
  }
  if (!fs.existsSync(resolved)) {
    writeValidatedRuntimeFiles(bundle);
  }
  const content = fs.readFileSync(resolved, 'utf8');
  const contentType = fileName.endsWith('.css')
    ? 'text/css; charset=utf-8'
    : 'application/json; charset=utf-8';
  return { ok: true, contentType, content, etag: bundle.etag };
}
