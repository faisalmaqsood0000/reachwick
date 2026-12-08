import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Braces,
  Brain,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Cpu,
  Crosshair,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  GripHorizontal,
  GripVertical,
  History,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Loader2,
  LogOut,
  Maximize2,
  MessageSquare,
  Minimize2,
  Minus,
  Monitor,
  MousePointer,
  PanelLeftOpen,
  Paperclip,
  Redo2,
  RefreshCw,
  Rocket,
  RotateCcw,
  RotateCw,
  Save,
  Send,
  Server,
  ShieldAlert,
  Sliders,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Square,
  Tablet,
  Trash2,
  Undo2,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { REACHWICK_SERVICES } from '../../data/agencyData';
import { ThemeSelect, type ThemeSelectOption } from '../../components/ThemeSelect';
import { PublishingCentreModal } from '../../components/admin/PublishingCentreModal';
import { StudioComponentNavigator } from '../../components/admin/StudioComponentNavigator';
import { auth } from '../../lib/firebase';
import { syncStudioWorkspaceToFirestore } from '../../lib/cmsService';
import {
  applyRuntimeOperationsToDocument,
  applySeoOverridesToDocument,
  detectResponsiveLayoutIssues,
  ensureElementRuntimeId,
  extractPageRuntimeSnapshot,
  type ResponsiveLayoutIssue,
} from '../../lib/runtimeDomEngine';
import type {
  AiIntegrationRecord,
  IntelligenceLevel,
  ModelCapabilityInfo,
  ProviderCatalogItem,
  StudioChatAttachment,
  StudioPreferences,
} from '../../types/cms';
import type {
  DraftChangeBatch,
  ModificationScope,
  PersistedConversationMessage,
  PublishedRuntimeBundle,
  PublishingCenterOverview,
  RuntimeCreatedPageConfig,
  RuntimeEditOperation,
  RuntimeEditPlan,
  SeoOverrideConfig,
  StudioDraftWorkspace,
  StudioWorkspaceSummary,
} from '../../types/runtimeEditing';

type PreviewViewport = 'desktop' | 'tablet' | 'mobile' | 'custom';
type StudioInteractionMode = 'browse' | 'select';
type SelectionScope = 'element' | 'component' | 'section' | 'page';

const STUDIO_UI_PREFS_KEY = 'rw_studio_ui_prefs_v1';
const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const ALLOWED_DOC_MIMES = new Set([
  'text/plain',
  'text/markdown',
  'application/json',
  'text/csv',
  'text/css',
  'text/html',
]);
const ALLOWED_DOC_EXT_TO_MIME: Record<string, string> = {
  '.txt': 'text/plain',
  '.md': 'text/markdown',
  '.json': 'application/json',
  '.csv': 'text/csv',
  '.css': 'text/css',
  '.html': 'text/html',
};
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_DOC_BYTES = 256 * 1024;
const MAX_ATTACHMENTS = 3;

interface StudioUiPrefs {
  viewport?: PreviewViewport;
  customViewportWidth?: number;
  customViewportHeight?: number;
  interactionMode?: StudioInteractionMode;
  selectionScope?: SelectionScope;
  studioMode?: 'visual_edit' | 'chat_only';
  isNavigatorOpen?: boolean;
  navigatorWidth?: number;
  widgetSize?: { width: number; height: number };
}

function loadStudioUiPrefs(): StudioUiPrefs {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STUDIO_UI_PREFS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StudioUiPrefs;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

interface StudioPageOption {
  path: string;
  label: string;
  group: string;
}

interface AncestorNodeInfo {
  label: string;
  tag: string;
  scopeType: 'Section' | 'Component' | 'Element';
}

interface SelectedElementInfo {
  name: string;
  id: string;
  runtimeId: string;
  hasExplicitId: boolean;
  selector: string;
  type: string;
  tag: string;
  parentComponent: string;
  isSharedGlobal: boolean;
  affectedPagesSummary?: string;
  pageLabel: string;
  pagePath: string;
  dimensions: string;
  ancestors: AncestorNodeInfo[];
}

interface BillingSwitchAlternative {
  id: string;
  name: string;
  provider: string;
  billingMethodLabel: string;
  defaultModel: string;
}

interface BillingSwitchPrompt {
  currentBillingMethod: string;
  alternatives: BillingSwitchAlternative[];
}

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  timestamp: string;
  pagePath: string;
  viewport: PreviewViewport;
  providerLabel?: string;
  model?: string;
  intelligenceLevel?: IntelligenceLevel;
  latencyMs?: number;
  isStreaming?: boolean;
  stopped?: boolean;
  isError?: boolean;
  billingSwitch?: BillingSwitchPrompt;
  attachments?: Array<{
    id: string;
    kind: 'image' | 'screenshot' | 'document';
    name: string;
    mimeType: string;
    sizeBytes: number;
  }>;
  selectedTarget?: {
    name: string;
    id: string;
    type: string;
    tag: string;
    parentComponent?: string;
    isSharedGlobal?: boolean;
  };
  selectedTargets?: Array<{
    name: string;
    id: string;
    type: string;
    tag: string;
    parentComponent?: string;
    isSharedGlobal?: boolean;
  }>;
}

interface AdminWebsiteStudioProps {
  onOpenAiIntegrations?: () => void;
  onOpenVersionHistory?: () => void;
  onExitStudio?: () => void;
}

const INSPECTOR_ROOT_ATTR = 'data-rw-studio-inspector';

const INTELLIGENCE_LEVELS: Array<{
  id: IntelligenceLevel;
  label: string;
  description: string;
}> = [
  {
    id: 'basic',
    label: 'Basic',
    description: 'Fast responses, simple content and styling changes.',
  },
  {
    id: 'medium',
    label: 'Medium',
    description: 'Balanced reasoning, section redesign and responsive improvements.',
  },
  {
    id: 'advanced',
    label: 'Advanced',
    description: 'Complex components, coding and functionality development.',
  },
  {
    id: 'max',
    label: 'Max',
    description: 'Deep project analysis, complex development and comprehensive problem-solving.',
  },
];

const INTELLIGENCE_LABEL_MAP: Record<IntelligenceLevel, string> = {
  basic: 'Basic',
  medium: 'Medium',
  advanced: 'Advanced',
  max: 'Max',
};

const VIEWPORT_CONFIG: Record<
  PreviewViewport,
  {
    label: string;
    dimensions: string;
    frameClass: string;
  }
> = {
  desktop: {
    label: 'Desktop',
    dimensions: '100%',
    frameClass: 'w-full',
  },
  tablet: {
    label: 'Tablet',
    dimensions: '768px',
    frameClass: 'w-[768px] max-w-full',
  },
  mobile: {
    label: 'Mobile',
    dimensions: '390px',
    frameClass: 'w-[390px] max-w-full',
  },
  custom: {
    label: 'Custom',
    dimensions: 'Custom',
    frameClass: 'max-w-full',
  },
};

const QUICK_PROMPTS = [
  'Make the selected headline bolder with tighter spacing and stronger visual contrast',
  'Improve padding and readability for mobile visitors without changing desktop',
  'Change the primary CTA button styling to a sleek high-contrast pill design',
];

function formatTimeNow(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function createInitialMessages(pagePath: string): ChatMessage[] {
  return [
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Welcome to AI Website Studio. Select any element, component, or complete section in the preview and ask your connected AI provider for copy, UX, layout, or conversion advice.',
      timestamp: formatTimeNow(),
      pagePath,
      viewport: 'desktop',
    },
  ];
}

function isInspectorNode(node: EventTarget | null): boolean {
  if (!node || !(node instanceof Element)) return false;
  return Boolean(node.closest(`[${INSPECTOR_ROOT_ATTR}="true"]`));
}

function getElementTag(el: Element): string {
  return el.tagName.toLowerCase();
}

function isSectionElement(el: Element): boolean {
  const tag = getElementTag(el);
  if (tag === 'section' || tag === 'header' || tag === 'footer') return true;
  if (el.getAttribute('role') === 'banner' || el.getAttribute('role') === 'contentinfo') {
    return true;
  }
  const parentTag = el.parentElement ? getElementTag(el.parentElement) : '';
  if (parentTag === 'main' && tag === 'div') return true;
  return false;
}

function isComponentElement(el: Element): boolean {
  const tag = getElementTag(el);
  if (
    tag === 'article' ||
    tag === 'nav' ||
    tag === 'form' ||
    tag === 'aside' ||
    tag === 'figure' ||
    tag === 'table'
  ) {
    return true;
  }
  const role = el.getAttribute('role');
  if (role === 'dialog' || role === 'tablist' || role === 'tabpanel' || role === 'region') {
    return true;
  }
  if (el.hasAttribute('data-component')) return true;
  if (tag === 'div' && el.className && typeof el.className === 'string') {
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

function resolveTargetForScope(rawTarget: Element, scope: SelectionScope): HTMLElement | null {
  let start: Element | null = rawTarget;
  if (start instanceof SVGElement && start.closest('svg')) {
    start = start.closest('button, a, [role="button"]') || start.closest('svg');
  }
  if (!start || !(start instanceof HTMLElement)) {
    const htmlParent = rawTarget.closest('*');
    if (htmlParent && htmlParent instanceof HTMLElement) {
      start = htmlParent;
    } else {
      return null;
    }
  }

  const tag = getElementTag(start);
  if (tag === 'html' || tag === 'body') return null;

  if (scope === 'page') {
    const main = start.ownerDocument?.querySelector<HTMLElement>('main');
    return main || (start instanceof HTMLElement ? start : null);
  }

  if (scope === 'section') {
    let cur: Element | null = start;
    while (cur && getElementTag(cur) !== 'body' && getElementTag(cur) !== 'html') {
      if (isSectionElement(cur) && cur instanceof HTMLElement) {
        return cur;
      }
      cur = cur.parentElement;
    }
    return start instanceof HTMLElement ? start : null;
  }

  if (scope === 'component') {
    let cur: Element | null = start;
    while (cur && getElementTag(cur) !== 'body' && getElementTag(cur) !== 'html') {
      if (isComponentElement(cur) && cur instanceof HTMLElement) {
        return cur;
      }
      if (isSectionElement(cur) && cur instanceof HTMLElement) {
        return cur;
      }
      cur = cur.parentElement;
    }
    return start instanceof HTMLElement ? start : null;
  }

  // Element scope: if hovering inside an inline span/icon inside a button or link, prefer the interactive control
  const interactiveParent = start.closest('button, a');
  if (
    interactiveParent &&
    interactiveParent instanceof HTMLElement &&
    (tag === 'span' || tag === 'svg' || tag === 'path' || tag === 'strong' || tag === 'em')
  ) {
    return interactiveParent;
  }

  return start instanceof HTMLElement ? start : null;
}

function classifyElementType(el: Element): string {
  const tag = getElementTag(el);
  if (tag === 'section') return 'Section';
  if (tag === 'header') return 'Header Section';
  if (tag === 'footer') return 'Footer Section';
  if (tag === 'nav') return 'Navigation Component';
  if (tag === 'article') return 'Card / Article Component';
  if (tag === 'form') return 'Form Component';
  if (tag === 'aside') return 'Sidebar Component';
  if (tag === 'button') return 'Button';
  if (tag === 'a') return 'Link';
  if (tag === 'img' || tag === 'picture') return 'Image';
  if (tag === 'canvas') return '3D Canvas';
  if (tag === 'video') return 'Video';
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return 'Form Input';
  if (/^h[1-6]$/.test(tag)) return `Heading (${tag.toUpperCase()})`;
  if (tag === 'p') return 'Paragraph';
  if (tag === 'ul' || tag === 'ol' || tag === 'li') return 'List Element';
  if (isComponentElement(el)) return 'Component';
  if (isSectionElement(el)) return 'Section';
  return 'Element';
}

function cleanSnippet(text: string | null | undefined, maxLen = 44): string {
  if (!text) return '';
  const compact = text.replace(/\s+/g, ' ').trim();
  if (!compact) return '';
  return compact.length > maxLen ? `${compact.slice(0, maxLen - 1)}…` : compact;
}

function deriveElementName(el: HTMLElement): string {
  const tag = getElementTag(el);
  const ariaLabel = cleanSnippet(el.getAttribute('aria-label'));
  if (ariaLabel) return ariaLabel;

  const dataName =
    cleanSnippet(el.getAttribute('data-section')) ||
    cleanSnippet(el.getAttribute('data-component')) ||
    cleanSnippet(el.getAttribute('data-testid'));
  if (dataName) return dataName;

  if (tag === 'img') {
    const alt = cleanSnippet(el.getAttribute('alt'));
    return alt || 'Image Element';
  }

  if (tag === 'input' || tag === 'textarea') {
    const placeholder = cleanSnippet(el.getAttribute('placeholder'));
    const nameAttr = cleanSnippet(el.getAttribute('name'));
    return placeholder || nameAttr || 'Input Field';
  }

  if (tag === 'header') return 'Site Navigation Header';
  if (tag === 'footer') return 'Site Footer';
  if (tag === 'nav') return 'Navigation Menu';
  if (tag === 'canvas') return 'Animated 3D Hero Canvas';

  if (isSectionElement(el) || isComponentElement(el)) {
    const heading = el.querySelector('h1, h2, h3, h4');
    const headingText = cleanSnippet(heading?.textContent);
    if (headingText) {
      return isSectionElement(el) ? `${headingText}` : headingText;
    }
  }

  const directText = cleanSnippet(el.innerText || el.textContent);
  if (directText) return directText;

  if (el.id) return `#${el.id}`;
  return `<${tag}> element`;
}

function buildUniqueSelector(el: Element): string {
  if (el.id) return `#${el.id}`;
  const segments: string[] = [];
  let cur: Element | null = el;
  let depth = 0;

  while (cur && depth < 4) {
    const tag = getElementTag(cur);
    if (tag === 'body' || tag === 'html') break;

    if (cur.id) {
      segments.unshift(`#${cur.id}`);
      break;
    }

    const parent: HTMLElement | null = cur.parentElement;
    if (parent) {
      const sameTagSiblings = Array.from(parent.children).filter(
        (child: Element) => getElementTag(child) === tag
      );
      if (sameTagSiblings.length > 1) {
        const index = sameTagSiblings.indexOf(cur) + 1;
        segments.unshift(`${tag}:nth-of-type(${index})`);
      } else {
        segments.unshift(tag);
      }
    } else {
      segments.unshift(tag);
    }

    if (tag === 'main' || tag === 'section' || tag === 'header' || tag === 'footer') {
      break;
    }
    cur = parent;
    depth += 1;
  }

  return segments.join(' > ') || getElementTag(el);
}

function collectAncestorChain(el: HTMLElement): {
  nodes: HTMLElement[];
  infos: AncestorNodeInfo[];
} {
  const nodes: HTMLElement[] = [];
  const infos: AncestorNodeInfo[] = [];

  let cur: HTMLElement | null = el;
  while (cur && nodes.length < 5) {
    const tag = getElementTag(cur);
    if (tag === 'body' || tag === 'html') break;

    const isRootOfSelected = cur === el;
    const interesting =
      isRootOfSelected || isSectionElement(cur) || isComponentElement(cur) || Boolean(cur.id);

    if (interesting) {
      const scopeType: 'Section' | 'Component' | 'Element' = isSectionElement(cur)
        ? 'Section'
        : isComponentElement(cur)
        ? 'Component'
        : 'Element';

      nodes.unshift(cur);
      infos.unshift({
        label: cur.id ? `#${cur.id}` : tag,
        tag,
        scopeType,
      });
    }

    if (tag === 'main') break;
    cur = cur.parentElement;
  }

  return { nodes, infos };
}

function ensureOverlayElements(doc: Document): {
  root: HTMLDivElement;
  hoverBox: HTMLDivElement;
  hoverLabel: HTMLDivElement;
  selectedBox: HTMLDivElement;
  selectedLabel: HTMLDivElement;
} {
  let root = doc.querySelector<HTMLDivElement>(`div[${INSPECTOR_ROOT_ATTR}="true"]`);
  if (!root) {
    root = doc.createElement('div');
    root.setAttribute(INSPECTOR_ROOT_ATTR, 'true');
    Object.assign(root.style, {
      position: 'fixed',
      inset: '0',
      pointerEvents: 'none',
      zIndex: '2147483647',
      overflow: 'hidden',
    });

    const createBox = (borderColor: string, fillColor: string, labelBg: string) => {
      const box = doc.createElement('div');
      Object.assign(box.style, {
        position: 'fixed',
        display: 'none',
        boxSizing: 'border-box',
        border: `2px solid ${borderColor}`,
        backgroundColor: fillColor,
        borderRadius: '4px',
        pointerEvents: 'none',
        transition: 'opacity 120ms ease',
      });

      const label = doc.createElement('div');
      Object.assign(label.style, {
        position: 'absolute',
        left: '-2px',
        top: '-24px',
        padding: '2px 7px',
        backgroundColor: labelBg,
        color: '#FFFFFF',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        fontSize: '11px',
        fontWeight: '600',
        lineHeight: '16px',
        whiteSpace: 'nowrap',
        borderRadius: '4px',
        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.25)',
        pointerEvents: 'none',
        maxWidth: '280px',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      });

      box.appendChild(label);
      return { box, label };
    };

    const hover = createBox('#2563EB', 'rgba(37, 99, 235, 0.10)', '#2563EB');
    hover.box.setAttribute('data-role', 'hover-box');
    hover.label.setAttribute('data-role', 'hover-label');

    const selected = createBox('#1D4ED8', 'rgba(29, 78, 216, 0.14)', '#1E40AF');
    selected.box.setAttribute('data-role', 'selected-box');
    selected.label.setAttribute('data-role', 'selected-label');

    root.appendChild(selected.box);
    root.appendChild(hover.box);
    doc.body.appendChild(root);
  }

  return {
    root,
    hoverBox: root.querySelector<HTMLDivElement>('[data-role="hover-box"]')!,
    hoverLabel: root.querySelector<HTMLDivElement>('[data-role="hover-label"]')!,
    selectedBox: root.querySelector<HTMLDivElement>('[data-role="selected-box"]')!,
    selectedLabel: root.querySelector<HTMLDivElement>('[data-role="selected-label"]')!,
  };
}

function positionHighlightBox(
  box: HTMLDivElement,
  label: HTMLDivElement,
  target: HTMLElement | null,
  labelText: string
): void {
  if (!target || !target.isConnected) {
    box.style.display = 'none';
    return;
  }

  const rect = target.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) {
    box.style.display = 'none';
    return;
  }

  box.style.display = 'block';
  box.style.left = `${rect.left}px`;
  box.style.top = `${rect.top}px`;
  box.style.width = `${rect.width}px`;
  box.style.height = `${rect.height}px`;
  label.textContent = labelText;

  // Keep label visible inside viewport when element sits near the top edge
  if (rect.top < 28) {
    label.style.top = '4px';
    label.style.left = '4px';
  } else {
    label.style.top = '-24px';
    label.style.left = '-2px';
  }
}

