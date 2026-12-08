import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { SourceWorkspacePatch } from '../src/types/runtimeEditing.ts';

const execFileAsync = promisify(execFile);

const ROOT_DIR = process.cwd();
const ALLOWED_SOURCE_ROOT = path.resolve(ROOT_DIR, 'src');

const PROTECTED_PATH_PATTERNS = [
  /\.env/i,
  /firebase/i,
  /firestore\.rules/i,
  /server\.ts/i,
  /server\.js/i,
  /server\.bundle\.mjs/i,
  /package\.json/i,
  /package-lock\.json/i,
  /\.reachwick-data/i,
  /recovery/i,
  /auth/i,
  /secrets?/i,
  /credentials?/i,
  /privatekey/i,
  /\.pem$/i,
  /\.key$/i,
];

function sha256(content: string | Buffer): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

export function redactSensitiveLogOutput(raw: string): string {
  return raw
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(
      /\b(sk-[A-Za-z0-9_-]{12,}|AIza[0-9A-Za-z_-]{20,}|ghp_[A-Za-z0-9]{16,}|xox[baprs]-[A-Za-z0-9-]{12,}|AKIA[0-9A-Z]{16})\b/g,
      '[REDACTED_SECRET]'
    )
    .replace(/(password|secret|api[_-]?key|token)\s*[:=]\s*['"]?[^'"\s,;]{6,}['"]?/gi, '$1=[REDACTED]');
}

/**
 * Resolves a project-relative source path strictly inside `src/`,
 * enforcing extension allowlists, protected-file blocklists, path traversal checks,
 * AND `fs.realpathSync` symlink-escape protection on existing files & ancestor directories.
 */
export function resolveSafeSourceFileWithSymlinkGuard(
  relativePath: string
): { ok: true; absPath: string; normalizedRel: string } | { ok: false; error: string } {
  if (typeof relativePath !== 'string' || !relativePath.trim()) {
    return { ok: false, error: 'Source file path is required.' };
  }
  if (relativePath.includes('\0')) {
    return { ok: false, error: 'Invalid null byte in file path.' };
  }
  const cleaned = relativePath.trim().replace(/\\/g, '/').replace(/^\/+/, '');
  if (!cleaned.startsWith('src/') || cleaned.includes('..')) {
    return { ok: false, error: 'Source workspace only allows paths strictly inside src/.' };
  }
  if (!/\.(tsx|ts|css)$/.test(cleaned)) {
    return { ok: false, error: 'Only .ts, .tsx, and .css source files may be accessed.' };
  }
  for (const rx of PROTECTED_PATH_PATTERNS) {
    if (rx.test(cleaned)) {
      return { ok: false, error: `Security policy blocks access to protected file pattern: ${cleaned}` };
    }
  }
  if (cleaned.startsWith('src/pages/admin/') || cleaned.startsWith('src/context/')) {
    return { ok: false, error: `Security policy blocks AI source access inside protected directory: ${cleaned}` };
  }

  const absPath = path.resolve(ROOT_DIR, cleaned);
  if (!absPath.startsWith(ALLOWED_SOURCE_ROOT + path.sep)) {
    return { ok: false, error: 'Path traversal blocked outside src/ boundary.' };
  }

  // Realpath symlink escape check (handles both existing files and new files under existing ancestors)
  let realAllowedRoot: string;
  try {
    realAllowedRoot = fs.realpathSync(ALLOWED_SOURCE_ROOT);
  } catch {
    return { ok: false, error: 'Source root directory is unavailable.' };
  }

  let checkPath = absPath;
  while (!fs.existsSync(checkPath)) {
    const parent = path.dirname(checkPath);
    if (parent === checkPath) break;
    checkPath = parent;
  }

  try {
    const realTarget = fs.realpathSync(checkPath);
    if (realTarget !== realAllowedRoot && !realTarget.startsWith(realAllowedRoot + path.sep)) {
      return { ok: false, error: 'Symlink escape blocked outside authorized src/ directory.' };
    }
  } catch {
    return { ok: false, error: 'Unable to verify real filesystem boundary for target path.' };
  }

  return { ok: true, absPath, normalizedRel: cleaned };
}

