import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Globe,
  Layers,
  LayoutGrid,
  PanelLeftClose,
  RefreshCw,
  Search,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { ensureElementRuntimeId } from '../../lib/runtimeDomEngine';

export interface NavigatorTreeNode {
  runtimeId: string;
  label: string;
  tag: string;
  kind: 'global_header' | 'global_footer' | 'page' | 'section' | 'component' | 'element';
  isSharedGlobal: boolean;
  affectedPagesLabel?: string;
  children: NavigatorTreeNode[];
  domElement: HTMLElement;
}

interface StudioComponentNavigatorProps {
  iframeDoc: Document | null;
  frameReadyTick: number;
  pageLabel: string;
  pagePath: string;
  totalSitePagesCount: number;
  selectedRuntimeIds: string[];
  width: number;
  onWidthChange: (nextWidth: number) => void;
  onSelectNode: (el: HTMLElement, multiSelect?: boolean) => void;
  onClose: () => void;
}

const INSPECTOR_ROOT_ATTR = 'data-rw-studio-inspector';

function cleanLabel(raw: string | null | undefined, max = 38): string {
  if (!raw) return '';
  const compact = raw.replace(/\s+/g, ' ').trim();
  if (!compact) return '';
  return compact.length > max ? `${compact.slice(0, max - 1)}…` : compact;
}

function deriveNodeLabel(el: HTMLElement, fallback: string): string {
  const tag = el.tagName.toLowerCase();
  const aria = cleanLabel(el.getAttribute('aria-label'));
  if (aria) return aria;
  const dataLabel =
    cleanLabel(el.getAttribute('data-rw-label')) ||
    cleanLabel(el.getAttribute('data-section')) ||
    cleanLabel(el.getAttribute('data-component'));
  if (dataLabel) return dataLabel;

  if (tag === 'header') return 'Global Site Header';
  if (tag === 'footer') return 'Global Site Footer';
  if (tag === 'nav') return 'Navigation Menu';
  if (tag === 'img') return cleanLabel(el.getAttribute('alt')) || 'Image';

  if (tag === 'section' || tag === 'article' || tag === 'div' || tag === 'form') {
    const heading = el.querySelector('h1, h2, h3, h4');
    const headingText = cleanLabel(heading?.textContent);
    if (headingText) return headingText;
  }

  const text = cleanLabel(el.innerText || el.textContent);
  if (text) return text;
  if (el.id) return `#${el.id}`;
  return fallback;
}

function isUsefulLeafElement(el: HTMLElement): boolean {
  const tag = el.tagName.toLowerCase();
  return (
    /^h[1-6]$/.test(tag) ||
    tag === 'p' ||
    tag === 'a' ||
    tag === 'button' ||
    tag === 'img' ||
    tag === 'form' ||
    tag === 'nav'
  );
}

function isInterestingContainer(el: HTMLElement): boolean {
  const tag = el.tagName.toLowerCase();
  if (
    tag === 'section' ||
    tag === 'article' ||
    tag === 'form' ||
    tag === 'nav' ||
    tag === 'aside'
  ) {
    return true;
  }
  if (el.hasAttribute('data-rw-component') || el.hasAttribute('data-component')) return true;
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

function collectSubtreeChildren(
  container: HTMLElement,
  isSharedGlobal: boolean,
  affectedPagesLabel: string | undefined,
  depth: number,
  maxChildren = 18
): NavigatorTreeNode[] {
  if (depth > 3) return [];
  const results: NavigatorTreeNode[] = [];
  const seen = new Set<HTMLElement>();

  const walk = (parent: HTMLElement, currentDepth: number) => {
    if (results.length >= maxChildren || currentDepth > 4) return;
    for (const child of Array.from(parent.children)) {
      if (results.length >= maxChildren) break;
      if (!(child instanceof HTMLElement)) continue;
      if (child.getAttribute(INSPECTOR_ROOT_ATTR) === 'true') continue;
      const tag = child.tagName.toLowerCase();
      if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'svg') continue;
      if (seen.has(child)) continue;

      if (isInterestingContainer(child) && depth < 2) {
        seen.add(child);
        const runtimeId = ensureElementRuntimeId(child);
        const kind: NavigatorTreeNode['kind'] =
          tag === 'section' ? 'section' : 'component';
        results.push({
          runtimeId,
          label: deriveNodeLabel(child, `${kind === 'section' ? 'Section' : 'Component'} <${tag}>`),
          tag,
          kind,
          isSharedGlobal,
          affectedPagesLabel,
          domElement: child,
          children: collectSubtreeChildren(
            child,
            isSharedGlobal,
            affectedPagesLabel,
            depth + 1,
            12
          ),
        });
      } else if (isUsefulLeafElement(child)) {
        seen.add(child);
        const runtimeId = ensureElementRuntimeId(child);
        results.push({
          runtimeId,
          label: deriveNodeLabel(child, `<${tag}>`),
          tag,
          kind: tag === 'nav' || tag === 'form' ? 'component' : 'element',
          isSharedGlobal,
          affectedPagesLabel,
          domElement: child,
          children: [],
        });
      } else {
        walk(child, currentDepth + 1);
      }
    }
  };

  walk(container, 0);
  return results;
}

