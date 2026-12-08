import type {
  PageRuntimeSnapshot,
  RegisteredSectionTemplateId,
  ResponsiveScope,
  RuntimeEditOperation,
  RuntimeSectionSnapshot,
  RuntimeSelectedElementSnapshot,
  SeoOverrideConfig,
} from '../types/runtimeEditing';

const RUNTIME_STYLE_ID = 'rw-studio-runtime-css';
const INSPECTOR_ROOT_ATTR = 'data-rw-studio-inspector';

interface DocumentBaseline {
  originalTexts: Map<HTMLElement, Array<{ node: Text; text: string }>>;
  originalFullTextFallback: Map<HTMLElement, string>;
  originalAttrs: Map<HTMLElement, Map<string, string | null>>;
  originalParentOrder: Map<HTMLElement, HTMLElement[]>;
  clonedNodes: Map<string, HTMLElement>;
  addedNodes: Map<string, HTMLElement>;
  replacedIcons: Map<HTMLElement, SVGElement>;
}

const documentBaselines = new WeakMap<Document, DocumentBaseline>();

function getBaseline(doc: Document): DocumentBaseline {
  let state = documentBaselines.get(doc);
  if (!state) {
    state = {
      originalTexts: new Map(),
      originalFullTextFallback: new Map(),
      originalAttrs: new Map(),
      originalParentOrder: new Map(),
      clonedNodes: new Map(),
      addedNodes: new Map(),
      replacedIcons: new Map(),
    };
    documentBaselines.set(doc, state);
  }
  return state;
}

function isInsideInspector(el: Element | null): boolean {
  if (!el) return false;
  return Boolean(el.closest(`[${INSPECTOR_ROOT_ATTR}="true"]`));
}

function slugify(input: string, maxLen = 28): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen);
}

function cleanSnippet(text: string | null | undefined, maxLen = 64): string {
  if (!text) return '';
  const compact = text.replace(/\s+/g, ' ').trim();
  return compact.length > maxLen ? `${compact.slice(0, maxLen - 1)}…` : compact;
}

