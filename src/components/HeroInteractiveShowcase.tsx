import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Car,
  CheckCircle2,
  Code2,
  MoveHorizontal,
  ShieldCheck,
} from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { BRAND_ASSETS } from '../data/agencyData';
import { MediaImage } from './MediaImage';

type ShowcaseModeId = 'wrap' | 'ai' | 'software';

interface ShowcaseMode {
  id: ShowcaseModeId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  kicker: string;
  title: string;
  summary: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  image: string;
  isBeforeAfter?: boolean;
  isWorkflow?: boolean;
  highlights: string[];
}

const SHOWCASE_MODES: ShowcaseMode[] = [
  {
    id: 'wrap',
    label: 'Vehicle Wraps',
    shortLabel: 'Wraps',
    icon: Car,
    kicker: 'Featured Service',
    title: 'Commercial Vehicle Wrap & White-Label Fleet Design',
    summary:
      'Production-ready van livery concepts, multi-angle proofs, and white-label wrap artwork prepared cleanly for your chosen installer.',
    ctaLabel: 'Get a Wrap Quote',
    ctaHref: '/contact?service=Vehicle+Wrap+%26+Fleet+Design',
    secondaryLabel: 'Explore Wrap Service',
    secondaryHref: '/services/vehicle-wrap-fleet-design',
    image: BRAND_ASSETS.wrapAfter,
    isBeforeAfter: true,
    highlights: ['Initial proofs in 48 hours', 'From £450 / vehicle', 'Drag slider to compare'],
  },
  {
    id: 'ai',
    label: 'Agentic AI',
    shortLabel: 'AI',
    icon: Bot,
    kicker: 'Technology Service',
    title: 'Connected AI Agents & Business Automation',
    summary:
      'Enquiry triage, voice receptionists, CRM updates, and internal workflows built with permissions and human approval.',
    ctaLabel: 'Explore Agentic AI',
    ctaHref: '/services/agentic-ai-automation',
    secondaryLabel: 'See AI Solutions',
    secondaryHref: '/solutions',
    image: BRAND_ASSETS.webPlatform,
    isWorkflow: true,
    highlights: ['Permission boundaries', 'CRM & calendar sync', 'Human escalation'],
  },
  {
    id: 'software',
    label: 'Software & Web',
    shortLabel: 'Software',
    icon: Code2,
    kicker: 'Product Engineering',
    title: 'Custom Software, Mobile Apps & Business Websites',
    summary:
      'Practical digital platforms, portals, e-commerce systems, and SME websites designed around real operations.',
    ctaLabel: 'Explore Software & Apps',
    ctaHref: '/services/software-mobile-apps',
    secondaryLabel: 'Small Business Websites',
    secondaryHref: '/services/small-business-websites',
    image: BRAND_ASSETS.webPlatform,
    highlights: ['iOS, Android & Web', 'Client portals & APIs', 'Clean handover'],
  },
];

const AI_WORKFLOW_STEPS = [
  { step: '01', label: 'Customer Enquiry', detail: 'Call, website chat, or email received' },
  { step: '02', label: 'AI Agent Review', detail: 'Checks approved business info & rules' },
  { step: '03', label: 'Connected Action', detail: 'Logs CRM record or proposes booking slot' },
  { step: '04', label: 'Human Oversight', detail: 'Approval gate & escalation when needed' },
];

const INITIAL_SPLIT = 54;