function buildDomHierarchyTree(
  doc: Document | null,
  pageLabel: string,
  totalSitePagesCount: number
): NavigatorTreeNode[] {
  if (!doc || !doc.body) return [];
  const sharedLabel = `All ${totalSitePagesCount} public pages`;
  const roots: NavigatorTreeNode[] = [];

  // 1. Global Header
  const header = doc.querySelector<HTMLElement>('header, [role="banner"]');
  if (header) {
    const runtimeId = ensureElementRuntimeId(header);
    roots.push({
      runtimeId,
      label: deriveNodeLabel(header, 'Global Site Header'),
      tag: header.tagName.toLowerCase(),
      kind: 'global_header',
      isSharedGlobal: true,
      affectedPagesLabel: sharedLabel,
      domElement: header,
      children: collectSubtreeChildren(header, true, sharedLabel, 1, 12),
    });
  }

  // 2. Active Page Main Content & Sections
  const mainEl = doc.querySelector<HTMLElement>('main') || doc.body;
  const pageRuntimeId = ensureElementRuntimeId(mainEl);
  const directSections: HTMLElement[] = [];

  for (const child of Array.from(mainEl.children)) {
    if (!(child instanceof HTMLElement)) continue;
    if (child.getAttribute(INSPECTOR_ROOT_ATTR) === 'true') continue;
    const tag = child.tagName.toLowerCase();
    if (tag === 'header' || tag === 'footer' || tag === 'script' || tag === 'style') continue;
    if (tag === 'section' || tag === 'div' || tag === 'article') {
      directSections.push(child);
    }
  }

  // Unwrap single wrapper div inside <main> if sections are nested inside it
  let sectionCandidates = directSections;
  if (
    sectionCandidates.length === 1 &&
    sectionCandidates[0].tagName.toLowerCase() === 'div' &&
    sectionCandidates[0].querySelectorAll(':scope > section, :scope > div').length >= 2
  ) {
    sectionCandidates = Array.from(sectionCandidates[0].children).filter(
      (c): c is HTMLElement =>
        c instanceof HTMLElement &&
        c.getAttribute(INSPECTOR_ROOT_ATTR) !== 'true' &&
        !['script', 'style', 'header', 'footer'].includes(c.tagName.toLowerCase())
    );
  }

  const sectionNodes: NavigatorTreeNode[] = sectionCandidates.slice(0, 24).map((sec, idx) => {
    const runtimeId = ensureElementRuntimeId(sec);
    const tag = sec.tagName.toLowerCase();
    return {
      runtimeId,
      label: deriveNodeLabel(sec, `Section ${idx + 1}`),
      tag,
      kind: 'section',
      isSharedGlobal: false,
      domElement: sec,
      children: collectSubtreeChildren(sec, false, undefined, 1, 14),
    };
  });

  roots.push({
    runtimeId: pageRuntimeId,
    label: `Page: ${pageLabel}`,
    tag: mainEl.tagName.toLowerCase(),
    kind: 'page',
    isSharedGlobal: false,
    domElement: mainEl,
    children: sectionNodes,
  });

  // 3. Global Footer
  const footer = doc.querySelector<HTMLElement>('footer, [role="contentinfo"]');
  if (footer) {
    const runtimeId = ensureElementRuntimeId(footer);
    roots.push({
      runtimeId,
      label: deriveNodeLabel(footer, 'Global Site Footer'),
      tag: footer.tagName.toLowerCase(),
      kind: 'global_footer',
      isSharedGlobal: true,
      affectedPagesLabel: sharedLabel,
      domElement: footer,
      children: collectSubtreeChildren(footer, true, sharedLabel, 1, 12),
    });
  }

  return roots;
}

