import crypto from 'crypto';
import type {
  EditPlanClassification,
  PageRuntimeSnapshot,
  RegisteredSectionTemplateId,
  RejectedRuntimeOperation,
  ResponsiveScope,
  RuntimeEditOperation,
  RuntimeEditPlan,
  RuntimeOpType,
} from '../src/types/runtimeEditing.ts';
import {
  executeStudioAdvisoryChat,
  getAiIntegrationById,
  type BillingSwitchAlternative,
  type IntelligenceLevel,
} from './aiIntegrationsStore.ts';

export const ALLOWED_OPERATION_TYPES = new Set<RuntimeOpType>([
  'updateContent',
  'updateStyle',
  'updateResponsiveStyle',
  'updateComponentProps',
  'reorderSection',
  'duplicateSection',
  'addRegisteredSection',
  'toggleVisibility',
  'updateDesignToken',
]);

export const ALLOWED_RESPONSIVE_SCOPES = new Set<ResponsiveScope>([
  'all',
  'desktop',
  'tablet',
  'mobile',
]);

export const ALLOWED_CSS_PROPERTIES = new Set<string>([
  'color',
  'background',
  'backgroundColor',
  'backgroundImage',
  'backgroundSize',
  'backgroundPosition',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'lineHeight',
  'letterSpacing',
  'textAlign',
  'textTransform',
  'textDecoration',
  'padding',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'margin',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'border',
  'borderTop',
  'borderRight',
  'borderBottom',
  'borderLeft',
  'borderWidth',
  'borderColor',
  'borderStyle',
  'borderRadius',
  'boxShadow',
  'width',
  'maxWidth',
  'minWidth',
  'height',
  'maxHeight',
  'minHeight',
  'display',
  'flexDirection',
  'justifyContent',
  'alignItems',
  'alignSelf',
  'flexWrap',
  'gap',
  'rowGap',
  'columnGap',
  'gridTemplateColumns',
  'gridTemplateRows',
  'gridColumn',
  'order',
  'opacity',
  'transform',
  'transition',
  'animationDuration',
  'animationDelay',
  'animationPlayState',
  'filter',
  'backdropFilter',
  'overflow',
  'objectFit',
  'objectPosition',
  'aspectRatio',
]);

export const ALLOWED_CONTENT_PROPERTIES = new Set<string>([
  'text',
  'label',
  'href',
  'src',
  'alt',
  'icon',
  'placeholder',
  'ariaLabel',
]);

export const ALLOWED_COMPONENT_PROPS = new Set<string>([
  'variant',
  'columns',
  'align',
  'gap',
  'ctaLabel',
  'ctaHref',
  'badgeText',
  'imageUrl',
  'iconName',
  'animationPreset',
  'containerWidth',
  'cardStyle',
]);

export const ALLOWED_COMPONENT_VARIANTS = new Set<string>([
  'premium',
  'minimal',
  'bold',
  'dark',
  'light',
  'crimson',
  'glass',
  'elevated',
  'outline',
  'pill',
]);

export const ALLOWED_DESIGN_TOKENS = new Set<string>([
  '--rw-accent',
  '--rw-accent-dark',
  '--rw-bg-surface',
  '--rw-bg-dark',
  '--rw-text-primary',
  '--rw-text-muted',
  '--rw-border-subtle',
  '--rw-radius-card',
  '--rw-radius-button',
  '--rw-font-display',
  '--rw-font-sans',
]);

export const ALLOWED_REGISTERED_SECTIONS = new Set<RegisteredSectionTemplateId>([
  'cta-banner',
  'feature-grid',
  'stats-strip',
  'testimonial-highlight',
  'split-showcase',
  'faq-banner',
]);

export const ALLOWED_ICON_NAMES = new Set<string>([
  'arrow-right',
  'arrow-up-right',
  'sparkles',
  'shield-check',
  'zap',
  'star',
  'check-circle',
  'phone',
  'mail',
  'rocket',
  'layers',
  'car',
  'globe',
  'bot',
]);

const CURATED_STUDIO_IMAGES = [
  {
    label: 'Commercial Fleet Van Wrap Studio',
    url: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=1400&q=85',
  },
  {
    label: 'Modern Digital Agency Workspace',
    url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1400&q=85',
  },
  {
    label: 'Custom Automotive Vinyl Detailing',
    url: 'https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&w=1400&q=85',
  },
  {
    label: 'AI Software Engineering Dashboard',
    url: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1400&q=85',
  },
  {
    label: 'Creative Brand Strategy Studio',
    url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1400&q=85',
  },
];

