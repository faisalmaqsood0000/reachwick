import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  CalendarClock,
  CheckCircle2,
  Database,
  Search,
  Workflow,
} from 'lucide-react';

interface ActivityEvent {
  id: string;
  title: string;
  source: string;
  status: string;
  detail: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SAMPLE_METRICS = [
  { label: 'New enquiries', value: '12' },
  { label: 'Follow-ups', value: '08' },
  { label: 'Bookings', value: '04' },
];

const SAMPLE_ACTIVITIES: ActivityEvent[] = [
  {
    id: 'prospect',
    title: 'Relevant prospect identified',
    source: 'Discovery workflow',
    status: 'Matched criteria',
    detail: 'Filtered against target UK region, industry profile and approved source rules.',
    icon: Search,
  },
  {
    id: 'enquiry',
    title: 'Customer enquiry received',
    source: 'Website assistant',
    status: 'Structured intake',
    detail: 'Visitor service requirement, contact preference and brief summary captured.',
    icon: Bot,
  },
  {
    id: 'booking',
    title: 'Appointment requested',
    source: 'Booking integration',
    status: 'Slot reserved',
    detail: 'Calendar availability checked and provisional discovery slot queued.',
    icon: CalendarClock,
  },
  {
    id: 'crm',
    title: 'Customer record updated',
    source: 'CRM workflow',
    status: 'Synced',
    detail: 'Contact profile, enquiry notes and next-step owner assigned automatically.',
    icon: Database,
  },
  {
    id: 'report',
    title: 'Activity summary prepared',
    source: 'Business reporting',
    status: 'Ready for review',
    detail: 'Consolidated overview of enquiries, follow-ups and bookings ready for owner review.',
    icon: BarChart3,
  },
];

const FOCUS_DARK =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:ring-offset-2 focus-visible:ring-offset-[#141720]';

export function AgenticHeroControlCentre() {
  const [selectedId, setSelectedId] = useState<string>(SAMPLE_ACTIVITIES[1].id);
  const activeEvent =
    SAMPLE_ACTIVITIES.find((item) => item.id === selectedId) ?? SAMPLE_ACTIVITIES[0];

  return (
    <div className="w-full space-y-3">
      <div className="rounded-2xl overflow-hidden bg-[#141720] border border-white/12 shadow-[0_24px_60px_rgba(0,0,0,0.48)]">
        {/* Control Centre Header */}
        <div className="px-5 py-3.5 border-b border-white/10 bg-[#181C27] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-[#FF1935]/15 border border-[#FF1935]/40 text-[#FF1935] flex items-center justify-center shrink-0">
              <Workflow className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-white tracking-tight truncate">
                Agentic Website
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/50">
                Simulated product interface
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.05] border border-white/10 font-mono text-[10px] text-white/75 shrink-0">
            <span
              className="w-1.5 h-1.5 rounded-full bg-[#FF1935] motion-safe:animate-pulse"
              aria-hidden="true"
            />
            Fictional sample
          </span>
        </div>

        {/* Connected Pipeline Strip */}
        <div className="px-4 py-2 border-b border-white/10 bg-[#0D1018] flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-white/60">
          <span>Visitor</span>
          <span className="text-[#FF1935]" aria-hidden="true">→</span>
          <span>AI Assist</span>
          <span className="text-[#FF1935]" aria-hidden="true">→</span>
          <span>CRM &amp; Booking</span>
          <span className="text-[#FF1935]" aria-hidden="true">→</span>
          <span>Workflow</span>
          <span className="text-[#FF1935]" aria-hidden="true">→</span>
          <span className="text-white/90">Reporting</span>
        </div>

        {/* Sample Counters */}
        <div className="grid grid-cols-3 divide-x divide-white/10 border-b border-white/10 bg-[#10131C]">
          {SAMPLE_METRICS.map((metric) => (
            <div key={metric.label} className="px-4 py-3.5 sm:px-5 sm:py-4">
              <p className="text-[11px] font-medium text-white/60 leading-tight">{metric.label}</p>
              <p className="mt-1 text-2xl sm:text-3xl font-extrabold font-mono text-white tracking-tight">
                {metric.value}
              </p>
            </div>
          ))}
        </div>

        {/* Interactive Business Activity Feed */}
        <div className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-white/85">
              <Activity className="w-3.5 h-3.5 text-[#FF1935]" aria-hidden="true" />
              Business Activity
            </p>
            <span className="font-mono text-[10px] text-white/45">Select an event to inspect</span>
          </div>

          <div className="space-y-1.5" role="list" aria-label="Illustrative connected business events">
            {SAMPLE_ACTIVITIES.map((event) => {
              const Icon = event.icon;
              const isSelected = event.id === selectedId;
              return (
                <button
                  key={event.id}
                  type="button"
                  onClick={() => setSelectedId(event.id)}
                  aria-pressed={isSelected}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 transition-colors motion-reduce:transition-none cursor-pointer ${FOCUS_DARK} ${
                    isSelected
                      ? 'bg-[#1B2030] border-[#FF1935]/70'
                      : 'bg-[#0E1119] border-white/8 hover:border-white/20'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#FF1935] text-white'
                          : 'bg-white/[0.05] text-[#FF1935]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs sm:text-[13px] font-bold text-white truncate">
                        {event.title}
                      </span>
                      <span className="block text-[11px] text-white/55 truncate">
                        {event.source}
                      </span>
                    </span>
                  </span>

                  <span
                    className={`shrink-0 inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded border ${
                      isSelected
                        ? 'bg-[#FF1935]/15 border-[#FF1935]/40 text-[#FF1935]'
                        : 'bg-white/[0.04] border-white/10 text-white/55'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    <span className="hidden sm:inline">{event.status}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Event Detail Strip */}
          <div className="rounded-xl bg-[#0B0D14] border border-white/10 px-4 py-3 flex items-start gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#FF1935] font-bold shrink-0 mt-0.5">
              Detail
            </span>
            <p className="text-xs text-white/75 leading-relaxed">{activeEvent.detail}</p>
          </div>
        </div>
      </div>

      {/* Explicit Honest Caption */}
      <p className="text-[11px] text-white/55 leading-relaxed px-1">
        Sample interface and fictional demonstration data, not actual client results.
      </p>
    </div>
  );
}