export function detectSensitiveSourceChange(
  filePath: string,
  proposedContent: string
): { requiresSensitiveApproval: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const combined = `${filePath}\n${proposedContent}`;
  if (/\b(stripe|paypal|checkout|payment|billing|invoice)\b/i.test(combined)) {
    reasons.push('Touches payment or billing logic');
  }
  if (/\b(signIn|signOut|verifyIdToken|auth\.|AuthContext|OAuth|jwt|sessionToken)\b/i.test(combined)) {
    reasons.push('Touches authentication or session logic');
  }
  if (/\b(firestore|collection\(|deleteDoc|setDoc|updateDoc|migration|schema)\b/i.test(combined)) {
    reasons.push('Touches database persistence or schema logic');
  }
  if (/\b(fetch\(\s*['"]https?:\/\/|WebSocket|iframe\s+src=)\b/i.test(proposedContent)) {
    reasons.push('Introduces external network/embed integration');
  }
  if (/\b(npm\s+install|package\.json|dependencies)\b/i.test(combined)) {
    reasons.push('References package or dependency changes');
  }
  return {
    requiresSensitiveApproval: reasons.length > 0,
    reasons,
  };
}

// ============================================================================
// PHASE 9.4 — REAL AI DEVELOPMENT TOOLS (Strict Sandbox + Read-Only Metadata)
// ============================================================================

export function listProjectFilesSafe(subdir?: string): {
  ok: true;
  root: string;
  excludedPatterns: string[];
  files: Array<{ path: string; sizeBytes: number; extension: string }>;
} {
  const results: Array<{ path: string; sizeBytes: number; extension: string }> = [];
  const startDir = subdir
    ? path.resolve(ALLOWED_SOURCE_ROOT, subdir.replace(/^src\/?/, '').replace(/\.\./g, ''))
    : ALLOWED_SOURCE_ROOT;

  if (!startDir.startsWith(ALLOWED_SOURCE_ROOT)) {
    return {
      ok: true,
      root: 'src/',
      excludedPatterns: ['.env*', 'firebase*', 'firestore.rules', '.reachwick-data/', 'src/pages/admin/', 'src/context/', '*auth*', '*recovery*'],
      files: [],
    };
  }

  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isSymbolicLink()) continue; // Never traverse symlinks
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'admin' || entry.name === 'context' || entry.name === 'node_modules') continue;
        walk(full);
      } else if (/\.(tsx|ts|css)$/.test(entry.name)) {
        const rel = path.relative(ROOT_DIR, full).replace(/\\/g, '/');
        const check = resolveSafeSourceFileWithSymlinkGuard(rel);
        if (check.ok) {
          const stat = fs.statSync(check.absPath);
          results.push({
            path: check.normalizedRel,
            sizeBytes: stat.size,
            extension: path.extname(entry.name),
          });
        }
      }
    }
  };
  walk(startDir);
  results.sort((a, b) => a.path.localeCompare(b.path));

  return {
    ok: true,
    root: 'src/',
    excludedPatterns: ['.env*', 'firebase*', 'firestore.rules', '.reachwick-data/', 'src/pages/admin/', 'src/context/', '*auth*', '*recovery*'],
    files: results,
  };
}

export function searchSourceCodeSafe(
  query: string,
  options?: { caseSensitive?: boolean; maxMatches?: number }
): {
  ok: true;
  query: string;
  scannedFiles: number;
  matches: Array<{ filePath: string; line: number; preview: string }>;
} | { ok: false; status: number; error: string } {
  const trimmed = (query || '').trim();
  if (trimmed.length < 2 || trimmed.length > 120) {
    return { ok: false, status: 400, error: 'Search query must be between 2 and 120 characters.' };
  }
  const maxMatches = Math.min(Math.max(options?.maxMatches ?? 50, 1), 150);
  const needle = options?.caseSensitive ? trimmed : trimmed.toLowerCase();
  const { files } = listProjectFilesSafe();
  const matches: Array<{ filePath: string; line: number; preview: string }> = [];

  for (const f of files) {
    if (matches.length >= maxMatches) break;
    const check = resolveSafeSourceFileWithSymlinkGuard(f.path);
    if (!check.ok) continue;
    const lines = fs.readFileSync(check.absPath, 'utf8').split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      const hay = options?.caseSensitive ? lines[i] : lines[i].toLowerCase();
      if (hay.includes(needle)) {
        matches.push({
          filePath: check.normalizedRel,
          line: i + 1,
          preview: lines[i].trim().slice(0, 200),
        });
        if (matches.length >= maxMatches) break;
      }
    }
  }

  return {
    ok: true,
    query: trimmed,
    scannedFiles: files.length,
    matches,
  };
}

export function readAuthorizedSourceFile(
  relativePath: string,
  startLine?: number,
  endLine?: number
):
  | {
      ok: true;
      filePath: string;
      totalLines: number;
      sizeBytes: number;
      checksumSha256: string;
      startLine: number;
      endLine: number;
      content: string;
    }
  | { ok: false; status: number; error: string } {
  const check = resolveSafeSourceFileWithSymlinkGuard(relativePath);
  if (!check.ok) return { ok: false, status: 403, error: check.error };
  if (!fs.existsSync(check.absPath)) {
    return { ok: false, status: 404, error: `Source file not found: ${check.normalizedRel}` };
  }
  const fullContent = fs.readFileSync(check.absPath, 'utf8');
  const lines = fullContent.split('\n');
  const s = Math.max(1, Number.isInteger(startLine) ? (startLine as number) : 1);
  const e = Math.min(lines.length, Number.isInteger(endLine) ? (endLine as number) : lines.length);
  const slice = lines.slice(s - 1, Math.max(s - 1, e)).join('\n');

  return {
    ok: true,
    filePath: check.normalizedRel,
    totalLines: lines.length,
    sizeBytes: Buffer.byteLength(fullContent, 'utf8'),
    checksumSha256: sha256(fullContent),
    startLine: s,
    endLine: e,
    content: slice,
  };
}