// Patterns that are ALWAYS rejected in any operation value to prevent XSS, JS execution, or CSS injection
const UNSAFE_VALUE_PATTERNS: RegExp[] = [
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

// Requests that genuinely require source-code engineering (cannot be faked at runtime)
const SOURCE_CODE_REQUIRED_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(stripe|paypal|checkout|payment gateway|billing webhook|subscription checkout)\b/i,
    reason: 'Payment processing and checkout flows require secure backend API endpoints and source-code integration.',
  },
  {
    pattern: /\b(database table|sql migration|firestore rule|firestore schema|create an api endpoint|backend api|rest api|graphql|webhook endpoint|cron job)\b/i,
    reason: 'Database schemas, security rules, and backend API routes require source-code development.',
  },
  {
    pattern: /\b(user login|authentication system|sign[- ]?up flow|password reset|oauth provider|role[- ]?based access|admin permission)\b/i,
    reason: 'Authentication and access control logic require verified backend source-code development.',
  },
  {
    pattern: /\b(interactive calculator|mortgage calculator|pricing calculator with logic|real[- ]?time chat|websocket|live map|booking calendar logic|shopping cart|e-?commerce cart|search engine backend|filterable database)\b/i,
    reason: 'Custom stateful JavaScript widgets and interactive business logic require source-code component development.',
  },
  {
    pattern: /\b(install package|npm package|three\.js shader|custom react hook|write a new react component|create a new route|new page route)\b/i,
    reason: 'New routes, React source components, and package dependencies require source-code development.',
  },
];

export function detectSourceCodeOnlyRequest(instruction: string): {
  required: boolean;
  reasons: string[];
} {
  const trimmed = instruction.trim();
  const reasons: string[] = [];
  for (const entry of SOURCE_CODE_REQUIRED_PATTERNS) {
    if (entry.pattern.test(trimmed)) {
      reasons.push(entry.reason);
    }
  }
  return { required: reasons.length > 0, reasons };
}

function containsUnsafePattern(value: string): string | null {
  for (const rx of UNSAFE_VALUE_PATTERNS) {
    if (rx.test(value)) {
      return `Blocked unsafe pattern matching ${rx.source}`;
    }
  }
  return null;
}

