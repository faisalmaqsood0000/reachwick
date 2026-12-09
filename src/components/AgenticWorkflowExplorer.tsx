import React, { useRef, useState } from 'react';
import {
  BarChart3,
  Bot,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Filter,
  Mail,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';

interface WorkflowStage {
  id: string;
  number: string;
  label: string;
  headline: string;
  description: string;
  example: string;
  icon: React.ComponentType<{ className?: string }>;
  visualTitle: string;
  visualNodes: Array<{
    label: string;
    meta: string;
    status: string;
  }>;
  governanceNote: string;
}

const WORKFLOW_STAGES: WorkflowStage[] = [
  {
    id: 'discover',
    number: '01',
    label: 'Discover',
    headline: 'Find relevant business opportunities.',
    description:
      'Identify relevant business opportunities through configured prospect research and approved data sources.',
    example:
      'A commercial service business identifies relevant local companies that may need its services.',
    icon: Search,
    visualTitle: 'Target & Source Configuration',
    visualNodes: [
      { label: 'Target Criteria', meta: 'UK region · sector · company profile', status: 'Configured' },
      { label: 'Approved Data Sources', meta: 'Verified directories & business inputs', status: 'Filtered' },
      { label: 'Structured Shortlist', meta: 'Reviewed before outreach begins', status: 'Queued' },
    ],
    governanceNote: 'Prospect criteria and data sources are agreed and approved in advance.',
  },
  {
    id: 'connect',
    number: '02',
    label: 'Connect',
    headline: 'Initiate relevant, brand-consistent outreach.',
    description:
      'Connect approved communication channels with relevant customer engagement and outreach workflows.',
    example:
      'An agency or B2B supplier sends structured introductory communications through agreed channels with clear opt-out controls.',
    icon: Send,
    visualTitle: 'Approved Channel Outreach',
    visualNodes: [
      { label: 'Context Personalisation', meta: 'Matched to service & sector relevance', status: 'Drafted' },
      { label: 'Approval & Rules Gate', meta: 'Tone, frequency & opt-out checks', status: 'Verified' },
      { label: 'Channel Dispatch', meta: 'Sent via configured business channel', status: 'Logged' },
    ],
    governanceNote: 'Outreach runs within agreed messaging rules and applicable UK PECR / GDPR obligations.',
  },
  {
    id: 'follow-up',
    number: '03',
    label: 'Follow Up',
    headline: 'Keep warm conversations moving.',
    description:
      'Configure follow-up sequences, reminders and appropriate customer re-engagement processes.',
    example:
      'A trades or wrap business follows up politely after sending a quotation or answering an initial service enquiry.',
    icon: RefreshCw,
    visualTitle: 'Rule-Based Follow-Up Sequence',
    visualNodes: [
      { label: 'Enquiry or Quote Sent', meta: 'Tracked inside connected CRM record', status: 'Tracked' },
      { label: 'Timed Check-In', meta: 'Triggered only when no reply received', status: 'Scheduled' },
      { label: 'Human Handoff', meta: 'Stops immediately once prospect replies', status: 'Protected' },
    ],
    governanceNote: 'Automated follow-ups pause automatically upon customer response or manual override.',
  },
  {
    id: 'assist',
    number: '04',
    label: 'Assist',
    headline: 'Guide visitors and coordinate bookings.',
    description:
      'Help website visitors find information, submit enquiries and request appointments through connected customer assistance.',
    example:
      'An evening website visitor receives accurate answers about services and requests a consultation slot for the next working day.',
    icon: MessageSquare,
    visualTitle: 'Visitor Assistance & Booking',
    visualNodes: [
      { label: 'AI Website Assistant', meta: 'Answers approved service & scope questions', status: 'Active' },
      { label: 'Enquiry Qualification', meta: 'Collects structured project requirements', status: 'Captured' },
      { label: 'Booking & Escalation', meta: 'Offers slots or routes complex cases to staff', status: 'Connected' },
    ],
    governanceNote: 'Assistant responses stay bounded to approved business information and escalation rules.',
  },
  {
    id: 'report',
    number: '05',
    label: 'Report',
    headline: 'Bring activity and insights together.',
    description:
      'Bring relevant customer interactions, enquiries, appointments and workflow activity into structured business summaries.',
    example:
      'A business owner receives a clear weekly digest summarising new enquiries, booked calls and open opportunities.',
    icon: BarChart3,
    visualTitle: 'Connected Operational Visibility',
    visualNodes: [
      { label: 'Enquiry & Lead Totals', meta: 'Grouped by source and service interest', status: 'Compiled' },
      { label: 'Booking & Pipeline Status', meta: 'Upcoming calls & open follow-ups', status: 'Updated' },
      { label: 'Owner Digest', meta: 'Delivered to agreed reporting view', status: 'Delivered' },
    ],
    governanceNote: 'Reporting format and cadence are configured around how your team reviews performance.',
  },
];

const STAGE_ICONS_SECONDARY: Record<string, React.ComponentType<{ className?: string }>> = {
  discover: Filter,
  connect: Mail,
  'follow-up': Database,
  assist: CalendarClock,
  report: Bot,
};

const FOCUS_DARK =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101114]';