export function HeroInteractiveShowcase() {
  const [activeId, setActiveId] = useState<ShowcaseModeId>('wrap');

  const compareRef = useRef<HTMLDivElement | null>(null);
  const beforeLayerRef = useRef<HTMLDivElement | null>(null);
  const dividerRef = useRef<HTMLDivElement | null>(null);

  const splitPctRef = useRef(INITIAL_SPLIT);
  const draggingRef = useRef(false);
  const cachedCompareRectRef = useRef<DOMRect | null>(null);

  const activeMode =
    SHOWCASE_MODES.find((m) => m.id === activeId) || SHOWCASE_MODES[0];

  const applySplitToDom = useCallback((pct: number, updateAria = false) => {
    const clamped = Math.max(8, Math.min(92, pct));
    splitPctRef.current = clamped;
    if (beforeLayerRef.current) {
      beforeLayerRef.current.style.clipPath = `inset(0 ${100 - clamped}% 0 0)`;
    }
    if (dividerRef.current) {
      dividerRef.current.style.left = `${clamped}%`;
    }
    if (updateAria && compareRef.current) {
      compareRef.current.setAttribute('aria-valuenow', String(Math.round(clamped)));
    }
  }, []);

  useEffect(() => {
    if (activeId === 'wrap') {
      applySplitToDom(splitPctRef.current, true);
    }
  }, [activeId, applySplitToDom]);

  useEffect(() => {
    const clearCachedRects = () => {
      cachedCompareRectRef.current = null;
    };
    window.addEventListener('resize', clearCachedRects, { passive: true });
    return () => window.removeEventListener('resize', clearCachedRects);
  }, []);

  const updateSplitFromClientX = useCallback(
    (clientX: number) => {
      const el = compareRef.current;
      if (!el) return;
      const rect = cachedCompareRectRef.current || el.getBoundingClientRect();
      cachedCompareRectRef.current = rect;
      const raw = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
      applySplitToDom(raw, true);
    },
    [applySplitToDom]
  );

  return (
    <div className="relative w-full select-none" style={{ contain: 'layout style' }}>
      {/* Clean Mode Switcher — Vehicle Wraps Featured First */}
      <div className="flex items-center justify-between gap-2 mb-3.5">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#161922] border border-white/10">
          {SHOWCASE_MODES.map((m) => {
            const Icon = m.icon;
            const isActive = m.id === activeId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveId(m.id)}
                className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#FF1935] text-white'
                    : 'text-white/70 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{m.label}</span>
                <span className="sm:hidden">{m.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <span className="hidden sm:inline text-xs text-white/55 font-medium">
          {activeMode.kicker}
        </span>
      </div>

      {/* Main Viewport Frame */}
      <div className="rounded-2xl overflow-hidden border border-white/15 bg-[#12151E]">
        <div className="relative aspect-[16/10] w-full bg-[#0B0D14] overflow-hidden">
          {activeMode.isBeforeAfter ? (
            <div
              ref={compareRef}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                draggingRef.current = true;
                cachedCompareRectRef.current = e.currentTarget.getBoundingClientRect();
                updateSplitFromClientX(e.clientX);
              }}
              onPointerMove={(e) => {
                if (!draggingRef.current) return;
                updateSplitFromClientX(e.clientX);
              }}
              onPointerUp={() => {
                draggingRef.current = false;
                cachedCompareRectRef.current = null;
              }}
              onPointerCancel={() => {
                draggingRef.current = false;
                cachedCompareRectRef.current = null;
              }}
              className="relative w-full h-full cursor-ew-resize touch-none"
              role="slider"
              aria-label="Drag to compare before and after commercial vehicle wrap design"
              aria-valuemin={8}
              aria-valuemax={92}
              aria-valuenow={INITIAL_SPLIT}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  applySplitToDom(splitPctRef.current - 6, true);
                } else if (e.key === 'ArrowRight') {
                  applySplitToDom(splitPctRef.current + 6, true);
                }
              }}
            >
              <MediaImage
                src={BRAND_ASSETS.wrapAfter}
                alt="Commercial vehicle wrap concept design"
                eager={true}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              />
              <div
                ref={beforeLayerRef}
                className="absolute inset-0 overflow-hidden pointer-events-none"
                style={{ clipPath: `inset(0 ${100 - INITIAL_SPLIT}% 0 0)` }}
              >
                <MediaImage
                  src={BRAND_ASSETS.wrapBefore}
                  alt="Plain commercial van before wrap concept"
                  eager={true}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#12151E] to-transparent" />
              <span className="pointer-events-none absolute top-3 left-3 z-20 px-2.5 py-1 rounded-md bg-black/75 text-[11px] font-medium text-white/90">
                Before
              </span>
              <span className="pointer-events-none absolute top-3 right-3 z-20 px-2.5 py-1 rounded-md bg-[#FF1935] text-[11px] font-semibold text-white">
                After ReachWick Wrap
              </span>
              <div
                ref={dividerRef}
                className="pointer-events-none absolute inset-y-0 z-20 w-[2px] bg-[#FF1935]"
                style={{ left: `${INITIAL_SPLIT}%` }}
              >
                <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#101114] border-2 border-[#FF1935] text-white flex items-center justify-center">
                  <MoveHorizontal className="w-4 h-4 text-white" />
                </div>
              </div>
            </div>
          ) : activeMode.isWorkflow ? (
            <div className="relative w-full h-full p-5 sm:p-6 flex flex-col justify-between bg-[#0E1118]">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3.5">
                <div>
                  <p className="text-xs font-semibold text-[#FF1935]">
                    Illustrative Agentic Workflow
                  </p>
                  <p className="text-sm font-bold text-white mt-0.5">
                    Enquiry Capture, CRM Routing &amp; Approval
                  </p>
                </div>
                <ShieldCheck className="w-5 h-5 text-white/60 shrink-0" />
              </div>

              <div className="grid grid-cols-2 gap-2.5 my-auto py-3">
                {AI_WORKFLOW_STEPS.map((item) => (
                  <div
                    key={item.step}
                    className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono font-semibold text-[#FF1935]">{item.step}</span>
                      <CheckCircle2 className="w-3.5 h-3.5 text-white/40" />
                    </div>
                    <p className="text-xs font-bold text-white">{item.label}</p>
                    <p className="text-[11px] text-white/60 leading-snug">{item.detail}</p>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] text-white/55 border-t border-white/10 pt-3">
                <span>Role-based permissions · Activity logs</span>
                <span className="inline-flex items-center gap-1 text-white/80 font-medium">
                  Human escalation built in
                  <ArrowRight className="w-3 h-3 text-[#FF1935]" />
                </span>
              </div>
            </div>
          ) : (
            <div className="relative w-full h-full">
              <MediaImage
                src={activeMode.image}
                alt={activeMode.title}
                eager={true}
                className="w-full h-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#12151E] via-[#12151E]/25 to-transparent" />
            </div>
          )}
        </div>

        {/* Clean Details & CTA Footer */}
        <div className="p-5 sm:p-6 bg-[#12151E] space-y-4">
          <div className="space-y-1.5">
            <h2 className="text-base sm:text-lg font-bold text-white leading-snug">
              {activeMode.title}
            </h2>
            <p className="text-xs sm:text-sm text-white/70 leading-relaxed">{activeMode.summary}</p>
          </div>

          <p className="text-xs text-white/55 font-medium">
            {activeMode.highlights.join(' · ')}
          </p>

          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <Link
              to={activeMode.ctaHref}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FF1935] text-white text-xs font-semibold hover:bg-white hover:text-[#101114] transition-colors"
            >
              {activeMode.ctaLabel}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to={activeMode.secondaryHref}
              className="text-xs font-semibold text-white/75 hover:text-[#FF1935] transition-colors"
            >
              {activeMode.secondaryLabel} →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