function isSafeCssValue(propertyName: string, rawValue: string): { ok: boolean; value: string; reason?: string } {
  const val = rawValue.trim();
  if (!val) return { ok: false, value: '', reason: 'CSS value cannot be empty.' };
  if (val.length > 420) return { ok: false, value: '', reason: 'CSS value exceeds 420 characters.' };
  if (/[{};]/.test(val)) {
    return { ok: false, value: '', reason: 'CSS rule-breaking characters ({, }, ;) are not permitted.' };
  }
  const unsafe = containsUnsafePattern(val);
  if (unsafe) return { ok: false, value: '', reason: unsafe };

  // Validate any url(...) inside CSS values (only https://, http://, or relative / allowed)
  const urlMatches = val.matchAll(/url\s*\(\s*(['"]?)([^)'"]+)\1\s*\)/gi);
  for (const match of urlMatches) {
    const inner = (match[2] || '').trim();
    if (
      !inner.startsWith('https://') &&
      !inner.startsWith('http://') &&
      !inner.startsWith('/')
    ) {
      return {
        ok: false,
        value: '',
        reason: `CSS url() must use https://, http://, or a relative / path (${propertyName}).`,
      };
    }
  }

  return { ok: true, value: val };
}

function isSafeHref(raw: string): { ok: boolean; value: string; reason?: string } {
  const val = raw.trim();
  if (!val || val.length > 500) {
    return { ok: false, value: '', reason: 'Link URL is empty or too long.' };
  }
  const unsafe = containsUnsafePattern(val);
  if (unsafe) return { ok: false, value: '', reason: unsafe };

  if (
    val.startsWith('/') ||
    val.startsWith('#') ||
    val.startsWith('https://') ||
    val.startsWith('http://') ||
    val.startsWith('mailto:') ||
    val.startsWith('tel:')
  ) {
    return { ok: true, value: val };
  }

  return {
    ok: false,
    value: '',
    reason: 'Link href must start with /, #, https://, http://, mailto:, or tel:.',
  };
}

function isSafeImageUrl(raw: string): { ok: boolean; value: string; reason?: string } {
  const val = raw.trim();
  if (!val || val.length > 1000) {
    return { ok: false, value: '', reason: 'Image URL is empty or too long.' };
  }
  const unsafe = containsUnsafePattern(val);
  if (unsafe) return { ok: false, value: '', reason: unsafe };

  if (val.startsWith('https://') || val.startsWith('http://') || val.startsWith('/')) {
    return { ok: true, value: val };
  }
  return {
    ok: false,
    value: '',
    reason: 'Image src must use https://, http://, or a relative / asset path.',
  };
}

function sanitizeTargetId(raw: unknown): string {
  const str = String(raw || '').trim();
  // Allow alphanumeric, hyphen, underscore, colon, and clean root marker
  const cleaned = str.replace(/^#/, '').replace(/^\[data-rw-id=["']?([^"'\]]+)["']?\]$/, '$1');
  if (!cleaned || cleaned.length > 140) return '';
  if (!/^[a-zA-Z0-9_.:-]+$/.test(cleaned)) return '';
  return cleaned;
}

function normalizeCamelCssProp(prop: string): string {
  const trimmed = prop.trim();
  if (ALLOWED_CSS_PROPERTIES.has(trimmed)) return trimmed;
  // Convert kebab-case to camelCase (e.g. background-color -> backgroundColor)
  const camel = trimmed.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
  if (ALLOWED_CSS_PROPERTIES.has(camel)) return camel;
  return trimmed;
}

function lookupExistingValue(
  snapshot: PageRuntimeSnapshot | null | undefined,
  targetElementId: string,
  modificationType: RuntimeOpType,
  propertyName: string
): string {
  if (!snapshot) return '';
  const sel = snapshot.selectedElement;
  if (sel && sel.rwId === targetElementId) {
    if (modificationType === 'updateContent') {
      if (propertyName === 'text' || propertyName === 'label') return sel.textContent || '';
      if (propertyName === 'href') return sel.href || '';
      if (propertyName === 'src') return sel.src || '';
      if (propertyName === 'alt') return sel.alt || '';
    }
    if (modificationType === 'updateStyle' || modificationType === 'updateResponsiveStyle') {
      return sel.computedStyles?.[propertyName] || '';
    }
  }
  const sec = snapshot.sections.find((s) => s.rwId === targetElementId);
  if (sec) {
    if (modificationType === 'toggleVisibility') return sec.visible ? 'true' : 'false';
    if (modificationType === 'reorderSection') return `index:${sec.orderIndex}`;
  }
  return '';
}

function resolveAffectedLabel(
  snapshot: PageRuntimeSnapshot | null | undefined,
  targetElementId: string
): string {
  if (targetElementId === 'root' || targetElementId === ':root') return 'Global Design Tokens';
  if (!snapshot) return targetElementId;
  if (snapshot.selectedElement && snapshot.selectedElement.rwId === targetElementId) {
    return `${snapshot.selectedElement.type}: ${snapshot.selectedElement.name}`;
  }
  const sec = snapshot.sections.find((s) => s.rwId === targetElementId);
  if (sec) return `Section: ${sec.label}`;
  for (const s of snapshot.sections) {
    const child = s.childTargets.find((c) => c.rwId === targetElementId);
    if (child) return `${child.role} in ${s.label}`;
  }
  return targetElementId;
}

export function validateRuntimeEditPlan(
  rawPlan: unknown,
  context: {
    pagePath: string;
    instruction: string;
    snapshot?: PageRuntimeSnapshot | null;
  }
): RuntimeEditPlan {
  const sourceCheck = detectSourceCodeOnlyRequest(context.instruction);
  const obj = rawPlan && typeof rawPlan === 'object' ? (rawPlan as Record<string, unknown>) : {};

  let classification: EditPlanClassification = 'runtime_supported';
  if (
    obj.classification === 'runtime_supported' ||
    obj.classification === 'source_code_required' ||
    obj.classification === 'conversation_only'
  ) {
    classification = obj.classification;
  }

  const summary =
    typeof obj.summary === 'string' && obj.summary.trim()
      ? obj.summary.trim().slice(0, 600)
      : '';
  const explanation =
    typeof obj.explanation === 'string' && obj.explanation.trim()
      ? obj.explanation.trim().slice(0, 2400)
      : '';

  const unsupportedReasons: string[] = Array.isArray(obj.unsupportedReasons)
    ? obj.unsupportedReasons
        .filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
        .map((r) => r.trim().slice(0, 300))
    : [];

  if (sourceCheck.required && classification !== 'source_code_required') {
    classification = 'source_code_required';
    for (const r of sourceCheck.reasons) {
      if (!unsupportedReasons.includes(r)) unsupportedReasons.push(r);
    }
  }

  if (classification === 'source_code_required') {
    return {
      classification: 'source_code_required',
      buildStatusLabel: 'Source-code development required.',
      summary:
        summary ||
        'This request requires source-code development and cannot be completed through runtime visual editing.',
      explanation:
        explanation ||
        unsupportedReasons.join(' ') ||
        'New source components, backend functionality, or custom JavaScript behaviour will be handled in the upcoming source-code development phase.',
      operations: [],
      rejectedOperations: [],
      unsupportedReasons: unsupportedReasons.length > 0 ? unsupportedReasons : undefined,
    };
  }

  const rawOps = Array.isArray(obj.operations) ? obj.operations : [];
  const validatedOps: RuntimeEditOperation[] = [];
  const rejectedOps: RejectedRuntimeOperation[] = [];

  for (let i = 0; i < Math.min(rawOps.length, 32); i += 1) {
    const rawOp = rawOps[i];
    if (!rawOp || typeof rawOp !== 'object') {
      rejectedOps.push({ operation: {}, reason: 'Operation entry is not a valid object.' });
      continue;
    }
    const op = rawOp as Record<string, unknown>;
    const modificationType = String(op.modificationType || '').trim() as RuntimeOpType;
    if (!ALLOWED_OPERATION_TYPES.has(modificationType)) {
      rejectedOps.push({
        operation: { modificationType: modificationType as RuntimeOpType },
        reason: `Unsupported modificationType "${modificationType}".`,
      });
      continue;
    }

    const rawTarget =
      modificationType === 'updateDesignToken'
        ? String(op.targetElementId || 'root')
        : String(op.targetElementId || context.snapshot?.selectedElement?.rwId || '');
    const targetElementId = sanitizeTargetId(rawTarget);
    if (!targetElementId) {
      rejectedOps.push({
        operation: { modificationType, targetElementId: String(op.targetElementId || '') },
        reason: 'Missing or invalid targetElementId.',
      });
      continue;
    }

    const targetPageId =
      typeof op.targetPageId === 'string' && op.targetPageId.startsWith('/')
        ? op.targetPageId.trim().slice(0, 160)
        : context.pagePath || '/';

    let responsiveScope: ResponsiveScope = 'all';
    const rawScope = String(op.responsiveScope || 'all').toLowerCase().trim() as ResponsiveScope;
    if (ALLOWED_RESPONSIVE_SCOPES.has(rawScope)) {
      responsiveScope = rawScope;
    }
    if (modificationType === 'updateResponsiveStyle' && responsiveScope === 'all') {
      responsiveScope = context.snapshot?.viewport || 'mobile';
    }

    let propertyName = String(op.propertyName || '').trim();
    let proposedValue =
      typeof op.proposedValue === 'string'
        ? op.proposedValue.trim()
        : op.proposedValue !== undefined && op.proposedValue !== null
        ? JSON.stringify(op.proposedValue)
        : '';

    const existingValue =
      typeof op.existingValue === 'string' && op.existingValue.trim()
        ? op.existingValue.trim().slice(0, 400)
        : lookupExistingValue(context.snapshot, targetElementId, modificationType, propertyName);

    // Operation-specific strict validation
    if (modificationType === 'updateStyle' || modificationType === 'updateResponsiveStyle') {
      propertyName = normalizeCamelCssProp(propertyName);
      if (!ALLOWED_CSS_PROPERTIES.has(propertyName)) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: `CSS property "${propertyName}" is not in the runtime allowlist.`,
        });
        continue;
      }
      const cssCheck = isSafeCssValue(propertyName, proposedValue);
      if (!cssCheck.ok) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: cssCheck.reason || 'Invalid CSS value.',
        });
        continue;
      }
      proposedValue = cssCheck.value;
    } else if (modificationType === 'updateContent') {
      if (!ALLOWED_CONTENT_PROPERTIES.has(propertyName)) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: `Unsupported content property "${propertyName}".`,
        });
        continue;
      }
      if (propertyName === 'href') {
        const hrefCheck = isSafeHref(proposedValue);
        if (!hrefCheck.ok) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: hrefCheck.reason || 'Unsafe href URL.',
          });
          continue;
        }
        proposedValue = hrefCheck.value;
      } else if (propertyName === 'src') {
        const srcCheck = isSafeImageUrl(proposedValue);
        if (!srcCheck.ok) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: srcCheck.reason || 'Unsafe image src URL.',
          });
          continue;
        }
        proposedValue = srcCheck.value;
      } else if (propertyName === 'icon') {
        const iconSlug = proposedValue.toLowerCase().trim();
        if (!ALLOWED_ICON_NAMES.has(iconSlug)) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: `Icon "${proposedValue}" is not in the approved icon set.`,
          });
          continue;
        }
        proposedValue = iconSlug;
      } else {
        const unsafe = containsUnsafePattern(proposedValue);
        if (unsafe || /<[^>]+>/.test(proposedValue)) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: unsafe || 'Raw HTML tags are not permitted in text content updates.',
          });
          continue;
        }
        proposedValue = proposedValue.slice(0, 1200);
      }
    } else if (modificationType === 'updateComponentProps') {
      if (!ALLOWED_COMPONENT_PROPS.has(propertyName)) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: `Component property "${propertyName}" is not supported at runtime.`,
        });
        continue;
      }
      if (propertyName === 'variant') {
        const v = proposedValue.toLowerCase();
        if (!ALLOWED_COMPONENT_VARIANTS.has(v)) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: `Unsupported variant "${proposedValue}".`,
          });
          continue;
        }
        proposedValue = v;
      } else if (propertyName === 'columns') {
        const cols = Number(proposedValue);
        if (!Number.isInteger(cols) || cols < 1 || cols > 6) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: 'Grid columns must be an integer between 1 and 6.',
          });
          continue;
        }
        proposedValue = String(cols);
      } else if (propertyName === 'imageUrl') {
        const imgCheck = isSafeImageUrl(proposedValue);
        if (!imgCheck.ok) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: imgCheck.reason || 'Invalid imageUrl.',
          });
          continue;
        }
        proposedValue = imgCheck.value;
      } else if (propertyName === 'ctaHref') {
        const hrefCheck = isSafeHref(proposedValue);
        if (!hrefCheck.ok) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: hrefCheck.reason || 'Invalid ctaHref.',
          });
          continue;
        }
        proposedValue = hrefCheck.value;
      } else {
        const unsafe = containsUnsafePattern(proposedValue);
        if (unsafe || /<[^>]+>/.test(proposedValue)) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: unsafe || 'Unsafe HTML in component prop.',
          });
          continue;
        }
        proposedValue = proposedValue.slice(0, 300);
      }
    } else if (modificationType === 'toggleVisibility') {
      propertyName = 'visible';
      const lower = proposedValue.toLowerCase();
      if (lower === 'false' || lower === 'hide' || lower === 'hidden' || lower === 'none') {
        proposedValue = 'false';
      } else if (lower === 'true' || lower === 'show' || lower === 'visible') {
        proposedValue = 'true';
      } else {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: 'Visibility value must be true (show) or false (hide).',
        });
        continue;
      }
    } else if (modificationType === 'reorderSection') {
      propertyName = propertyName || 'order';
      // Expect proposedValue JSON or directive like "after:services-section", "before:hero-section", "first", "last"
      let normalizedPayload = '';
      try {
        const parsed = JSON.parse(proposedValue) as Record<string, unknown>;
        const position = String(parsed.position || 'after').toLowerCase();
        if (!['before', 'after', 'first', 'last', 'up', 'down'].includes(position)) {
          throw new Error('Invalid position');
        }
        const referenceId = parsed.referenceId ? sanitizeTargetId(parsed.referenceId) : '';
        if ((position === 'before' || position === 'after') && !referenceId) {
          throw new Error('referenceId required for before/after reorder');
        }
        normalizedPayload = JSON.stringify({ position, referenceId });
      } catch {
        const parts = proposedValue.split(':');
        const position = (parts[0] || '').toLowerCase().trim();
        const referenceId = sanitizeTargetId(parts[1] || '');
        if (
          ['first', 'last', 'up', 'down'].includes(position) ||
          (['before', 'after'].includes(position) && referenceId)
        ) {
          normalizedPayload = JSON.stringify({ position, referenceId });
        } else {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason:
              'reorderSection requires position ("before", "after", "first", "last", "up", "down") and valid referenceId when using before/after.',
          });
          continue;
        }
      }
      proposedValue = normalizedPayload;
    } else if (modificationType === 'duplicateSection') {
      propertyName = 'duplicate';
      const newId = sanitizeTargetId(proposedValue || `${targetElementId}-copy-${i + 1}`);
      if (!newId) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: 'Invalid clone ID for duplicateSection.',
        });
        continue;
      }
      proposedValue = newId;
    } else if (modificationType === 'addRegisteredSection') {
      propertyName = 'template';
      let templateId = '' as RegisteredSectionTemplateId;
      let position = 'after';
      let title = '';
      let subtitle = '';
      let ctaLabel = '';
      let ctaHref = '/contact';
      try {
        const parsed = JSON.parse(proposedValue) as Record<string, unknown>;
        templateId = String(parsed.templateId || parsed.template || '').trim() as RegisteredSectionTemplateId;
        position = ['before', 'after'].includes(String(parsed.position || 'after'))
          ? String(parsed.position || 'after')
          : 'after';
        title = typeof parsed.title === 'string' ? parsed.title.trim().slice(0, 140) : '';
        subtitle = typeof parsed.subtitle === 'string' ? parsed.subtitle.trim().slice(0, 320) : '';
        ctaLabel = typeof parsed.ctaLabel === 'string' ? parsed.ctaLabel.trim().slice(0, 60) : '';
        if (typeof parsed.ctaHref === 'string' && parsed.ctaHref.trim()) {
          const hrefCheck = isSafeHref(parsed.ctaHref);
          if (hrefCheck.ok) ctaHref = hrefCheck.value;
        }
      } catch {
        templateId = proposedValue.trim() as RegisteredSectionTemplateId;
      }

      if (!ALLOWED_REGISTERED_SECTIONS.has(templateId)) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: `Unknown registered section template "${templateId}". Allowed: ${Array.from(
            ALLOWED_REGISTERED_SECTIONS
          ).join(', ')}.`,
        });
        continue;
      }
      if (
        containsUnsafePattern(title) ||
        containsUnsafePattern(subtitle) ||
        containsUnsafePattern(ctaLabel) ||
        /<[^>]+>/.test(title + subtitle + ctaLabel)
      ) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: 'Unsafe HTML detected in registered section fields.',
        });
        continue;
      }

      const instanceId = `rw-added-${templateId}-${crypto.randomBytes(2).toString('hex')}`;
      proposedValue = JSON.stringify({
        instanceId,
        templateId,
        position,
        title,
        subtitle,
        ctaLabel,
        ctaHref,
      });
    } else if (modificationType === 'updateDesignToken') {
      if (!ALLOWED_DESIGN_TOKENS.has(propertyName)) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: `Design token "${propertyName}" is not in the approved token list.`,
        });
        continue;
      }
      const cssCheck = isSafeCssValue(propertyName, proposedValue);
      if (!cssCheck.ok) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: cssCheck.reason || 'Invalid CSS token value.',
        });
        continue;
      }
      proposedValue = cssCheck.value;
    }

    const affectedComponents = Array.isArray(op.affectedComponents)
      ? op.affectedComponents
          .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
          .map((x) => x.trim().slice(0, 100))
          .slice(0, 5)
      : [resolveAffectedLabel(context.snapshot, targetElementId)];

    validatedOps.push({
      id: `op-${crypto.randomBytes(4).toString('hex')}`,
      targetElementId,
      targetPageId,
      modificationType,
      propertyName,
      existingValue,
      proposedValue,
      responsiveScope,
      affectedComponents:
        affectedComponents.length > 0
          ? affectedComponents
          : [resolveAffectedLabel(context.snapshot, targetElementId)],
      buildRequirement: 'none',
      description:
        typeof op.description === 'string' && op.description.trim()
          ? op.description.trim().slice(0, 220)
          : `${modificationType} (${propertyName}) on ${targetElementId}`,
    });
  }

  if (classification === 'conversation_only' && validatedOps.length > 0) {
    classification = 'runtime_supported';
  }

  return {
    classification,
    buildStatusLabel: 'No production build required.',
    summary:
      summary ||
      (validatedOps.length > 0
        ? `Prepared ${validatedOps.length} validated runtime modification${
            validatedOps.length === 1 ? '' : 's'
          } for the live draft preview.`
        : 'No runtime modifications were generated.'),
    explanation:
      explanation ||
      (validatedOps.length > 0
        ? 'Applied directly to the isolated Studio draft preview without modifying production files or triggering a build.'
        : 'No visual changes were required.'),
    operations: validatedOps,
    rejectedOperations: rejectedOps,
    unsupportedReasons: unsupportedReasons.length > 0 ? unsupportedReasons : undefined,
  };
}