export function AdminWebsiteStudio({
  onOpenAiIntegrations,
  onOpenVersionHistory,
  onExitStudio,
}: AdminWebsiteStudioProps) {
  const initialUiPrefs = useMemo(() => loadStudioUiPrefs(), []);

  const pageOptions = useMemo<StudioPageOption[]>(() => {
    return [
      { path: '/', label: 'Home', group: 'Core' },
      { path: '/services', label: 'Services Overview', group: 'Services' },
      ...REACHWICK_SERVICES.map((svc) => ({
        path: `/services/${svc.slug}`,
        label: svc.title,
        group: 'Services',
      })),
      { path: '/solutions', label: 'Solutions', group: 'Solutions' },
      { path: '/growth-plans', label: 'Growth Plans', group: 'Services' },
      { path: '/work', label: 'Portfolio & Work', group: 'Showcase' },
      { path: '/industries', label: 'Industries', group: 'Core' },
      { path: '/about', label: 'About ReachWick', group: 'Company' },
      { path: '/insights', label: 'Insights & Blog', group: 'Editorial' },
      { path: '/faq', label: 'FAQs', group: 'Support' },
      { path: '/contact', label: 'Contact', group: 'Conversion' },
      { path: '/book-a-call', label: 'Book a Call', group: 'Conversion' },
    ];
  }, []);

  const selectOptions = useMemo<ThemeSelectOption[]>(
    () =>
      pageOptions.map((page) => ({
        value: page.path,
        label: page.label,
        sublabel: page.path,
      })),
    [pageOptions]
  );

  const [selectedPath, setSelectedPath] = useState<string>('/');
  const [liveIframePath, setLiveIframePath] = useState<string>('/');
  const [viewport, setViewport] = useState<PreviewViewport>(initialUiPrefs.viewport || 'desktop');
  const [customViewportWidth, setCustomViewportWidth] = useState<number>(
    initialUiPrefs.customViewportWidth || 1024
  );
  const [customViewportHeight, setCustomViewportHeight] = useState<number>(
    initialUiPrefs.customViewportHeight || 0
  );
  const [interactionMode, setInteractionMode] = useState<StudioInteractionMode>(
    initialUiPrefs.interactionMode || 'select'
  );
  const [selectionScope, setSelectionScope] = useState<SelectionScope>(
    initialUiPrefs.selectionScope || 'element'
  );
  const [multiSelectMode, setMultiSelectMode] = useState<boolean>(false);
  const [isFullScreenPreview, setIsFullScreenPreview] = useState<boolean>(false);
  const [isNavigatorOpen, setIsNavigatorOpen] = useState<boolean>(
    initialUiPrefs.isNavigatorOpen ?? false
  );
  const [navigatorWidth, setNavigatorWidth] = useState<number>(
    initialUiPrefs.navigatorWidth || 276
  );
  const [reloadNonce, setReloadNonce] = useState<number>(0);
  const [isFrameLoading, setIsFrameLoading] = useState<boolean>(true);
  const [previewError, setPreviewError] = useState<string>('');
  const [frameReadyTick, setFrameReadyTick] = useState<number>(0);

  const [selectedElement, setSelectedElement] = useState<SelectedElementInfo | null>(null);
  const [selectedElements, setSelectedElements] = useState<SelectedElementInfo[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>(() => createInitialMessages('/'));
  const [draft, setDraft] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);

  // Chat Attachments & Manual Model Override state
  const [attachments, setAttachments] = useState<StudioChatAttachment[]>([]);
  const [attachmentError, setAttachmentError] = useState<string>('');
  const [manualModelEntryOpen, setManualModelEntryOpen] = useState<boolean>(false);
  const [manualModelDraft, setManualModelDraft] = useState<string>('');

  // Runtime Visual Editing Engine + Persistent Draft Workspace + Publishing State
  const [studioMode, setStudioMode] = useState<'visual_edit' | 'chat_only'>(
    initialUiPrefs.studioMode || 'visual_edit'
  );
  const [publishedBundle, setPublishedBundle] = useState<PublishedRuntimeBundle | null>(null);
  const [activeWorkspace, setActiveWorkspace] = useState<StudioDraftWorkspace | null>(null);
  const [workspacesList, setWorkspacesList] = useState<StudioWorkspaceSummary[]>([]);
  const [showWorkspaceManager, setShowWorkspaceManager] = useState<boolean>(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState<string>('');
  const [committedDraftOps, setCommittedDraftOps] = useState<RuntimeEditOperation[]>([]);
  const [seoOverrides, setSeoOverrides] = useState<SeoOverrideConfig[]>([]);
  const [runtimePages, setRuntimePages] = useState<RuntimeCreatedPageConfig[]>([]);
  const [undoStack, setUndoStack] = useState<RuntimeEditOperation[][]>([]);
  const [redoStack, setRedoStack] = useState<RuntimeEditOperation[][]>([]);
  const [pendingBatch, setPendingBatch] = useState<DraftChangeBatch | null>(null);
  const [broaderApprovalPending, setBroaderApprovalPending] = useState<{
    instruction: string;
    reason: string;
    outOfScopeOps: RuntimeEditOperation[];
  } | null>(null);
  const [modificationScope, setModificationScope] = useState<ModificationScope>('element');
  const [contextPanelExpanded, setContextPanelExpanded] = useState<boolean>(false);
  const [responsiveIssues, setResponsiveIssues] = useState<ResponsiveLayoutIssue[]>([]);
  const [showBeforeOriginal, setShowBeforeOriginal] = useState<boolean>(false);
  const [showPendingDrawer, setShowPendingDrawer] = useState<boolean>(false);
  const [publishingModalOpen, setPublishingModalOpen] = useState<boolean>(false);
  const [savingDraft, setSavingDraft] = useState<boolean>(false);
  const [draftSavedNotice, setDraftSavedNotice] = useState<string>('');
  const [saveError, setSaveError] = useState<string>('');
  const [versionConflictWorkspace, setVersionConflictWorkspace] =
    useState<StudioDraftWorkspace | null>(null);
  const workspaceHydratedRef = useRef<boolean>(false);
  const lastSavedHashRef = useRef<string>('');

  // Connected AI Integrations & Studio Preferences state
  const [integrations, setIntegrations] = useState<AiIntegrationRecord[]>([]);
  const [catalog, setCatalog] = useState<ProviderCatalogItem[]>([]);
  const [loadingIntegrations, setLoadingIntegrations] = useState<boolean>(true);
  const [integrationsError, setIntegrationsError] = useState<string>('');
  const [selectedIntegrationId, setSelectedIntegrationId] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [intelligenceLevel, setIntelligenceLevel] = useState<IntelligenceLevel>('medium');
  const [modelsByIntegration, setModelsByIntegration] = useState<
    Record<string, ModelCapabilityInfo[]>
  >({});
  const [loadingModels, setLoadingModels] = useState<boolean>(false);
  const [modelsError, setModelsError] = useState<string>('');

  // Floating Draggable & Resizable AI Development Chat Widget state
  const [isWidgetMinimized, setIsWidgetMinimized] = useState<boolean>(false);
  const [isConfigOpen, setIsConfigOpen] = useState<boolean>(true);
  const [isDraggingWidget, setIsDraggingWidget] = useState<boolean>(false);
  const [widgetSize, setWidgetSize] = useState<{ width: number; height: number }>(() => {
    const saved = initialUiPrefs.widgetSize;
    if (saved && saved.width >= 320 && saved.height >= 420) {
      return {
        width: Math.min(680, Math.max(320, saved.width)),
        height: Math.min(860, Math.max(420, saved.height)),
      };
    }
    return { width: 410, height: 680 };
  });
  const [widgetPos, setWidgetPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 24, y: 96 };
    const defaultWidth = Math.min(410, Math.max(300, window.innerWidth - 24));
    return {
      x: Math.max(12, window.innerWidth - defaultWidth - 20),
      y: 96,
    };
  });

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const widgetRef = useRef<HTMLElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  });
  const hoveredDomRef = useRef<HTMLElement | null>(null);
  const selectedDomRef = useRef<HTMLElement | null>(null);
  const selectedDomListRef = useRef<HTMLElement[]>([]);
  const ancestorDomNodesRef = useRef<HTMLElement[]>([]);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);
  const prefsHydratedRef = useRef<boolean>(false);
  const preferredModelRef = useRef<string>('');

  // Persist Studio interface preferences locally (zero secrets)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const payload: StudioUiPrefs = {
        viewport,
        customViewportWidth,
        customViewportHeight,
        interactionMode,
        selectionScope,
        studioMode,
        isNavigatorOpen,
        navigatorWidth,
        widgetSize,
      };
      window.localStorage.setItem(STUDIO_UI_PREFS_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    viewport,
    customViewportWidth,
    customViewportHeight,
    interactionMode,
    selectionScope,
    studioMode,
    isNavigatorOpen,
    navigatorWidth,
    widgetSize,
  ]);

  // Escape key exits full-screen preview cleanly
  useEffect(() => {
    if (!isFullScreenPreview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullScreenPreview(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullScreenPreview]);

  // Preview Security: strictly validate origin and reject privileged postMessage attempts from iframe
  useEffect(() => {
    const ALLOWED_PREVIEW_EVENTS = new Set([
      'RW_PREVIEW_READY',
      'RW_PREVIEW_ROUTE',
      'RW_PREVIEW_ERROR',
    ]);
    const handlePreviewMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (iframeRef.current && event.source !== iframeRef.current.contentWindow) return;
      const data = event.data as Record<string, unknown> | null;
      if (!data || typeof data !== 'object') return;
      const msgType = typeof data.type === 'string' ? data.type : '';
      if (!ALLOWED_PREVIEW_EVENTS.has(msgType)) {
        // Silently reject unknown or privileged actions from preview frame
        return;
      }
      if (msgType === 'RW_PREVIEW_ERROR' && typeof data.message === 'string') {
        setPreviewError(data.message.slice(0, 300));
      } else if (msgType === 'RW_PREVIEW_ROUTE' && typeof data.path === 'string') {
        const clean = data.path.replace(/\/+$/, '') || '/';
        if (clean.startsWith('/')) {
          setLiveIframePath(clean);
        }
      }
    };
    window.addEventListener('message', handlePreviewMessage);
    return () => window.removeEventListener('message', handlePreviewMessage);
  }, []);

  const resolvedResponsiveViewport: 'desktop' | 'tablet' | 'mobile' = useMemo(() => {
    if (viewport !== 'custom') return viewport;
    if (customViewportWidth <= 520) return 'mobile';
    if (customViewportWidth <= 920) return 'tablet';
    return 'desktop';
  }, [viewport, customViewportWidth]);

  const clampWidgetPosition = useCallback(
    (x: number, y: number, minimized: boolean): { x: number; y: number } => {
      if (typeof window === 'undefined') return { x, y };
      const margin = 12;
      const measuredW = widgetRef.current?.offsetWidth;
      const measuredH = widgetRef.current?.offsetHeight;
      const width = minimized
        ? measuredW || 220
        : measuredW || Math.min(widgetSize.width, Math.max(300, window.innerWidth - 24));
      const height = minimized
        ? measuredH || 52
        : measuredH || Math.min(widgetSize.height, Math.max(360, window.innerHeight - 108));
      const maxX = Math.max(margin, window.innerWidth - width - margin);
      const maxY = Math.max(margin, window.innerHeight - height - margin);
      return {
        x: Math.min(Math.max(margin, x), maxX),
        y: Math.min(Math.max(margin, y), maxY),
      };
    },
    [widgetSize.width, widgetSize.height]
  );

  const handleWidgetResizeStart = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, edge: 'corner' | 'left') => {
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const startY = e.clientY;
      const originW = widgetSize.width;
      const originH = widgetSize.height;
      const originPosX = widgetPos.x;
      setIsDraggingWidget(true);

      const onMove = (ev: PointerEvent) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        const maxW = Math.min(680, window.innerWidth - 24);
        const maxH = Math.min(860, window.innerHeight - 90);
        if (edge === 'left') {
          const nextW = Math.min(maxW, Math.max(320, originW - dx));
          const deltaW = nextW - originW;
          setWidgetSize((prev) => ({ ...prev, width: nextW }));
          setWidgetPos((prev) => ({
            ...prev,
            x: Math.max(12, originPosX - deltaW),
          }));
        } else {
          const nextW = Math.min(maxW, Math.max(320, originW + dx));
          const nextH = Math.min(maxH, Math.max(420, originH + dy));
          setWidgetSize({ width: nextW, height: nextH });
        }
      };

      const onUp = () => {
        setIsDraggingWidget(false);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    [widgetSize.width, widgetSize.height, widgetPos.x]
  );

  // Keep floating widget cleanly inside viewport bounds on window resize or expand/minimize
  useEffect(() => {
    const syncBounds = () => {
      setWidgetPos((prev) => clampWidgetPosition(prev.x, prev.y, isWidgetMinimized));
    };
    const rafId = window.requestAnimationFrame(syncBounds);
    window.addEventListener('resize', syncBounds);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncBounds);
    };
  }, [isWidgetMinimized, clampWidgetPosition]);

  const handleWidgetDragStart = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, a, input, textarea, select')) {
        return;
      }

      e.preventDefault();
      dragStateRef.current = {
        active: true,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        originX: widgetPos.x,
        originY: widgetPos.y,
        moved: false,
      };
      setIsDraggingWidget(true);

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const drag = dragStateRef.current;
        if (!drag.active) return;
        const dx = moveEvent.clientX - drag.startX;
        const dy = moveEvent.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) > 4) {
          drag.moved = true;
        }
        const next = clampWidgetPosition(
          drag.originX + dx,
          drag.originY + dy,
          isWidgetMinimized
        );
        setWidgetPos(next);
      };

      const handlePointerUp = () => {
        const wasMoved = dragStateRef.current.moved;
        dragStateRef.current.active = false;
        setIsDraggingWidget(false);
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointercancel', handlePointerUp);

        if (isWidgetMinimized && !wasMoved) {
          setIsWidgetMinimized(false);
        }
      };

      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);
    },
    [widgetPos.x, widgetPos.y, isWidgetMinimized, clampWidgetPosition]
  );

  // Show ONLY enabled and successfully connected AI providers
  const connectedIntegrations = useMemo(
    () =>
      integrations.filter(
        (item) => item.enabled && item.connectionStatus === 'connected'
      ),
    [integrations]
  );

  const activeIntegration = useMemo(
    () => connectedIntegrations.find((item) => item.id === selectedIntegrationId) || null,
    [connectedIntegrations, selectedIntegrationId]
  );

  const catalogLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of catalog) {
      map.set(c.id, c.label);
    }
    return map;
  }, [catalog]);

  const activeModelsList = useMemo<ModelCapabilityInfo[]>(() => {
    if (!activeIntegration) return [];
    const fromDynamic = modelsByIntegration[activeIntegration.id];
    if (fromDynamic && fromDynamic.length > 0) return fromDynamic;
    if (activeIntegration.modelCapabilities && activeIntegration.modelCapabilities.length > 0) {
      return activeIntegration.modelCapabilities;
    }
    const fallbackIds = Array.from(
      new Set(
        [activeIntegration.defaultModel, ...activeIntegration.availableModels].filter(Boolean)
      )
    );
    return fallbackIds.map((id) => ({
      id,
      reasoning: false,
      coding: true,
      vision: false,
      streaming: true,
    }));
  }, [activeIntegration, modelsByIntegration]);

  const activeModelCapability = useMemo<ModelCapabilityInfo | null>(() => {
    if (!selectedModel) return null;
    return activeModelsList.find((m) => m.id === selectedModel) || null;
  }, [activeModelsList, selectedModel]);

  const loadAiIntegrations = useCallback(async () => {
    setLoadingIntegrations(true);
    setIntegrationsError('');
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        setIntegrationsError('Admin authentication required to load AI providers.');
        return;
      }

      const [integrationsRes, prefsRes] = await Promise.all([
        fetch('/api/ai-integrations', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/ai-integrations/studio-preferences', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const data = (await integrationsRes.json()) as {
        catalog?: ProviderCatalogItem[];
        items?: AiIntegrationRecord[];
        error?: string;
      };
      if (!integrationsRes.ok) {
        throw new Error(
          data.error || `Failed to load AI integrations (HTTP ${integrationsRes.status}).`
        );
      }

      const nextItems = Array.isArray(data.items) ? data.items : [];
      setCatalog(Array.isArray(data.catalog) ? data.catalog : []);
      setIntegrations(nextItems);

      // Seed initial capabilities map from integration records
      const seededCaps: Record<string, ModelCapabilityInfo[]> = {};
      for (const item of nextItems) {
        if (item.modelCapabilities && item.modelCapabilities.length > 0) {
          seededCaps[item.id] = item.modelCapabilities;
        }
      }
      setModelsByIntegration((prev) => ({ ...seededCaps, ...prev }));

      let savedPrefs: StudioPreferences | null = null;
      if (prefsRes.ok) {
        const prefsJson = (await prefsRes.json()) as { preferences?: StudioPreferences };
        if (prefsJson.preferences) {
          savedPrefs = prefsJson.preferences;
        }
      }

      if (savedPrefs?.intelligenceLevel) {
        setIntelligenceLevel(savedPrefs.intelligenceLevel);
      }

      const readyProviders = nextItems.filter(
        (item) => item.enabled && item.connectionStatus === 'connected'
      );

      setSelectedIntegrationId((prevId) => {
        if (prevId && readyProviders.some((item) => item.id === prevId)) {
          return prevId;
        }
        if (
          savedPrefs?.integrationId &&
          readyProviders.some((item) => item.id === savedPrefs!.integrationId)
        ) {
          preferredModelRef.current = savedPrefs.model || '';
          return savedPrefs.integrationId;
        }
        const defaultConnected = readyProviders.find((item) => item.isDefault);
        if (defaultConnected) {
          return defaultConnected.id;
        }
        return readyProviders[0]?.id || '';
      });

      prefsHydratedRef.current = true;
    } catch (err) {
      setIntegrationsError(
        err instanceof Error ? err.message : 'Unable to load configured AI providers.'
      );
    } finally {
      setLoadingIntegrations(false);
    }
  }, []);

  const fetchModelsForIntegration = useCallback(
    async (integrationId: string, refresh = false) => {
      if (!integrationId) return;
      setLoadingModels(true);
      setModelsError('');
      try {
        const token = await auth.currentUser?.getIdToken();
        if (!token) return;
        const url = `/api/ai-integrations/${encodeURIComponent(integrationId)}/models${
          refresh ? '?refresh=true' : ''
        }`;
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json()) as {
          ok?: boolean;
          models?: ModelCapabilityInfo[];
          defaultModel?: string;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          if (refresh) {
            setModelsError(data.error || `Could not refresh models (HTTP ${res.status}).`);
          }
          return;
        }
        const fetched = Array.isArray(data.models) ? data.models : [];
        setModelsByIntegration((prev) => ({ ...prev, [integrationId]: fetched }));
      } catch (err) {
        if (refresh) {
          setModelsError(
            err instanceof Error ? err.message : 'Failed to retrieve models from backend.'
          );
        }
      } finally {
        setLoadingModels(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadAiIntegrations();
  }, [loadAiIntegrations]);

  // Dynamically load available models whenever the selected provider changes (without clearing chat)
  useEffect(() => {
    if (!activeIntegration) {
      setSelectedModel('');
      return;
    }
    setModelsError('');
    void fetchModelsForIntegration(activeIntegration.id, false);
  }, [activeIntegration?.id, fetchModelsForIntegration]);

  // Keep selected model aligned with active provider's available models
  useEffect(() => {
    if (!activeIntegration) {
      setSelectedModel('');
      return;
    }
    const availableIds = activeModelsList.map((m) => m.id);
    setSelectedModel((prevModel) => {
      if (prevModel && availableIds.includes(prevModel)) {
        return prevModel;
      }
      if (preferredModelRef.current && availableIds.includes(preferredModelRef.current)) {
        const restored = preferredModelRef.current;
        preferredModelRef.current = '';
        return restored;
      }
      return activeIntegration.defaultModel || availableIds[0] || '';
    });
  }, [activeIntegration, activeModelsList]);

  // Persist selected provider, model, and intelligence level to backend
  useEffect(() => {
    if (!prefsHydratedRef.current) return;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const token = await auth.currentUser?.getIdToken();
          if (!token) return;
          await fetch('/api/ai-integrations/studio-preferences', {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              integrationId: selectedIntegrationId,
              model: selectedModel,
              intelligenceLevel,
            }),
          });
        } catch {
          // Non-blocking preference save
        }
      })();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [selectedIntegrationId, selectedModel, intelligenceLevel]);

  const hydrateWorkspaceState = useCallback(
    (ws: StudioDraftWorkspace, allWorkspaces?: StudioWorkspaceSummary[]) => {
      setActiveWorkspace(ws);
      if (Array.isArray(allWorkspaces)) setWorkspacesList(allWorkspaces);
      setCommittedDraftOps(ws.operations || []);
      setSeoOverrides(ws.seoOverrides || []);
      setRuntimePages(ws.runtimePages || []);
      setUndoStack(Array.isArray(ws.undoStack) ? ws.undoStack : []);
      setRedoStack(Array.isArray(ws.redoStack) ? ws.redoStack : []);
      setVersionConflictWorkspace(null);
      setSaveError('');
      if (Array.isArray(ws.conversationHistory) && ws.conversationHistory.length > 0) {
        const restored: ChatMessage[] = ws.conversationHistory.map((m) => ({
          id: m.id,
          role: m.role,
          text: m.text,
          timestamp: m.timestamp,
          pagePath: m.pagePath || '/',
          viewport: (m.viewport as PreviewViewport) || 'desktop',
          providerLabel: m.providerLabel,
          model: m.model,
          intelligenceLevel: m.intelligenceLevel as IntelligenceLevel | undefined,
        }));
        setMessages(restored);
      }
      lastSavedHashRef.current = JSON.stringify({
        id: ws.id,
        ops: ws.operations || [],
        seo: ws.seoOverrides || [],
        pages: ws.runtimePages || [],
        undoLen: (ws.undoStack || []).length,
        redoLen: (ws.redoStack || []).length,
        msgLen: (ws.conversationHistory || []).length,
      });
      workspaceHydratedRef.current = true;
    },
    []
  );

  // Hydrate persistent Studio draft workspace & active published baseline on mount
  const loadPublishingOverview = useCallback(async () => {
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) return;
      const res = await fetch('/api/studio/publishing/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as PublishingCenterOverview & { ok?: boolean };
      if (!data.ok) return;
      setPublishedBundle(data.published);
      hydrateWorkspaceState(data.workspace, data.workspaces);
    } catch {
      // Non-blocking hydration
    }
  }, [hydrateWorkspaceState]);

  useEffect(() => {
    void loadPublishingOverview();
  }, [loadPublishingOverview]);

  const serializeConversationForSave = useCallback(
    (msgs: ChatMessage[]): PersistedConversationMessage[] =>
      msgs
        .filter((m) => !m.isStreaming && m.text.trim().length > 0)
        .slice(-60)
        .map((m) => ({
          id: m.id,
          role: m.role,
          text: m.text.slice(0, 4000),
          timestamp: m.timestamp,
          pagePath: m.pagePath,
          viewport: m.viewport,
          providerLabel: m.providerLabel,
          model: m.model,
          intelligenceLevel: m.intelligenceLevel,
          selectedTargetLabel: m.selectedTarget?.name,
          attachments: m.attachments?.map((a) => ({
            name: a.name,
            kind: a.kind,
            mimeType: a.mimeType,
            sizeBytes: a.sizeBytes,
          })),
        })),
    []
  );

  const persistDraftWorkspace = useCallback(
    async (
      overrideOps?: RuntimeEditOperation[],
      overrideSeo?: SeoOverrideConfig[],
      overrideRuntimePages?: RuntimeCreatedPageConfig[],
      forceSkipVersionCheck = false
    ): Promise<boolean> => {
      setSavingDraft(true);
      setSaveError('');
      try {
        const token = await auth.currentUser?.getIdToken();
        if (!token) {
          setSaveError('Admin session required to save draft.');
          return false;
        }
        const opsToSave = overrideOps ?? committedDraftOps;
        const seoToSave = overrideSeo ?? seoOverrides;
        const pagesToSave = overrideRuntimePages ?? runtimePages;
        const serializedHistory = serializeConversationForSave(messages);

        const res = await fetch('/api/studio/workspace', {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            workspaceId: activeWorkspace?.id,
            operations: opsToSave,
            seoOverrides: seoToSave,
            runtimePages: pagesToSave,
            undoStack,
            redoStack,
            conversationHistory: serializedHistory,
            baseRevision: publishedBundle?.revision ?? 0,
            expectedVersion: forceSkipVersionCheck ? undefined : activeWorkspace?.version,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          conflict?: boolean;
          error?: string;
          workspace?: StudioDraftWorkspace;
          latestWorkspace?: StudioDraftWorkspace;
          workspaces?: StudioWorkspaceSummary[];
        };
        if (res.status === 409 && data.conflict && data.latestWorkspace) {
          setVersionConflictWorkspace(data.latestWorkspace);
          setSaveError(data.error || 'Concurrent workspace conflict detected.');
          return false;
        }
        if (!res.ok || !data.ok || !data.workspace) {
          setSaveError(data.error || `Save failed (HTTP ${res.status}).`);
          return false;
        }
        setActiveWorkspace(data.workspace);
        if (Array.isArray(data.workspaces)) setWorkspacesList(data.workspaces);
        if (overrideSeo) setSeoOverrides(overrideSeo);
        if (overrideRuntimePages) setRuntimePages(overrideRuntimePages);
        setVersionConflictWorkspace(null);
        void syncStudioWorkspaceToFirestore({
          id: data.workspace.id,
          projectId: data.workspace.projectId,
          name: data.workspace.name,
          status: data.workspace.status,
          version: data.workspace.version,
          activePagePath: liveIframePath || selectedPath,
          viewport: resolvedResponsiveViewport,
          modifiedPages: data.workspace.modifiedPages,
          operations: opsToSave,
          seoOverrides: seoToSave,
          runtimePages: pagesToSave,
          conversationHistory: serializedHistory,
        });
        lastSavedHashRef.current = JSON.stringify({
          id: data.workspace.id,
          ops: opsToSave,
          seo: seoToSave,
          pages: pagesToSave,
          undoLen: undoStack.length,
          redoLen: redoStack.length,
          msgLen: serializedHistory.length,
        });
        setDraftSavedNotice('Saved');
        window.setTimeout(() => setDraftSavedNotice(''), 2200);
        return true;
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : 'Network error while saving draft.');
        return false;
      } finally {
        setSavingDraft(false);
      }
    },
    [
      activeWorkspace?.id,
      activeWorkspace?.version,
      committedDraftOps,
      seoOverrides,
      runtimePages,
      undoStack,
      redoStack,
      messages,
      publishedBundle?.revision,
      serializeConversationForSave,
      liveIframePath,
      selectedPath,
      resolvedResponsiveViewport,
    ]
  );

  // Debounced autosave with duplicate-write suppression (Phase 7.3)
  useEffect(() => {
    if (!workspaceHydratedRef.current || isSending || versionConflictWorkspace) return;
    const serializedHistory = serializeConversationForSave(messages);
    const currentHash = JSON.stringify({
      id: activeWorkspace?.id || 'ws-primary-draft',
      ops: committedDraftOps,
      seo: seoOverrides,
      pages: runtimePages,
      undoLen: undoStack.length,
      redoLen: redoStack.length,
      msgLen: serializedHistory.length,
    });
    if (currentHash === lastSavedHashRef.current) return;
    const timer = window.setTimeout(() => {
      void persistDraftWorkspace();
    }, 750);
    return () => window.clearTimeout(timer);
  }, [
    activeWorkspace?.id,
    committedDraftOps,
    seoOverrides,
    runtimePages,
    undoStack.length,
    redoStack.length,
    messages,
    isSending,
    versionConflictWorkspace,
    persistDraftWorkspace,
    serializeConversationForSave,
  ]);

  // Keep active modification scope aligned with inspector selection mode unless user picked global/website
  useEffect(() => {
    if (modificationScope === 'global' || modificationScope === 'website') return;
    if (selectedElements.length > 1) {
      setModificationScope('multiple');
    } else if (selectedElement?.isSharedGlobal) {
      setModificationScope('global');
    } else if (selectedElement) {
      setModificationScope(selectionScope);
    } else {
      setModificationScope('page');
    }
  }, [selectedElements.length, selectedElement, selectionScope]);

  // Multi-workspace CRUD handlers (Phase 7.1)
  const handleCreateWorkspace = useCallback(async () => {
    const token = await auth.currentUser?.getIdToken();
    if (!token) return;
    const res = await fetch('/api/studio/workspaces', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newWorkspaceName.trim() || `Workspace ${workspacesList.length + 1}` }),
    });
    const data = (await res.json()) as { ok?: boolean; workspace?: StudioDraftWorkspace; workspaces?: StudioWorkspaceSummary[] };
    if (res.ok && data.ok && data.workspace) {
      setNewWorkspaceName('');
      setPendingBatch(null);
      setMessages(createInitialMessages(liveIframePath || selectedPath));
      hydrateWorkspaceState(data.workspace, data.workspaces);
    }
  }, [newWorkspaceName, workspacesList.length, liveIframePath, selectedPath, hydrateWorkspaceState]);

  const handleWorkspaceAction = useCallback(
    async (
      workspaceId: string,
      action: 'activate' | 'duplicate' | 'archive' | 'delete' | 'rename',
      name?: string
    ) => {
      const token = await auth.currentUser?.getIdToken();
      if (!token) return;
      let res: Response;
      if (action === 'delete') {
        res = await fetch(`/api/studio/workspaces/${encodeURIComponent(workspaceId)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      } else if (action === 'rename') {
        res = await fetch(`/api/studio/workspaces/${encodeURIComponent(workspaceId)}`, {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ name }),
        });
      } else {
        res = await fetch(`/api/studio/workspaces/${encodeURIComponent(workspaceId)}/${action}`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
      const data = (await res.json()) as {
        ok?: boolean;
        workspace?: StudioDraftWorkspace;
        activeWorkspace?: StudioDraftWorkspace;
        workspaces?: StudioWorkspaceSummary[];
      };
      const nextWs = data.workspace || data.activeWorkspace;
      if (res.ok && data.ok && nextWs) {
        setPendingBatch(null);
        if (!nextWs.conversationHistory || nextWs.conversationHistory.length === 0) {
          setMessages(createInitialMessages(liveIframePath || selectedPath));
        }
        hydrateWorkspaceState(nextWs, data.workspaces);
      }
    },
    [liveIframePath, selectedPath, hydrateWorkspaceState]
  );

  const handleDiscardDraftWorkspace = useCallback(async () => {
    const token = await auth.currentUser?.getIdToken();
    if (!token) return;
    const res = await fetch('/api/studio/workspace', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = (await res.json()) as { ok?: boolean; workspace?: StudioDraftWorkspace; workspaces?: StudioWorkspaceSummary[] };
    setPendingBatch(null);
    if (res.ok && data.ok && data.workspace) {
      hydrateWorkspaceState(data.workspace, data.workspaces);
    } else {
      setCommittedDraftOps([]);
      setSeoOverrides([]);
      setRuntimePages([]);
      setUndoStack([]);
      setRedoStack([]);
    }
  }, [hydrateWorkspaceState]);

  // Re-apply live published + draft + pending visual edits inside isolated preview iframe & run responsive diagnostics
  useEffect(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc || !doc.body) return;
    const mergedOps: RuntimeEditOperation[] = [
      ...(publishedBundle?.operations || []),
      ...committedDraftOps,
      ...(pendingBatch?.operations || []),
    ];
    const mergedSeo: SeoOverrideConfig[] = [
      ...(publishedBundle?.seoOverrides || []),
      ...seoOverrides,
    ];
    const pageForRender = liveIframePath || selectedPath;
    const applyAll = () => {
      const targetDoc = iframeRef.current?.contentDocument;
      if (!targetDoc?.body) return;
      applyRuntimeOperationsToDocument(targetDoc, {
        pagePath: pageForRender,
        viewport: resolvedResponsiveViewport,
        operations: mergedOps,
        showOriginal: showBeforeOriginal,
        useRealMediaQueries: false,
      });
      if (!showBeforeOriginal) {
        applySeoOverridesToDocument(targetDoc, pageForRender, mergedSeo);
      }
      setResponsiveIssues(detectResponsiveLayoutIssues(targetDoc, viewport));
    };
    applyAll();
    const t = window.setTimeout(applyAll, 340);
    return () => window.clearTimeout(t);
  }, [
    frameReadyTick,
    liveIframePath,
    selectedPath,
    resolvedResponsiveViewport,
    viewport,
    showBeforeOriginal,
    publishedBundle,
    committedDraftOps,
    pendingBatch,
    seoOverrides,
  ]);

  // Apply, Reject, Undo, Redo, Selective Revert handlers
  const handleApplyPendingBatch = useCallback(() => {
    if (!pendingBatch) return;
    const nextOps = [...committedDraftOps, ...pendingBatch.operations];
    // Extract any updateSeo / createRuntimePage ops into workspace state
    const nextSeo = [...seoOverrides];
    const nextPages = [...runtimePages];
    for (const op of pendingBatch.operations) {
      if (op.modificationType === 'updateSeo') {
        const idx = nextSeo.findIndex((s) => s.pagePath === op.targetPageId);
        if (idx >= 0) {
          nextSeo[idx] = { ...nextSeo[idx], [op.propertyName]: op.proposedValue };
        } else {
          nextSeo.push({ pagePath: op.targetPageId, [op.propertyName]: op.proposedValue } as SeoOverrideConfig);
        }
      } else if (op.modificationType === 'createRuntimePage') {
        try {
          const parsed = JSON.parse(op.proposedValue) as RuntimeCreatedPageConfig;
          const pIdx = nextPages.findIndex((p) => p.slug === parsed.slug);
          if (pIdx >= 0) nextPages[pIdx] = parsed;
          else nextPages.push(parsed);
        } catch {
          // Ignore
        }
      }
    }
    setUndoStack((prev) => [...prev.slice(-24), committedDraftOps]);
    setRedoStack([]);
    setCommittedDraftOps(nextOps);
    setSeoOverrides(nextSeo);
    setRuntimePages(nextPages);
    setPendingBatch(null);
    setBroaderApprovalPending(null);
    void persistDraftWorkspace(nextOps, nextSeo, nextPages);
  }, [pendingBatch, committedDraftOps, seoOverrides, runtimePages, persistDraftWorkspace]);

  const handleRejectPendingBatch = useCallback(() => {
    setPendingBatch(null);
    setBroaderApprovalPending(null);
  }, []);

  const handleUndoDraft = useCallback(() => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev.slice(-24), committedDraftOps]);
    setCommittedDraftOps(previous);
    setPendingBatch(null);
    void persistDraftWorkspace(previous);
  }, [undoStack, committedDraftOps, persistDraftWorkspace]);

  const handleRedoDraft = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev.slice(-24), committedDraftOps]);
    setCommittedDraftOps(next);
    setPendingBatch(null);
    void persistDraftWorkspace(next);
  }, [redoStack, committedDraftOps, persistDraftWorkspace]);

  const handleRevertOperation = useCallback(
    (opId: string) => {
      const filtered = committedDraftOps.filter((op) => op.id !== opId);
      if (filtered.length === committedDraftOps.length) return;
      setUndoStack((prev) => [...prev.slice(-24), committedDraftOps]);
      setRedoStack([]);
      setCommittedDraftOps(filtered);
      void persistDraftWorkspace(filtered);
    },
    [committedDraftOps, persistDraftWorkspace]
  );

  const handleRevertCurrentPage = useCallback(() => {
    const clean = (liveIframePath || selectedPath).replace(/\/+$/, '') || '/';
    const filteredOps = committedDraftOps.filter(
      (op) => ((op.targetPageId || '/').replace(/\/+$/, '') || '/') !== clean
    );
    const filteredSeo = seoOverrides.filter(
      (s) => ((s.pagePath || '/').replace(/\/+$/, '') || '/') !== clean
    );
    if (filteredOps.length === committedDraftOps.length && filteredSeo.length === seoOverrides.length) {
      return;
    }
    setUndoStack((prev) => [...prev.slice(-24), committedDraftOps]);
    setRedoStack([]);
    setCommittedDraftOps(filteredOps);
    setSeoOverrides(filteredSeo);
    void persistDraftWorkspace(filteredOps, filteredSeo);
  }, [liveIframePath, selectedPath, committedDraftOps, seoOverrides, persistDraftWorkspace]);

  const handleResetSelectedElement = useCallback(() => {
    const domEl = selectedDomRef.current;
    if (!domEl) return;
    const rwId = ensureElementRuntimeId(domEl);
    const filtered = committedDraftOps.filter(
      (op) => op.targetElementId !== rwId && !op.targetElementId.startsWith(`${rwId}__`)
    );
    if (filtered.length === committedDraftOps.length) return;
    setUndoStack((prev) => [...prev.slice(-24), committedDraftOps]);
    setRedoStack([]);
    setCommittedDraftOps(filtered);
    void persistDraftWorkspace(filtered);
  }, [committedDraftOps, persistDraftWorkspace]);

  // Keyboard shortcuts: Ctrl/Cmd+Z (Undo), Ctrl/Cmd+Shift+Z (Redo), Ctrl/Cmd+S (Save Draft)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void persistDraftWorkspace();
      } else if (!inInput && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedoDraft();
        } else {
          handleUndoDraft();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [persistDraftWorkspace, handleUndoDraft, handleRedoDraft]);

  // Abort any active stream on component unmount
  useEffect(() => {
    return () => {
      streamAbortRef.current?.abort();
    };
  }, []);

  const integrationSelectOptions = useMemo<ThemeSelectOption[]>(
    () =>
      connectedIntegrations.map((item) => {
        const authTag =
          item.authMethod === 'oauth_account'
            ? 'Account'
            : item.authMethod === 'server_endpoint'
            ? 'Endpoint'
            : 'API Key';
        const defaultTag = item.isDefault ? ' · Default' : '';
        return {
          value: item.id,
          label: item.name,
          sublabel: `${catalogLabelMap.get(item.provider) || item.provider} · ${authTag} · ${
            item.billingMethodLabel || 'Connected'
          }${defaultTag}`,
        };
      }),
    [connectedIntegrations, catalogLabelMap]
  );

  const modelSelectOptions = useMemo<ThemeSelectOption[]>(() => {
    return activeModelsList.map((m) => {
      const caps: string[] = [];
      if (m.reasoning) caps.push('Reasoning');
      if (m.coding) caps.push('Coding');
      if (m.vision) caps.push('Vision');
      return {
        value: m.id,
        label: m.id,
        sublabel: caps.length > 0 ? caps.join(' · ') : undefined,
      };
    });
  }, [activeModelsList]);

  const resolvePageLabel = useCallback(
    (pathname: string) => {
      const normalized = pathname.replace(/\/+$/, '') || '/';
      const found = pageOptions.find((p) => p.path === normalized);
      if (found) return found.label;
      if (normalized.startsWith('/work/')) return 'Case Study Detail';
      if (normalized.startsWith('/insights/')) return 'Blog Article';
      if (normalized.startsWith('/solutions/')) return 'Solution Detail';
      return normalized;
    },
    [pageOptions]
  );

  const activePagePath = liveIframePath || selectedPath;
  const activePageLabel = useMemo(
    () => resolvePageLabel(activePagePath),
    [activePagePath, resolvePageLabel]
  );

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  const syncSelectedDomOverlay = useCallback(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc || !doc.body) return;

    const overlays = doc.querySelector<HTMLDivElement>(`div[${INSPECTOR_ROOT_ATTR}="true"]`);
    if (!overlays) return;

    const selectedBox = overlays.querySelector<HTMLDivElement>('[data-role="selected-box"]');
    const selectedLabel = overlays.querySelector<HTMLDivElement>('[data-role="selected-label"]');
    const hoverBox = overlays.querySelector<HTMLDivElement>('[data-role="hover-box"]');
    const hoverLabel = overlays.querySelector<HTMLDivElement>('[data-role="hover-label"]');

    if (selectedBox && selectedLabel) {
      const selTarget = selectedDomRef.current;
      const selText = selTarget
        ? `Selected · ${classifyElementType(selTarget)} <${getElementTag(selTarget)}>${
            selectedDomListRef.current.length > 1
              ? ` (+${selectedDomListRef.current.length - 1})`
              : ''
          }`
        : '';
      positionHighlightBox(selectedBox, selectedLabel, selTarget, selText);
    }

    // Render secondary dashed outlines for multi-selected elements
    overlays.querySelectorAll('[data-role="multi-selected-box"]').forEach((n) => n.remove());
    if (selectedDomListRef.current.length > 1) {
      for (const extraTarget of selectedDomListRef.current) {
        if (!extraTarget.isConnected || extraTarget === selectedDomRef.current) continue;
        const rect = extraTarget.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) continue;
        const box = doc.createElement('div');
        box.setAttribute('data-role', 'multi-selected-box');
        Object.assign(box.style, {
          position: 'fixed',
          left: `${rect.left}px`,
          top: `${rect.top}px`,
          width: `${rect.width}px`,
          height: `${rect.height}px`,
          boxSizing: 'border-box',
          border: '2px dashed #0EA5E9',
          backgroundColor: 'rgba(14, 165, 233, 0.10)',
          borderRadius: '4px',
          pointerEvents: 'none',
        });
        overlays.appendChild(box);
      }
    }

    if (hoverBox && hoverLabel) {
      const hovTarget = hoveredDomRef.current;
      if (hovTarget && hovTarget !== selectedDomRef.current) {
        const hovText = `${classifyElementType(hovTarget)} · <${getElementTag(hovTarget)}>${
          hovTarget.id ? `#${hovTarget.id}` : ''
        }`;
        positionHighlightBox(hoverBox, hoverLabel, hovTarget, hovText);
      } else {
        hoverBox.style.display = 'none';
      }
    }
  }, []);

  const buildSelectedElementInfo = useCallback(
    (target: HTMLElement, currentPath: string): SelectedElementInfo => {
      const rect = target.getBoundingClientRect();
      const selector = buildUniqueSelector(target);
      const runtimeId = ensureElementRuntimeId(target);
      const hasExplicitId = Boolean(target.id);
      const { infos } = collectAncestorChain(target);

      const isSharedGlobal = Boolean(
        target.closest('header, footer, [role="banner"], [role="contentinfo"]') ||
          target.id === 'site-navbar' ||
          target.id === 'site-footer'
      );

      let parentComponent = 'Page Root';
      let cursor = target.parentElement;
      while (cursor && getElementTag(cursor) !== 'body' && getElementTag(cursor) !== 'html') {
        if (
          cursor.hasAttribute('data-rw-component') ||
          isComponentElement(cursor) ||
          isSectionElement(cursor)
        ) {
          parentComponent = deriveElementName(cursor);
          break;
        }
        cursor = cursor.parentElement;
      }

      return {
        name: deriveElementName(target),
        id: runtimeId,
        runtimeId,
        hasExplicitId,
        selector,
        type: classifyElementType(target),
        tag: `<${getElementTag(target)}>`,
        parentComponent,
        isSharedGlobal,
        affectedPagesSummary: isSharedGlobal
          ? `Shared across all ${pageOptions.length} public pages`
          : undefined,
        pageLabel: resolvePageLabel(currentPath),
        pagePath: currentPath,
        dimensions: `${Math.round(rect.width)} × ${Math.round(rect.height)}px`,
        ancestors: infos,
      };
    },
    [pageOptions.length, resolvePageLabel]
  );

  const selectDomElement = useCallback(
    (target: HTMLElement | null, appendToMulti = false) => {
      const iframe = iframeRef.current;
      const doc = iframe?.contentDocument;
      const win = iframe?.contentWindow;

      if (!target || !target.isConnected) {
        selectedDomRef.current = null;
        selectedDomListRef.current = [];
        ancestorDomNodesRef.current = [];
        setSelectedElement(null);
        setSelectedElements([]);
        syncSelectedDomOverlay();
        return;
      }

      const currentPath =
        (win?.location?.pathname || selectedPath).replace(/\/+$/, '') || '/';
      setLiveIframePath(currentPath);

      const { nodes } = collectAncestorChain(target);
      ancestorDomNodesRef.current = nodes;
      const info = buildSelectedElementInfo(target, currentPath);

      if (appendToMulti) {
        const existingIdx = selectedDomListRef.current.indexOf(target);
        if (existingIdx >= 0) {
          const nextDomList = selectedDomListRef.current.filter((el) => el !== target);
          selectedDomListRef.current = nextDomList;
          const nextPrimary = nextDomList[nextDomList.length - 1] || null;
          selectedDomRef.current = nextPrimary;
          setSelectedElements((prev) => prev.filter((item) => item.runtimeId !== info.runtimeId));
          setSelectedElement(
            nextPrimary ? buildSelectedElementInfo(nextPrimary, currentPath) : null
          );
        } else {
          const nextDomList = [...selectedDomListRef.current.slice(-9), target];
          selectedDomListRef.current = nextDomList;
          selectedDomRef.current = target;
          setSelectedElements((prev) => [
            ...prev.filter((item) => item.runtimeId !== info.runtimeId).slice(-9),
            info,
          ]);
          setSelectedElement(info);
        }
      } else {
        selectedDomRef.current = target;
        selectedDomListRef.current = [target];
        setSelectedElement(info);
        setSelectedElements([info]);
      }

      if (doc && doc.body) {
        ensureOverlayElements(doc);
        syncSelectedDomOverlay();
      }
    },
    [buildSelectedElementInfo, selectedPath, syncSelectedDomOverlay]
  );

  // Sync live route path & capture iframe runtime errors cleanly
  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    const doc = iframeRef.current?.contentDocument;
    if (!win || !doc) return;

    const syncLocation = () => {
      try {
        const nextPath = (win.location.pathname || '/').replace(/\/+$/, '') || '/';
        setLiveIframePath(nextPath);
      } catch {
        // Ignore cross-origin edge cases
      }
    };

    const handleDocClick = () => {
      window.setTimeout(syncLocation, 60);
    };

    const handleIframeError = (ev: ErrorEvent) => {
      if (ev.message && !ev.message.includes('ResizeObserver')) {
        setPreviewError(`Preview runtime error: ${ev.message.slice(0, 220)}`);
      }
    };

    const handleIframeRejection = (ev: PromiseRejectionEvent) => {
      const reason =
        ev.reason instanceof Error
          ? ev.reason.message
          : typeof ev.reason === 'string'
          ? ev.reason
          : '';
      if (reason && !reason.toLowerCase().includes('abort')) {
        setPreviewError(`Preview async error: ${reason.slice(0, 220)}`);
      }
    };

    win.addEventListener('popstate', syncLocation);
    win.addEventListener('error', handleIframeError);
    win.addEventListener('unhandledrejection', handleIframeRejection);
    doc.addEventListener('click', handleDocClick, false);
    syncLocation();

    return () => {
      win.removeEventListener('popstate', syncLocation);
      win.removeEventListener('error', handleIframeError);
      win.removeEventListener('unhandledrejection', handleIframeRejection);
      doc.removeEventListener('click', handleDocClick, false);
    };
  }, [frameReadyTick]);

  // Real DOM visual inspection listener attachment inside preview iframe (with form submit interception)
  useEffect(() => {
    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument;
    const win = iframe?.contentWindow;
    if (!doc || !win || !doc.body) return;

    if (interactionMode !== 'select') {
      hoveredDomRef.current = null;
      const existingOverlay = doc.querySelector<HTMLDivElement>(
        `div[${INSPECTOR_ROOT_ATTR}="true"]`
      );
      if (existingOverlay) {
        existingOverlay.remove();
      }
      doc.documentElement.style.cursor = '';
      return;
    }

    ensureOverlayElements(doc);
    doc.documentElement.style.cursor = 'crosshair';
    syncSelectedDomOverlay();

    const handleMouseMove = (e: MouseEvent) => {
      if (isInspectorNode(e.target)) return;
      if (!(e.target instanceof Element)) return;
      const resolved = resolveTargetForScope(e.target, selectionScope);
      hoveredDomRef.current = resolved;
      syncSelectedDomOverlay();
    };

    const handleMouseLeave = () => {
      hoveredDomRef.current = null;
      syncSelectedDomOverlay();
    };

    const interceptEvent = (e: Event) => {
      if (isInspectorNode(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    };

    const handleClick = (e: MouseEvent) => {
      if (isInspectorNode(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      if (!(e.target instanceof Element)) return;
      const resolved = resolveTargetForScope(e.target, selectionScope);
      if (resolved) {
        selectDomElement(resolved, multiSelectMode || e.shiftKey);
      }
    };

    const handleViewportShift = () => {
      syncSelectedDomOverlay();
    };

    doc.addEventListener('mousemove', handleMouseMove, true);
    doc.addEventListener('mouseleave', handleMouseLeave, true);
    doc.addEventListener('mousedown', interceptEvent, true);
    doc.addEventListener('mouseup', interceptEvent, true);
    doc.addEventListener('pointerdown', interceptEvent, true);
    doc.addEventListener('submit', interceptEvent, true);
    doc.addEventListener('click', handleClick, true);
    win.addEventListener('scroll', handleViewportShift, true);
    win.addEventListener('resize', handleViewportShift);

    return () => {
      doc.removeEventListener('mousemove', handleMouseMove, true);
      doc.removeEventListener('mouseleave', handleMouseLeave, true);
      doc.removeEventListener('mousedown', interceptEvent, true);
      doc.removeEventListener('mouseup', interceptEvent, true);
      doc.removeEventListener('pointerdown', interceptEvent, true);
      doc.removeEventListener('submit', interceptEvent, true);
      doc.removeEventListener('click', handleClick, true);
      win.removeEventListener('scroll', handleViewportShift, true);
      win.removeEventListener('resize', handleViewportShift);
      doc.documentElement.style.cursor = '';
    };
  }, [
    interactionMode,
    selectionScope,
    multiSelectMode,
    frameReadyTick,
    selectDomElement,
    syncSelectedDomOverlay,
  ]);

  // Reposition selected outline when preview viewport width switches
  useEffect(() => {
    const timer = window.setTimeout(() => {
      syncSelectedDomOverlay();
    }, 80);
    return () => window.clearTimeout(timer);
  }, [viewport, customViewportWidth, isNavigatorOpen, syncSelectedDomOverlay]);

  const handleSelectPage = (nextPath: string) => {
    if (nextPath === selectedPath && liveIframePath === nextPath) return;
    setSelectedPath(nextPath);
    setLiveIframePath(nextPath);
    setPreviewError('');
    hoveredDomRef.current = null;
    selectedDomRef.current = null;
    selectedDomListRef.current = [];
    ancestorDomNodesRef.current = [];
    setSelectedElement(null);
    setSelectedElements([]);
    setIsFrameLoading(true);
    setReloadNonce((n) => n + 1);
  };

  const handleRefreshPreview = () => {
    setPreviewError('');
    hoveredDomRef.current = null;
    selectedDomRef.current = null;
    selectedDomListRef.current = [];
    ancestorDomNodesRef.current = [];
    setSelectedElement(null);
    setSelectedElements([]);
    setIsFrameLoading(true);
    setReloadNonce((n) => n + 1);
  };

  const handleFrameLoad = () => {
    setIsFrameLoading(false);
    setPreviewError('');
    try {
      const doc = iframeRef.current?.contentDocument;
      if (!doc || !doc.body || !doc.body.innerHTML.trim()) {
        setPreviewError('Website preview rendered empty content. Try reloading the preview.');
      }
      const path =
        (iframeRef.current?.contentWindow?.location.pathname || selectedPath).replace(/\/+$/, '') ||
        '/';
      setLiveIframePath(path);
    } catch {
      setLiveIframePath(selectedPath);
    }
    setFrameReadyTick((t) => t + 1);
  };

  const handleFrameError = () => {
    setIsFrameLoading(false);
    setPreviewError(`Unable to load live preview for "${selectedPath}". Check server connectivity and reload.`);
  };

  const handleSelectGlobalComponent = (selector: 'header' | 'footer') => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const node = doc.querySelector<HTMLElement>(
      selector === 'header' ? 'header, [role="banner"]' : 'footer, [role="contentinfo"]'
    );
    if (node) {
      setInteractionMode('select');
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
      selectDomElement(node, false);
    }
  };

  const handleSelectAncestor = (index: number) => {
    const node = ancestorDomNodesRef.current[index];
    if (node && node.isConnected) {
      node.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      selectDomElement(node, false);
    }
  };

  const handleClearSelection = () => {
    selectDomElement(null);
  };

  // Secure Chat Attachments Handlers (Reference Images, Preview Screenshot, Supported Docs)
  const hasImageAttachment = useMemo(
    () => attachments.some((a) => a.kind === 'image' || a.kind === 'screenshot'),
    [attachments]
  );

  const isVisionBlocked = useMemo(
    () => hasImageAttachment && Boolean(activeModelCapability && !activeModelCapability.vision),
    [hasImageAttachment, activeModelCapability]
  );

  const handleImageFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAttachmentError('');

    if (attachments.length >= MAX_ATTACHMENTS) {
      setAttachmentError(`Maximum ${MAX_ATTACHMENTS} attachments allowed per message.`);
      return;
    }
    if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
      setAttachmentError(
        `Unsupported image format "${file.type || file.name}". Allowed: PNG, JPEG, WEBP, GIF.`
      );
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setAttachmentError(`Image "${file.name}" exceeds the 4 MB size limit.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl.startsWith('data:image/')) {
        setAttachmentError('Could not read image attachment safely.');
        return;
      }
      setAttachments((prev) => [
        ...prev,
        {
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'image',
          name: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          data: dataUrl,
        },
      ]);
    };
    reader.readAsDataURL(file);
  };

  const handleDocumentFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAttachmentError('');

    if (attachments.length >= MAX_ATTACHMENTS) {
      setAttachmentError(`Maximum ${MAX_ATTACHMENTS} attachments allowed per message.`);
      return;
    }
    const extMatch = file.name.toLowerCase().match(/\.[a-z0-9]+$/);
    const inferredMime =
      (file.type && ALLOWED_DOC_MIMES.has(file.type) ? file.type : '') ||
      (extMatch ? ALLOWED_DOC_EXT_TO_MIME[extMatch[0]] || '' : '');
    if (!inferredMime || !ALLOWED_DOC_MIMES.has(inferredMime)) {
      setAttachmentError(
        `Unsupported file "${file.name}". Allowed document formats: .txt, .md, .json, .csv, .css, .html.`
      );
      return;
    }
    if (file.size > MAX_DOC_BYTES) {
      setAttachmentError(`Document "${file.name}" exceeds the 256 KB limit.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setAttachments((prev) => [
        ...prev,
        {
          id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'document',
          name: file.name,
          mimeType: inferredMime,
          sizeBytes: file.size,
          data: text,
        },
      ]);
    };
    reader.readAsText(file);
  };

  const handleCapturePreviewScreenshot = () => {
    setAttachmentError('');
    if (attachments.length >= MAX_ATTACHMENTS) {
      setAttachmentError(`Maximum ${MAX_ATTACHMENTS} attachments allowed per message.`);
      return;
    }
    try {
      const iframeDoc = iframeRef.current?.contentDocument;
      const canvas = document.createElement('canvas');
      canvas.width = 960;
      canvas.height = 540;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setAttachmentError('Canvas screenshot capture is unavailable in this browser.');
        return;
      }

      // Render structured high-contrast viewport wireframe snapshot of live preview DOM
      ctx.fillStyle = '#0B0D14';
      ctx.fillRect(0, 0, 960, 540);
      ctx.fillStyle = '#181B24';
      ctx.fillRect(0, 0, 960, 44);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText(
        `ReachWick Preview Snapshot — ${activePageLabel} (${activePagePath}) · ${viewport.toUpperCase()}`,
        18,
        28
      );

      let y = 76;
      const headings = iframeDoc
        ? Array.from(iframeDoc.querySelectorAll('h1, h2, h3, button, a'))
            .slice(0, 12)
            .map((el) => ({
              tag: el.tagName.toLowerCase(),
              text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 82),
            }))
            .filter((item) => item.text.length > 0)
        : [];

      if (selectedElement) {
        ctx.fillStyle = '#1E3A8A';
        ctx.fillRect(20, y - 18, 920, 40);
        ctx.strokeStyle = '#60A5FA';
        ctx.strokeRect(20, y - 18, 920, 40);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 13px monospace';
        ctx.fillText(
          `SELECTED: ${selectedElement.name} [${selectedElement.id}] (${selectedElement.type} ${selectedElement.tag})`,
          32,
          y + 6
        );
        y += 50;
      }

      ctx.font = '13px system-ui, sans-serif';
      for (const h of headings) {
        if (y > 505) break;
        ctx.fillStyle = h.tag.startsWith('h') ? '#FF1935' : '#94A3B8';
        ctx.fillText(`<${h.tag}>`, 24, y);
        ctx.fillStyle = '#E2E8F0';
        ctx.fillText(h.text, 88, y);
        y += 30;
      }

      const pngDataUrl = canvas.toDataURL('image/png');
      const approxBytes = Math.floor((pngDataUrl.length * 3) / 4);
      setAttachments((prev) => [
        ...prev,
        {
          id: `shot-${Date.now()}`,
          kind: 'screenshot',
          name: `preview-${activePagePath.replace(/[^a-z0-9]/gi, '_') || 'home'}.png`,
          mimeType: 'image/png',
          sizeBytes: approxBytes,
          data: pngDataUrl,
        },
      ]);
    } catch {
      setAttachmentError('Could not capture preview screenshot.');
    }
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
    setAttachmentError('');
  };

  const runStreamingTurn = useCallback(
    async (params: {
      promptText: string;
      historyForApi: Array<{ role: 'user' | 'assistant'; text: string }>;
      targetSnapshot?: {
        name: string;
        id: string;
        type: string;
        tag: string;
        parentComponent?: string;
        isSharedGlobal?: boolean;
      };
      targetsSnapshot?: Array<{
        name: string;
        id: string;
        type: string;
        tag: string;
        parentComponent?: string;
        isSharedGlobal?: boolean;
      }>;
      attachmentsForApi?: StudioChatAttachment[];
      pagePath: string;
      pageLabel: string;
      viewportValue: PreviewViewport;
      assistantMsgId: string;
      overrideIntegration?: AiIntegrationRecord;
      overrideModel?: string;
    }) => {
      const targetIntegration = params.overrideIntegration || activeIntegration;
      if (!targetIntegration) return;

      const modelToUse = params.overrideModel || selectedModel || targetIntegration.defaultModel;
      const levelToUse = intelligenceLevel;
      const controller = new AbortController();
      streamAbortRef.current = controller;
      setIsSending(true);

      const updateAssistantMsg = (updater: (prev: ChatMessage) => ChatMessage) => {
        setMessages((prev) =>
          prev.map((m) => (m.id === params.assistantMsgId ? updater(m) : m))
        );
      };

      const extractBillingSwitch = (payload: Record<string, unknown>): BillingSwitchPrompt | undefined => {
        if (payload.billingSwitchRequired !== true) return undefined;
        const currentBillingMethod =
          typeof payload.currentBillingMethod === 'string' && payload.currentBillingMethod
            ? payload.currentBillingMethod
            : targetIntegration.billingMethodLabel || 'Account Connection';
        const rawAlts = Array.isArray(payload.alternativeConnections)
          ? payload.alternativeConnections
          : [];
        const alternatives: BillingSwitchAlternative[] = rawAlts
          .filter((a): a is Record<string, unknown> => Boolean(a && typeof a === 'object'))
          .map((a) => ({
            id: typeof a.id === 'string' ? a.id : '',
            name: typeof a.name === 'string' ? a.name : 'API Key Connection',
            provider: typeof a.provider === 'string' ? a.provider : '',
            billingMethodLabel:
              typeof a.billingMethodLabel === 'string' ? a.billingMethodLabel : 'Paid API Key',
            defaultModel: typeof a.defaultModel === 'string' ? a.defaultModel : '',
          }))
          .filter((a) => Boolean(a.id));
        return { currentBillingMethod, alternatives };
      };

      try {
        const token = await auth.currentUser?.getIdToken();
        if (!token) {
          throw new Error('Your admin session expired. Please sign in again.');
        }

        const res = await fetch('/api/ai-integrations/studio-chat/stream', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            integrationId: targetIntegration.id,
            model: modelToUse,
            intelligenceLevel: levelToUse,
            message: params.promptText,
            history: params.historyForApi,
            pageLabel: params.pageLabel,
            pagePath: params.pagePath,
            viewport:
              params.viewportValue === 'custom'
                ? `Custom (${customViewportWidth}px)`
                : VIEWPORT_CONFIG[params.viewportValue].label,
            selectedElement: params.targetSnapshot
              ? {
                  name: params.targetSnapshot.name,
                  id: params.targetSnapshot.id,
                  type: params.targetSnapshot.type,
                  tag: params.targetSnapshot.tag,
                  parentComponent: params.targetSnapshot.parentComponent,
                  isSharedGlobal: params.targetSnapshot.isSharedGlobal,
                  pagePath: params.pagePath,
                }
              : null,
            selectedElements:
              params.targetsSnapshot && params.targetsSnapshot.length > 0
                ? params.targetsSnapshot.map((t) => ({
                    name: t.name,
                    id: t.id,
                    type: t.type,
                    tag: t.tag,
                    parentComponent: t.parentComponent,
                    isSharedGlobal: t.isSharedGlobal,
                    pagePath: params.pagePath,
                  }))
                : undefined,
            attachments:
              params.attachmentsForApi && params.attachmentsForApi.length > 0
                ? params.attachmentsForApi
                : undefined,
          }),
          signal: controller.signal,
        });

        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (!res.ok || contentType.includes('application/json')) {
          const errData = (await res.json().catch(() => ({}))) as Record<string, unknown>;
          const billingSwitch = extractBillingSwitch(errData);
          updateAssistantMsg((prev) => ({
            ...prev,
            isStreaming: false,
            isError: true,
            billingSwitch,
            text:
              (typeof errData.error === 'string' && errData.error) ||
              `${targetIntegration.name} returned an error (HTTP ${res.status}). Check your credentials, account authorization, permissions, quota, or model configuration in AI Integrations.`,
          }));
          return;
        }

        if (!res.body) {
          throw new Error('Streaming response body was unavailable.');
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';
        let currentEvent = 'message';
        let receivedDoneOrError = false;

        const processBlock = (block: string) => {
          const lines = block.split(/\r?\n/);
          let eventName = currentEvent;
          const dataLines: string[] = [];

          for (const line of lines) {
            if (line.startsWith('event:')) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataLines.push(line.slice(5).trim());
            }
          }

          if (dataLines.length === 0) return;
          const rawJson = dataLines.join('\n');
          let parsed: Record<string, unknown>;
          try {
            parsed = JSON.parse(rawJson) as Record<string, unknown>;
          } catch {
            return;
          }

          if (eventName === 'meta') {
            updateAssistantMsg((prev) => ({
              ...prev,
              providerLabel:
                typeof parsed.providerLabel === 'string'
                  ? parsed.providerLabel
                  : prev.providerLabel,
              model: typeof parsed.model === 'string' ? parsed.model : prev.model,
            }));
          } else if (eventName === 'delta') {
            const chunk = typeof parsed.text === 'string' ? parsed.text : '';
            if (chunk) {
              updateAssistantMsg((prev) => ({
                ...prev,
                text: prev.text + chunk,
              }));
            }
          } else if (eventName === 'done') {
            receivedDoneOrError = true;
            updateAssistantMsg((prev) => ({
              ...prev,
              isStreaming: false,
              model: typeof parsed.model === 'string' ? parsed.model : prev.model,
              latencyMs:
                typeof parsed.latencyMs === 'number' ? parsed.latencyMs : prev.latencyMs,
            }));
          } else if (eventName === 'error') {
            receivedDoneOrError = true;
            const errMsg =
              typeof parsed.error === 'string'
                ? parsed.error
                : `${targetIntegration.name} encountered an upstream API error.`;
            const billingSwitch = extractBillingSwitch(parsed);
            updateAssistantMsg((prev) => ({
              ...prev,
              isStreaming: false,
              isError: true,
              billingSwitch,
              text: prev.text ? `${prev.text}\n\n[Error: ${errMsg}]` : errMsg,
            }));
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split(/\r?\n\r?\n/);
          buffer = blocks.pop() ?? '';
          for (const blk of blocks) {
            if (blk.trim()) {
              processBlock(blk);
            }
          }
        }

        if (buffer.trim()) {
          processBlock(buffer);
        }

        if (!receivedDoneOrError && !controller.signal.aborted) {
          updateAssistantMsg((prev) => ({
            ...prev,
            isStreaming: false,
          }));
        }
      } catch (err) {
        const isAbort =
          controller.signal.aborted || (err instanceof Error && err.name === 'AbortError');
        if (isAbort) {
          updateAssistantMsg((prev) => ({
            ...prev,
            isStreaming: false,
            stopped: true,
            text: prev.text || 'Generation stopped.',
          }));
        } else {
          updateAssistantMsg((prev) => ({
            ...prev,
            isStreaming: false,
            isError: true,
            text:
              err instanceof Error
                ? err.message
                : 'Network error communicating with the AI provider.',
          }));
        }
      } finally {
        if (streamAbortRef.current === controller) {
          streamAbortRef.current = null;
        }
        setIsSending(false);
        textareaRef.current?.focus();
      }
    },
    [activeIntegration, selectedModel, intelligenceLevel]
  );

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    if (!activeIntegration) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: 'No enabled and connected AI provider is available. Configure and verify a provider in AI Integrations first.',
          timestamp: formatTimeNow(),
          pagePath: activePagePath,
          viewport,
          isError: true,
        },
      ]);
      return;
    }

    // Natural-language Undo/Redo interception in Visual Edit mode
    if (studioMode === 'visual_edit' && /^(undo|revert last|undo last change)$/i.test(trimmed)) {
      setDraft('');
      if (undoStack.length > 0) {
        handleUndoDraft();
        setMessages((prev) => [
          ...prev,
          {
            id: `user-${Date.now()}`,
            role: 'user',
            text: trimmed,
            timestamp: formatTimeNow(),
            pagePath: activePagePath,
            viewport,
          },
          {
            id: `assistant-${Date.now() + 1}`,
            role: 'assistant',
            text: 'Reverted the last visual draft modification cleanly.',
            timestamp: formatTimeNow(),
            pagePath: activePagePath,
            viewport,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `assistant-${Date.now() + 1}`,
            role: 'assistant',
            text: 'There are no applied draft edits left to undo.',
            timestamp: formatTimeNow(),
            pagePath: activePagePath,
            viewport,
          },
        ]);
      }
      return;
    }

    if (studioMode === 'visual_edit' && /^(redo|redo last change)$/i.test(trimmed)) {
      setDraft('');
      if (redoStack.length > 0) {
        handleRedoDraft();
        setMessages((prev) => [
          ...prev,
          {
            id: `assistant-${Date.now() + 1}`,
            role: 'assistant',
            text: 'Re-applied the previously undone visual draft modification.',
            timestamp: formatTimeNow(),
            pagePath: activePagePath,
            viewport,
          },
        ]);
      }
      return;
    }

    if (isVisionBlocked) {
      setAttachmentError(
        `Model "${selectedModel || activeIntegration.defaultModel}" does not support vision attachments. Switch to a Vision-capable model or remove image attachments.`
      );
      return;
    }

    const now = formatTimeNow();
    const targetSnapshot = selectedElement
      ? {
          name: selectedElement.name,
          id: selectedElement.id,
          type: selectedElement.type,
          tag: selectedElement.tag,
          parentComponent: selectedElement.parentComponent,
          isSharedGlobal: selectedElement.isSharedGlobal,
        }
      : undefined;
    const targetsSnapshot = selectedElements.map((el) => ({
      name: el.name,
      id: el.id,
      type: el.type,
      tag: el.tag,
      parentComponent: el.parentComponent,
      isSharedGlobal: el.isSharedGlobal,
    }));
    const outgoingAttachments = [...attachments];

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: now,
      pagePath: activePagePath,
      viewport,
      selectedTarget: targetSnapshot,
      selectedTargets: targetsSnapshot.length > 1 ? targetsSnapshot : undefined,
      attachments:
        outgoingAttachments.length > 0
          ? outgoingAttachments.map((a) => ({
              id: a.id,
              kind: a.kind,
              name: a.name,
              mimeType: a.mimeType,
              sizeBytes: a.sizeBytes,
            }))
          : undefined,
    };

    const assistantMsgId = `assistant-${Date.now() + 1}`;
    const resolvedModel = selectedModel || activeIntegration.defaultModel;
    const placeholderAssistant: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      text: '',
      timestamp: now,
      pagePath: activePagePath,
      viewport,
      providerLabel: activeIntegration.name,
      model: resolvedModel,
      intelligenceLevel,
      isStreaming: true,
    };

    const historyForApi = messages
      .filter((m) => m.id !== 'welcome' && !m.isError && !m.isStreaming && m.text.trim())
      .slice(-24)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMessage, placeholderAssistant]);
    setDraft('');
    setAttachments([]);
    setAttachmentError('');

    // Runtime Visual Editing Mode -> generates validated JSON runtime operations & previews live
    if (studioMode === 'visual_edit') {
      setIsSending(true);
      try {
        const token = await auth.currentUser?.getIdToken();
        if (!token) throw new Error('Admin authentication required.');
        const iframeDoc = iframeRef.current?.contentDocument;
        const snapshot = iframeDoc
          ? extractPageRuntimeSnapshot(
              iframeDoc,
              activePagePath,
              activePageLabel,
              resolvedResponsiveViewport,
              selectedDomRef.current,
              selectedDomListRef.current,
              committedDraftOps
            )
          : {
              pagePath: activePagePath,
              pageLabel: activePageLabel,
              viewport: resolvedResponsiveViewport,
              sections: [],
              selectedElement: null,
            };

        const res = await fetch('/api/ai-integrations/studio-edit', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            integrationId: activeIntegration.id,
            model: resolvedModel,
            intelligenceLevel,
            instruction: trimmed,
            history: historyForApi,
            snapshot,
            modificationScope,
            pendingOperations: committedDraftOps,
            attachments: outgoingAttachments.length > 0 ? outgoingAttachments : undefined,
          }),
        });

        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          plan?: RuntimeEditPlan;
          latencyMs?: number;
          billingSwitchRequired?: boolean;
          currentBillingMethod?: string;
          alternativeConnections?: BillingSwitchAlternative[];
        };

        if (!res.ok || !data.ok || !data.plan) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    isStreaming: false,
                    isError: true,
                    text: data.error || `Visual edit request failed (HTTP ${res.status}).`,
                    billingSwitch: data.billingSwitchRequired
                      ? {
                          currentBillingMethod: data.currentBillingMethod || 'Current connection',
                          alternatives: data.alternativeConnections || [],
                        }
                      : undefined,
                  }
                : m
            )
          );
          return;
        }

        const plan = data.plan;
        if (plan.requiresBroaderApproval && plan.outOfScopeOperations && plan.outOfScopeOperations.length > 0) {
          setBroaderApprovalPending({
            instruction: trimmed,
            reason:
              plan.broaderApprovalReason ||
              'Proposed edits affect elements outside your current selection scope.',
            outOfScopeOps: plan.outOfScopeOperations,
          });
        } else {
          setBroaderApprovalPending(null);
        }

        if (plan.operations.length > 0) {
          setPendingBatch({
            batchId: `batch-${Date.now()}`,
            instruction: trimmed,
            pagePath: activePagePath,
            createdAt: new Date().toISOString(),
            providerLabel: activeIntegration.name,
            model: resolvedModel,
            classification: plan.classification,
            buildStatusLabel: plan.buildStatusLabel,
            summary: plan.summary,
            operations: plan.operations,
          });
        }

        const replyLines = [
          plan.summary || plan.explanation,
          '',
          `Build status: ${plan.buildStatusLabel}`,
          plan.requiresBroaderApproval && plan.broaderApprovalReason
            ? `Scope Guard: ${plan.broaderApprovalReason}`
            : undefined,
          plan.operations.length > 0
            ? `Live draft preview updated (${plan.operations.length} validated runtime change(s)). Use Apply Changes or Reject Changes below.`
            : plan.unsupportedReasons && plan.unsupportedReasons.length > 0
            ? `Unsupported for direct runtime editing: ${plan.unsupportedReasons.join(' ')}`
            : plan.explanation,
        ]
          .filter((l): l is string => l !== undefined)
          .join('\n');

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  isStreaming: false,
                  text: replyLines.trim(),
                  latencyMs: data.latencyMs,
                }
              : m
          )
        );
      } catch (err) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  isStreaming: false,
                  isError: true,
                  text: err instanceof Error ? err.message : 'Unable to run visual edit.',
                }
              : m
          )
        );
      } finally {
        setIsSending(false);
      }
      return;
    }

    await runStreamingTurn({
      promptText: trimmed,
      historyForApi,
      targetSnapshot,
      targetsSnapshot,
      attachmentsForApi: outgoingAttachments,
      pagePath: activePagePath,
      pageLabel: activePageLabel,
      viewportValue: viewport,
      assistantMsgId,
    });
  };

  const handleStopGeneration = () => {
    streamAbortRef.current?.abort();
  };

  const canRegenerate = useMemo(() => {
    if (isSending || !activeIntegration) return false;
    return messages.some((m) => m.role === 'user');
  }, [isSending, activeIntegration, messages]);

  const handleRegenerate = async (overrideTarget?: AiIntegrationRecord, overrideModel?: string) => {
    const targetIntegration = overrideTarget || activeIntegration;
    if (isSending || !targetIntegration) return;
    let lastUserIdx = -1;
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'user') {
        lastUserIdx = i;
        break;
      }
    }
    if (lastUserIdx < 0) return;

    const lastUserMsg = messages[lastUserIdx];
    const retainedMessages = messages.slice(0, lastUserIdx + 1);
    const historyBeforeLastUser = retainedMessages
      .slice(0, lastUserIdx)
      .filter((m) => m.id !== 'welcome' && !m.isError && !m.isStreaming && m.text.trim())
      .slice(-24)
      .map((m) => ({ role: m.role, text: m.text }));

    const resolvedModel = overrideModel || selectedModel || targetIntegration.defaultModel;
    const assistantMsgId = `assistant-${Date.now() + 1}`;
    const placeholderAssistant: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      text: '',
      timestamp: formatTimeNow(),
      pagePath: lastUserMsg.pagePath,
      viewport: lastUserMsg.viewport,
      providerLabel: targetIntegration.name,
      model: resolvedModel,
      intelligenceLevel,
      isStreaming: true,
    };

    setMessages([...retainedMessages, placeholderAssistant]);

    await runStreamingTurn({
      promptText: lastUserMsg.text,
      historyForApi: historyBeforeLastUser,
      targetSnapshot: lastUserMsg.selectedTarget,
      pagePath: lastUserMsg.pagePath,
      pageLabel: resolvePageLabel(lastUserMsg.pagePath),
      viewportValue: lastUserMsg.viewport,
      assistantMsgId,
      overrideIntegration: targetIntegration,
      overrideModel: resolvedModel,
    });
  };

  // Explicit admin approval required before switching from subscription/account billing to a paid API key connection
  const handleApproveBillingSwitch = async (alt: BillingSwitchAlternative) => {
    const matched = connectedIntegrations.find((item) => item.id === alt.id);
    if (!matched) return;
    const nextModel = alt.defaultModel || matched.defaultModel;
    preferredModelRef.current = nextModel;
    setSelectedIntegrationId(matched.id);
    setSelectedModel(nextModel);
    await handleRegenerate(matched, nextModel);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(draft);
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(draft);
    }
  };

  const handleClearChat = () => {
    streamAbortRef.current?.abort();
    setMessages(createInitialMessages(activePagePath));
    setDraft('');
  };

  const activeLevelMeta =
    INTELLIGENCE_LEVELS.find((lvl) => lvl.id === intelligenceLevel) || INTELLIGENCE_LEVELS[1];

  const activeViewport =
    viewport === 'custom'
      ? {
          label: 'Custom',
          dimensions:
            customViewportHeight > 0
              ? `${customViewportWidth}×${customViewportHeight}px`
              : `${customViewportWidth}px`,
          frameClass: 'max-w-full',
        }
      : VIEWPORT_CONFIG[viewport];

  const workspaceSelectOptions = useMemo<ThemeSelectOption[]>(
    () => [
      {
        value: 'draft',
        label: `Draft Workspace (v${publishedBundle?.revision ?? 0})`,
        sublabel: `${committedDraftOps.length + seoOverrides.length} pending edits`,
      },
      {
        value: 'published',
        label: `Published Baseline (v${publishedBundle?.revision ?? 0})`,
        sublabel: 'Live site snapshot',
      },
    ],
    [publishedBundle?.revision, committedDraftOps.length, seoOverrides.length]
  );

  return (
    <div
      className={`${
        isFullScreenPreview
          ? 'fixed inset-0 z-50 h-screen w-screen'
          : 'relative w-full min-h-[calc(100vh-5rem)] lg:h-[calc(100vh-5rem)]'
      } flex flex-col bg-[#ECEEF2] overflow-hidden ${isDraggingWidget ? 'select-none' : ''}`}
    >
      {/* Full-Screen Preview Floating Exit Bar */}
      {isFullScreenPreview && (
        <div className="bg-[#101114] text-white px-4 py-2 flex items-center justify-between gap-3 text-xs shrink-0 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-extrabold">Full-Screen Preview</span>
            <span aria-hidden="true" className="text-white/40">·</span>
            <span className="truncate text-white/80">{activePageLabel} ({activePagePath})</span>
            <span aria-hidden="true" className="text-white/40">·</span>
            <span className="font-mono text-white/75">{activeViewport.dimensions}</span>
          </div>
          <button
            type="button"
            onClick={() => setIsFullScreenPreview(false)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#FF1935] text-white font-bold hover:bg-white hover:text-[#101114] transition-colors cursor-pointer shrink-0"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>Exit Full-Screen (Esc)</span>
          </button>
        </div>
      )}

      {/* Full-Width Live Website Preview Canvas */}
      <section
        aria-label="Website preview"
        className="w-full flex-1 flex flex-col min-w-0 h-full bg-[#ECEEF2]"
      >
        {/* Preview Controls Toolbar (hidden in Full-Screen Preview) */}
        {!isFullScreenPreview && (
          <div className="bg-white border-b border-[#E5E7EB] px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
            {/* Navigator Toggle, Workspace Selector, Page Selector & Preview Actions */}
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setIsNavigatorOpen((v) => !v)}
                aria-pressed={isNavigatorOpen}
                title="Toggle Component Navigator tree"
                className={`h-9 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                  isNavigatorOpen
                    ? 'bg-[#101114] text-white border-[#101114]'
                    : 'bg-[#F8F9FB] text-[#101114] border-[#E3E6EC] hover:border-[#2563EB]'
                }`}
              >
                <PanelLeftOpen className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Tree</span>
              </button>

              <div className="w-[185px] min-w-[150px]">
                <ThemeSelect
                  ariaLabel="Select active workspace"
                  value={showBeforeOriginal ? 'published' : 'draft'}
                  onChange={(val) => setShowBeforeOriginal(val === 'published')}
                  options={workspaceSelectOptions}
                  variant="light"
                  size="sm"
                />
              </div>

              <div className="w-[210px] min-w-[160px]">
                <ThemeSelect
                  ariaLabel="Select website page to preview"
                  value={selectedPath}
                  onChange={handleSelectPage}
                  options={selectOptions}
                  variant="light"
                  size="sm"
                />
              </div>

              <button
                type="button"
                onClick={handleRefreshPreview}
                title="Reload preview"
                aria-label="Reload preview"
                className="h-9 w-9 rounded-xl border border-[#E3E6EC] bg-[#F8F9FB] text-[#101114] hover:border-[#FF1935]/50 hover:text-[#FF1935] transition-colors inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <RotateCw className={`w-4 h-4 ${isFrameLoading ? 'animate-spin' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => setIsFullScreenPreview(true)}
                title="Full-Screen Preview"
                aria-label="Full-Screen Preview"
                className="h-9 w-9 rounded-xl border border-[#E3E6EC] bg-[#F8F9FB] text-[#101114] hover:border-[#FF1935]/50 hover:text-[#FF1935] transition-colors inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Maximize2 className="w-4 h-4" />
              </button>

              <a
                href={activePagePath}
                target="_blank"
                rel="noopener noreferrer"
                title="Open selected page in new tab"
                aria-label="Open selected page in new tab"
                className="h-9 w-9 rounded-xl border border-[#E3E6EC] bg-[#F8F9FB] text-[#101114] hover:border-[#FF1935]/50 hover:text-[#FF1935] transition-colors inline-flex items-center justify-center shrink-0"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>

            {/* Mode Toggle (Browse / Select Element) + Responsive Viewport Controls + Actions */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Browse vs Visual Inspection Mode Toggle */}
              <div
                role="group"
                aria-label="Preview interaction mode"
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F3F4F6] border border-[#E5E7EB]"
              >
                <button
                  type="button"
                  onClick={() => setInteractionMode('browse')}
                  aria-pressed={interactionMode === 'browse'}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    interactionMode === 'browse'
                      ? 'bg-white text-[#101114] shadow-sm'
                      : 'text-[#555B66] hover:text-[#101114]'
                  }`}
                >
                  <MousePointer className="w-3.5 h-3.5" />
                  <span>Browse</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInteractionMode('select')}
                  aria-pressed={interactionMode === 'select'}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    interactionMode === 'select'
                      ? 'bg-[#2563EB] text-white shadow-sm'
                      : 'text-[#555B66] hover:text-[#101114]'
                  }`}
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>Select</span>
                </button>
              </div>

              {/* Desktop / Tablet / Mobile / Custom Preview Controls */}
              <div
                role="group"
                aria-label="Preview device size"
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F3F4F6] border border-[#E5E7EB]"
              >
                <button
                  type="button"
                  onClick={() => setViewport('desktop')}
                  aria-pressed={viewport === 'desktop'}
                  title="Desktop viewport"
                  className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    viewport === 'desktop'
                      ? 'bg-white text-[#101114] shadow-sm'
                      : 'text-[#555B66] hover:text-[#101114]'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span className="hidden 2xl:inline">Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('tablet')}
                  aria-pressed={viewport === 'tablet'}
                  title="Tablet viewport (768px)"
                  className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    viewport === 'tablet'
                      ? 'bg-white text-[#101114] shadow-sm'
                      : 'text-[#555B66] hover:text-[#101114]'
                  }`}
                >
                  <Tablet className="w-3.5 h-3.5" />
                  <span className="hidden 2xl:inline">Tablet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('mobile')}
                  aria-pressed={viewport === 'mobile'}
                  title="Mobile viewport (390px)"
                  className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    viewport === 'mobile'
                      ? 'bg-white text-[#101114] shadow-sm'
                      : 'text-[#555B66] hover:text-[#101114]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span className="hidden 2xl:inline">Mobile</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('custom')}
                  aria-pressed={viewport === 'custom'}
                  title="Custom viewport dimensions"
                  className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    viewport === 'custom'
                      ? 'bg-white text-[#101114] shadow-sm'
                      : 'text-[#555B66] hover:text-[#101114]'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Custom</span>
                </button>
              </div>

              {viewport === 'custom' && (
                <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                  <label className="text-[11px] font-semibold text-[#555B66]" htmlFor="studio-custom-w">
                    W
                  </label>
                  <input
                    id="studio-custom-w"
                    type="number"
                    min={320}
                    max={1920}
                    step={10}
                    value={customViewportWidth}
                    onChange={(e) =>
                      setCustomViewportWidth(
                        Math.min(1920, Math.max(320, Number(e.target.value) || 1024))
                      )
                    }
                    className="w-16 px-1.5 py-0.5 rounded border border-[#CBD5E1] bg-white font-mono text-xs text-[#101114]"
                  />
                  <label className="text-[11px] font-semibold text-[#555B66]" htmlFor="studio-custom-h">
                    H
                  </label>
                  <input
                    id="studio-custom-h"
                    type="number"
                    min={0}
                    max={1440}
                    step={20}
                    placeholder="Auto"
                    value={customViewportHeight || ''}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setCustomViewportHeight(v > 0 ? Math.min(1440, Math.max(320, v)) : 0);
                    }}
                    className="w-16 px-1.5 py-0.5 rounded border border-[#CBD5E1] bg-white font-mono text-xs text-[#101114]"
                  />
                </div>
              )}

              {/* Runtime Editing & No-Build Publishing Controls */}
              <div className="inline-flex items-center gap-1.5 pl-1 border-l border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={handleUndoDraft}
                  disabled={undoStack.length === 0}
                  title="Undo last visual change (Ctrl+Z)"
                  aria-label="Undo last visual change"
                  className="h-8 w-8 rounded-lg border border-[#E3E6EC] bg-white text-[#101114] hover:border-[#101114] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleRedoDraft}
                  disabled={redoStack.length === 0}
                  title="Redo visual change (Ctrl+Shift+Z)"
                  aria-label="Redo visual change"
                  className="h-8 w-8 rounded-lg border border-[#E3E6EC] bg-white text-[#101114] hover:border-[#101114] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowWorkspaceManager((v) => !v)}
                  title="Manage Draft Workspaces"
                  className="h-8 px-2.5 rounded-lg border border-[#E3E6EC] bg-white text-xs font-semibold text-[#101114] hover:border-[#101114] whitespace-nowrap cursor-pointer"
                >
                  {activeWorkspace?.name ? activeWorkspace.name.slice(0, 18) : 'Workspaces'}
                  {workspacesList.length > 1 ? ` (${workspacesList.length})` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPendingDrawer((v) => !v)}
                  className="h-8 px-2.5 rounded-lg border border-[#E3E6EC] bg-white text-xs font-semibold text-[#101114] hover:border-[#101114] whitespace-nowrap cursor-pointer"
                >
                  Review Changes ({committedDraftOps.length + seoOverrides.length + runtimePages.length})
                </button>
                <button
                  type="button"
                  disabled={savingDraft}
                  onClick={() => void persistDraftWorkspace()}
                  title="Save Draft Workspace (Ctrl+S)"
                  className={`h-8 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                    saveError
                      ? 'border-red-300 bg-red-50 text-red-800 hover:bg-red-100'
                      : 'border-[#E3E6EC] bg-white text-[#101114] hover:border-[#101114]'
                  }`}
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {savingDraft
                      ? 'Saving...'
                      : saveError
                      ? 'Retry Save'
                      : draftSavedNotice || 'Save Draft'}
                  </span>
                </button>
                {onOpenVersionHistory && (
                  <button
                    type="button"
                    onClick={onOpenVersionHistory}
                    title="Version History & Recovery"
                    className="h-8 px-2.5 rounded-lg border border-[#E3E6EC] bg-white text-xs font-semibold text-[#101114] hover:border-[#101114] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span className="hidden xl:inline">History</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPublishingModalOpen(true)}
                  className="h-8 px-3 rounded-lg bg-[#FF1935] text-white text-xs font-extrabold hover:bg-[#101114] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>Publish</span>
                  {committedDraftOps.length + seoOverrides.length + runtimePages.length > 0 && (
                    <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-white/20">
                      {committedDraftOps.length + seoOverrides.length + runtimePages.length}
                    </span>
                  )}
                </button>
                {onExitStudio && (
                  <button
                    type="button"
                    onClick={onExitStudio}
                    title="Exit AI Website Studio back to Admin Dashboard"
                    className="h-8 px-2.5 rounded-lg border border-[#E3E6EC] bg-white text-xs font-semibold text-[#555B66] hover:border-[#101114] hover:text-[#101114] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden xl:inline">Exit Studio</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Save Failure / Concurrent Edit Conflict Banner (Phase 7.3) */}
        {(saveError || versionConflictWorkspace) && !isFullScreenPreview && (
          <div className="bg-red-50 border-b border-red-200 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-red-900 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span className="font-semibold truncate">{saveError}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {versionConflictWorkspace ? (
                <>
                  <button
                    type="button"
                    onClick={() => hydrateWorkspaceState(versionConflictWorkspace)}
                    className="px-2.5 py-1 rounded-md bg-white border border-red-300 font-bold text-red-800 hover:bg-red-100 cursor-pointer"
                  >
                    Reload Latest (v{versionConflictWorkspace.version})
                  </button>
                  <button
                    type="button"
                    onClick={() => void persistDraftWorkspace(undefined, undefined, undefined, true)}
                    className="px-2.5 py-1 rounded-md bg-red-700 text-white font-bold hover:bg-red-800 cursor-pointer"
                  >
                    Keep Mine &amp; Save
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => void persistDraftWorkspace()}
                  className="px-2.5 py-1 rounded-md bg-white border border-red-300 font-bold text-red-800 hover:bg-red-100 cursor-pointer"
                >
                  Retry Save
                </button>
              )}
            </div>
          </div>
        )}

        {/* Persistent Multi-Workspace Manager Strip (Phase 7.1) */}
        {showWorkspaceManager && !isFullScreenPreview && (
          <div className="bg-[#F8FAFC] border-b border-[#E5E7EB] px-4 sm:px-6 py-2.5 space-y-2 text-xs shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-[#101114]">Draft Workspaces</span>
                <span className="text-[#555B66]">
                  Active: <strong>{activeWorkspace?.name || 'Primary'}</strong> (v{activeWorkspace?.version ?? 1} · base rev v{activeWorkspace?.baseRevision ?? 0})
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newWorkspaceName}
                  onChange={(e) => setNewWorkspaceName(e.target.value)}
                  placeholder="New workspace name..."
                  className="h-7 px-2.5 rounded-lg border border-[#D5D9E0] bg-white text-xs text-[#101114] w-44"
                />
                <button
                  type="button"
                  onClick={() => void handleCreateWorkspace()}
                  className="h-7 px-2.5 rounded-lg bg-[#101114] text-white font-bold hover:bg-[#FF1935] cursor-pointer"
                >
                  + Create
                </button>
                <button
                  type="button"
                  onClick={() => setShowWorkspaceManager(false)}
                  aria-label="Close workspace manager"
                  className="p-1 text-[#555B66] hover:text-[#101114] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {workspacesList.map((ws) => (
                <div
                  key={ws.id}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border ${
                    ws.isActive
                      ? 'bg-white border-[#101114] shadow-xs'
                      : 'bg-white/70 border-[#E5E7EB]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void handleWorkspaceAction(ws.id, 'activate')}
                    className="font-semibold text-[#101114] hover:text-[#FF1935] cursor-pointer text-left"
                  >
                    {ws.name}
                  </button>
                  <span className="font-mono text-[10px] text-[#555B66]">
                    {ws.operationsCount} ops · {ws.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleWorkspaceAction(ws.id, 'duplicate')}
                    title="Duplicate workspace"
                    className="text-[10px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
                  >
                    Copy
                  </button>
                  {ws.status !== 'archived' && (
                    <button
                      type="button"
                      onClick={() => void handleWorkspaceAction(ws.id, 'archive')}
                      title="Archive workspace"
                      className="text-[10px] font-semibold text-amber-700 hover:underline cursor-pointer"
                    >
                      Archive
                    </button>
                  )}
                  {workspacesList.length > 1 && (
                    <button
                      type="button"
                      onClick={() => void handleWorkspaceAction(ws.id, 'delete')}
                      title="Delete workspace"
                      className="text-[10px] font-semibold text-red-700 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Broader-Scope Approval Bar (Phase 5.3) */}
        {broaderApprovalPending && !isFullScreenPreview && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="font-semibold">{broaderApprovalPending.reason}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const combined = [
                    ...(pendingBatch?.operations || []),
                    ...broaderApprovalPending.outOfScopeOps,
                  ];
                  setPendingBatch({
                    batchId: pendingBatch?.batchId || `batch-${Date.now()}`,
                    instruction: broaderApprovalPending.instruction,
                    pagePath: activePagePath,
                    createdAt: new Date().toISOString(),
                    providerLabel: activeIntegration?.name || 'AI Studio',
                    model: selectedModel || activeIntegration?.defaultModel || 'studio',
                    classification: 'runtime_supported',
                    buildStatusLabel: 'No production build required.',
                    summary: `Approved broader-scope modifications (${combined.length} total ops).`,
                    operations: combined,
                  });
                  setBroaderApprovalPending(null);
                }}
                className="px-2.5 py-1 rounded-md bg-amber-700 text-white font-bold hover:bg-amber-800 cursor-pointer"
              >
                Approve Broader Scope (+{broaderApprovalPending.outOfScopeOps.length})
              </button>
              <button
                type="button"
                onClick={() => setBroaderApprovalPending(null)}
                className="px-2 py-1 rounded-md bg-white border border-amber-300 font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                Keep Narrow Scope
              </button>
            </div>
          </div>
        )}

        {/* Pending Changes Summary Bar with Selective Per-Op / Per-Element / Per-Page Revert (Phase 7.7) */}
        {showPendingDrawer && !isFullScreenPreview && (
          <div className="bg-white border-b border-[#E5E7EB] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="font-extrabold text-[#101114]">
                Pending Draft ({committedDraftOps.length} edits, {seoOverrides.length} SEO, {runtimePages.length} pages):
              </span>
              {committedDraftOps.length === 0 && seoOverrides.length === 0 && runtimePages.length === 0 ? (
                <span className="text-[#555B66]">No uncommitted visual edits yet.</span>
              ) : (
                committedDraftOps.slice(0, 8).map((op) => (
                  <span
                    key={op.id}
                    className="inline-flex items-center gap-1 font-mono text-[11px] px-2 py-0.5 rounded bg-[#F1F3F6] text-[#101114]"
                  >
                    <span>
                      {op.targetPageId} · {op.targetElementId}.{op.propertyName} ({op.responsiveScope})
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRevertOperation(op.id)}
                      title="Revert this modification"
                      aria-label={`Revert ${op.propertyName}`}
                      className="text-red-600 hover:text-red-800 font-bold cursor-pointer ml-0.5"
                    >
                      ×
                    </button>
                  </span>
                ))
              )}
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {selectedElement && (
                <button
                  type="button"
                  onClick={handleResetSelectedElement}
                  className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                >
                  Revert Element
                </button>
              )}
              {committedDraftOps.some((op) => op.targetPageId === activePagePath) && (
                <button
                  type="button"
                  onClick={handleRevertCurrentPage}
                  className="text-xs font-semibold text-amber-700 hover:underline cursor-pointer"
                >
                  Revert Page ({activePagePath})
                </button>
              )}
              <button
                type="button"
                onClick={() => setPublishingModalOpen(true)}
                className="text-xs font-bold text-[#FF1935] hover:text-[#101114] cursor-pointer"
              >
                Review &amp; Publish →
              </button>
            </div>
          </div>
        )}

        {/* Inspection Scope Bar (visible in Select mode for Element / Component / Section / Page + Multi-Select + Global Header/Footer) */}
        {interactionMode === 'select' && !isFullScreenPreview && (
          <div className="bg-[#F8FAFC] border-b border-[#E5E7EB] px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex flex-wrap items-center gap-2 text-[#334155]">
              <Layers className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
              <span className="font-semibold">Target:</span>
              <div
                role="group"
                aria-label="Selection granularity"
                className="inline-flex items-center gap-1"
              >
                {(['element', 'component', 'section', 'page'] as SelectionScope[]).map((scope) => {
                  const active = selectionScope === scope;
                  const label =
                    scope === 'element'
                      ? 'Element'
                      : scope === 'component'
                      ? 'Component'
                      : scope === 'section'
                      ? 'Section'
                      : 'Complete Page';
                  return (
                    <button
                      key={scope}
                      type="button"
                      onClick={() => setSelectionScope(scope)}
                      aria-pressed={active}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2563EB] text-white'
                          : 'text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0F172A]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <span aria-hidden="true" className="text-[#CBD5E1]">|</span>

              <button
                type="button"
                onClick={() => setMultiSelectMode((v) => !v)}
                aria-pressed={multiSelectMode}
                title="Toggle multi-element selection (or hold Shift + Click)"
                className={`px-2 py-1 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  multiSelectMode
                    ? 'bg-[#0EA5E9] text-white'
                    : 'text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0F172A]'
                }`}
              >
                Multi-Select{selectedElements.length > 1 ? ` (${selectedElements.length})` : ''}
              </button>

              <span aria-hidden="true" className="text-[#CBD5E1] hidden md:inline">|</span>

              <div className="hidden md:inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleSelectGlobalComponent('header')}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 cursor-pointer"
                >
                  <Globe className="w-3 h-3" />
                  <span>Global Header</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectGlobalComponent('footer')}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 cursor-pointer"
                >
                  <Globe className="w-3 h-3" />
                  <span>Global Footer</span>
                </button>
              </div>
            </div>
            <span className="text-[#555B66] hidden lg:inline">
              Hover to highlight · Click or Shift+Click to select · Drag or resize AI chat
            </span>
          </div>
        )}

        {/* Preview Error Banner (if iframe fails to load or emits a runtime error) */}
        {previewError && (
          <div className="bg-red-50 border-b border-red-200 px-4 py-2 flex items-center justify-between gap-3 text-xs text-red-900 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span className="font-semibold truncate">{previewError}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleRefreshPreview}
                className="px-2.5 py-1 rounded-md bg-white border border-red-300 font-bold text-red-800 hover:bg-red-100 cursor-pointer"
              >
                Reload Preview
              </button>
              <button
                type="button"
                onClick={() => setPreviewError('')}
                aria-label="Dismiss preview error"
                className="p-1 text-red-700 hover:text-red-950 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Split Stage: Optional Resizable Component Navigator + Full-Width Website Preview */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {isNavigatorOpen && !isFullScreenPreview && (
            <StudioComponentNavigator
              iframeDoc={iframeRef.current?.contentDocument || null}
              frameReadyTick={frameReadyTick}
              pageLabel={activePageLabel}
              pagePath={activePagePath}
              totalSitePagesCount={pageOptions.length}
              selectedRuntimeIds={selectedElements.map((el) => el.runtimeId)}
              width={navigatorWidth}
              onWidthChange={setNavigatorWidth}
              onSelectNode={(el, shiftKey) => {
                setInteractionMode('select');
                selectDomElement(el, Boolean(shiftKey || multiSelectMode));
              }}
              onClose={() => setIsNavigatorOpen(false)}
            />
          )}

          {/* Full-Width Website Preview Stage */}
          <div
            className={`flex-1 min-w-0 min-h-[560px] lg:min-h-0 overflow-auto flex justify-center items-stretch ${
              viewport === 'desktop' ? 'p-0' : 'p-3 sm:p-5'
            }`}
          >
            <div
              style={
                viewport === 'custom'
                  ? {
                      width: `${customViewportWidth}px`,
                      height: customViewportHeight > 0 ? `${customViewportHeight}px` : '100%',
                    }
                  : undefined
              }
              className={`${activeViewport.frameClass} ${
                viewport === 'custom' && customViewportHeight > 0 ? '' : 'h-full'
              } min-h-[540px] bg-white overflow-hidden flex flex-col ${
                viewport === 'desktop'
                  ? 'border-0 rounded-none'
                  : 'rounded-2xl border border-[#D5D9E0] shadow-sm'
              }`}
            >
              {/* Clean Browser Preview Bar */}
              <div className="px-4 py-1.5 bg-[#F8F9FA] border-b border-[#E5E7EB] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2 min-w-0 text-xs text-[#555B66]">
                  <span className="font-semibold text-[#101114] truncate">{activePageLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px] truncate">{activePagePath}</span>
                  {showBeforeOriginal && (
                    <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-semibold text-[10px]">
                      Published Baseline
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {responsiveIssues.length > 0 && (
                    <span
                      title={responsiveIssues.map((i) => i.message).join(' | ')}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold text-[10px]"
                    >
                      <AlertTriangle className="w-3 h-3 text-amber-700" />
                      <span>
                        {responsiveIssues.length} layout {responsiveIssues.length === 1 ? 'warning' : 'warnings'}
                      </span>
                    </span>
                  )}
                  <span className="font-mono text-[11px] text-[#555B66] tabular-nums whitespace-nowrap">
                    {interactionMode === 'select' ? 'Inspect' : 'Browse'} · {activeViewport.label} ·{' '}
                    {activeViewport.dimensions}
                  </span>
                </div>
              </div>

              {/* Live Existing Website Frame */}
              <div className="relative flex-1 bg-[#07080C] min-h-0">
                {isFrameLoading && (
                  <div className="absolute inset-0 z-10 bg-[#0B0D14]/85 flex items-center justify-center">
                    <div className="flex items-center gap-2.5 text-xs font-semibold text-white/85">
                      <Loader2 className="w-4 h-4 text-[#FF1935] animate-spin" />
                      <span>Loading {activePageLabel} preview...</span>
                    </div>
                  </div>
                )}
                <iframe
                  ref={iframeRef}
                  key={`${selectedPath}-${reloadNonce}`}
                  src={`${selectedPath}${selectedPath.includes('?') ? '&' : '?'}rw_studio_draft=1`}
                  title={`ReachWick website preview — ${activePageLabel}`}
                  onLoad={handleFrameLoad}
                  onError={handleFrameError}
                  className={`w-full h-full border-0 bg-white block ${
                    isDraggingWidget ? 'pointer-events-none' : ''
                  }`}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Draggable & Resizable Floating AI Development Chat Widget (hidden in Full-Screen Preview) */}
      {!isFullScreenPreview && isWidgetMinimized ? (
        <aside
          ref={widgetRef}
          aria-label="AI Website Studio floating chat launcher"
          onPointerDown={handleWidgetDragStart}
          style={{ left: `${widgetPos.x}px`, top: `${widgetPos.y}px` }}
          className={`fixed z-40 flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[#101114] text-white border border-white/15 shadow-[0_14px_38px_rgba(16,17,20,0.32)] select-none touch-none ${
            isDraggingWidget ? 'cursor-grabbing scale-[1.01]' : 'cursor-grab hover:border-[#FF1935]/70'
          }`}
        >
          <GripVertical className="w-4 h-4 text-white/45 shrink-0" />
          <span className="w-7 h-7 rounded-xl bg-[#FF1935] text-white inline-flex items-center justify-center shrink-0">
            <MessageSquare className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0 max-w-[170px] pr-1">
            <p className="text-xs font-extrabold leading-tight truncate">AI Studio Chat</p>
            <p className="text-[10px] text-white/65 truncate mt-0.5">
              {selectedElement
                ? `Selected: ${selectedElement.name}`
                : activeIntegration
                ? activeIntegration.name
                : 'Click to open'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsWidgetMinimized(false)}
            title="Expand AI Studio chat"
            aria-label="Expand AI Studio chat"
            className="h-7 w-7 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </aside>
      ) : !isFullScreenPreview ? (
        <aside
          ref={widgetRef}
          aria-label="AI Website Studio floating chat"
          style={{
            left: `${widgetPos.x}px`,
            top: `${widgetPos.y}px`,
            width: `min(${widgetSize.width}px, calc(100vw - 24px))`,
            height: `min(${widgetSize.height}px, calc(100vh - 100px))`,
          }}
          className={`fixed z-40 flex flex-col bg-white rounded-2xl border border-[#D4D8E0] shadow-[0_22px_60px_rgba(16,17,20,0.24)] overflow-hidden ${
            isDraggingWidget ? 'ring-2 ring-[#FF1935]/40' : ''
          }`}
        >
          {/* Left-Edge Horizontal Resize Handle */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize AI chat width"
            onPointerDown={(e) => handleWidgetResizeStart(e, 'left')}
            title="Drag left edge to resize chat width"
            className="absolute top-10 bottom-10 left-0 w-1.5 z-50 cursor-ew-resize hover:bg-[#FF1935]/35 transition-colors"
          />
          {/* Bottom-Right Corner Resize Handle */}
          <div
            role="separator"
            aria-label="Resize AI chat panel"
            onPointerDown={(e) => handleWidgetResizeStart(e, 'corner')}
            title="Drag corner to resize chat panel"
            className="absolute bottom-0 right-0 w-4 h-4 z-50 cursor-nwse-resize flex items-end justify-end p-0.5 text-[#94A3B8] hover:text-[#FF1935]"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
              <path d="M9 1L1 9M9 5L5 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
          {/* Draggable Dark Floating Header Bar */}
          <div
            onPointerDown={handleWidgetDragStart}
            className={`px-3.5 py-2.5 bg-[#101114] text-white flex items-center justify-between gap-2 shrink-0 select-none touch-none ${
              isDraggingWidget ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                title="Drag to move anywhere"
                className="p-1 rounded-md text-white/55 hover:text-white/90 shrink-0"
              >
                <GripHorizontal className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-xs font-extrabold tracking-tight text-white truncate">
                  AI Studio Chat
                </h2>
                <p className="text-[11px] text-white/60 truncate">
                  <span>{activePageLabel}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{activeViewport.label}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setIsConfigOpen((v) => !v)}
                title={isConfigOpen ? 'Hide AI settings & inspector' : 'Show AI settings & inspector'}
                aria-label={
                  isConfigOpen ? 'Hide AI settings & inspector' : 'Show AI settings & inspector'
                }
                aria-expanded={isConfigOpen}
                className={`h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  isConfigOpen
                    ? 'bg-white/15 text-white'
                    : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {isConfigOpen ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>

              {canRegenerate && (
                <button
                  type="button"
                  onClick={() => void handleRegenerate()}
                  title="Regenerate last response with current model"
                  aria-label="Regenerate last response"
                  className="h-7 w-7 rounded-lg text-white/75 hover:bg-white/10 hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={handleClearChat}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="h-7 w-7 rounded-lg text-white/75 hover:bg-white/10 hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setIsWidgetMinimized(true)}
                title="Minimize floating widget"
                aria-label="Minimize floating widget"
                className="h-7 w-7 rounded-lg text-white/75 hover:bg-[#FF1935] hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Compact Summary Strip when Config Drawer is Collapsed */}
          {!isConfigOpen && (
            <div className="px-3.5 py-2 border-b border-[#E5E7EB] bg-[#F8F9FB] flex items-center justify-between gap-2 text-[11px] shrink-0">
              <div className="min-w-0 flex items-center gap-1.5 text-[#101114] font-semibold truncate">
                <Cpu className="w-3.5 h-3.5 text-[#FF1935] shrink-0" />
                <span className="truncate">
                  {activeIntegration
                    ? `${activeIntegration.name} · ${selectedModel || activeIntegration.defaultModel}`
                    : 'No AI provider connected'}
                </span>
              </div>
              <span className="font-semibold text-[#555B66] shrink-0">
                {activeLevelMeta.label}
              </span>
            </div>
          )}

          {/* Collapsible AI Configuration + Selected Element Inspector */}
          {isConfigOpen && (
            <div className="max-h-[48%] overflow-y-auto border-b border-[#E5E7EB] shrink-0">
              {/* Connected AI Provider, Dual-Auth Billing, Model Capabilities & Intelligence Level Bar */}
              <div className="px-3.5 py-2.5 border-b border-[#E5E7EB] bg-white space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#101114]">
                    <Cpu className="w-3.5 h-3.5 text-[#FF1935]" />
                    <span>AI Connection &amp; Model</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void loadAiIntegrations()}
                      disabled={loadingIntegrations}
                      title="Refresh connected providers"
                      aria-label="Refresh connected providers"
                      className="p-1 rounded-md text-[#555B66] hover:text-[#101114] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${loadingIntegrations ? 'animate-spin' : ''}`}
                      />
                    </button>
                    {onOpenAiIntegrations && (
                      <button
                        type="button"
                        onClick={onOpenAiIntegrations}
                        className="text-[11px] font-semibold text-[#FF1935] hover:text-[#101114] transition-colors cursor-pointer"
                      >
                        AI Integrations
                      </button>
                    )}
                  </div>
                </div>

                {loadingIntegrations ? (
                  <div className="flex items-center gap-2 text-xs text-[#555B66] py-1">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF1935]" />
                    <span>Loading connected AI providers...</span>
                  </div>
                ) : integrationsError ? (
                  <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-600" />
                    <span>{integrationsError}</span>
                  </div>
                ) : connectedIntegrations.length === 0 ? (
                  <div className="p-2.5 rounded-xl bg-[#F8F9FB] border border-[#E5E7EB] space-y-2">
                    <p className="text-xs text-[#555B66] leading-relaxed">
                      {integrations.length === 0
                        ? 'No AI providers configured yet. Connect an account or API key in AI Integrations to enable live Studio chat.'
                        : 'No enabled and verified AI connection is ready. Enable a connection and pass Test Connection in AI Integrations.'}
                    </p>
                    {onOpenAiIntegrations && (
                      <button
                        type="button"
                        onClick={onOpenAiIntegrations}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#101114] text-white text-xs font-semibold hover:bg-[#FF1935] transition-colors cursor-pointer"
                      >
                        <Cpu className="w-3.5 h-3.5" />
                        <span>Open AI Integrations</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {/* Provider & Dynamic Model Selectors */}
                    <div className="grid grid-cols-1 gap-1.5">
                      <ThemeSelect
                        ariaLabel="Select connected AI provider or account"
                        value={selectedIntegrationId}
                        onChange={setSelectedIntegrationId}
                        options={integrationSelectOptions}
                        variant="light"
                        size="sm"
                      />

                      <div className="flex items-center gap-1.5">
                        <div className="flex-1 min-w-0">
                          <ThemeSelect
                            ariaLabel="Select AI model"
                            value={selectedModel}
                            onChange={setSelectedModel}
                            options={modelSelectOptions}
                            placeholder={loadingModels ? 'Loading models...' : 'Select model'}
                            disabled={loadingModels || modelSelectOptions.length === 0}
                            variant="light"
                            size="sm"
                          />
                        </div>
                        {activeIntegration && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setManualModelDraft(selectedModel);
                                setManualModelEntryOpen((v) => !v);
                              }}
                              title="Enter custom model ID manually"
                              aria-label="Enter custom model ID manually"
                              className={`h-9 px-2 rounded-xl border text-[11px] font-semibold transition-colors inline-flex items-center justify-center shrink-0 cursor-pointer ${
                                manualModelEntryOpen
                                  ? 'bg-[#101114] text-white border-[#101114]'
                                  : 'border-[#E3E6EC] bg-[#F8F9FB] text-[#555B66] hover:text-[#101114]'
                              }`}
                            >
                              ID
                            </button>
                            <button
                              type="button"
                              onClick={() => void fetchModelsForIntegration(activeIntegration.id, true)}
                              disabled={loadingModels}
                              title="Refresh available models from provider"
                              aria-label="Refresh available models from provider"
                              className="h-9 w-9 rounded-xl border border-[#E3E6EC] bg-[#F8F9FB] text-[#555B66] hover:text-[#101114] hover:border-[#101114]/30 transition-colors inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
                            >
                              <RefreshCw
                                className={`w-3.5 h-3.5 ${loadingModels ? 'animate-spin' : ''}`}
                              />
                            </button>
                          </>
                        )}
                      </div>

                      {manualModelEntryOpen && (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={manualModelDraft}
                            onChange={(e) => setManualModelDraft(e.target.value)}
                            placeholder="Enter exact model ID (e.g. llama3.2, gpt-4.1)"
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white font-mono text-[11px] text-[#101114] focus:outline-none focus:border-[#FF1935]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const cleaned = manualModelDraft.trim();
                              if (cleaned) {
                                setSelectedModel(cleaned);
                                setManualModelEntryOpen(false);
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#101114] text-white text-[11px] font-bold hover:bg-[#FF1935] cursor-pointer"
                          >
                            Use
                          </button>
                        </div>
                      )}
                    </div>

                    {modelsError && (
                      <p className="text-[11px] text-red-700 leading-snug">{modelsError}</p>
                    )}

                    {/* Dual-Auth Metadata, Billing Method & Extended Model Capabilities */}
                    {activeIntegration && (
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#101114] min-w-0">
                            {activeIntegration.authMethod === 'oauth_account' ? (
                              <UserCheck className="w-3 h-3 text-emerald-700 shrink-0" />
                            ) : activeIntegration.authMethod === 'server_endpoint' ? (
                              <Server className="w-3 h-3 text-emerald-700 shrink-0" />
                            ) : (
                              <KeyRound className="w-3 h-3 text-emerald-700 shrink-0" />
                            )}
                            <span className="truncate">
                              {activeIntegration.billingMethodLabel || 'Connected'}
                            </span>
                            {activeIntegration.isDefault && (
                              <span className="px-1.5 py-0.5 rounded bg-[#101114] text-white text-[10px] font-bold">
                                Default
                              </span>
                            )}
                          </span>

                          {activeModelCapability && (
                            <div className="flex flex-wrap items-center gap-1">
                              {activeModelCapability.freeTier && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                                  <span>Free Tier</span>
                                </span>
                              )}
                              {activeModelCapability.reasoning && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F1F5F9] border border-[#E2E8F0] text-[#334155] font-medium">
                                  <Brain className="w-3 h-3 text-[#2563EB]" />
                                  <span>Reasoning</span>
                                </span>
                              )}
                              {activeModelCapability.coding && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F1F5F9] border border-[#E2E8F0] text-[#334155] font-medium">
                                  <Code2 className="w-3 h-3 text-[#0F172A]" />
                                  <span>Coding</span>
                                </span>
                              )}
                              {activeModelCapability.vision && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F1F5F9] border border-[#E2E8F0] text-[#334155] font-medium">
                                  <Eye className="w-3 h-3 text-[#059669]" />
                                  <span>Vision</span>
                                </span>
                              )}
                              {activeModelCapability.toolCalling && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F1F5F9] border border-[#E2E8F0] text-[#334155] font-medium">
                                  <Wrench className="w-2.5 h-2.5 text-[#475569]" />
                                  <span>Tools</span>
                                </span>
                              )}
                              {activeModelCapability.structuredOutput && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F1F5F9] border border-[#E2E8F0] text-[#334155] font-medium">
                                  <Braces className="w-2.5 h-2.5 text-[#475569]" />
                                  <span>JSON</span>
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {(activeIntegration.connectedAccount?.email ||
                          activeIntegration.connectedAccount?.label ||
                          activeIntegration.subscriptionAllowance?.summary) && (
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#555B66]">
                            {(activeIntegration.connectedAccount?.email ||
                              activeIntegration.connectedAccount?.label) && (
                              <span className="truncate max-w-[200px]">
                                {activeIntegration.connectedAccount.email ||
                                  activeIntegration.connectedAccount.label}
                              </span>
                            )}
                            {activeIntegration.subscriptionAllowance?.summary && (
                              <span className="text-[#334155] font-medium truncate">
                                {activeIntegration.subscriptionAllowance.summary}
                              </span>
                            )}
                          </div>
                        )}

                        {(activeIntegration.tokenStatus === 'expiring_soon' ||
                          activeIntegration.tokenStatus === 'expired') && (
                          <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <AlertTriangle className="w-3 h-3 shrink-0 text-amber-600" />
                              <span>
                                {activeIntegration.tokenStatus === 'expired'
                                  ? 'OAuth token expired — reconnect in AI Integrations.'
                                  : 'OAuth token expiring soon.'}
                              </span>
                            </span>
                            {onOpenAiIntegrations && (
                              <button
                                type="button"
                                onClick={onOpenAiIntegrations}
                                className="font-bold underline shrink-0 cursor-pointer"
                              >
                                Manage
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Four Selectable Intelligence Levels */}
                    <div className="pt-1.5 border-t border-[#F1F3F5] space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#101114]">
                          Intelligence Level
                        </span>
                        <span className="text-[11px] font-semibold text-[#FF1935]">
                          {activeLevelMeta.label}
                        </span>
                      </div>

                      <div
                        role="group"
                        aria-label="AI intelligence level"
                        className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F3F4F6] border border-[#E5E7EB]"
                      >
                        {INTELLIGENCE_LEVELS.map((lvl) => {
                          const active = intelligenceLevel === lvl.id;
                          return (
                            <button
                              key={lvl.id}
                              type="button"
                              onClick={() => setIntelligenceLevel(lvl.id)}
                              aria-pressed={active}
                              title={lvl.description}
                              className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#101114] text-white shadow-sm'
                                  : 'text-[#555B66] hover:text-[#101114]'
                              }`}
                            >
                              {lvl.label}
                            </button>
                          );
                        })}
                      </div>

                      <p className="text-[11px] text-[#555B66] leading-snug">
                        {activeLevelMeta.description}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Expandable Active Context Summary & Modification Scope Panel (Phase 5.3 & 5.4) */}
              <div className="px-3.5 py-2.5 bg-[#F8FAFC]">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <button
                    type="button"
                    onClick={() => setContextPanelExpanded((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#101114] cursor-pointer"
                  >
                    <span>Active Context</span>
                    <span className="font-mono text-[10px] font-semibold text-[#555B66]">
                      (~{Math.ceil((2800 + committedDraftOps.length * 140 + (selectedElement ? 900 : 0)) / 4)} tokens est.)
                    </span>
                    {contextPanelExpanded ? (
                      <ChevronUp className="w-3 h-3 text-[#555B66]" />
                    ) : (
                      <ChevronDown className="w-3 h-3 text-[#555B66]" />
                    )}
                  </button>
                  {selectedElement && (
                    <button
                      type="button"
                      onClick={handleClearSelection}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#555B66] hover:text-[#101114] transition-colors cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      <span>Clear Selection</span>
                    </button>
                  )}
                </div>

                {contextPanelExpanded && (
                  <div className="mb-2 p-2 rounded-lg bg-white border border-[#E2E8F0] space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#555B66]">Modification Scope</span>
                      <select
                        aria-label="AI modification scope"
                        value={modificationScope}
                        onChange={(e) => setModificationScope(e.target.value as ModificationScope)}
                        className="h-6 px-1.5 rounded border border-[#CBD5E1] bg-[#F8FAFC] text-[11px] font-semibold text-[#101114]"
                      >
                        <option value="element">Single Element</option>
                        <option value="multiple">Multiple Elements</option>
                        <option value="component">Component</option>
                        <option value="section">Section</option>
                        <option value="page">Complete Page</option>
                        <option value="global">Global Shared</option>
                        <option value="website">Full Website</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between text-[#555B66]">
                      <span>Page / Viewport</span>
                      <span className="font-mono text-[#101114]">
                        {activePagePath} · {resolvedResponsiveViewport}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#555B66]">
                      <span>Pending Draft Context</span>
                      <span className="font-mono text-[#101114]">
                        {committedDraftOps.length} ops · {seoOverrides.length} SEO
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#555B66]">
                      <span>Estimated Context Size</span>
                      <span className="font-mono text-[#101114]">
                        ~{2800 + committedDraftOps.length * 140 + (selectedElement ? 900 : 0)} chars (estimated)
                      </span>
                    </div>
                  </div>
                )}

                {selectedElement ? (
                  <div className="space-y-2">
                    <dl className="grid grid-cols-[54px_1fr] gap-x-2 gap-y-1 text-[11px]">
                      <dt className="text-[#555B66] font-medium">Name</dt>
                      <dd
                        className="text-[#101114] font-semibold truncate"
                        title={selectedElement.name}
                      >
                        {selectedElement.name}
                      </dd>

                      <dt className="text-[#555B66] font-medium">ID</dt>
                      <dd
                        className="font-mono text-[11px] text-[#1D4ED8] truncate"
                        title={selectedElement.id}
                      >
                        {selectedElement.id}
                      </dd>

                      <dt className="text-[#555B66] font-medium">Type</dt>
                      <dd className="text-[#101114] font-medium truncate">
                        <span>{selectedElement.type}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono text-[11px] text-[#555B66]">
                          {selectedElement.tag}
                        </span>
                      </dd>

                      <dt className="text-[#555B66] font-medium">Parent</dt>
                      <dd
                        className="text-[#101114] font-medium truncate"
                        title={selectedElement.parentComponent}
                      >
                        {selectedElement.parentComponent}
                      </dd>

                      <dt className="text-[#555B66] font-medium">Scope</dt>
                      <dd className="text-[#101114] font-medium truncate">
                        {selectedElement.isSharedGlobal ? (
                          <span className="text-amber-700 font-semibold">
                            Global · {selectedElement.affectedPagesSummary}
                          </span>
                        ) : (
                          <span>
                            Page-Local ({selectedElement.pageLabel} · {selectedElement.pagePath})
                          </span>
                        )}
                      </dd>
                    </dl>

                    {selectedElements.length > 1 && (
                      <div className="pt-1.5 border-t border-[#E2E8F0]">
                        <p className="text-[10px] font-semibold text-[#0284C7] mb-1">
                          Multi-Selected Targets ({selectedElements.length})
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {selectedElements.map((item) => (
                            <span
                              key={item.runtimeId}
                              className="px-1.5 py-0.5 rounded bg-sky-50 border border-sky-200 text-[10px] font-mono text-sky-900 truncate max-w-[140px]"
                              title={`${item.name} (${item.runtimeId})`}
                            >
                              {item.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Live DOM Ancestor Selector (step up to Component or complete Section) */}
                    {selectedElement.ancestors.length > 1 && (
                      <div className="pt-1.5 border-t border-[#E2E8F0]">
                        <p className="text-[10px] font-medium text-[#555B66] mb-1">
                          Select parent component or section
                        </p>
                        <div className="flex flex-wrap items-center gap-1">
                          {selectedElement.ancestors.map((anc, idx) => {
                            const isCurrent = idx === selectedElement.ancestors.length - 1;
                            return (
                              <React.Fragment key={`${anc.label}-${idx}`}>
                                {idx > 0 && (
                                  <span aria-hidden="true" className="text-[10px] text-[#94A3B8]">
                                    /
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleSelectAncestor(idx)}
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold transition-colors cursor-pointer ${
                                    isCurrent
                                      ? 'bg-[#2563EB] text-white'
                                      : 'bg-white border border-[#CBD5E1] text-[#334155] hover:border-[#2563EB] hover:text-[#2563EB]'
                                  }`}
                                >
                                  {anc.label}
                                </button>
                              </React.Fragment>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#555B66] leading-relaxed">
                    {interactionMode === 'select'
                      ? 'Hover and click any element on the preview to inspect its name, ID, type, and page.'
                      : 'Switch to Select mode in the top toolbar to pick an element, component, or section.'}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Chat Message Timeline */}
          <div
            ref={chatScrollRef}
            className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 min-h-0"
          >
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const isLastMessage = idx === messages.length - 1;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] text-[#555B66] mb-1 px-1 flex-wrap">
                    <span className="font-semibold text-[#101114]">
                      {isUser ? 'You' : msg.providerLabel || 'Assistant'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{msg.timestamp}</span>
                    {!isUser && msg.model && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono truncate max-w-[125px]" title={msg.model}>
                          {msg.model}
                        </span>
                      </>
                    )}
                    {!isUser && msg.intelligenceLevel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#334155]">
                          {INTELLIGENCE_LABEL_MAP[msg.intelligenceLevel]}
                        </span>
                      </>
                    )}
                    {!isUser && typeof msg.latencyMs === 'number' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{msg.latencyMs}ms</span>
                      </>
                    )}
                    {isUser && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono truncate max-w-[110px]">{msg.pagePath}</span>
                      </>
                    )}
                  </div>

                  <div
                    className={`max-w-[94%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap break-words ${
                      isUser
                        ? 'bg-[#101114] text-white'
                        : msg.isError
                        ? 'bg-red-50 text-red-900 border border-red-200'
                        : 'bg-[#F6F7F8] text-[#101114] border border-[#E5E7EB]'
                    }`}
                  >
                    {msg.selectedTarget && (
                      <div className="text-[11px] font-mono text-white/75 pb-1.5 mb-1.5 border-b border-white/15 truncate">
                        {msg.selectedTarget.type} {msg.selectedTarget.tag} ·{' '}
                        {msg.selectedTarget.name}
                      </div>
                    )}
                    {msg.isError && (
                      <div className="flex items-center gap-1.5 text-xs font-bold text-red-800 mb-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {msg.billingSwitch ? 'Account Usage Unavailable' : 'API Error'}
                        </span>
                      </div>
                    )}

                    {msg.isStreaming && !msg.text ? (
                      <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#555B66]">
                        <Loader2 className="w-3.5 h-3.5 text-[#FF1935] animate-spin" />
                        <span>
                          Streaming from {msg.providerLabel || activeIntegration?.name || 'provider'}
                          ...
                        </span>
                      </div>
                    ) : (
                      <>
                        {msg.text}
                        {msg.isStreaming && (
                          <span
                            aria-hidden="true"
                            className="inline-block w-1.5 h-3.5 ml-1 align-middle bg-[#FF1935]"
                          />
                        )}
                      </>
                    )}

                    {msg.stopped && (
                      <p className="mt-2 pt-1.5 border-t border-[#E5E7EB] text-[11px] font-semibold text-[#555B66]">
                        Generation stopped.
                      </p>
                    )}

                    {/* Explicit Billing Switch Approval Block (never silently falls back to paid API billing) */}
                    {msg.billingSwitch && (
                      <div className="mt-2.5 p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 space-y-2">
                        <div className="flex items-start gap-1.5 text-[11px] font-bold">
                          <ShieldAlert className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                          <span>
                            Paid API fallback paused — explicit approval required
                          </span>
                        </div>
                        <p className="text-[11px] leading-snug text-amber-900">
                          Your <span className="font-semibold">{msg.billingSwitch.currentBillingMethod}</span>{' '}
                          request could not complete. ReachWick did not automatically switch to paid
                          API billing.
                        </p>
                        {msg.billingSwitch.alternatives.length > 0 ? (
                          <div className="space-y-1.5">
                            {msg.billingSwitch.alternatives.map((alt) => (
                              <button
                                key={alt.id}
                                type="button"
                                disabled={isSending}
                                onClick={() => void handleApproveBillingSwitch(alt)}
                                className="w-full text-left px-2.5 py-2 rounded-lg bg-[#101114] text-white hover:bg-[#FF1935] transition-colors text-[11px] font-semibold flex items-center justify-between gap-2 cursor-pointer disabled:opacity-50"
                              >
                                <span className="truncate">
                                  Approve switch to {alt.name} ({alt.billingMethodLabel})
                                </span>
                                <span className="shrink-0 font-bold">Retry →</span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-amber-900">
                            No verified API key connection is currently enabled. Reconnect your
                            account or add an API key in AI Integrations.
                          </p>
                        )}
                      </div>
                    )}

                    {msg.isError && (
                      <div className="mt-2 pt-2 border-t border-red-200/80 flex items-center gap-3 flex-wrap">
                        {canRegenerate && isLastMessage && (
                          <button
                            type="button"
                            onClick={() => void handleRegenerate()}
                            className="text-[11px] font-bold text-red-800 hover:text-[#101114] underline cursor-pointer"
                          >
                            Retry with current connection
                          </button>
                        )}
                        {onOpenAiIntegrations && (
                          <button
                            type="button"
                            onClick={onOpenAiIntegrations}
                            className="text-[11px] font-bold text-red-800 hover:text-[#101114] underline cursor-pointer"
                          >
                            Open AI Integrations →
                          </button>
                        )}
                      </div>
                    )}

                    {!isUser &&
                      !msg.isError &&
                      !msg.isStreaming &&
                      msg.id !== 'welcome' &&
                      isLastMessage &&
                      canRegenerate && (
                        <div className="mt-2 pt-1.5 border-t border-[#E5E7EB] flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() => void handleRegenerate()}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#555B66] hover:text-[#101114] transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Regenerate</span>
                          </button>
                        </div>
                      )}
                  </div>
                </div>
              );
            })}

            {messages.length === 1 && activeIntegration && !isSending && (
              <div className="pt-1 space-y-1.5">
                <p className="text-[11px] font-semibold text-[#555B66]">Quick prompts</p>
                <div className="space-y-1.5">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="w-full text-left px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white hover:border-[#FF1935]/45 hover:bg-[#FFF8F9] text-xs font-medium text-[#101114] transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Pending Live Draft Batch Apply / Reject Bar */}
          {pendingBatch && (
            <div className="px-3 py-2.5 bg-[#FFF6F7] border-t border-[#FF1935]/30 space-y-2 shrink-0">
              <div className="flex items-start justify-between gap-2 text-[11px]">
                <div className="min-w-0">
                  <p className="font-extrabold text-[#101114] flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#FF1935]" />
                    Live Preview Ready ({pendingBatch.operations.length} change(s))
                  </p>
                  <p className="text-[#555B66] truncate">{pendingBatch.buildStatusLabel}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleApplyPendingBatch}
                  className="flex-1 py-1.5 px-3 rounded-lg bg-[#101114] text-white text-xs font-bold hover:bg-emerald-700 transition-colors cursor-pointer"
                >
                  Apply Changes
                </button>
                <button
                  type="button"
                  onClick={handleRejectPendingBatch}
                  className="flex-1 py-1.5 px-3 rounded-lg border border-[#D4D8E0] bg-white text-[#101114] text-xs font-bold hover:border-red-500 hover:text-red-700 transition-colors cursor-pointer"
                >
                  Reject Changes
                </button>
              </div>
            </div>
          )}

          {/* Message Input, Mode Toggle (Visual Edit vs Chat Only), Stop Generation & Send Controls */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-[#E5E7EB] bg-white shrink-0 space-y-2"
          >
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <div className="inline-flex rounded-lg bg-[#F3F4F6] p-0.5 border border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() => setStudioMode('visual_edit')}
                  className={`px-2 py-0.5 rounded-md font-bold cursor-pointer ${
                    studioMode === 'visual_edit'
                      ? 'bg-[#101114] text-white'
                      : 'text-[#555B66] hover:text-[#101114]'
                  }`}
                >
                  Visual Edit
                </button>
                <button
                  type="button"
                  onClick={() => setStudioMode('chat_only')}
                  className={`px-2 py-0.5 rounded-md font-bold cursor-pointer ${
                    studioMode === 'chat_only'
                      ? 'bg-[#101114] text-white'
                      : 'text-[#555B66] hover:text-[#101114]'
                  }`}
                >
                  Chat Only
                </button>
              </div>
              <span className="font-mono text-[10px] text-[#555B66]">
                {studioMode === 'visual_edit' ? 'No-Build Runtime Engine' : 'Streaming Advisory'}
              </span>
            </div>

            <div className="rounded-xl border border-[#E3E6EC] bg-[#F8F9FB] focus-within:border-[#FF1935] focus-within:bg-white transition-colors p-2">
              <label htmlFor="studio-chat-input" className="sr-only">
                Message AI Website Studio
              </label>
              <textarea
                ref={textareaRef}
                id="studio-chat-input"
                rows={2}
                value={draft}
                disabled={!activeIntegration || isSending}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleTextareaKeyDown}
                placeholder={
                  !activeIntegration
                    ? 'Verify and enable an AI connection in AI Integrations to edit...'
                    : studioMode === 'visual_edit'
                    ? selectedElement
                      ? `Edit "${selectedElement.name}" visually with ${activeIntegration.name}...`
                      : `Describe a visual or content edit on ${activePageLabel}...`
                    : `Ask ${activeIntegration.name} about ${activePageLabel}...`
                }
                className="w-full resize-none bg-transparent text-xs sm:text-sm text-[#101114] placeholder:text-[#555B66]/75 focus:outline-none leading-relaxed disabled:opacity-60"
              />
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#E5E7EB]/80">
                <div className="flex items-center gap-1 min-w-0">
                  {/* Hidden File Inputs for Reference Images & Documents */}
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleImageFileSelect}
                    className="hidden"
                  />
                  <input
                    ref={docInputRef}
                    type="file"
                    accept=".txt,.md,.json,.csv,.css,.html"
                    onChange={handleDocumentFileSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    disabled={!activeIntegration || isSending || attachments.length >= MAX_ATTACHMENTS}
                    title="Attach reference image (PNG, JPG, WEBP, GIF — max 4MB)"
                    aria-label="Attach reference image"
                    className="p-1.5 rounded-lg text-[#555B66] hover:text-[#101114] hover:bg-[#E5E7EB]/70 disabled:opacity-40 cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCapturePreviewScreenshot}
                    disabled={!activeIntegration || isSending || attachments.length >= MAX_ATTACHMENTS}
                    title="Capture live preview screenshot"
                    aria-label="Capture live preview screenshot"
                    className="p-1.5 rounded-lg text-[#555B66] hover:text-[#101114] hover:bg-[#E5E7EB]/70 disabled:opacity-40 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => docInputRef.current?.click()}
                    disabled={!activeIntegration || isSending || attachments.length >= MAX_ATTACHMENTS}
                    title="Attach document (.txt, .md, .json, .csv, .css, .html — max 256KB)"
                    aria-label="Attach document"
                    className="p-1.5 rounded-lg text-[#555B66] hover:text-[#101114] hover:bg-[#E5E7EB]/70 disabled:opacity-40 cursor-pointer"
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[10px] text-[#555B66] truncate ml-1 hidden sm:inline">
                    {isSending
                      ? `Generating (${activeLevelMeta.label})...`
                      : activeIntegration
                      ? `${activeLevelMeta.label} · ${studioMode === 'visual_edit' ? 'Draft' : 'Chat'}`
                      : 'Connect provider'}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isSending ? (
                    <button
                      type="button"
                      onClick={handleStopGeneration}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#101114] text-white text-xs font-bold hover:bg-red-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Square className="w-3 h-3 fill-current" />
                      <span>Stop</span>
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!draft.trim() || !activeIntegration || isVisionBlocked}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#FF1935] text-white text-xs font-bold hover:bg-[#101114] transition-colors disabled:opacity-40 disabled:hover:bg-[#FF1935] disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{studioMode === 'visual_edit' ? 'Apply AI' : 'Send'}</span>
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Attached Files Preview Chips */}
              {attachments.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-2">
                  {attachments.map((att) => (
                    <span
                      key={att.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#D4D8E0] text-[10px] font-medium text-[#101114]"
                    >
                      {att.kind === 'document' ? (
                        <FileText className="w-3 h-3 text-[#2563EB]" />
                      ) : (
                        <ImageIcon className="w-3 h-3 text-emerald-600" />
                      )}
                      <span className="truncate max-w-[120px]">{att.name}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(att.id)}
                        aria-label={`Remove ${att.name}`}
                        className="text-[#555B66] hover:text-red-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Non-Vision Model Indicator & Attachment Validation Errors */}
              {isVisionBlocked && (
                <p className="pt-1.5 text-[11px] font-semibold text-amber-800 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    Selected model does not support Vision images. Switch to a Vision model or remove image attachments.
                  </span>
                </p>
              )}
              {attachmentError && (
                <p className="pt-1 text-[11px] font-semibold text-red-700">{attachmentError}</p>
              )}
            </div>
          </form>
        </aside>
      ) : null}

      {/* No-Build Runtime Publishing Centre Modal */}
      <PublishingCentreModal
        open={publishingModalOpen}
        onClose={() => setPublishingModalOpen(false)}
        activePagePath={activePagePath}
        draftOperations={committedDraftOps}
        seoOverrides={seoOverrides}
        onSaveDraft={(nextSeo) => persistDraftWorkspace(committedDraftOps, nextSeo)}
        onDiscardDraft={handleDiscardDraftWorkspace}
        onOpenVersionHistory={onOpenVersionHistory}
        onPublishedOrRolledBack={({ published, workspace }) => {
          setPublishedBundle(published);
          setCommittedDraftOps(workspace.operations || []);
          setSeoOverrides(workspace.seoOverrides || []);
          setPendingBatch(null);
          setUndoStack([]);
          setRedoStack([]);
        }}
      />
    </div>
  );
}
