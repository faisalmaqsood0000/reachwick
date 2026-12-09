import React, { useCallback, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  Building2,
  CalendarClock,
  Car,
  CheckCircle2,
  Globe,
  Inbox,
  Layers,
  Lock,
  Monitor,
  MoveHorizontal,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { BRAND_ASSETS } from '../data/agencyData';
import { MediaImage } from './MediaImage';

type HeroTabId = 'agentic-websites' | 'vehicle-wraps' | 'ai-automation' | 'white-label';

interface HeroTabMeta {
  id: HeroTabId;
  label: string;
  shortLabel: string;
  category?: string;
  icon: React.ComponentType<{ className?: string }>;
  heading: string;
  description: string;
  primaryCta: { label: string; to: string };
  secondaryCta: { label: string; to: string };
}

const HERO_TABS: HeroTabMeta[] = [
  {
    id: 'agentic-websites',
    label: 'Agentic Websites',
    shortLabel: 'Agentic Web',
    category: 'ReachWick Product',
    icon: Globe,
    heading: 'More than a website.',
    description:
      'An intelligent business website connecting customer interactions, AI assistance and configurable automation within one connected experience.',
    primaryCta: { label: 'Explore the Product', to: '/solutions/agentic-websites' },
    secondaryCta: { label: 'Book a Discovery Call', to: '/book-a-call' },
  },
  {
    id: 'vehicle-wraps',
    label: 'Vehicle Wraps',
    shortLabel: 'Vehicle Wraps',
    icon: Car,
    heading: 'Commercial Vehicle Wrap & Fleet Design',
    description:
      'Road-legible commercial van graphics, multi-angle visual proofs and production-ready artwork prepared for your chosen installer.',
    primaryCta: { label: 'Explore Wrap Design', to: '/services/vehicle-wrap-fleet-design' },
    secondaryCta: { label: 'Request a Wrap Brief', to: '/contact?service=wrap' },
  },
  {
    id: 'ai-automation',
    label: 'AI & Automation',
    shortLabel: 'AI & Auto',
    icon: Bot,
    heading: 'AI & Business Automation',
    description:
      'Connect incoming enquiries, intelligent triage, timely follow-ups and clear activity reporting into one dependable workflow.',
    primaryCta: { label: 'Explore AI & Automation', to: '/solutions' },
    secondaryCta: { label: 'Discuss Your Workflow', to: '/book-a-call' },
  },
  {
    id: 'white-label',
    label: 'White-Label Services',
    shortLabel: 'White-Label',
    icon: Layers,
    heading: 'Your brand in front. Our expertise behind the scenes.',
    description:
      'Confidential website development and commercial vehicle graphics delivered seamlessly for agencies, studios and wrap installers.',
    primaryCta: {
      label: 'Explore White-Label Services',
      to: '/services/white-label-website-creation',
    },
    secondaryCta: {
      label: 'White-Label Wrap Design',
      to: '/services/white-label-vehicle-wrap-design',
    },
  },
];

const AGENT_PROMPTS = [
  {
    id: 'booking',
    label: 'Book consultation',
    reply: 'I have opened available discovery slots. Select a time to confirm and sync directly with your calendar.',
    tool: 'Calendar Sync Ready',
  },
  {
    id: 'quote',
    label: 'Request project brief',
    reply: 'Share your scope and target timeline — your enquiry is structured and logged straight into the CRM.',
    tool: 'CRM Pipeline Synced',
  },
  {
    id: 'support',
    label: 'Service guidance',
    reply: 'I can guide visitors across services, answer common questions and escalate complex requests to your team.',
    tool: 'Team Escalation Active',
  },
];

const BOOKING_SLOTS = ['Tue 10:30', 'Wed 14:00', 'Thu 11:00'];

const AUTOMATION_STEPS = [
  {
    step: '01',
    title: 'Customer Enquiries',
    shortTitle: 'Enquiries',
    icon: Inbox,
    trigger: 'Website form, chat or call',
    action: 'Captures structured visitor details and service intent without manual re-entry.',
    output: 'Clean enquiry record',
  },
  {
    step: '02',
    title: 'AI Routing',
    shortTitle: 'AI Routing',
    icon: Bot,
    trigger: 'Intent & priority check',
    action: 'Classifies the request, answers common questions and routes to the right team workflow.',
    output: 'Qualified lead path',
  },
  {
    step: '03',
    title: 'Follow-Up',
    shortTitle: 'Follow-Up',
    icon: Send,
    trigger: 'Scheduled touchpoints',
    action: 'Sends brand-consistent confirmations, booking reminders and timely follow-up messages.',
    output: 'Active conversation',
  },
  {
    step: '04',
    title: 'Reporting',
    shortTitle: 'Reporting',
    icon: BarChart3,
    trigger: 'Unified owner summary',
    action: 'Brings enquiries, appointments and pipeline status together in one clear overview.',
    output: 'Clear visibility',
  },
];

const WHITE_LABEL_TRACKS = {
  agency: {
    label: 'For Agencies · Websites',
    partnerRole: 'Your Digital or Creative Agency',
    partnerDetail: 'Client strategy & relationship',
    studioDetail: 'Responsive web builds & QA behind the scenes',
    deliveryDetail: 'Clean repo & unbranded handover',
    previewImage: BRAND_ASSETS.brandIdentity,
    previewAlt: 'Original ReachWick brand and digital system presentation for agency partners',
    previewCaption: 'Client-Ready Creative & Web Handover',
    previewTag: 'Agency Partner Concept',
  },
  wrap: {
    label: 'For Wrap Shops · Fleet Graphics',
    partnerRole: 'Your Wrap Shop or Signmaker',
    partnerDetail: 'Quoting, printing & installation',
    studioDetail: 'Scaled vehicle proofs & print artwork',
    deliveryDetail: 'Multi-angle proofs & CMYK print files',
    previewImage: BRAND_ASSETS.wrapAfter,
    previewAlt: 'Original ReachWick commercial vehicle wrap concept for white-label wrap shop partners',
    previewCaption: 'Scaled Proofs & Print-Ready Artwork',
    previewTag: 'Wrap Partner Concept',
  },
};

const FOCUS_DARK =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:ring-offset-2 focus-visible:ring-offset-[#141720]';

function AgenticWebsitePreview() {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [promptIdx, setPromptIdx] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState(0);

  const activePrompt = AGENT_PROMPTS[promptIdx];

  return (
    <div className="w-full h-full bg-[#0C0E14] p-3.5 sm:p-4 flex flex-col justify-between gap-3">
      {/* Top Browser Chrome + Responsive Viewport Toggle */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF1935]" />
            <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
            <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
          </div>
          <div className="px-2.5 py-0.5 rounded bg-white/[0.05] border border-white/10 font-mono text-[10px] text-white/60 truncate">
            yourbusiness.co.uk
          </div>
        </div>

        <div
          role="group"
          aria-label="Preview viewport mode"
          className="inline-flex items-center rounded-lg bg-white/[0.05] border border-white/10 p-0.5 shrink-0"
        >
          <button
            type="button"
            onClick={() => setViewport('desktop')}
            aria-pressed={viewport === 'desktop'}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${FOCUS_DARK} ${
              viewport === 'desktop'
                ? 'bg-[#FF1935] text-white'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <Monitor className="w-3 h-3" aria-hidden="true" />
            <span className="hidden sm:inline">Desktop</span>
          </button>
          <button
            type="button"
            onClick={() => setViewport('mobile')}
            aria-pressed={viewport === 'mobile'}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${FOCUS_DARK} ${
              viewport === 'mobile'
                ? 'bg-[#FF1935] text-white'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <Smartphone className="w-3 h-3" aria-hidden="true" />
            <span className="hidden sm:inline">Mobile</span>
          </button>
        </div>
      </div>

      {/* Main Interactive Website Preview Area */}
      {viewport === 'desktop' ? (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 flex-1 min-h-0">
          {/* Website Surface + Interactive Booking Picker */}
          <div className="sm:col-span-6 rounded-xl bg-[#141824] border border-white/10 p-3 flex flex-col justify-between gap-2.5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#FF1935]">
                  Website Interface
                </span>
                <span className="text-[10px] text-white/45 font-mono">Responsive UI</span>
              </div>
              <p className="text-xs sm:text-[13px] font-bold text-white leading-snug">
                Built to answer, qualify and book — not just display pages.
              </p>
            </div>

            {/* Interactive Booking Slot Selector */}
            <div className="rounded-lg bg-[#0D1018] border border-white/10 p-2.5 space-y-2">
              <div className="flex items-center justify-between text-[10px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white/85">
                  <CalendarClock className="w-3.5 h-3.5 text-[#FF1935]" aria-hidden="true" />
                  Booking Interface
                </span>
                <span className="text-white/45 font-mono">UK Time</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {BOOKING_SLOTS.map((slot, idx) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedSlot(idx)}
                    aria-pressed={selectedSlot === idx}
                    className={`py-1.5 px-1 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer ${FOCUS_DARK} ${
                      selectedSlot === idx
                        ? 'bg-[#FF1935] border-[#FF1935] text-white'
                        : 'bg-white/[0.03] border-white/10 text-white/70 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            {/* Connected Business Tools Row */}
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-white/65">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.05] border border-white/10">
                <CheckCircle2 className="w-3 h-3 text-[#FF1935]" aria-hidden="true" />
                CRM Sync
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.05] border border-white/10">
                <CheckCircle2 className="w-3 h-3 text-[#FF1935]" aria-hidden="true" />
                Calendar
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.05] border border-white/10">
                <CheckCircle2 className="w-3 h-3 text-[#FF1935]" aria-hidden="true" />
                Alerts
              </span>
            </div>
          </div>

          {/* Illustrative AI Assistant Panel */}
          <div className="sm:col-span-6 rounded-xl bg-[#141824] border border-white/10 p-3 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-white">
                <Sparkles className="w-3.5 h-3.5 text-[#FF1935]" aria-hidden="true" />
                AI Website Assistant
              </span>
              <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-white/50">
                Illustrative
              </span>
            </div>

            <div className="space-y-2 flex-1 flex flex-col justify-center">
              <div className="flex flex-wrap gap-1.5">
                {AGENT_PROMPTS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPromptIdx(idx)}
                    aria-pressed={promptIdx === idx}
                    className={`px-2 py-1 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer ${FOCUS_DARK} ${
                      promptIdx === idx
                        ? 'bg-white text-[#101114] border-white'
                        : 'bg-[#0D1018] text-white/75 border-white/12 hover:border-white/30'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="rounded-lg bg-[#0D1018] border border-white/10 p-2.5 text-[11px] text-white/80 leading-relaxed">
                {activePrompt.reply}
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px] pt-1 border-t border-white/10">
              <span className="inline-flex items-center gap-1.5 text-white/75 font-medium">
                <RefreshCw className="w-3 h-3 text-[#FF1935]" aria-hidden="true" />
                {activePrompt.tool}
              </span>
              <span className="font-mono text-white/45">Simulated demo · {BOOKING_SLOTS[selectedSlot]}</span>
            </div>
          </div>
        </div>
      ) : (
        /* Mobile Responsive Phone Preview */
        <div className="flex-1 min-h-0 flex items-center justify-center gap-5">
          <div className="w-[215px] h-full max-h-[250px] rounded-[22px] bg-[#141824] border-2 border-white/15 p-3 flex flex-col justify-between shadow-xl">
            <div className="w-12 h-1 rounded-full bg-white/20 mx-auto" aria-hidden="true" />
            <div className="space-y-1.5">
              <span className="text-[9px] font-mono uppercase tracking-[0.12em] text-[#FF1935]">
                Mobile Experience
              </span>
              <p className="text-[11px] font-bold text-white leading-snug">
                Instant AI guidance & booking on mobile.
              </p>
            </div>
            <div className="rounded-lg bg-[#0D1018] border border-white/10 p-2 text-[10px] text-white/80 leading-snug">
              {activePrompt.reply}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {BOOKING_SLOTS.map((slot, idx) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setSelectedSlot(idx)}
                  aria-pressed={selectedSlot === idx}
                  className={`py-1 rounded text-[9px] font-semibold border cursor-pointer ${FOCUS_DARK} ${
                    selectedSlot === idx
                      ? 'bg-[#FF1935] border-[#FF1935] text-white'
                      : 'bg-white/[0.04] border-white/10 text-white/70'
                  }`}
                >
                  {slot.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="hidden sm:flex flex-col gap-2 max-w-[210px]">
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#FF1935]">
              Connected Stack
            </p>
            {[
              { label: 'AI Enquiry Triage', icon: Bot },
              { label: 'Direct Booking Slot', icon: CalendarClock },
              { label: 'CRM & Owner Alerts', icon: RefreshCw },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#141824] border border-white/10 text-xs text-white/85"
                >
                  <Icon className="w-3.5 h-3.5 text-[#FF1935] shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function HeroWrapBeforeAfterSlider() {
  const [position, setPosition] = useState(50);
  const [dragging, setDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(5, Math.min(95, pct)));
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  };

  const onPointerUp = () => {
    setDragging(false);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      role="slider"
      tabIndex={0}
      aria-label="Before and after commercial vehicle wrap comparison slider"
      aria-valuemin={5}
      aria-valuemax={95}
      aria-valuenow={Math.round(position)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setPosition((p) => Math.max(5, p - 4));
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          setPosition((p) => Math.min(95, p + 4));
        } else if (e.key === 'Home') {
          e.preventDefault();
          setPosition(5);
        } else if (e.key === 'End') {
          e.preventDefault();
          setPosition(95);
        }
      }}
      className={`relative w-full h-[335px] sm:h-full bg-[#0B0D12] select-none touch-none cursor-ew-resize overflow-hidden ${FOCUS_DARK}`}
    >
      {/* After Image (Full Background) */}
      <MediaImage
        src={BRAND_ASSETS.wrapAfter}
        alt="ReachWick commercial vehicle wrap concept after branding"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />

      {/* Before Image Clipped */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        <MediaImage
          src={BRAND_ASSETS.wrapBefore}
          alt="Plain unbranded commercial van before vehicle wrap design"
          className="w-full h-full object-cover"
        />
      </div>

      {/* Divider Line & Handle */}
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-[#FF1935] shadow-[0_0_14px_rgba(0,0,0,0.65)] pointer-events-none"
        style={{ left: `${position}%` }}
      >
        <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#101114] text-white border-2 border-[#FF1935] shadow-xl flex items-center justify-center">
          <MoveHorizontal className="w-4 h-4" aria-hidden="true" />
        </div>
      </div>

      {/* Labels */}
      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#0B0D12]/85 border border-white/15 text-white text-[11px] font-semibold pointer-events-none">
        Before
      </span>
      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-[#FF1935] text-white text-[11px] font-bold shadow-md pointer-events-none">
        After — ReachWick Concept
      </span>

      {/* Interactive Hint */}
      <span className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-md bg-[#0B0D12]/85 border border-white/15 text-[10px] font-medium text-white/90 pointer-events-none whitespace-nowrap">
        Drag slider or use arrow keys ({Math.round(position)}%)
      </span>
    </div>
  );
}

function AutomationWorkflowPreview() {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = AUTOMATION_STEPS[activeIdx];
  const CurrentIcon = current.icon;

  return (
    <div className="w-full h-full bg-[#0C0E14] p-4 sm:p-5 flex flex-col justify-between gap-3.5">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
          <Workflow className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
          Connected Automation Pipeline
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/50">
          Select a stage
        </span>
      </div>

      {/* 4 Interactive Workflow Nodes */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {AUTOMATION_STEPS.map((node, idx) => {
          const Icon = node.icon;
          const isSelected = idx === activeIdx;
          const isCompleted = idx < activeIdx;
          return (
            <button
              key={node.step}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-pressed={isSelected}
              className={`relative rounded-xl p-2.5 text-left border transition-all motion-reduce:transition-none cursor-pointer ${FOCUS_DARK} ${
                isSelected
                  ? 'bg-[#191E2D] border-[#FF1935] shadow-[0_0_0_1px_rgba(255,25,53,0.35)]'
                  : 'bg-[#131722] border-white/10 hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                    isSelected
                      ? 'bg-[#FF1935] text-white'
                      : isCompleted
                        ? 'bg-[#FF1935]/15 text-[#FF1935]'
                        : 'bg-white/[0.06] text-white/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span className="font-mono text-[10px] text-white/45">{node.step}</span>
              </div>
              <p className="text-xs font-bold text-white leading-tight">{node.shortTitle}</p>
            </button>
          );
        })}
      </div>

      {/* Flow Progress Rail */}
      <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
        <div
          className="h-full bg-[#FF1935] transition-all duration-300 motion-reduce:transition-none"
          style={{ width: `${((activeIdx + 1) / AUTOMATION_STEPS.length) * 100}%` }}
        />
      </div>

      {/* Active Stage Inspector */}
      <div className="rounded-xl bg-[#141824] border border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CurrentIcon className="w-4 h-4 text-[#FF1935] shrink-0" aria-hidden="true" />
            <p className="text-xs sm:text-sm font-bold text-white">
              {current.step} · {current.title}
            </p>
          </div>
          <p className="text-xs text-white/75 leading-relaxed">{current.action}</p>
        </div>
        <div className="shrink-0 flex sm:flex-col items-start sm:items-end justify-between gap-1 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
          <span className="font-mono text-[10px] text-white/45">{current.trigger}</span>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF1935]">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            {current.output}
          </span>
        </div>
      </div>
    </div>
  );
}

function WhiteLabelWorkflowPreview() {
  const [track, setTrack] = useState<'agency' | 'wrap'>('agency');
  const active = WHITE_LABEL_TRACKS[track];

  return (
    <div className="w-full h-full bg-[#0C0E14] p-3.5 sm:p-4 flex flex-col justify-between gap-3">
      {/* Partner Track Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
          <ShieldCheck className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
          Confidential White-Label Delivery
        </span>

        <div
          role="group"
          aria-label="White-label partnership track"
          className="inline-flex items-center rounded-lg bg-white/[0.05] border border-white/10 p-0.5"
        >
          <button
            type="button"
            onClick={() => setTrack('agency')}
            aria-pressed={track === 'agency'}
            className={`px-2.5 py-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${FOCUS_DARK} ${
              track === 'agency'
                ? 'bg-[#FF1935] text-white'
                : 'text-white/65 hover:text-white'
            }`}
          >
            Agencies
          </button>
          <button
            type="button"
            onClick={() => setTrack('wrap')}
            aria-pressed={track === 'wrap'}
            className={`px-2.5 py-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${FOCUS_DARK} ${
              track === 'wrap' ? 'bg-[#FF1935] text-white' : 'text-white/65 hover:text-white'
            }`}
          >
            Wrap Shops
          </button>
        </div>
      </div>

      {/* Main Split: Left 3-Step Flow + Right Full-Bleed Visual Preview */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 flex-1 min-h-0 items-stretch">
        {/* Left: Compact 3-Step Confidential Partnership Flow */}
        <div className="sm:col-span-6 flex flex-col justify-between gap-2">
          <div className="rounded-xl bg-[#141824] border border-white/10 px-3 py-2.5 flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-white/[0.06] text-white flex items-center justify-center shrink-0">
              <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-white leading-tight truncate">
                01 · {active.partnerRole}
              </p>
              <p className="text-[10px] text-white/60 leading-snug truncate">
                {active.partnerDetail}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#191E2D] border border-[#FF1935]/65 px-3 py-2.5 flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#FF1935] text-white flex items-center justify-center shrink-0">
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-white leading-tight flex items-center gap-1.5">
                <span className="truncate">02 · ReachWick Behind Scenes</span>
              </p>
              <p className="text-[10px] text-white/75 leading-snug truncate">
                {active.studioDetail}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#141824] border border-white/10 px-3 py-2.5 flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-white/[0.06] text-[#FF1935] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-white leading-tight truncate">
                03 · Delivered Under Your Brand
              </p>
              <p className="text-[10px] text-white/60 leading-snug truncate">
                {active.deliveryDetail}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Tailored Visual Deliverable Preview Filling Available Space */}
        <figure className="sm:col-span-6 rounded-xl overflow-hidden bg-[#141824] border border-white/12 flex flex-col min-h-[175px] sm:min-h-0">
          <div className="relative flex-1 min-h-[135px] bg-[#0B0D12] overflow-hidden">
            <MediaImage
              src={active.previewImage}
              alt={active.previewAlt}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#0B0D12]/85 border border-white/15 font-mono text-[9px] uppercase tracking-[0.1em] text-white/90">
              {active.previewTag}
            </span>
            <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FF1935] text-[9px] font-bold uppercase tracking-[0.08em] text-white shadow-sm">
              <Lock className="w-2.5 h-2.5" aria-hidden="true" />
              Your Brand
            </span>
          </div>
          <figcaption className="px-3 py-2 border-t border-white/10 bg-[#141824] flex items-center justify-between gap-2 text-[10px] text-white/75">
            <span className="font-semibold text-white/90 truncate">{active.previewCaption}</span>
            <span className="font-mono text-[9px] text-white/45 shrink-0">NDA-Ready</span>
          </figcaption>
        </figure>
      </div>

      {/* Bottom Trust Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-white/60 pt-1.5 border-t border-white/10">
        <span className="inline-flex items-center gap-1.5">
          <Lock className="w-3 h-3 text-[#FF1935]" aria-hidden="true" />
          Strict confidentiality &amp; direct client ownership
        </span>
        <span className="font-mono text-[10px] text-white/45">{active.label}</span>
      </div>
    </div>
  );
}

export function HeroServiceShowcase() {
  const [activeTabId, setActiveTabId] = useState<HeroTabId>('agentic-websites');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeIndex = HERO_TABS.findIndex((t) => t.id === activeTabId);
  const activeTab = HERO_TABS[activeIndex] ?? HERO_TABS[0];

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (idx + 1) % HERO_TABS.length;
      setActiveTabId(HERO_TABS[next].id);
      tabRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (idx - 1 + HERO_TABS.length) % HERO_TABS.length;
      setActiveTabId(HERO_TABS[prev].id);
      tabRefs.current[prev]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveTabId(HERO_TABS[0].id);
      tabRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      const last = HERO_TABS.length - 1;
      setActiveTabId(HERO_TABS[last].id);
      tabRefs.current[last]?.focus();
    }
  };

  return (
    <div className="w-full space-y-3.5">
      {/* Equally Weighted 4-Tab Bar (No Featured / Flagship Badges, No Autoplay) */}
      <div
        role="tablist"
        aria-label="Explore ReachWick core service demonstrations"
        className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-[#161A24] border border-white/12"
      >
        {HERO_TABS.map((tab, idx) => {
          const Icon = tab.icon;
          const isActive = tab.id === activeTabId;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`hero-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`hero-panel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveTabId(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${FOCUS_DARK} ${
                isActive
                  ? 'bg-[#FF1935] text-white shadow-sm'
                  : 'text-white/70 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate hidden xl:inline">{tab.label}</span>
              <span className="truncate xl:hidden">{tab.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Consistent-Height Interactive Showcase Card */}
      <div
        id={`hero-panel-${activeTab.id}`}
        role="tabpanel"
        aria-labelledby={`hero-tab-${activeTab.id}`}
        className="rounded-2xl overflow-hidden bg-[#141720] border border-white/12 shadow-[0_24px_60px_rgba(0,0,0,0.45)] flex flex-col"
      >
        {/* Fixed-Height Interactive Visual Stage (Zero Layout Shift Across Tabs) */}
        <div
          key={activeTab.id}
          className="relative w-full min-h-[335px] sm:h-[340px] lg:h-[355px] border-b border-white/10 overflow-hidden transition-opacity duration-200 motion-reduce:transition-none"
        >
          {activeTabId === 'agentic-websites' && <AgenticWebsitePreview />}
          {activeTabId === 'vehicle-wraps' && <HeroWrapBeforeAfterSlider />}
          {activeTabId === 'ai-automation' && <AutomationWorkflowPreview />}
          {activeTabId === 'white-label' && <WhiteLabelWorkflowPreview />}
        </div>

        {/* Fixed-Footprint Service Summary + Service-Specific CTAs */}
        <div className="p-5 sm:p-6 min-h-[172px] flex flex-col justify-between gap-4 bg-[#141720]">
          <div className="space-y-1.5">
            {activeTab.category && (
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
                {activeTab.category}
              </p>
            )}
            <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight leading-snug">
              {activeTab.heading}
            </h2>
            <p className="text-sm text-white/70 leading-relaxed">{activeTab.description}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Link
              to={activeTab.primaryCta.to}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FF1935] text-white text-xs sm:text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors motion-reduce:transition-none ${FOCUS_DARK}`}
            >
              <span>{activeTab.primaryCta.label}</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>

            <Link
              to={activeTab.secondaryCta.to}
              className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-white/80 hover:text-[#FF1935] transition-colors motion-reduce:transition-none ${FOCUS_DARK}`}
            >
              <span>{activeTab.secondaryCta.label}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