function extractJsonObjectFromModelReply(rawText: string): unknown {
  const trimmed = rawText.trim();
  // 1. Direct JSON
  try {
    return JSON.parse(trimmed);
  } catch {
    // Continue
  }

  // 2. Markdown ```json ... ``` fence
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim());
    } catch {
      // Continue
    }
  }

  // 3. First balanced { ... } block
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(trimmed.slice(start, end + 1));
    } catch {
      // Fall through
    }
  }
  return null;
}

function buildRuntimeEditSystemPrompt(snapshot: PageRuntimeSnapshot): string {
  const curatedImagesText = CURATED_STUDIO_IMAGES.map(
    (img) => `  - ${img.label}: ${img.url}`
  ).join('\n');

  return [
    'You are the ReachWick AI Website Studio Runtime Visual Editing Engine.',
    'Your job is to convert the administrator\'s natural-language design, content, layout, or responsive instruction into a STRICT, VALIDATED JSON RuntimeEditPlan that modifies the isolated draft preview immediately without any production build.',
    '',
    'CRITICAL OUTPUT RULE:',
    '- Return ONLY a single valid JSON object. Do NOT wrap it in prose before or after the JSON.',
    '- Every operation MUST target an actual `rwId` present in the provided Page Snapshot or Selected Element.',
    '- NEVER output raw HTML, `<script>`, `javascript:`, `on*=` attributes, `@import`, or CSS `{ } ;` characters.',
    '- Preserve unrelated elements. Only target what the administrator requested.',
    '',
    'INTELLIGENT BUILD CLASSIFICATION:',
    '- Set `"classification": "runtime_supported"` for ANY content, copy, link, image, icon, color, gradient, typography, spacing, border, shadow, size, alignment, flexbox, grid column count, responsive desktop/tablet/mobile style, section visibility (hide/show), section reorder, section duplication, registered section insertion, component variant, animation timing, or CSS design-token change.',
    '- Set `"classification": "source_code_required"` and `"operations": []` ONLY when the request requires new backend APIs, database changes, authentication, payment/checkout systems, installing packages, new routes, or brand-new custom stateful JavaScript applications that cannot be expressed via runtime DOM/style/registered-section config. Never pretend unsupported source-code features were implemented.',
    '- Set `"classification": "conversation_only"` and `"operations": []` if the user is merely asking a question without requesting a visual or content modification.',
    '',
    'SUPPORTED modificationType VALUES:',
    '1. "updateContent" — propertyName in ["text", "label", "href", "src", "alt", "icon", "placeholder", "ariaLabel"].',
    '   - For replacing images ("src"), use the URL the user supplied OR pick a fitting real HTTPS image from our studio library:',
    curatedImagesText,
    '   - For icons ("icon"), use one of: arrow-right, arrow-up-right, sparkles, shield-check, zap, star, check-circle, phone, mail, rocket, layers, car, globe, bot.',
    '2. "updateStyle" — modifies base style across all viewports (responsiveScope: "all").',
    '   - Allowed propertyName (camelCase): color, background, backgroundColor, backgroundImage, fontFamily, fontSize, fontWeight, lineHeight, letterSpacing, textAlign, textTransform, textDecoration, padding, paddingTop, paddingRight, paddingBottom, paddingLeft, margin, marginTop, marginRight, marginBottom, marginLeft, border, borderWidth, borderColor, borderStyle, borderRadius, boxShadow, width, maxWidth, minWidth, height, minHeight, display, flexDirection, justifyContent, alignItems, flexWrap, gap, rowGap, columnGap, gridTemplateColumns, gridTemplateRows, opacity, transform, transition, animationDuration, animationDelay, animationPlayState, filter, backdropFilter, overflow, objectFit, aspectRatio.',
    '   - For multi-property design requests (e.g. "Make this section more premium", "Redesign this button"), output MULTIPLE coordinated updateStyle operations on the target (and relevant heading/button children if helpful) in one plan!',
    '   - For grid column changes (e.g. "Change this grid to three columns"), target the grid element (or child with hasGrid: true inside the selected section) with display: "grid" and gridTemplateColumns: "repeat(3, minmax(0, 1fr))".',
    '3. "updateResponsiveStyle" — modifies CSS ONLY for a specific viewport (responsiveScope MUST be "desktop", "tablet", or "mobile") without affecting other viewports!',
    '   - Example: "Reduce heading size only on mobile" -> modificationType: "updateResponsiveStyle", responsiveScope: "mobile", propertyName: "fontSize", proposedValue: "28px".',
    '   - Example: "Change this grid to two columns on tablet" -> modificationType: "updateResponsiveStyle", responsiveScope: "tablet", propertyName: "gridTemplateColumns", proposedValue: "repeat(2, minmax(0, 1fr))".',
    '   - Example: "Reduce mobile spacing" -> modificationType: "updateResponsiveStyle", responsiveScope: "mobile", propertyName: "paddingTop" / "paddingBottom" / "gap".',
    '4. "updateComponentProps" — propertyName in ["variant", "columns", "align", "gap", "ctaLabel", "ctaHref", "badgeText", "imageUrl", "iconName", "animationPreset", "containerWidth", "cardStyle"].',
    '   - variant values: premium, minimal, bold, dark, light, crimson, glass, elevated, outline, pill.',
    '   - columns values: "1" | "2" | "3" | "4".',
    '5. "toggleVisibility" — propertyName: "visible", proposedValue: "false" (hide) or "true" (show).',
    '6. "reorderSection" — propertyName: "order", proposedValue: JSON string `{"position":"after","referenceId":"services-section"}` (position in: "before", "after", "first", "last", "up", "down").',
    '7. "duplicateSection" — propertyName: "duplicate", proposedValue: new stable id like "<targetElementId>-copy-1".',
    '8. "addRegisteredSection" — propertyName: "template", targetElementId: existing section rwId to insert relative to, proposedValue: JSON string `{"templateId":"cta-banner","position":"after","title":"...","subtitle":"...","ctaLabel":"...","ctaHref":"/contact"}`.',
    '   - Allowed templateId: cta-banner, feature-grid, stats-strip, testimonial-highlight, split-showcase, faq-banner.',
    '9. "updateDesignToken" — targetElementId: "root", propertyName in ["--rw-accent", "--rw-accent-dark", "--rw-bg-surface", "--rw-bg-dark", "--rw-text-primary", "--rw-text-muted", "--rw-border-subtle", "--rw-radius-card", "--rw-radius-button", "--rw-font-display", "--rw-font-sans"].',
    '',
    'EXACT JSON RESPONSE SCHEMA:',
    '{',
    '  "classification": "runtime_supported" | "source_code_required" | "conversation_only",',
    '  "summary": "Short 1-sentence summary of what was changed or why source code is required.",',
    '  "explanation": "Concise explanation of the applied runtime changes or source-code requirements.",',
    '  "unsupportedReasons": ["Optional list only when source_code_required"],',
    '  "operations": [',
    '    {',
    '      "targetElementId": "exact rwId from snapshot",',
    '      "targetPageId": "' + snapshot.pagePath + '",',
    '      "modificationType": "updateStyle",',
    '      "propertyName": "color",',
    '      "existingValue": "current value from snapshot",',
    '      "proposedValue": "#DC2626",',
    '      "responsiveScope": "all" | "desktop" | "tablet" | "mobile",',
    '      "affectedComponents": ["Hero Heading"],',
    '      "buildRequirement": "none",',
    '      "description": "Set heading colour to crimson red"',
    '    }',
    '  ]',
    '}',
  ].join('\n');
}