function camelToKebab(prop: string): string {
  if (prop.startsWith('--')) return prop;
  return prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

function escapeAttrValue(val: string): string {
  return val.replace(/["\\]/g, '');
}

function isGridContainer(el: Element): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const cls = typeof el.className === 'string' ? el.className : '';
  if (/\bgrid\b/.test(cls)) return true;
  try {
    const win = el.ownerDocument.defaultView;
    if (win && win.getComputedStyle(el).display === 'grid') return true;
  } catch {
    // Ignore
  }
  return false;
}

function isCardOrComponent(el: Element): boolean {
  const tag = el.tagName.toLowerCase();
  if (tag === 'article' || tag === 'form' || tag === 'nav' || tag === 'aside' || tag === 'figure') {
    return true;
  }
  if (tag === 'div' && typeof el.className === 'string') {
    const cls = el.className;
    if (
      (cls.includes('rounded-2xl') || cls.includes('rounded-3xl')) &&
      (cls.includes('border') || cls.includes('bg-'))
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Assigns deterministic, human-readable `data-rw-id` attributes across the preview document
 * without altering any classes, inline styles, or visual presentation.
 */
export function assignStableRuntimeIds(doc: Document): void {
  if (!doc.body) return;
  const usedIds = new Set<string>();

  // Preserve any existing runtime IDs first
  doc.querySelectorAll<HTMLElement>('[data-rw-id]').forEach((el) => {
    if (isInsideInspector(el)) return;
    const existing = el.getAttribute('data-rw-id');
    if (existing) usedIds.add(existing);
  });

  const claimId = (base: string): string => {
    const safeBase = base.replace(/[^a-zA-Z0-9_.:-]/g, '-') || 'el';
    if (!usedIds.has(safeBase)) {
      usedIds.add(safeBase);
      return safeBase;
    }
    let idx = 2;
    while (usedIds.has(`${safeBase}-${idx}`)) {
      idx += 1;
    }
    const unique = `${safeBase}-${idx}`;
    usedIds.add(unique);
    return unique;
  };

  // 1. Identify top-level structural landmarks & sections
  const topRegions: HTMLElement[] = [];
  const header = doc.querySelector<HTMLElement>('header');
  if (header && !isInsideInspector(header)) topRegions.push(header);

  const mainSections = Array.from(doc.querySelectorAll<HTMLElement>('main section')).filter(
    (el) => !isInsideInspector(el)
  );
  topRegions.push(...mainSections);

  const footer = doc.querySelector<HTMLElement>('footer');
  if (footer && !isInsideInspector(footer)) topRegions.push(footer);

  // Fallback for pages where main has direct div blocks instead of <section>
  if (mainSections.length === 0) {
    const main = doc.querySelector<HTMLElement>('main');
    if (main) {
      const container = main.firstElementChild instanceof HTMLElement ? main.firstElementChild : main;
      Array.from(container.children).forEach((child) => {
        if (child instanceof HTMLElement && !isInsideInspector(child)) {
          topRegions.push(child);
        }
      });
    }
  }

  topRegions.forEach((region, idx) => {
    if (!region.getAttribute('data-rw-id')) {
      const tag = region.tagName.toLowerCase();
      let candidate = region.id ? region.id : '';
      if (!candidate) {
        if (tag === 'header') {
          candidate = 'site-navbar';
        } else if (tag === 'footer') {
          candidate = 'site-footer';
        } else {
          const heading = region.querySelector('h1, h2, h3');
          const slug = slugify(heading?.textContent || '');
          candidate = slug ? `section-${slug}` : `section-${idx + 1}`;
        }
      }
      region.setAttribute('data-rw-id', claimId(candidate));
    }
  });

  // 2. Assign stable deterministic IDs to interactive, typographic, media, grid, and card elements within each region
  const tagSelectors =
    'h1, h2, h3, h4, h5, h6, p, a, button, img, article, form, nav, ul, div';

  topRegions.forEach((region) => {
    const regionId = region.getAttribute('data-rw-id') || 'section';
    const counters: Record<string, number> = {};
    const nextCounter = (key: string) => {
      counters[key] = (counters[key] || 0) + 1;
      return counters[key];
    };

    const descendants = Array.from(region.querySelectorAll<HTMLElement>(tagSelectors));
    for (const el of descendants) {
      if (isInsideInspector(el) || el.getAttribute('data-rw-id')) continue;
      const tag = el.tagName.toLowerCase();

      if (el.id) {
        el.setAttribute('data-rw-id', claimId(el.id));
        continue;
      }

      if (tag === 'div') {
        if (isGridContainer(el)) {
          el.setAttribute('data-rw-id', claimId(`${regionId}__grid-${nextCounter('grid')}`));
        } else if (isCardOrComponent(el)) {
          el.setAttribute('data-rw-id', claimId(`${regionId}__card-${nextCounter('card')}`));
        }
        continue;
      }

      const roleKey =
        tag === 'button' || tag === 'a'
          ? 'btn'
          : tag === 'img'
          ? 'img'
          : tag === 'article'
          ? 'card'
          : tag;

      el.setAttribute('data-rw-id', claimId(`${regionId}__${roleKey}-${nextCounter(roleKey)}`));
    }
  });
}

export function ensureElementRuntimeId(el: HTMLElement): string {
  const existing = el.getAttribute('data-rw-id');
  if (existing) return existing;
  const doc = el.ownerDocument;
  assignStableRuntimeIds(doc);
  const assigned = el.getAttribute('data-rw-id');
  if (assigned) return assigned;

  // Assign deterministic fallback for deeply nested elements clicked directly
  const parentSection = el.closest<HTMLElement>('[data-rw-id]');
  const prefix = parentSection?.getAttribute('data-rw-id') || 'page';
  const tag = el.tagName.toLowerCase();
  let idx = 1;
  while (doc.querySelector(`[data-rw-id="${escapeAttrValue(`${prefix}__${tag}-x${idx}`)}"]`)) {
    idx += 1;
  }
  const id = `${prefix}__${tag}-x${idx}`;
  el.setAttribute('data-rw-id', id);
  return id;
}

const CAPTURED_STYLE_PROPS = [
  'color',
  'backgroundColor',
  'backgroundImage',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'letterSpacing',
  'textAlign',
  'paddingTop',
  'paddingBottom',
  'paddingLeft',
  'paddingRight',
  'marginTop',
  'marginBottom',
  'borderRadius',
  'borderColor',
  'boxShadow',
  'display',
  'gridTemplateColumns',
  'gap',
  'maxWidth',
];

function buildSanitizedHtmlSnippet(el: HTMLElement): string {
  try {
    const clone = el.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('[data-rw-inspector-ui], script, style, iframe').forEach((n) => n.remove());
    const raw = clone.outerHTML.replace(/\s+/g, ' ').trim();
    return raw.slice(0, 600);
  } catch {
    return `<${el.tagName.toLowerCase()}>`;
  }
}

function buildSectionHierarchy(el: HTMLElement): string[] {
  const path: string[] = [];
  let cur: HTMLElement | null = el;
  let guard = 0;
  while (cur && guard < 8) {
    const rw = cur.getAttribute('data-rw-id');
    const tag = cur.tagName.toLowerCase();
    if (rw) {
      path.unshift(`${tag}#${rw}`);
    } else if (tag === 'main' || tag === 'section' || tag === 'header' || tag === 'footer' || tag === 'nav') {
      path.unshift(tag);
    }
    cur = cur.parentElement;
    guard += 1;
  }
  return path;
}

function extractSingleElementSnapshot(
  selectedEl: HTMLElement,
  win: Window | null,
  pagePath: string,
  pageLabel: string,
  currentUrl: string,
  pendingOps: RuntimeEditOperation[]
): RuntimeSelectedElementSnapshot {
  const rwId = ensureElementRuntimeId(selectedEl);
  const rect = selectedEl.getBoundingClientRect();
  const computedStyles: Record<string, string> = {};
  let alignment = '';
  let margins = '';
  let padding = '';
  if (win) {
    const cs = win.getComputedStyle(selectedEl);
    for (const prop of CAPTURED_STYLE_PROPS) {
      const val = cs.getPropertyValue(camelToKebab(prop));
      if (val) computedStyles[prop] = val;
    }
    alignment = [cs.textAlign, cs.justifyContent, cs.alignItems].filter(Boolean).join(' / ');
    margins = `${cs.marginTop} ${cs.marginRight} ${cs.marginBottom} ${cs.marginLeft}`;
    padding = `${cs.paddingTop} ${cs.paddingRight} ${cs.paddingBottom} ${cs.paddingLeft}`;
  }
  const parentSec = selectedEl.closest<HTMLElement>(
    'section[data-rw-id], header[data-rw-id], footer[data-rw-id]'
  );
  const parentComponentEl =
    selectedEl.parentElement?.closest<HTMLElement>('[data-rw-id]') || parentSec;

  const childElements: RuntimeSelectedElementSnapshot['childElements'] = [];
  selectedEl.querySelectorAll<HTMLElement>('[data-rw-id]').forEach((ch) => {
    if (childElements.length >= 14 || isInsideInspector(ch)) return;
    const cTag = ch.tagName.toLowerCase();
    childElements.push({
      rwId: ch.getAttribute('data-rw-id') || '',
      tag: cTag,
      role: isGridContainer(ch)
        ? 'Grid Container'
        : cTag === 'img'
        ? 'Image'
        : cTag === 'video'
        ? 'Video'
        : /^h[1-6]$/.test(cTag)
        ? `Heading (${cTag.toUpperCase()})`
        : cTag === 'button' || cTag === 'a'
        ? 'Button / Link'
        : cTag,
      textSnippet:
        cTag === 'img' || cTag === 'video'
          ? cleanSnippet(ch.getAttribute('alt') || ch.getAttribute('src') || ch.getAttribute('poster'), 44)
          : cleanSnippet(ch.textContent, 44),
    });
  });

  const imgNode =
    selectedEl.tagName.toLowerCase() === 'img'
      ? selectedEl
      : selectedEl.querySelector<HTMLImageElement>('img');
  const videoNode =
    selectedEl.tagName.toLowerCase() === 'video'
      ? selectedEl
      : selectedEl.querySelector<HTMLVideoElement>('video');

  const currentProps: Record<string, string> = {};
  for (const attr of Array.from(selectedEl.attributes)) {
    if (
      attr.name === 'role' ||
      attr.name === 'aria-label' ||
      attr.name === 'type' ||
      attr.name === 'target' ||
      attr.name === 'data-rw-registered-template'
    ) {
      currentProps[attr.name] = attr.value.slice(0, 120);
    }
  }

  const elementPendingOps = pendingOps.filter((op) => op.targetElementId === rwId);
  const responsiveProperties: Record<string, Record<string, string>> = {};
  for (const op of elementPendingOps) {
    if (op.responsiveScope && op.responsiveScope !== 'all') {
      if (!responsiveProperties[op.responsiveScope]) responsiveProperties[op.responsiveScope] = {};
      responsiveProperties[op.responsiveScope][op.propertyName] = op.proposedValue;
    }
  }

  const tagLower = selectedEl.tagName.toLowerCase();
  const componentName =
    selectedEl.getAttribute('data-rw-registered-template') ||
    (rwId.startsWith('site-navbar')
      ? 'Navbar'
      : rwId.startsWith('site-footer')
      ? 'Footer'
      : parentSec?.getAttribute('data-rw-id') || tagLower);

  return {
    rwId,
    name: cleanSnippet(selectedEl.textContent || selectedEl.getAttribute('alt') || rwId, 48),
    id: selectedEl.id ? `#${selectedEl.id}` : rwId,
    selector: `[data-rw-id="${rwId}"]`,
    type: tagLower,
    tag: `<${tagLower}>`,
    componentName,
    pageLabel,
    pagePath,
    currentUrl,
    dimensions: `${Math.round(rect.width)} × ${Math.round(rect.height)}px`,
    textContent: cleanSnippet(selectedEl.textContent, 260),
    href: selectedEl.getAttribute('href') || undefined,
    src: videoNode?.getAttribute('src') || imgNode?.getAttribute('src') || undefined,
    poster: videoNode?.getAttribute('poster') || undefined,
    alt: imgNode?.getAttribute('alt') || undefined,
    parentSectionId: parentSec?.getAttribute('data-rw-id') || undefined,
    parentComponent: parentComponentEl?.getAttribute('data-rw-id') || undefined,
    sectionHierarchy: buildSectionHierarchy(selectedEl),
    htmlStructure: buildSanitizedHtmlSnippet(selectedEl),
    currentProps,
    alignment,
    margins,
    padding,
    responsiveProperties:
      Object.keys(responsiveProperties).length > 0 ? responsiveProperties : undefined,
    pendingModifications:
      elementPendingOps.length > 0
        ? elementPendingOps.slice(-10).map((op) => ({
            id: op.id,
            modificationType: op.modificationType,
            propertyName: op.propertyName,
            proposedValue: op.proposedValue.slice(0, 120),
            responsiveScope: op.responsiveScope,
          }))
        : undefined,
    computedStyles,
    childElements,
  };
}

export function extractPageRuntimeSnapshot(
  doc: Document,
  pagePath: string,
  pageLabel: string,
  viewport: 'desktop' | 'tablet' | 'mobile',
  selectedEl: HTMLElement | null,
  selectedEls?: HTMLElement[],
  pendingOps: RuntimeEditOperation[] = []
): PageRuntimeSnapshot {
  assignStableRuntimeIds(doc);
  const win = doc.defaultView;
  const currentUrl = win?.location?.href || pagePath;

  const sectionEls: HTMLElement[] = [];
  const header = doc.querySelector<HTMLElement>('header[data-rw-id]');
  if (header && !isInsideInspector(header)) sectionEls.push(header);
  doc.querySelectorAll<HTMLElement>('main section[data-rw-id]').forEach((sec) => {
    if (!isInsideInspector(sec)) sectionEls.push(sec);
  });
  const footer = doc.querySelector<HTMLElement>('footer[data-rw-id]');
  if (footer && !isInsideInspector(footer)) sectionEls.push(footer);

  const sections: RuntimeSectionSnapshot[] = sectionEls.map((sec, idx) => {
    const rwId = sec.getAttribute('data-rw-id') || `section-${idx + 1}`;
    const tag = sec.tagName.toLowerCase();
    const heading = sec.querySelector('h1, h2, h3');
    const label =
      tag === 'header'
        ? 'Site Navigation Header'
        : tag === 'footer'
        ? 'Site Footer'
        : cleanSnippet(heading?.textContent, 52) || rwId;

    let visible = true;
    try {
      if (win && win.getComputedStyle(sec).display === 'none') visible = false;
    } catch {
      // Ignore
    }

    const childTargets: RuntimeSectionSnapshot['childTargets'] = [];
    const candidates = sec.querySelectorAll<HTMLElement>('[data-rw-id]');
    for (const child of Array.from(candidates)) {
      if (childTargets.length >= 12) break;
      if (isInsideInspector(child)) continue;
      const cId = child.getAttribute('data-rw-id') || '';
      const cTag = child.tagName.toLowerCase();
      const hasGrid = isGridContainer(child);
      const hasImage = cTag === 'img' || cTag === 'video';
      if (
        /^h[1-3]$/.test(cTag) ||
        cTag === 'button' ||
        cTag === 'a' ||
        hasImage ||
        hasGrid ||
        (cTag === 'p' && childTargets.length < 6)
      ) {
        childTargets.push({
          rwId: cId,
          tag: cTag,
          role: hasGrid
            ? 'Grid Container'
            : cTag === 'video'
            ? 'Video'
            : cTag === 'img'
            ? 'Image'
            : /^h[1-6]$/.test(cTag)
            ? `Heading (${cTag.toUpperCase()})`
            : cTag === 'button' || cTag === 'a'
            ? 'Button / Link'
            : 'Paragraph',
          textSnippet: hasImage
            ? cleanSnippet(child.getAttribute('alt') || child.getAttribute('src'), 48)
            : cleanSnippet(child.textContent, 48),
          hasImage: hasImage || undefined,
          hasGrid: hasGrid || undefined,
        });
      }
    }

    return {
      rwId,
      tag,
      label,
      orderIndex: idx,
      visible,
      childTargets,
    };
  });

  const selectedElement =
    selectedEl && selectedEl.isConnected
      ? extractSingleElementSnapshot(selectedEl, win, pagePath, pageLabel, currentUrl, pendingOps)
      : null;

  const extraSelected = Array.isArray(selectedEls)
    ? selectedEls
        .filter((el) => el && el.isConnected)
        .slice(0, 12)
        .map((el) =>
          extractSingleElementSnapshot(el, win, pagePath, pageLabel, currentUrl, pendingOps)
        )
    : undefined;

  return {
    pagePath,
    pageLabel,
    currentUrl,
    viewport,
    sections,
    selectedElement,
    selectedElements: extraSelected && extraSelected.length > 1 ? extraSelected : undefined,
  };
}

function saveOriginalText(baseline: DocumentBaseline, el: HTMLElement): void {
  if (baseline.originalTexts.has(el) || baseline.originalFullTextFallback.has(el)) return;
  const textNodes: Array<{ node: Text; text: string }> = [];
  for (const child of Array.from(el.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE && (child.textContent || '').trim()) {
      textNodes.push({ node: child as Text, text: child.textContent || '' });
    }
  }
  if (textNodes.length > 0) {
    baseline.originalTexts.set(el, textNodes);
  } else {
    baseline.originalFullTextFallback.set(el, el.textContent || '');
  }
}

function setElementTextPreservingIcons(
  baseline: DocumentBaseline,
  el: HTMLElement,
  newText: string
): void {
  saveOriginalText(baseline, el);
  const directTextNodes = Array.from(el.childNodes).filter(
    (n): n is Text => n.nodeType === Node.TEXT_NODE && (n.textContent || '').trim().length > 0
  );
  if (directTextNodes.length > 0) {
    directTextNodes[0].textContent = newText;
    for (let i = 1; i < directTextNodes.length; i += 1) {
      directTextNodes[i].textContent = '';
    }
    return;
  }
  // If element has a single span wrapper next to an icon, update that span
  const spanChild = Array.from(el.children).find(
    (c): c is HTMLElement => c.tagName.toLowerCase() === 'span' && Boolean((c.textContent || '').trim())
  );
  if (spanChild && el.querySelector('svg')) {
    saveOriginalText(baseline, spanChild);
    spanChild.textContent = newText;
    return;
  }
  el.textContent = newText;
}

function saveOriginalAttr(baseline: DocumentBaseline, el: HTMLElement, attr: string): void {
  let map = baseline.originalAttrs.get(el);
  if (!map) {
    map = new Map();
    baseline.originalAttrs.set(el, map);
  }
  if (!map.has(attr)) {
    map.set(attr, el.getAttribute(attr));
  }
}

function saveOriginalParentOrder(baseline: DocumentBaseline, parent: HTMLElement): void {
  if (baseline.originalParentOrder.has(parent)) return;
  const children = Array.from(parent.children).filter(
    (c): c is HTMLElement => c instanceof HTMLElement && !isInsideInspector(c)
  );
  baseline.originalParentOrder.set(parent, children);
}

const APPROVED_ICON_PATHS: Record<string, string[]> = {
  'arrow-right': ['M5 12h14', 'm12 5 7 7-7 7'],
  'arrow-up-right': ['M7 7h10v10', 'M7 17 17 7'],
  sparkles: [
    'M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z',
  ],
  'shield-check': ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', 'm9 12 2 2 4-4'],
  zap: ['M13 2 3 14h9l-1 8 10-12h-9l1-8z'],
  star: ['m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z'],
  'check-circle': ['M22 11.08V12a10 10 0 1 1-5.93-9.14', 'm9 11 3 3L22 4'],
  phone: ['M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z'],
  mail: ['M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z', 'm22 6-10 7L2 6'],
  rocket: ['M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z', 'm12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z'],
  layers: ['m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z', 'm2 12 10 4.5 10-4.5', 'm2 17 10 4.5 10-4.5'],
  car: ['M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2'],
  globe: ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z', 'M2 12h20'],
  bot: ['M12 8V4H8', 'M4 8h16v12H4z'],
};

function createSafeSvgIcon(doc: Document, iconName: string, className: string): SVGElement | null {
  const paths = APPROVED_ICON_PATHS[iconName];
  if (!paths) return null;
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = doc.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  if (className) svg.setAttribute('class', className);
  for (const d of paths) {
    const p = doc.createElementNS(svgNS, 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  }
  return svg;
}

/**
 * Safely creates a pre-registered ReachWick section using pure DOM APIs (zero innerHTML).
 */
function buildRegisteredSectionNode(
  doc: Document,
  config: {
    instanceId: string;
    templateId: RegisteredSectionTemplateId;
    title?: string;
    subtitle?: string;
    ctaLabel?: string;
    ctaHref?: string;
  }
): HTMLElement {
  const section = doc.createElement('section');
  section.setAttribute('data-rw-id', config.instanceId);
  section.setAttribute('data-rw-registered-template', config.templateId);

  const isDark =
    config.templateId === 'cta-banner' ||
    config.templateId === 'stats-strip' ||
    config.templateId === 'testimonial-highlight';

  section.className = isDark
    ? 'w-full py-16 lg:py-20 bg-[#101114] text-white border-b border-white/10'
    : 'w-full py-16 lg:py-20 bg-white dark:bg-[#0B0D12] text-[#101114] dark:text-white border-b border-[#E4E5E7] dark:border-white/10';

  const container = doc.createElement('div');
  container.className = 'w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10';
  section.appendChild(container);

  if (config.templateId === 'cta-banner') {
    const wrap = doc.createElement('div');
    wrap.className =
      'rounded-3xl border border-white/15 bg-gradient-to-br from-[#161922] to-[#0D0F14] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6';
    const copy = doc.createElement('div');
    copy.className = 'space-y-3 max-w-2xl';
    const h2 = doc.createElement('h2');
    h2.setAttribute('data-rw-id', `${config.instanceId}__h2-1`);
    h2.className = 'text-2xl sm:text-4xl font-extrabold tracking-tight text-white';
    h2.textContent = config.title || 'Ready to accelerate your brand & digital growth?';
    const p = doc.createElement('p');
    p.setAttribute('data-rw-id', `${config.instanceId}__p-1`);
    p.className = 'text-sm sm:text-base text-white/75 leading-relaxed';
    p.textContent =
      config.subtitle ||
      'Speak directly with our London & Lahore design and engineering studio for a tailored project quote.';
    copy.append(h2, p);

    const cta = doc.createElement('a');
    cta.setAttribute('data-rw-id', `${config.instanceId}__btn-1`);
    cta.setAttribute('href', config.ctaHref || '/contact');
    cta.className =
      'inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors shrink-0';
    cta.textContent = config.ctaLabel || 'Request a Free Quote';
    wrap.append(copy, cta);
    container.appendChild(wrap);
  } else if (config.templateId === 'stats-strip') {
    const grid = doc.createElement('div');
    grid.setAttribute('data-rw-id', `${config.instanceId}__grid-1`);
    grid.className = 'grid grid-cols-2 lg:grid-cols-4 gap-6';
    const stats = [
      { metric: '48 hrs', label: 'Initial Wrap Concept Proofs' },
      { metric: '99.4%', label: 'Print-Ready Panel Accuracy' },
      { metric: '24/7', label: 'AI Receptionist Coverage' },
      { metric: 'UK & Global', label: 'Dedicated Delivery Studios' },
    ];
    stats.forEach((st, idx) => {
      const card = doc.createElement('div');
      card.setAttribute('data-rw-id', `${config.instanceId}__card-${idx + 1}`);
      card.className = 'rounded-2xl border border-white/10 bg-white/5 p-6';
      const val = doc.createElement('p');
      val.className = 'text-3xl font-extrabold text-[#FF1935] tabular-nums';
      val.textContent = st.metric;
      const lbl = doc.createElement('p');
      lbl.className = 'text-xs font-medium text-white/70 mt-2';
      lbl.textContent = st.label;
      card.append(val, lbl);
      grid.appendChild(card);
    });
    container.appendChild(grid);
  } else if (config.templateId === 'testimonial-highlight') {
    const box = doc.createElement('div');
    box.className = 'max-w-3xl mx-auto text-center space-y-4';
    const quote = doc.createElement('blockquote');
    quote.setAttribute('data-rw-id', `${config.instanceId}__h2-1`);
    quote.className = 'text-xl sm:text-3xl font-extrabold text-white leading-snug';
    quote.textContent =
      config.title ||
      '"ReachWick delivered our fleet wrap designs in 48 hours and transformed how customers recognise our vans across London."';
    const author = doc.createElement('p');
    author.setAttribute('data-rw-id', `${config.instanceId}__p-1`);
    author.className = 'text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]';
    author.textContent = config.subtitle || 'Operations Director · Commercial Fleet Partner';
    box.append(quote, author);
    container.appendChild(box);
  } else {
    // feature-grid, split-showcase, faq-banner
    const head = doc.createElement('div');
    head.className = 'max-w-2xl mb-10 space-y-3';
    const h2 = doc.createElement('h2');
    h2.setAttribute('data-rw-id', `${config.instanceId}__h2-1`);
    h2.className = 'text-2xl sm:text-4xl font-extrabold tracking-tight';
    h2.textContent =
      config.title ||
      (config.templateId === 'faq-banner'
        ? 'Frequently Asked Questions'
        : config.templateId === 'split-showcase'
        ? 'Engineered for Measurable Results'
        : 'Key Capabilities & Highlights');
    const p = doc.createElement('p');
    p.setAttribute('data-rw-id', `${config.instanceId}__p-1`);
    p.className = 'text-sm sm:text-base text-[#555B66] dark:text-white/70';
    p.textContent =
      config.subtitle ||
      'Structured delivery combining high-impact commercial design, practical automation, and dependable engineering.';
    head.append(h2, p);

    const grid = doc.createElement('div');
    grid.setAttribute('data-rw-id', `${config.instanceId}__grid-1`);
    grid.className = 'grid grid-cols-1 md:grid-cols-3 gap-6';
    const cards = [
      { t: 'Commercial Clarity', d: 'Focused messaging and design built for immediate customer trust.' },
      { t: 'Fast Turnaround', d: 'Clear milestones, responsive proofs, and zero agency bottlenecks.' },
      { t: 'Built to Scale', d: 'Modular foundations ready for fleets, franchises, and growing teams.' },
    ];
    cards.forEach((c, idx) => {
      const card = doc.createElement('div');
      card.setAttribute('data-rw-id', `${config.instanceId}__card-${idx + 1}`);
      card.className =
        'rounded-2xl border border-[#E4E5E7] dark:border-white/10 bg-[#F8F9FB] dark:bg-[#141720] p-6 space-y-2';
      const ct = doc.createElement('h3');
      ct.className = 'text-base font-extrabold';
      ct.textContent = c.t;
      const cd = doc.createElement('p');
      cd.className = 'text-sm text-[#555B66] dark:text-white/70';
      cd.textContent = c.d;
      card.append(ct, cd);
      grid.appendChild(card);
    });
    container.append(head, grid);
  }

  return section;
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
  dark: {
    background: '#0B0D12',
    color: '#F4F6FA',
    borderColor: 'rgba(255,255,255,0.12)',
  },
  light: {
    background: '#F8F9FB',
    color: '#101114',
    borderColor: '#E3E6EC',
  },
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
  elevated: {
    boxShadow: '0 22px 50px rgba(16, 17, 20, 0.18)',
    borderRadius: '20px',
  },
  outline: {
    background: 'transparent',
    border: '2px solid #FF1935',
    boxShadow: 'none',
  },
  pill: {
    borderRadius: '9999px',
    paddingLeft: '28px',
    paddingRight: '28px',
  },
};

function restoreDocumentToBaseline(doc: Document): void {
  const baseline = getBaseline(doc);

  // 1. Remove injected runtime stylesheet
  const existingStyle = doc.getElementById(RUNTIME_STYLE_ID);
  if (existingStyle) existingStyle.remove();

  // 2. Remove cloned & registered added sections
  baseline.clonedNodes.forEach((node) => {
    if (node.isConnected) node.remove();
  });
  baseline.clonedNodes.clear();

  baseline.addedNodes.forEach((node) => {
    if (node.isConnected) node.remove();
  });
  baseline.addedNodes.clear();

  // 3. Restore original parent element ordering
  baseline.originalParentOrder.forEach((orderedChildren, parent) => {
    if (!parent.isConnected) return;
    for (const child of orderedChildren) {
      if (child.isConnected && child.parentElement === parent) {
        parent.appendChild(child);
      }
    }
  });
  baseline.originalParentOrder.clear();

  // 4. Restore replaced icons
  baseline.replacedIcons.forEach((origSvg, container) => {
    if (!container.isConnected) return;
    const currentSvg = container.querySelector('svg');
    if (currentSvg && currentSvg !== origSvg) {
      currentSvg.replaceWith(origSvg);
    }
  });
  baseline.replacedIcons.clear();

  // 5. Restore original text nodes
  baseline.originalTexts.forEach((entries, el) => {
    if (!el.isConnected) return;
    for (const entry of entries) {
      if (entry.node.parentNode === el) {
        entry.node.textContent = entry.text;
      }
    }
  });
  baseline.originalTexts.clear();

  baseline.originalFullTextFallback.forEach((text, el) => {
    if (el.isConnected) {
      el.textContent = text;
    }
  });
  baseline.originalFullTextFallback.clear();

  // 6. Restore original attributes
  baseline.originalAttrs.forEach((attrMap, el) => {
    if (!el.isConnected) return;
    attrMap.forEach((origVal, attr) => {
      if (origVal === null) {
        el.removeAttribute(attr);
      } else {
        el.setAttribute(attr, origVal);
      }
    });
  });
  baseline.originalAttrs.clear();
}

function buildSelectorForScope(
  targetId: string,
  scope: ResponsiveScope,
  useRealMediaQueries = false
): string {
  const safeId = escapeAttrValue(targetId);
  if (safeId === 'root' || safeId === ':root') {
    if (scope === 'all' || useRealMediaQueries) return ':root';
    return `html[data-rw-studio-viewport="${scope}"]`;
  }
  const base = `[data-rw-id="${safeId}"]`;
  if (scope === 'all' || useRealMediaQueries) return base;
  return `html[data-rw-studio-viewport="${scope}"] ${base}`;
}

function wrapRuleForRealMediaQuery(rule: string, scope: ResponsiveScope, useRealMediaQueries: boolean): string {
  if (!useRealMediaQueries || scope === 'all') return rule;
  if (scope === 'desktop') return `@media (min-width: 1024px) { ${rule} }`;
  if (scope === 'tablet') return `@media (min-width: 768px) and (max-width: 1023px) { ${rule} }`;
  return `@media (max-width: 767px) { ${rule} }`;
}

export function applySeoOverridesToDocument(
  doc: Document,
  pagePath: string,
  seoOverrides: SeoOverrideConfig[]
): void {
  if (!doc.head || !Array.isArray(seoOverrides) || seoOverrides.length === 0) return;
  const norm = pagePath.replace(/\/+$/, '') || '/';
  const match = seoOverrides.find((s) => (s.pagePath.replace(/\/+$/, '') || '/') === norm);
  if (!match) return;

  if (match.title && match.title.trim()) {
    doc.title = match.title.trim();
  }
  const upsertMeta = (attr: 'name' | 'property', key: string, content: string | undefined) => {
    if (!content || !content.trim()) return;
    let el = doc.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
    if (!el) {
      el = doc.createElement('meta');
      el.setAttribute(attr, key);
      doc.head.appendChild(el);
    }
    el.setAttribute('content', content.trim());
  };
  upsertMeta('name', 'description', match.description);
  upsertMeta('property', 'og:title', match.ogTitle || match.title);
  upsertMeta('property', 'og:description', match.ogDescription || match.description);
  upsertMeta('property', 'og:image', match.ogImage);
}

export function applyRuntimeOperationsToDocument(
  doc: Document,
  options: {
    pagePath: string;
    viewport: 'desktop' | 'tablet' | 'mobile';
    operations: RuntimeEditOperation[];
    showOriginal?: boolean;
    useRealMediaQueries?: boolean;
  }
): { appliedCount: number; missingTargets: string[] } {
  if (!doc.body) return { appliedCount: 0, missingTargets: [] };

  const useRealMq = Boolean(options.useRealMediaQueries);
  assignStableRuntimeIds(doc);
  if (!useRealMq) {
    doc.documentElement.setAttribute('data-rw-studio-viewport', options.viewport);
  }

  // Always start from clean original baseline so Undo / Reject / Reset / Before-After are 100% deterministic
  restoreDocumentToBaseline(doc);

  if (options.showOriginal || options.operations.length === 0) {
    return { appliedCount: 0, missingTargets: [] };
  }

  const cssRules: string[] = [];
  const pushScopedRule = (rule: string, scope: ResponsiveScope) => {
    cssRules.push(wrapRuleForRealMediaQuery(rule, scope, useRealMq));
  };

  const baseline = getBaseline(doc);
  const normalizedPage = options.pagePath.replace(/\/+$/, '') || '/';
  const relevantOps = options.operations.filter((op) => {
    const opPage = (op.targetPageId || '/').replace(/\/+$/, '') || '/';
    return (
      opPage === normalizedPage ||
      op.modificationType === 'updateDesignToken' ||
      op.targetElementId.startsWith('site-navbar') ||
      op.targetElementId.startsWith('site-footer')
    );
  });

  const missingTargets: string[] = [];
  let appliedCount = 0;

  const findTarget = (rwId: string): HTMLElement | null => {
    const safe = escapeAttrValue(rwId);
    const byRw = doc.querySelector<HTMLElement>(`[data-rw-id="${safe}"]`);
    if (byRw && !isInsideInspector(byRw)) return byRw;
    const byId = doc.getElementById(safe);
    if (byId && !isInsideInspector(byId)) {
      byId.setAttribute('data-rw-id', safe);
      return byId;
    }
    return null;
  };

  for (const op of relevantOps) {
    if (op.modificationType === 'updateDesignToken') {
      const sel = buildSelectorForScope(op.targetElementId || 'root', op.responsiveScope, useRealMq);
      pushScopedRule(`${sel} { ${op.propertyName}: ${op.proposedValue}; }`, op.responsiveScope);
      appliedCount += 1;
      continue;
    }

    if (op.modificationType === 'duplicateSection') {
      const source = findTarget(op.targetElementId);
      if (!source || !source.parentElement) {
        missingTargets.push(op.targetElementId);
        continue;
      }
      const cloneId = op.proposedValue;
      const clone = source.cloneNode(true) as HTMLElement;
      clone.removeAttribute('id');
      clone.setAttribute('data-rw-id', cloneId);
      clone.querySelectorAll<HTMLElement>('[data-rw-id]').forEach((child, idx) => {
        const origChildId = child.getAttribute('data-rw-id') || `el-${idx + 1}`;
        const suffix = origChildId.includes('__')
          ? origChildId.slice(origChildId.indexOf('__'))
          : `__child-${idx + 1}`;
        child.removeAttribute('id');
        child.setAttribute('data-rw-id', `${cloneId}${suffix}`);
      });
      source.parentElement.insertBefore(clone, source.nextSibling);
      baseline.clonedNodes.set(cloneId, clone);
      appliedCount += 1;
      continue;
    }

    if (op.modificationType === 'addRegisteredSection') {
      const anchor = findTarget(op.targetElementId);
      const fallbackMain = doc.querySelector<HTMLElement>('main > div') || doc.querySelector<HTMLElement>('main');
      const parent = anchor?.parentElement || fallbackMain;
      if (!parent) {
        missingTargets.push(op.targetElementId);
        continue;
      }
      try {
        const cfg = JSON.parse(op.proposedValue) as {
          instanceId: string;
          templateId: RegisteredSectionTemplateId;
          position?: string;
          title?: string;
          subtitle?: string;
          ctaLabel?: string;
          ctaHref?: string;
        };
        const newSection = buildRegisteredSectionNode(doc, cfg);
        if (anchor && anchor.parentElement === parent) {
          if (cfg.position === 'before') {
            parent.insertBefore(newSection, anchor);
          } else {
            parent.insertBefore(newSection, anchor.nextSibling);
          }
        } else {
          parent.appendChild(newSection);
        }
        baseline.addedNodes.set(cfg.instanceId, newSection);
        appliedCount += 1;
      } catch {
        missingTargets.push(op.targetElementId);
      }
      continue;
    }

    const target = findTarget(op.targetElementId);
    if (!target) {
      missingTargets.push(op.targetElementId);
      continue;
    }

    if (op.modificationType === 'reorderSection') {
      const parent = target.parentElement;
      if (!parent) {
        missingTargets.push(op.targetElementId);
        continue;
      }
      saveOriginalParentOrder(baseline, parent);
      try {
        const parsed = JSON.parse(op.proposedValue) as {
          position: 'before' | 'after' | 'first' | 'last' | 'up' | 'down';
          referenceId?: string;
        };
        if (parsed.position === 'first') {
          parent.insertBefore(target, parent.firstElementChild);
        } else if (parsed.position === 'last') {
          parent.appendChild(target);
        } else if (parsed.position === 'up' && target.previousElementSibling) {
          parent.insertBefore(target, target.previousElementSibling);
        } else if (parsed.position === 'down' && target.nextElementSibling) {
          parent.insertBefore(target, target.nextElementSibling.nextSibling);
        } else if (parsed.referenceId) {
          const refEl = findTarget(parsed.referenceId);
          if (refEl && refEl.parentElement === parent && refEl !== target) {
            if (parsed.position === 'before') {
              parent.insertBefore(target, refEl);
            } else {
              parent.insertBefore(target, refEl.nextSibling);
            }
          }
        }
        appliedCount += 1;
      } catch {
        missingTargets.push(op.targetElementId);
      }
      continue;
    }

    if (op.modificationType === 'toggleVisibility' || op.modificationType === 'removeSection') {
      const sel = buildSelectorForScope(op.targetElementId, op.responsiveScope, useRealMq);
      if (op.modificationType === 'removeSection' || op.proposedValue === 'false') {
        pushScopedRule(`${sel} { display: none !important; }`, op.responsiveScope);
      } else {
        pushScopedRule(`${sel} { display: revert !important; visibility: visible !important; }`, op.responsiveScope);
      }
      appliedCount += 1;
      continue;
    }

    if (op.modificationType === 'updateContent') {
      if (op.propertyName === 'text' || op.propertyName === 'label') {
        setElementTextPreservingIcons(baseline, target, op.proposedValue);
        appliedCount += 1;
      } else if (op.propertyName === 'href') {
        const linkEl =
          target.tagName.toLowerCase() === 'a' ? target : target.querySelector<HTMLElement>('a');
        if (linkEl) {
          saveOriginalAttr(baseline, linkEl, 'href');
          linkEl.setAttribute('href', op.proposedValue);
          appliedCount += 1;
        }
      } else if (op.propertyName === 'src') {
        const videoEl =
          target.tagName.toLowerCase() === 'video'
            ? target
            : target.querySelector<HTMLVideoElement>('video');
        const imgEl =
          target.tagName.toLowerCase() === 'img'
            ? target
            : target.querySelector<HTMLElement>('img');
        if (videoEl && (target.tagName.toLowerCase() === 'video' || !imgEl)) {
          saveOriginalAttr(baseline, videoEl, 'src');
          videoEl.setAttribute('src', op.proposedValue);
          const srcTag = videoEl.querySelector<HTMLElement>('source');
          if (srcTag) {
            saveOriginalAttr(baseline, srcTag, 'src');
            srcTag.setAttribute('src', op.proposedValue);
          }
          appliedCount += 1;
        } else if (imgEl) {
          saveOriginalAttr(baseline, imgEl, 'src');
          imgEl.setAttribute('src', op.proposedValue);
          appliedCount += 1;
        } else {
          // If target is a container without an <img>/<video>, apply as background image cleanly
          const sel = buildSelectorForScope(op.targetElementId, op.responsiveScope, useRealMq);
          pushScopedRule(
            `${sel} { background-image: url("${op.proposedValue}") !important; background-size: cover !important; background-position: center !important; }`,
            op.responsiveScope
          );
          appliedCount += 1;
        }
      } else if (op.propertyName === 'poster') {
        const videoEl =
          target.tagName.toLowerCase() === 'video'
            ? target
            : target.querySelector<HTMLElement>('video');
        if (videoEl) {
          saveOriginalAttr(baseline, videoEl, 'poster');
          videoEl.setAttribute('poster', op.proposedValue);
          appliedCount += 1;
        }
      } else if (op.propertyName === 'alt') {
        const imgEl =
          target.tagName.toLowerCase() === 'img'
            ? target
            : target.querySelector<HTMLElement>('img');
        if (imgEl) {
          saveOriginalAttr(baseline, imgEl, 'alt');
          imgEl.setAttribute('alt', op.proposedValue);
          appliedCount += 1;
        }
      } else if (op.propertyName === 'placeholder' || op.propertyName === 'ariaLabel') {
        const attrName = op.propertyName === 'ariaLabel' ? 'aria-label' : 'placeholder';
        saveOriginalAttr(baseline, target, attrName);
        target.setAttribute(attrName, op.proposedValue);
        appliedCount += 1;
      } else if (op.propertyName === 'icon') {
        const existingSvg = target.querySelector('svg');
        if (existingSvg) {
          if (!baseline.replacedIcons.has(target)) {
            baseline.replacedIcons.set(target, existingSvg);
          }
          const replacement = createSafeSvgIcon(
            doc,
            op.proposedValue,
            existingSvg.getAttribute('class') || 'w-4 h-4'
          );
          if (replacement) {
            existingSvg.replaceWith(replacement);
            appliedCount += 1;
          }
        }
      }
      continue;
    }

    if (op.modificationType === 'updateStyle' || op.modificationType === 'updateResponsiveStyle') {
      const sel = buildSelectorForScope(op.targetElementId, op.responsiveScope, useRealMq);
      const cssProp = camelToKebab(op.propertyName);
      if (op.propertyName === 'gridTemplateColumns') {
        pushScopedRule(
          `${sel} { display: grid !important; ${cssProp}: ${op.proposedValue} !important; }`,
          op.responsiveScope
        );
      } else if (op.propertyName === 'color' && /^h[1-6]$/i.test(target.tagName)) {
        pushScopedRule(`${sel}, ${sel} span { color: ${op.proposedValue} !important; }`, op.responsiveScope);
      } else {
        pushScopedRule(`${sel} { ${cssProp}: ${op.proposedValue} !important; }`, op.responsiveScope);
      }
      appliedCount += 1;
      continue;
    }

    if (op.modificationType === 'updateComponentProps') {
      const sel = buildSelectorForScope(op.targetElementId, op.responsiveScope, useRealMq);
      if (op.propertyName === 'variant') {
        const preset = COMPONENT_VARIANT_CSS[op.proposedValue];
        if (preset) {
          const decls = Object.entries(preset)
            .map(([k, v]) => `${camelToKebab(k)}: ${v} !important;`)
            .join(' ');
          pushScopedRule(`${sel} { ${decls} }`, op.responsiveScope);
          appliedCount += 1;
        }
      } else if (op.propertyName === 'columns') {
        const cols = Number(op.proposedValue);
        if (cols >= 1 && cols <= 6) {
          pushScopedRule(
            `${sel} { display: grid !important; grid-template-columns: repeat(${cols}, minmax(0, 1fr)) !important; }`,
            op.responsiveScope
          );
          appliedCount += 1;
        }
      } else if (op.propertyName === 'align') {
        pushScopedRule(`${sel} { text-align: ${op.proposedValue} !important; }`, op.responsiveScope);
        appliedCount += 1;
      } else if (op.propertyName === 'gap') {
        pushScopedRule(`${sel} { gap: ${op.proposedValue} !important; }`, op.responsiveScope);
        appliedCount += 1;
      } else if (op.propertyName === 'containerWidth') {
        pushScopedRule(
          `${sel} { max-width: ${op.proposedValue} !important; margin-left: auto !important; margin-right: auto !important; }`,
          op.responsiveScope
        );
        appliedCount += 1;
      } else if (op.propertyName === 'ctaLabel') {
        const btn =
          target.tagName.toLowerCase() === 'a' || target.tagName.toLowerCase() === 'button'
            ? target
            : target.querySelector<HTMLElement>('a, button');
        if (btn) {
          setElementTextPreservingIcons(baseline, btn, op.proposedValue);
          appliedCount += 1;
        }
      } else if (op.propertyName === 'ctaHref') {
        const link =
          target.tagName.toLowerCase() === 'a' ? target : target.querySelector<HTMLElement>('a');
        if (link) {
          saveOriginalAttr(baseline, link, 'href');
          link.setAttribute('href', op.proposedValue);
          appliedCount += 1;
        }
      } else if (op.propertyName === 'imageUrl') {
        const img =
          target.tagName.toLowerCase() === 'img'
            ? target
            : target.querySelector<HTMLElement>('img');
        if (img) {
          saveOriginalAttr(baseline, img, 'src');
          img.setAttribute('src', op.proposedValue);
          appliedCount += 1;
        }
      } else if (op.propertyName === 'animationPreset') {
        if (op.proposedValue === 'none') {
          pushScopedRule(
            `${sel}, ${sel} * { animation-play-state: paused !important; transition-duration: 0ms !important; }`,
            op.responsiveScope
          );
        } else if (op.proposedValue === 'snappy') {
          pushScopedRule(
            `${sel} { transition: all 160ms cubic-bezier(0.22, 1, 0.36, 1) !important; }`,
            op.responsiveScope
          );
        } else {
          pushScopedRule(
            `${sel} { transition: all 360ms cubic-bezier(0.22, 1, 0.36, 1) !important; }`,
            op.responsiveScope
          );
        }
        appliedCount += 1;
      }
    }
  }

  if (cssRules.length > 0) {
    const styleEl = doc.createElement('style');
    styleEl.id = RUNTIME_STYLE_ID;
    styleEl.setAttribute('data-rw-studio-runtime', 'true');
    styleEl.textContent = cssRules.join('\n');
    doc.head.appendChild(styleEl);
  }

  return { appliedCount, missingTargets };
}

export interface ResponsiveLayoutIssue {
  kind: 'horizontal_overflow' | 'element_overlap' | 'broken_navigation';
  severity: 'warning' | 'error';
  message: string;
  targetId?: string;
}

/**
 * Inspects real rendered DOM geometry inside the preview iframe to detect:
 * - Horizontal overflow beyond viewport width
 * - Overlapping sibling cards / buttons / navigation items
 * - Broken responsive navigation (zero-height header, clipped nav links, or missing mobile trigger)
 */
export function detectResponsiveLayoutIssues(
  doc: Document,
  viewport: 'desktop' | 'tablet' | 'mobile' | 'custom'
): ResponsiveLayoutIssue[] {
  const win = doc.defaultView;
  if (!win) return [];
  const issues: ResponsiveLayoutIssue[] = [];
  const vw = win.innerWidth || doc.documentElement.clientWidth || 0;
  if (vw <= 0) return [];

  // 1. Horizontal overflow detection
  const scrollW = doc.documentElement.scrollWidth;
  if (scrollW > vw + 4) {
    issues.push({
      kind: 'horizontal_overflow',
      severity: 'error',
      message: `Horizontal overflow detected on ${viewport} (${scrollW}px > ${vw}px viewport).`,
    });
  }

  // 2. Responsive navigation health
  const header = doc.querySelector<HTMLElement>('header');
  if (header) {
    const hRect = header.getBoundingClientRect();
    if (hRect.height < 24 || win.getComputedStyle(header).display === 'none') {
      issues.push({
        kind: 'broken_navigation',
        severity: 'error',
        message: `Navigation header appears collapsed or hidden on ${viewport}.`,
        targetId: header.getAttribute('data-rw-id') || 'site-navbar',
      });
    } else if (hRect.right > vw + 4) {
      issues.push({
        kind: 'broken_navigation',
        severity: 'warning',
        message: `Header navigation extends past viewport edge on ${viewport} (+${Math.round(hRect.right - vw)}px).`,
        targetId: header.getAttribute('data-rw-id') || 'site-navbar',
      });
    }
    if (viewport === 'mobile') {
      const mobileTrigger = header.querySelector<HTMLElement>('button');
      if (!mobileTrigger || mobileTrigger.getBoundingClientRect().width === 0) {
        issues.push({
          kind: 'broken_navigation',
          severity: 'warning',
          message: 'Mobile navigation menu trigger is not visible on mobile viewport.',
          targetId: header.getAttribute('data-rw-id') || 'site-navbar',
        });
      }
    }
  }

  // 3. Sibling interactive / card overlap check (bounded sample for zero UI lag)
  const grids = Array.from(doc.querySelectorAll<HTMLElement>('main section [class*="grid"]')).slice(0, 10);
  for (const grid of grids) {
    if (isInsideInspector(grid)) continue;
    const children = Array.from(grid.children)
      .filter((c): c is HTMLElement => c instanceof HTMLElement && !isInsideInspector(c))
      .slice(0, 8);
    const rects = children
      .map((c) => ({ el: c, r: c.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 8 && r.height > 8);
    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        const a = rects[i].r;
        const b = rects[j].r;
        const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (overlapX > 6 && overlapY > 6) {
          issues.push({
            kind: 'element_overlap',
            severity: 'warning',
            message: `Overlapping sibling elements detected inside ${grid.getAttribute('data-rw-id') || 'grid container'} on ${viewport}.`,
            targetId: rects[i].el.getAttribute('data-rw-id') || undefined,
          });
          break;
        }
      }
      if (issues.length >= 6) break;
    }
    if (issues.length >= 6) break;
  }

  return issues;
}