export function AgenticWorkflowExplorer() {
  const [activeIdx, setActiveIdx] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const stage = WORKFLOW_STAGES[activeIdx];
  const StageIcon = stage.icon;
  const SecondaryIcon = STAGE_ICONS_SECONDARY[stage.id] ?? Bot;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (idx + 1) % WORKFLOW_STAGES.length;
      setActiveIdx(next);
      tabRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (idx - 1 + WORKFLOW_STAGES.length) % WORKFLOW_STAGES.length;
      setActiveIdx(prev);
      tabRefs.current[prev]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIdx(0);
      tabRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      const last = WORKFLOW_STAGES.length - 1;
      setActiveIdx(last);
      tabRefs.current[last]?.focus();
    }
  };

  return (
    <div className="space-y-6">
      {/* Connected 5-Stage Horizontal Selector */}
      <div
        role="tablist"
        aria-label="Five stages of an Agentic Website workflow"
        className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-2 rounded-2xl bg-[#161A24] border border-white/12"
      >
        {WORKFLOW_STAGES.map((item, idx) => {
          const Icon = item.icon;
          const isActive = idx === activeIdx;
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`workflow-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`workflow-panel-${item.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveIdx(idx)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={`flex items-center justify-between sm:justify-center gap-2 px-3.5 py-3 rounded-xl text-xs sm:text-sm font-bold transition-colors motion-reduce:transition-none cursor-pointer ${FOCUS_DARK} ${
                isActive
                  ? 'bg-[#FF1935] text-white shadow-sm'
                  : 'text-white/70 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </span>
              <span
                className={`font-mono text-[10px] ${
                  isActive ? 'text-white/90' : 'text-white/40'
                }`}
              >
                {item.number}
              </span>
            </button>
          );
        })}
      </div>

      {/* Stage Detail + Bespoke Technical Visual Panel */}
      <div
        id={`workflow-panel-${stage.id}`}
        role="tabpanel"
        aria-labelledby={`workflow-tab-${stage.id}`}
        className="rounded-2xl bg-[#151822] border border-white/12 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
      >
        {/* Left: Stage Explanation + Practical Example + Prev/Next */}
        <div className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#FF1935]/15 border border-[#FF1935]/35 text-[#FF1935] flex items-center justify-center">
              <StageIcon className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
              STAGE {stage.number} / 05
            </span>
          </div>

          <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
            {stage.headline}
          </h3>

          <p className="text-base text-white/75 leading-relaxed">{stage.description}</p>

          <div className="rounded-xl bg-[#0D1018] border border-white/10 p-4 space-y-1.5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF1935]">
              Practical example
            </p>
            <p className="text-sm text-white/85 leading-relaxed">{stage.example}</p>
          </div>

          {/* Previous / Next Controls */}
          <div className="flex items-center justify-between gap-4 pt-2">
            <button
              type="button"
              onClick={() =>
                setActiveIdx((prev) => (prev - 1 + WORKFLOW_STAGES.length) % WORKFLOW_STAGES.length)
              }
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-white/20 text-xs sm:text-sm font-bold text-white hover:bg-white hover:text-[#101114] transition-colors motion-reduce:transition-none cursor-pointer ${FOCUS_DARK}`}
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Previous</span>
            </button>

            <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
              {WORKFLOW_STAGES.map((dot, idx) => (
                <span
                  key={dot.id}
                  className={`h-1.5 rounded-full transition-all motion-reduce:transition-none ${
                    idx === activeIdx ? 'w-7 bg-[#FF1935]' : 'w-2 bg-white/20'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setActiveIdx((prev) => (prev + 1) % WORKFLOW_STAGES.length)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#101114] text-xs sm:text-sm font-bold hover:bg-[#FF1935] hover:text-white transition-colors motion-reduce:transition-none cursor-pointer ${FOCUS_DARK}`}
            >
              <span>Next stage</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Right: Stage-Specific Original Architecture Illustration */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl bg-[#0D1018] border border-white/10 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                <SecondaryIcon className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
                {stage.visualTitle}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/45">
                {stage.label} Module
              </span>
            </div>

            <div className="space-y-3">
              {stage.visualNodes.map((node, i) => (
                <div
                  key={node.label}
                  className="rounded-xl bg-[#141824] border border-white/10 p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-md bg-[#FF1935]/15 text-[#FF1935] font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white leading-snug">{node.label}</p>
                      <p className="text-xs text-white/60 mt-0.5">{node.meta}</p>
                    </div>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.05] border border-white/10 font-mono text-[10px] text-white/80">
                    <CheckCircle2 className="w-3 h-3 text-[#FF1935]" aria-hidden="true" />
                    {node.status}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-white/10 flex items-start gap-2.5 text-xs text-white/65">
              <ShieldCheck className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{stage.governanceNote}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Concise Workflow Clarification */}
      <p className="text-xs text-white/55 leading-relaxed">
        Interactive workflow concept. Actual functionality depends on the agreed integrations,
        available data sources and applicable compliance requirements.
      </p>
    </div>
  );
}