export interface StudioRuntimeEditRequest {
  integrationId: string;
  model?: string;
  intelligenceLevel?: IntelligenceLevel;
  instruction: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  snapshot: PageRuntimeSnapshot;
}

export type StudioRuntimeEditResult =
  | {
      ok: true;
      plan: RuntimeEditPlan;
      provider: string;
      providerLabel: string;
      model: string;
      intelligenceLevel: IntelligenceLevel;
      latencyMs: number;
    }
  | {
      ok: false;
      error: string;
      errorCategory: string;
      status: number;
      billingSwitchRequired?: boolean;
      currentBillingMethod?: string;
      alternativeConnections?: BillingSwitchAlternative[];
    };

export async function executeStudioRuntimeEdit(
  req: StudioRuntimeEditRequest
): Promise<StudioRuntimeEditResult> {
  const instruction = String(req.instruction || '').trim();
  if (!instruction) {
    return {
      ok: false,
      error: 'Please enter an editing instruction.',
      errorCategory: 'provider_error',
      status: 400,
    };
  }

  const snapshot: PageRuntimeSnapshot = {
    pagePath: req.snapshot?.pagePath || '/',
    pageLabel: req.snapshot?.pageLabel || 'Home',
    viewport: req.snapshot?.viewport || 'desktop',
    sections: Array.isArray(req.snapshot?.sections) ? req.snapshot.sections.slice(0, 28) : [],
    selectedElement: req.snapshot?.selectedElement || null,
  };

  // Pre-check obvious source-code-only requests before invoking upstream model?
  // We STILL run through the AI when connected if borderline, EXCEPT clear backend/DB/payment/auth requests
  // where we want guaranteed honest classification + helpful explanation from our engine!
  const sourcePrecheck = detectSourceCodeOnlyRequest(instruction);
  if (sourcePrecheck.required) {
    return {
      ok: true,
      plan: {
        classification: 'source_code_required',
        buildStatusLabel: 'Source-code development required.',
        summary: 'This modification cannot be performed through runtime visual editing alone.',
        explanation: `${sourcePrecheck.reasons.join(' ')} No runtime changes were faked, and no production build was triggered.`,
        operations: [],
        rejectedOperations: [],
        unsupportedReasons: sourcePrecheck.reasons,
      },
      provider: 'runtime-classifier',
      providerLabel: 'Runtime Classifier',
      model: req.model || 'validator',
      intelligenceLevel: req.intelligenceLevel || 'medium',
      latencyMs: 1,
    };
  }

  const systemPrompt = buildRuntimeEditSystemPrompt(snapshot);

  const compactSnapshotPayload = {
    pagePath: snapshot.pagePath,
    pageLabel: snapshot.pageLabel,
    activeViewport: snapshot.viewport,
    selectedElement: snapshot.selectedElement
      ? {
          rwId: snapshot.selectedElement.rwId,
          name: snapshot.selectedElement.name,
          type: snapshot.selectedElement.type,
          tag: snapshot.selectedElement.tag,
          parentSectionId: snapshot.selectedElement.parentSectionId || '',
          textContent: snapshot.selectedElement.textContent.slice(0, 280),
          href: snapshot.selectedElement.href || '',
          src: snapshot.selectedElement.src || '',
          alt: snapshot.selectedElement.alt || '',
          computedStyles: snapshot.selectedElement.computedStyles,
          childElements: snapshot.selectedElement.childElements.slice(0, 14),
        }
      : null,
    sections: snapshot.sections.map((s) => ({
      rwId: s.rwId,
      tag: s.tag,
      label: s.label,
      orderIndex: s.orderIndex,
      visible: s.visible,
      childTargets: s.childTargets.slice(0, 10),
    })),
  };

  const userPrompt = [
    `ADMINISTRATOR INSTRUCTION:\n${instruction}`,
    '',
    `CURRENT LIVE PAGE RUNTIME SNAPSHOT (JSON):\n${JSON.stringify(compactSnapshotPayload, null, 2)}`,
    '',
    'Return ONLY the validated RuntimeEditPlan JSON object.',
  ].join('\n');

  const llmResult = await executeStudioAdvisoryChat({
    integrationId: req.integrationId,
    model: req.model,
    intelligenceLevel: req.intelligenceLevel || 'medium',
    message: userPrompt,
    history: (req.history || []).slice(-6),
    pageLabel: snapshot.pageLabel,
    pagePath: snapshot.pagePath,
    viewport: snapshot.viewport,
    systemPromptOverride: systemPrompt,
  });

  if (!llmResult.ok) {
    return {
      ok: false,
      error: llmResult.error,
      errorCategory: llmResult.errorCategory,
      status: llmResult.status,
      billingSwitchRequired: llmResult.billingSwitchRequired,
      currentBillingMethod: llmResult.currentBillingMethod,
      alternativeConnections: llmResult.alternativeConnections,
    };
  }

  const integrationRecord = getAiIntegrationById(req.integrationId);
  const resolvedProviderLabel = integrationRecord?.name || llmResult.provider;
  const resolvedLevel: IntelligenceLevel = req.intelligenceLevel || 'medium';

  const parsedJson = extractJsonObjectFromModelReply(llmResult.reply);
  if (!parsedJson) {
    return {
      ok: true,
      plan: {
        classification: 'conversation_only',
        buildStatusLabel: 'No production build required.',
        summary: 'The AI returned a conversational reply instead of structured edit operations.',
        explanation: llmResult.reply.slice(0, 2000),
        operations: [],
        rejectedOperations: [],
      },
      provider: llmResult.provider,
      providerLabel: resolvedProviderLabel,
      model: llmResult.model,
      intelligenceLevel: resolvedLevel,
      latencyMs: llmResult.latencyMs,
    };
  }

  const validatedPlan = validateRuntimeEditPlan(parsedJson, {
    pagePath: snapshot.pagePath,
    instruction,
    snapshot,
  });

  return {
    ok: true,
    plan: validatedPlan,
    provider: llmResult.provider,
    providerLabel: resolvedProviderLabel,
    model: llmResult.model,
    intelligenceLevel: resolvedLevel,
    latencyMs: llmResult.latencyMs,
  };
}