function filterTree(nodes: NavigatorTreeNode[], query: string): NavigatorTreeNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return nodes;
  const out: NavigatorTreeNode[] = [];
  for (const node of nodes) {
    const filteredChildren = filterTree(node.children, q);
    const selfMatch =
      node.label.toLowerCase().includes(q) ||
      node.runtimeId.toLowerCase().includes(q) ||
      node.tag.toLowerCase().includes(q) ||
      (node.isSharedGlobal && ('global'.includes(q) || 'shared'.includes(q)));
    if (selfMatch || filteredChildren.length > 0) {
      out.push({
        ...node,
        children: filteredChildren,
      });
    }
  }
  return out;
}

function collectAncestorIdsForSelection(
  nodes: NavigatorTreeNode[],
  selectedIds: Set<string>
): string[] {
  const expandIds: string[] = [];
  const walk = (node: NavigatorTreeNode): boolean => {
    let contains = selectedIds.has(node.runtimeId);
    for (const child of node.children) {
      if (walk(child)) {
        contains = true;
      }
    }
    if (contains && node.children.length > 0) {
      expandIds.push(node.runtimeId);
    }
    return contains;
  };
  for (const n of nodes) walk(n);
  return expandIds;
}

export function StudioComponentNavigator({
  iframeDoc,
  frameReadyTick,
  pageLabel,
  pagePath,
  totalSitePagesCount,
  selectedRuntimeIds,
  width,
  onWidthChange,
  onSelectNode,
  onClose,
}: StudioComponentNavigatorProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [treeRefreshNonce, setTreeRefreshNonce] = useState(0);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const resizingRef = useRef<{ active: boolean; startX: number; startWidth: number }>({
    active: false,
    startX: 0,
    startWidth: width,
  });

  const tree = useMemo(
    () => buildDomHierarchyTree(iframeDoc, pageLabel, totalSitePagesCount),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [iframeDoc, frameReadyTick, pageLabel, pagePath, totalSitePagesCount, treeRefreshNonce]
  );

  // Auto-expand root page & ancestors of any selected preview element
  useEffect(() => {
    if (tree.length === 0) return;
    const selectedSet = new Set(selectedRuntimeIds);
    const toExpand = collectAncestorIdsForSelection(tree, selectedSet);
    setExpandedIds((prev) => {
      const next = { ...prev };
      for (const root of tree) {
        if (root.kind === 'page' && next[root.runtimeId] === undefined) {
          next[root.runtimeId] = true;
        }
      }
      for (const id of toExpand) {
        next[id] = true;
      }
      return next;
    });
  }, [tree, selectedRuntimeIds]);

  const visibleTree = useMemo(() => filterTree(tree, searchQuery), [tree, searchQuery]);

  const selectedSet = useMemo(() => new Set(selectedRuntimeIds), [selectedRuntimeIds]);

  const toggleExpand = (runtimeId: string) => {
    setExpandedIds((prev) => ({ ...prev, [runtimeId]: !prev[runtimeId] }));
  };

  const handleResizeStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    resizingRef.current = {
      active: true,
      startX: e.clientX,
      startWidth: width,
    };

    const onMove = (ev: PointerEvent) => {
      if (!resizingRef.current.active) return;
      const delta = ev.clientX - resizingRef.current.startX;
      const clamped = Math.min(420, Math.max(220, resizingRef.current.startWidth + delta));
      onWidthChange(clamped);
    };

    const onUp = () => {
      resizingRef.current.active = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const renderNode = (node: NavigatorTreeNode, depth: number) => {
    const hasChildren = node.children.length > 0;
    const isExpanded = searchQuery.trim().length > 0 || Boolean(expandedIds[node.runtimeId]);
    const isSelected = selectedSet.has(node.runtimeId);

    const icon =
      node.kind === 'global_header' || node.kind === 'global_footer' ? (
        <Globe className="w-3.5 h-3.5 text-amber-600 shrink-0" />
      ) : node.kind === 'page' ? (
        <Layers className="w-3.5 h-3.5 text-[#FF1935] shrink-0" />
      ) : node.kind === 'section' ? (
        <LayoutGrid className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
      ) : node.kind === 'component' ? (
        <Sparkles className="w-3 h-3 text-emerald-600 shrink-0" />
      ) : (
        <Square className="w-2.5 h-2.5 text-[#64748B] shrink-0" />
      );

    return (
      <div key={`${node.runtimeId}-${depth}`}>
        <div
          style={{ paddingLeft: `${8 + depth * 12}px` }}
          className={`group flex items-center gap-1 pr-2 py-1 rounded-lg text-xs transition-colors ${
            isSelected
              ? 'bg-[#2563EB] text-white font-semibold'
              : 'text-[#1E293B] hover:bg-[#F1F5F9]'
          }`}
        >
          {hasChildren ? (
            <button
              type="button"
              onClick={() => toggleExpand(node.runtimeId)}
              aria-label={isExpanded ? `Collapse ${node.label}` : `Expand ${node.label}`}
              className={`p-0.5 rounded shrink-0 cursor-pointer ${
                isSelected ? 'text-white/85 hover:text-white' : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {isExpanded ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3" />
              )}
            </button>
          ) : (
            <span className="w-4 shrink-0" aria-hidden="true" />
          )}

          <button
            type="button"
            onClick={(e) => {
              if (node.domElement.isConnected) {
                node.domElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                onSelectNode(node.domElement, e.shiftKey);
              }
            }}
            title={`${node.label} (<${node.tag}> · ${node.runtimeId})${
              node.isSharedGlobal ? ` · Shared across ${node.affectedPagesLabel}` : ''
            }`}
            className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer"
          >
            {icon}
            <span className="truncate">{node.label}</span>
            {node.isSharedGlobal && depth === 0 && (
              <span
                className={`ml-auto text-[9px] font-bold px-1.5 py-0.2 rounded shrink-0 ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-100 text-amber-800 border border-amber-200'
                }`}
              >
                Global
              </span>
            )}
          </button>
        </div>

        {hasChildren && isExpanded && (
          <div className="mt-0.5">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      aria-label="Component Navigator"
      style={{ width: `${width}px` }}
      className="relative h-full bg-white border-r border-[#E5E7EB] flex flex-col shrink-0 select-none"
    >
      {/* Navigator Header */}
      <div className="px-3 py-2.5 border-b border-[#E5E7EB] flex items-center justify-between gap-2 bg-[#F8FAFC]">
        <div className="flex items-center gap-1.5 min-w-0">
          <Layers className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
          <h2 className="text-xs font-extrabold text-[#101114] truncate">Component Navigator</h2>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setTreeRefreshNonce((n) => n + 1)}
            title="Refresh DOM component tree"
            aria-label="Refresh DOM component tree"
            className="p-1 rounded-md text-[#555B66] hover:text-[#101114] hover:bg-[#E2E8F0] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close Component Navigator"
            aria-label="Close Component Navigator"
            className="p-1 rounded-md text-[#555B66] hover:text-[#101114] hover:bg-[#E2E8F0] cursor-pointer"
          >
            <PanelLeftClose className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Searchable Filter */}
      <div className="p-2.5 border-b border-[#E5E7EB]">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search sections, components, IDs..."
            aria-label="Search components in page tree"
            className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#101114] placeholder:text-[#64748B] focus:outline-none focus:border-[#2563EB] focus:bg-white"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear component search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#101114] cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Tree Content */}
      <div className="flex-1 overflow-y-auto p-2 space-y-0.5 min-h-0">
        {visibleTree.length === 0 ? (
          <p className="text-[11px] text-[#64748B] px-2 py-4 text-center">
            {searchQuery
              ? 'No matching sections or components found.'
              : 'Waiting for website preview DOM to load...'}
          </p>
        ) : (
          visibleTree.map((node) => renderNode(node, 0))
        )}
      </div>

      {/* Shared / Global Components Legend */}
      <div className="px-3 py-2 border-t border-[#E5E7EB] bg-[#F8FAFC] text-[10px] text-[#555B66] space-y-1">
        <div className="flex items-center gap-1.5">
          <Globe className="w-3 h-3 text-amber-600 shrink-0" />
          <span className="truncate">
            <strong>Global Header &amp; Footer</strong> affect all {totalSitePagesCount} public routes.
          </span>
        </div>
        <p className="text-[#64748B]">Tip: Hold Shift + Click to multi-select elements.</p>
      </div>

      {/* Right-Edge Resizable Handle */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize Component Navigator width"
        onPointerDown={handleResizeStart}
        title="Drag to resize Component Navigator"
        className="absolute top-0 right-0 w-1.5 h-full cursor-col-resize hover:bg-[#2563EB]/30 transition-colors"
      />
    </aside>
  );
}