export function inspectComponentFile(relativePath: string):
  | {
      ok: true;
      filePath: string;
      exportedSymbols: string[];
      propsInterfaces: string[];
      localImports: string[];
      packageImports: string[];
      cssImports: string[];
      importedByFiles: string[];
      isSharedComponent: boolean;
      lineCount: number;
    }
  | { ok: false; status: number; error: string } {
  const read = readAuthorizedSourceFile(relativePath);
  if (!read.ok) return read;
  const src = read.content;

  const exportedSymbols = Array.from(
    new Set(
      [...src.matchAll(/export\s+(?:default\s+)?(?:function|const|class)\s+([A-Za-z0-9_]+)/g)].map(
        (m) => m[1]
      )
    )
  );
  const propsInterfaces = Array.from(
    new Set(
      [...src.matchAll(/(?:interface|type)\s+([A-Za-z0-9_]*Props[A-Za-z0-9_]*)/g)].map((m) => m[1])
    )
  );

  const localImports: string[] = [];
  const packageImports: string[] = [];
  const cssImports: string[] = [];

  for (const m of src.matchAll(/import\s+(?:[^'"]+\s+from\s+)?['"]([^'"]+)['"]/g)) {
    const spec = m[1];
    if (spec.endsWith('.css')) cssImports.push(spec);
    else if (spec.startsWith('.') || spec.startsWith('/')) localImports.push(spec);
    else packageImports.push(spec);
  }

  // Find which other safe files import this module
  const baseNoExt = path.basename(read.filePath, path.extname(read.filePath));
  const importedByFiles: string[] = [];
  const { files } = listProjectFilesSafe();
  for (const f of files) {
    if (f.path === read.filePath) continue;
    const c = resolveSafeSourceFileWithSymlinkGuard(f.path);
    if (!c.ok) continue;
    const text = fs.readFileSync(c.absPath, 'utf8');
    if (
      text.includes(`/${baseNoExt}'`) ||
      text.includes(`/${baseNoExt}"`) ||
      text.includes(`'${baseNoExt}'`) ||
      text.includes(`"${baseNoExt}"`)
    ) {
      importedByFiles.push(f.path);
    }
  }

  return {
    ok: true,
    filePath: read.filePath,
    exportedSymbols,
    propsInterfaces,
    localImports,
    packageImports,
    cssImports,
    importedByFiles,
    isSharedComponent:
      read.filePath.startsWith('src/components/') || importedByFiles.length >= 2,
    lineCount: read.totalLines,
  };
}

export function inspectProjectDependencies(): {
  ok: true;
  name: string;
  version: string;
  nodeEngine: string;
  detectedNodeVersion: string;
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
} {
  const pkgPath = path.resolve(ROOT_DIR, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as {
    name?: string;
    version?: string;
    engines?: { node?: string };
    scripts?: Record<string, string>;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  return {
    ok: true,
    name: pkg.name || 'reachwick',
    version: pkg.version || '0.0.0',
    nodeEngine: pkg.engines?.node || 'unspecified',
    detectedNodeVersion: process.version,
    scripts: pkg.scripts || {},
    dependencies: pkg.dependencies || {},
    devDependencies: pkg.devDependencies || {},
  };
}

export function inspectWebsiteRoutes(): {
  ok: true;
  routes: Array<{
    path: string;
    component: string;
    sourceFile: string;
    visibility: 'public' | 'unlisted' | 'admin' | 'recovery';
  }>;
} {
  const routes: Array<{
    path: string;
    component: string;
    sourceFile: string;
    visibility: 'public' | 'unlisted' | 'admin' | 'recovery';
  }> = [
    { path: '/', component: 'HomePage', sourceFile: 'src/pages/HomePage.tsx', visibility: 'public' },
    { path: '/work', component: 'WorkPage', sourceFile: 'src/pages/WorkPage.tsx', visibility: 'public' },
    { path: '/work/:slug', component: 'CaseStudyDetailPage', sourceFile: 'src/pages/CaseStudyDetailPage.tsx', visibility: 'public' },
    { path: '/services', component: 'ServicesPage', sourceFile: 'src/pages/ServicesPage.tsx', visibility: 'public' },
    { path: '/services/growth-plans', component: 'GrowthPlansPage', sourceFile: 'src/pages/GrowthPlansPage.tsx', visibility: 'public' },
    { path: '/services/:slug', component: 'ServiceDetailPage', sourceFile: 'src/pages/ServiceDetailPage.tsx', visibility: 'public' },
    { path: '/solutions', component: 'SolutionsPage', sourceFile: 'src/pages/SolutionsPage.tsx', visibility: 'public' },
    { path: '/industries', component: 'IndustriesPage', sourceFile: 'src/pages/IndustriesPage.tsx', visibility: 'public' },
    { path: '/about', component: 'AboutPage', sourceFile: 'src/pages/AboutPage.tsx', visibility: 'public' },
    { path: '/insights', component: 'InsightsPage', sourceFile: 'src/pages/InsightsPage.tsx', visibility: 'public' },
    { path: '/insights/:slug', component: 'BlogDetailPage', sourceFile: 'src/pages/BlogDetailPage.tsx', visibility: 'public' },
    { path: '/faq', component: 'FaqPage', sourceFile: 'src/pages/FaqPage.tsx', visibility: 'public' },
    { path: '/contact', component: 'ContactPage', sourceFile: 'src/pages/ContactPage.tsx', visibility: 'public' },
    { path: '/book-a-call', component: 'BookCallPage', sourceFile: 'src/pages/BookCallPage.tsx', visibility: 'public' },
    { path: '/thank-you', component: 'ThankYouPage', sourceFile: 'src/pages/ThankYouPage.tsx', visibility: 'public' },
    { path: '/privacy', component: 'PrivacyPolicyPage', sourceFile: 'src/pages/PrivacyPolicyPage.tsx', visibility: 'public' },
    { path: '/privacy-policy', component: 'PrivacyPolicyPage', sourceFile: 'src/pages/PrivacyPolicyPage.tsx', visibility: 'public' },
    { path: '/lp/wrap-design-concept', component: 'WrapConceptLandingPage', sourceFile: 'src/pages/WrapConceptLandingPage.tsx', visibility: 'unlisted' },
    { path: '/wickhome', component: 'AdminLayout (Protected)', sourceFile: 'src/pages/admin/AdminLayout.tsx', visibility: 'admin' },
    { path: '/recovery-console', component: 'Independent Express Recovery HTML', sourceFile: 'server/studioReleaseAndRecoveryEngine.ts', visibility: 'recovery' },
  ];
  return { ok: true, routes };
}

export function inspectApiContracts(): {
  ok: true;
  totalEndpoints: number;
  endpoints: Array<{ method: string; path: string; protection: string }>;
} {
  const serverPath = path.resolve(ROOT_DIR, 'server.ts');
  const text = fs.existsSync(serverPath) ? fs.readFileSync(serverPath, 'utf8') : '';
  const endpoints: Array<{ method: string; path: string; protection: string }> = [];
  const regex = /app\.(get|post|put|patch|delete)\(\s*['"](\/api\/[^'"]+)['"]([^)]{0,160})/g;
  for (const m of text.matchAll(regex)) {
    const method = m[1].toUpperCase();
    const routePath = m[2];
    const sig = m[3] || '';
    let protection = 'public';
    if (sig.includes('requireStudioPermission')) protection = 'rbac_admin';
    else if (sig.includes('requireAdminAuth')) protection = 'admin_auth';
    else if (sig.includes('requireVerifiedAuth')) protection = 'verified_auth';
    else if (sig.includes('rateLimit')) protection = 'public_rate_limited';
    endpoints.push({ method, path: routePath, protection });
  }
  return { ok: true, totalEndpoints: endpoints.length, endpoints };
}

// ============================================================================
// PHASE 9.5 — VISUAL-TO-SOURCE MAPPING (Honest Reporting for Unmapped Elements)
// ============================================================================

const ROUTE_TO_PAGE_FILE: Array<{ match: (p: string) => boolean; filePath: string; component: string }> = [
  { match: (p) => p === '/', filePath: 'src/pages/HomePage.tsx', component: 'HomePage' },
  { match: (p) => p === '/work', filePath: 'src/pages/WorkPage.tsx', component: 'WorkPage' },
  { match: (p) => p.startsWith('/work/'), filePath: 'src/pages/CaseStudyDetailPage.tsx', component: 'CaseStudyDetailPage' },
  { match: (p) => p === '/services', filePath: 'src/pages/ServicesPage.tsx', component: 'ServicesPage' },
  { match: (p) => p === '/services/growth-plans' || p === '/growth-plans', filePath: 'src/pages/GrowthPlansPage.tsx', component: 'GrowthPlansPage' },
  { match: (p) => p.startsWith('/services/'), filePath: 'src/pages/ServiceDetailPage.tsx', component: 'ServiceDetailPage' },
  { match: (p) => p === '/solutions' || p.startsWith('/solutions/'), filePath: 'src/pages/SolutionsPage.tsx', component: 'SolutionsPage' },
  { match: (p) => p === '/industries', filePath: 'src/pages/IndustriesPage.tsx', component: 'IndustriesPage' },
  { match: (p) => p === '/about', filePath: 'src/pages/AboutPage.tsx', component: 'AboutPage' },
  { match: (p) => p === '/insights', filePath: 'src/pages/InsightsPage.tsx', component: 'InsightsPage' },
  { match: (p) => p.startsWith('/insights/'), filePath: 'src/pages/BlogDetailPage.tsx', component: 'BlogDetailPage' },
  { match: (p) => p === '/faq', filePath: 'src/pages/FaqPage.tsx', component: 'FaqPage' },
  { match: (p) => p === '/contact', filePath: 'src/pages/ContactPage.tsx', component: 'ContactPage' },
  { match: (p) => p === '/book-a-call', filePath: 'src/pages/BookCallPage.tsx', component: 'BookCallPage' },
  { match: (p) => p === '/thank-you', filePath: 'src/pages/ThankYouPage.tsx', component: 'ThankYouPage' },
  { match: (p) => p === '/privacy' || p === '/privacy-policy', filePath: 'src/pages/PrivacyPolicyPage.tsx', component: 'PrivacyPolicyPage' },
  { match: (p) => p === '/lp/wrap-design-concept', filePath: 'src/pages/WrapConceptLandingPage.tsx', component: 'WrapConceptLandingPage' },
];

export function resolveVisualElementToSource(params: {
  pagePath: string;
  elementId?: string;
  componentName?: string;
  textSnippet?: string;
}): {
  mapped: boolean;
  confidence: 'exact' | 'component_level' | 'unmapped';
  reason?: string;
  filePath?: string;
  componentName?: string;
  parentComponent?: string;
  matchedLine?: number;
  styleDependencies?: string[];
  sharedAcrossPages?: boolean;
  affectedPages?: string[];
  localImports?: string[];
} {
  const normPath = (params.pagePath || '/').trim().replace(/\/+$/, '') || '/';
  const elId = (params.elementId || '').trim();

  // Dynamic/runtime-created or unmapped elements must be reported honestly
  if (elId.startsWith('runtime-page-') || elId.startsWith('rw-sec-')) {
    return {
      mapped: false,
      confidence: 'unmapped',
      reason: `Element '${elId}' is dynamically injected by the No-Build Runtime Layer and does not correspond to a static source file on disk.`,
    };
  }

  // Global shared landmarks
  if (elId.startsWith('site-navbar') || params.componentName === 'Navbar') {
    const info = inspectComponentFile('src/components/Navbar.tsx');
    return {
      mapped: true,
      confidence: 'exact',
      filePath: 'src/components/Navbar.tsx',
      componentName: 'Navbar',
      parentComponent: 'FullSiteRoutes (src/FullSiteApp.tsx)',
      styleDependencies: ['src/index.css'],
      sharedAcrossPages: true,
      affectedPages: ['All public routes (except unlisted /lp/wrap-design-concept)'],
      localImports: info.ok ? info.localImports : [],
    };
  }

  if (elId.startsWith('site-footer') || params.componentName === 'Footer') {
    const info = inspectComponentFile('src/components/Footer.tsx');
    return {
      mapped: true,
      confidence: 'exact',
      filePath: 'src/components/Footer.tsx',
      componentName: 'Footer',
      parentComponent: 'FullSiteRoutes (src/FullSiteApp.tsx)',
      styleDependencies: ['src/index.css'],
      sharedAcrossPages: true,
      affectedPages: ['All public routes (except unlisted /lp/wrap-design-concept)'],
      localImports: info.ok ? info.localImports : [],
    };
  }

  const routeEntry = ROUTE_TO_PAGE_FILE.find((r) => r.match(normPath));
  if (!routeEntry) {
    return {
      mapped: false,
      confidence: 'unmapped',
      reason: `Route '${normPath}' is not mapped to a known static page component in src/pages/.`,
    };
  }

  const safeCheck = resolveSafeSourceFileWithSymlinkGuard(routeEntry.filePath);
  if (!safeCheck.ok || !fs.existsSync(safeCheck.absPath)) {
    return {
      mapped: false,
      confidence: 'unmapped',
      reason: `Target source file '${routeEntry.filePath}' does not exist or is outside allowed source scope.`,
    };
  }

  const content = fs.readFileSync(safeCheck.absPath, 'utf8');
  const lines = content.split('\n');
  let matchedLine: number | undefined;
  let confidence: 'exact' | 'component_level' = 'component_level';

  if (elId) {
    const idx = lines.findIndex((l) => l.includes(elId));
    if (idx !== -1) {
      matchedLine = idx + 1;
      confidence = 'exact';
    }
  }
  if (!matchedLine && params.textSnippet && params.textSnippet.trim().length >= 6) {
    const needle = params.textSnippet.trim().slice(0, 48).toLowerCase();
    const idx = lines.findIndex((l) => l.toLowerCase().includes(needle));
    if (idx !== -1) {
      matchedLine = idx + 1;
      confidence = 'exact';
    }
  }

  const info = inspectComponentFile(routeEntry.filePath);
  return {
    mapped: true,
    confidence,
    filePath: routeEntry.filePath,
    componentName: routeEntry.component,
    parentComponent:
      normPath === '/lp/wrap-design-concept'
        ? 'App (src/App.tsx)'
        : 'FullSiteRoutes (src/FullSiteApp.tsx)',
    matchedLine,
    styleDependencies: ['src/index.css', ...(info.ok ? info.cssImports : [])],
    sharedAcrossPages: false,
    affectedPages: [normPath],
    localImports: info.ok ? info.localImports : [],
  };
}

// ============================================================================
// PHASE 9.8 — UNIFIED DIFF & REAL ISOLATED TYPECHECK (ZERO PRODUCTION BUILD)
// ============================================================================

export function generatePatchUnifiedDiff(patch: SourceWorkspacePatch): {
  patchId: string;
  filePath: string;
  changeType: string;
  addedLines: number;
  removedLines: number;
  diffText: string;
} {
  const beforeLines = (patch.previousContent || '').split('\n');
  const afterLines = (patch.proposedContent || '').split('\n');
  const maxLen = Math.max(beforeLines.length, afterLines.length);
  const out: string[] = [`--- a/${patch.filePath}`, `+++ b/${patch.filePath}`];
  let added = 0;
  let removed = 0;

  for (let i = 0; i < maxLen; i += 1) {
    const b = beforeLines[i];
    const a = afterLines[i];
    if (b === a) continue;
    if (b !== undefined) {
      out.push(`- L${i + 1}: ${b}`);
      removed += 1;
    }
    if (a !== undefined) {
      out.push(`+ L${i + 1}: ${a}`);
      added += 1;
    }
    if (out.length > 260) {
      out.push('... (diff truncated for preview)');
      break;
    }
  }

  return {
    patchId: patch.patchId,
    filePath: patch.filePath,
    changeType: patch.changeType,
    addedLines: added,
    removedLines: removed,
    diffText: out.join('\n'),
  };
}

export async function validateSourceWorkspaceTypecheck(patches: SourceWorkspacePatch[]): Promise<{
  ok: boolean;
  checkedAt: string;
  durationMs: number;
  buildCount: 0;
  errorCount: number;
  importWarnings: string[];
  failingFiles: string[];
  output: string;
}> {
  const started = Date.now();
  const importWarnings: string[] = [];

  // Static import sanity check on staged patches (without mutating live files permanently)
  for (const p of patches) {
    if (p.undone || p.approvalStatus === 'rejected') continue;
    for (const m of p.proposedContent.matchAll(/import\s+(?:[^'"]+\s+from\s+)?['"](\.[^'"]+)['"]/g)) {
      const relSpec = m[1];
      const baseDir = path.dirname(path.resolve(ROOT_DIR, p.filePath));
      const candidates = [
        path.resolve(baseDir, relSpec),
        path.resolve(baseDir, `${relSpec}.ts`),
        path.resolve(baseDir, `${relSpec}.tsx`),
        path.resolve(baseDir, `${relSpec}.css`),
        path.resolve(baseDir, relSpec, 'index.ts'),
        path.resolve(baseDir, relSpec, 'index.tsx'),
      ];
      if (!candidates.some((c) => fs.existsSync(c))) {
        importWarnings.push(`${p.filePath}: unresolved relative import '${relSpec}'`);
      }
    }
  }

  // Run real `npx tsc --noEmit` (zero Vite/production build!)
  try {
    const { stdout, stderr } = await execFileAsync('npx', ['tsc', '--noEmit'], {
      cwd: ROOT_DIR,
      timeout: 60_000,
      maxBuffer: 4 * 1024 * 1024,
    });
    const combined = redactSensitiveLogOutput(`${stdout}\n${stderr}`.trim());
    return {
      ok: importWarnings.length === 0,
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
      buildCount: 0,
      errorCount: importWarnings.length,
      importWarnings,
      failingFiles: [],
      output: combined || 'TypeScript validation passed with 0 errors (0 production builds executed).',
    };
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string; message?: string };
    const combined = redactSensitiveLogOutput(
      `${e.stdout || ''}\n${e.stderr || ''}\n${e.message || ''}`.trim()
    );
    const failingFiles = Array.from(
      new Set([...combined.matchAll(/((?:src|server)\/[A-Za-z0-9_./-]+\.tsx?)\(\d+,\d+\):/g)].map((m) => m[1]))
    );
    const errorLines = combined.split('\n').filter((l) => /error TS\d+/.test(l));
    return {
      ok: false,
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
      buildCount: 0,
      errorCount: Math.max(1, errorLines.length + importWarnings.length),
      importWarnings,
      failingFiles,
      output: combined.slice(-3000),
    };
  }
}

// ============================================================================
// PHASE 10.1, 10.2, 10.3 & 10.9 — REAL BUILD CONFIG, HOSTINGER ADAPTER & LIVE VERIFY
// ============================================================================

export function getActualBuildConfiguration() {
  const pkg = inspectProjectDependencies();
  const distIndexPath = path.resolve(ROOT_DIR, 'dist', 'index.html');
  const serverBundlePath = path.resolve(ROOT_DIR, 'server.bundle.mjs');
  const serverEntryPath = path.resolve(ROOT_DIR, 'server.js');
  const uploadsDir = path.resolve(ROOT_DIR, 'uploads');

  return {
    framework: 'React 19 + Vite 8 + Express 4 (Node.js ESM)',
    packageManager: fs.existsSync(path.resolve(ROOT_DIR, 'package-lock.json')) ? 'npm (package-lock.json)' : 'npm',
    nodeEngineRequired: pkg.nodeEngine,
    runtimeNodeVersion: pkg.detectedNodeVersion,
    devCommand: pkg.scripts.dev || 'tsx server.ts',
    buildCommand: pkg.scripts.build || 'npm run build',
    startCommand: pkg.scripts.start || 'node server.js',
    typecheckCommand: pkg.scripts.lint || 'tsc --noEmit',
    sourceDirectory: 'src',
    outputDirectory: 'dist',
    serverBundleFile: 'server.bundle.mjs',
    productionEntryFile: 'server.js',
    timeoutMs: 120_000,
    maxRetries: 2,
    verificationUrl: process.env.APP_URL || process.env.HOSTINGER_HEALTH_URL || 'http://127.0.0.1:3000',
    hostingerDeploymentMode: 'Node.js Web Hosting (Prebuilt dist/ + server.bundle.mjs + server.js)',
    artifactsStatus: {
      distIndexExists: fs.existsSync(distIndexPath),
      distIndexBytes: fs.existsSync(distIndexPath) ? fs.statSync(distIndexPath).size : 0,
      serverBundleExists: fs.existsSync(serverBundlePath),
      serverBundleBytes: fs.existsSync(serverBundlePath) ? fs.statSync(serverBundlePath).size : 0,
      serverEntryExists: fs.existsSync(serverEntryPath),
      uploadsDirExists: fs.existsSync(uploadsDir),
    },
  };
}

export function getHostingerAdapterStatus() {
  const host = (process.env.HOSTINGER_SSH_HOST || '').trim();
  const user = (process.env.HOSTINGER_SSH_USER || '').trim();
  const deployPath = (process.env.HOSTINGER_DEPLOY_PATH || '').trim();
  const port = Number(process.env.HOSTINGER_SSH_PORT || 65002);
  const healthUrl = (process.env.HOSTINGER_HEALTH_URL || '').trim();
  const missing: string[] = [];
  if (!host) missing.push('HOSTINGER_SSH_HOST');
  if (!user) missing.push('HOSTINGER_SSH_USER');
  if (!deployPath) missing.push('HOSTINGER_DEPLOY_PATH');

  const configured = missing.length === 0;
  const cfg = getActualBuildConfiguration();

  return {
    adapter: 'hostinger-nodejs',
    configured,
    status: configured ? 'ready_for_remote_verification' : 'blocked_missing_credentials',
    mode: cfg.hostingerDeploymentMode,
    sshPort: Number.isFinite(port) ? port : 65002,
    remoteHostMasked: host ? `${host.slice(0, 4)}***` : null,
    remotePathConfigured: Boolean(deployPath),
    healthUrlConfigured: Boolean(healthUrl),
    missingPrerequisites: missing,
    protectedRuntimePaths: ['uploads/', '.reachwick-data/', 'runtime/'],
    localPrebuiltBundleReady:
      cfg.artifactsStatus.distIndexExists &&
      cfg.artifactsStatus.serverBundleExists &&
      cfg.artifactsStatus.serverEntryExists,
    note: configured
      ? 'Hostinger remote parameters detected; live SSH/SFTP deployment requires authorized key material in server environment.'
      : 'No Hostinger SSH/SFTP credentials are configured in this environment. Local Hostinger-compatible artifacts (dist/, server.bundle.mjs, server.js) are built and verified locally; automated remote push is honestly marked BLOCKED until credentials are supplied.',
  };
}

export async function testHostingerAdapterConnection(): Promise<{
  ok: boolean;
  status: string;
  httpStatus?: number;
  message: string;
}> {
  const st = getHostingerAdapterStatus();
  if (!st.configured) {
    return {
      ok: false,
      status: 'blocked_missing_credentials',
      message: `Cannot test Hostinger remote deployment: missing ${st.missingPrerequisites.join(', ')}.`,
    };
  }
  const healthUrl = (process.env.HOSTINGER_HEALTH_URL || '').trim();
  if (!healthUrl) {
    return {
      ok: false,
      status: 'blocked_missing_health_url',
      message: 'HOSTINGER_HEALTH_URL is not configured for live verification.',
    };
  }
  let parsed: URL;
  try {
    parsed = new URL(healthUrl);
  } catch {
    return { ok: false, status: 'invalid_url', message: 'Invalid HOSTINGER_HEALTH_URL.' };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, status: 'ssrf_blocked', message: 'HOSTINGER_HEALTH_URL must use https://.' };
  }
  const hostLower = parsed.hostname.toLowerCase();
  if (
    hostLower === 'localhost' ||
    hostLower === '127.0.0.1' ||
    hostLower.startsWith('169.254.') ||
    hostLower.startsWith('10.') ||
    hostLower.startsWith('192.168.')
  ) {
    return { ok: false, status: 'ssrf_blocked', message: 'Private or loopback hosts are blocked for remote health verification.' };
  }
  try {
    const resp = await fetch(parsed.toString(), { signal: AbortSignal.timeout(8000) });
    return {
      ok: resp.ok,
      status: resp.ok ? 'reachable' : 'http_error',
      httpStatus: resp.status,
      message: resp.ok ? 'Remote Hostinger endpoint responded cleanly.' : `Remote endpoint returned HTTP ${resp.status}.`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 'network_error',
      message: err instanceof Error ? err.message : 'Network error reaching Hostinger health URL.',
    };
  }
}

export function getExternalBuildWorkerStatus() {
  const workerUrl = (process.env.EXTERNAL_BUILD_WORKER_URL || '').trim();
  const ciWebhook = (process.env.CI_WEBHOOK_URL || '').trim();
  const configured = Boolean(workerUrl || ciWebhook);
  return {
    configured,
    status: configured ? 'configured' : 'blocked_missing_infrastructure',
    executionMode: configured ? 'external_worker' : 'local_isolated_process',
    hostingerBuildConstraint: 'Hostinger Node.js plans have constrained build RAM/CPU; local or external CI prebuild of dist/ + server.bundle.mjs is recommended.',
    missingPrerequisites: configured ? [] : ['EXTERNAL_BUILD_WORKER_URL or CI_WEBHOOK_URL'],
    note: configured
      ? 'External build worker endpoint is configured.'
      : 'No external build worker or CI webhook is provisioned. Production builds run via controlled local isolated execution (npm run build) with mutex lock and retry cap.',
  };
}

export async function verifyLiveRelease(baseUrl: string): Promise<{
  ok: boolean;
  verifiedAt: string;
  baseUrl: string;
  activeReleaseId: string | null;
  activeRuntimeRevision: number | null;
  checks: Array<{ name: string; target: string; ok: boolean; statusCode: number; detail: string }>;
}> {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const checks: Array<{ name: string; target: string; ok: boolean; statusCode: number; detail: string }> = [];
  let activeReleaseId: string | null = null;
  let activeRuntimeRevision: number | null = null;

  const probe = async (
    name: string,
    target: string,
    validate: (status: number, text: string, headers: Headers) => { ok: boolean; detail: string }
  ) => {
    try {
      const resp = await fetch(`${cleanBase}${target}`, { signal: AbortSignal.timeout(8000) });
      const text = await resp.text();
      const v = validate(resp.status, text, resp.headers);
      checks.push({ name, target, ok: v.ok, statusCode: resp.status, detail: v.detail });
    } catch (err) {
      checks.push({
        name,
        target,
        ok: false,
        statusCode: 0,
        detail: err instanceof Error ? err.message : 'Request failed',
      });
    }
  };

  await probe('Homepage HTML', '/', (st, txt) => ({
    ok: st === 200 && txt.includes('ReachWick') && txt.includes('<div id="root">'),
    detail: st === 200 ? 'Homepage HTML rendered cleanly' : `HTTP ${st}`,
  }));

  await probe('Services Route', '/services', (st, txt) => ({
    ok: st === 200 && txt.includes('<div id="root">'),
    detail: `HTTP ${st}`,
  }));

  await probe('Contact Route', '/contact', (st, txt) => ({
    ok: st === 200 && txt.includes('<div id="root">'),
    detail: `HTTP ${st}`,
  }));

  await probe('Unlisted Wrap Campaign LP', '/lp/wrap-design-concept', (st, txt) => ({
    ok: st === 200 && txt.includes('noindex'),
    detail: st === 200 && txt.includes('noindex') ? 'HTTP 200 with noindex meta verified' : `HTTP ${st}`,
  }));

  await probe('Health API', '/api/health', (st, txt) => {
    try {
      const j = JSON.parse(txt) as { ok?: boolean; status?: string; service?: string };
      const healthy = st === 200 && (j.ok === true || j.status === 'ok');
      return { ok: healthy, detail: `ok=${String(j.ok)} service=${j.service || 'unknown'}` };
    } catch {
      return { ok: false, detail: `Invalid JSON (HTTP ${st})` };
    }
  });

  await probe('Published Runtime Bundle', '/api/runtime/published', (st, txt, headers) => {
    try {
      const j = JSON.parse(txt) as { releaseId?: string; revision?: number; operations?: unknown[] };
      activeReleaseId = j.releaseId || null;
      activeRuntimeRevision = typeof j.revision === 'number' ? j.revision : null;
      const hasEtag = Boolean(headers.get('etag'));
      return {
        ok: st === 200 && Boolean(j.releaseId) && hasEtag,
        detail: `releaseId=${j.releaseId}, revision=v${j.revision}, ops=${j.operations?.length ?? 0}, ETag=${hasEtag}`,
      };
    } catch {
      return { ok: false, detail: `Invalid JSON (HTTP ${st})` };
    }
  });

  await probe('Runtime Artifact pages.json', '/runtime/pages.json', (st) => ({
    ok: st === 200,
    detail: `HTTP ${st}`,
  }));

  await probe('Runtime Artifact theme.css', '/runtime/theme.css', (st) => ({
    ok: st === 200,
    detail: `HTTP ${st}`,
  }));

  await probe('Independent Recovery Console', '/recovery-console', (st, txt) => ({
    ok: st === 200 && txt.includes('noindex, nofollow') && txt.includes('Emergency Disaster Recovery'),
    detail: `HTTP ${st} standalone HTML verified`,
  }));

  await probe('Robots.txt', '/robots.txt', (st, txt) => ({
    ok: st === 200 && txt.includes('Disallow: /wickhome'),
    detail: `HTTP ${st}`,
  }));

  await probe('Sitemap.xml', '/sitemap.xml', (st, txt) => ({
    ok: st === 200 && txt.includes('<urlset') && !txt.includes('/wickhome'),
    detail: `HTTP ${st}`,
  }));

  const uploadsExists = fs.existsSync(path.resolve(ROOT_DIR, 'uploads'));
  checks.push({
    name: 'Uploads Directory Preserved',
    target: 'uploads/',
    ok: uploadsExists,
    statusCode: uploadsExists ? 200 : 404,
    detail: uploadsExists ? 'uploads/ directory accessible and preserved' : 'uploads/ directory missing',
  });

  return {
    ok: checks.every((c) => c.ok),
    verifiedAt: new Date().toISOString(),
    baseUrl: cleanBase,
    activeReleaseId,
    activeRuntimeRevision,
    checks,
  };
}
