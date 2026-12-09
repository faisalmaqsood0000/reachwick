import React, { useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Database,
  Globe,
  Inbox,
  LayoutDashboard,
  MessageSquare,
  Monitor,
  Plug,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  User,
  Users,
  Workflow,
} from 'lucide-react';

type DemoTabId = 'website' | 'assistant' | 'workflows' | 'dashboard';
type JourneyType = 'none' | 'quotation' | 'booking' | 'service';
type DashboardSectionId =
  | 'overview'
  | 'leads'
  | 'conversations'
  | 'workflows'
  | 'appointments'
  | 'reporting'
  | 'approvals'
  | 'integrations'
  | 'subscription';

interface ChatMessage {
  sender: 'assistant' | 'visitor';
  text: string;
}

interface SimulationChoice {
  label: string;
  nextStep: number;
  journey?: JourneyType;
  detailValue?: string;
}

const DEMO_TABS: Array<{
  id: DemoTabId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'website', label: 'Website Experience', shortLabel: 'Website', icon: Globe },
  { id: 'assistant', label: 'AI Customer Assistant', shortLabel: 'AI Assistant', icon: Bot },
  { id: 'workflows', label: 'Connected Workflows', shortLabel: 'Workflows', icon: Workflow },
  { id: 'dashboard', label: 'Business Dashboard', shortLabel: 'Dashboard', icon: LayoutDashboard },
];

const SAMPLE_BOOKING_SLOTS = ['Tue · 10:30 AM', 'Wed · 2:00 PM', 'Thu · 11:00 AM'];

const DASHBOARD_SECTIONS: Array<{
  id: DashboardSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  summary: string;
  items: Array<{ title: string; meta: string; badge: string }>;
}> = [
  {
    id: 'overview',
    label: 'Business overview',
    icon: LayoutDashboard,
    summary: 'Consolidated snapshot of website interactions, follow-ups and pending owner reviews.',
    items: [
      { title: 'Sample new enquiries', meta: '12 illustrative website interactions this week', badge: 'Sample' },
      { title: 'Configured follow-ups', meta: '08 rule-based check-ins scheduled', badge: 'Sample' },
      { title: 'Appointment requests', meta: '04 provisional slots queued for confirmation', badge: 'Sample' },
    ],
  },
  {
    id: 'leads',
    label: 'Leads and customers',
    icon: Users,
    summary: 'Structured contact records organised by service intent and enquiry stage.',
    items: [
      { title: 'Sample Commercial Enquiry #104', meta: 'Service quotation brief · UK South East', badge: 'New' },
      { title: 'Sample Fleet Design Brief #103', meta: 'Multi-van branding enquiry · CRM synced', badge: 'Qualified' },
      { title: 'Sample Existing Website Review #102', meta: 'Compatibility assessment requested', badge: 'Discovery' },
    ],
  },
  {
    id: 'conversations',
    label: 'Customer conversations',
    icon: MessageSquare,
    summary: 'Transcripts of AI-assisted visitor interactions with clear escalation flags.',
    items: [
      { title: 'Website chat — Service quotation', meta: 'Structured brief captured & logged', badge: 'Completed' },
      { title: 'Website chat — Appointment booking', meta: 'Provisional consultation slot proposed', badge: 'Booked' },
      { title: 'Complex technical query', meta: 'Escalated cleanly to human team member', badge: 'Human review' },
    ],
  },
  {
    id: 'workflows',
    label: 'Workflow activity',
    icon: Activity,
    summary: 'Audit trail of automated intake, routing and follow-up actions.',
    items: [
      { title: 'Enquiry intake → CRM sync', meta: 'Structured fields written to connected CRM', badge: 'Logged' },
      { title: 'Quotation follow-up check', meta: 'Paused automatically on visitor reply', badge: 'Protected' },
      { title: 'Owner notification digest', meta: 'Prepared for daily summary window', badge: 'Queued' },
    ],
  },
  {
    id: 'appointments',
    label: 'Appointments',
    icon: CalendarClock,
    summary: 'Connected booking requests aligned with agreed business availability.',
    items: [
      { title: 'Discovery Call — Sample Prospect A', meta: 'Tue · 10:30 AM (UK) · Calendar synced', badge: 'Provisional' },
      { title: 'Website Upgrade Review — Sample B', meta: 'Thu · 11:00 AM (UK) · Reminder scheduled', badge: 'Confirmed' },
    ],
  },
  {
    id: 'reporting',
    label: 'Reporting',
    icon: BarChart3,
    summary: 'Structured summaries bringing website activity and workflow outcomes together.',
    items: [
      { title: 'Weekly Activity Digest', meta: 'Enquiries by source, response speed & bookings', badge: 'Automated' },
      { title: 'Pipeline Stage Breakdown', meta: 'Open briefs vs scheduled consultations', badge: 'Sample view' },
    ],
  },
  {
    id: 'approvals',
    label: 'Approval controls',
    icon: ShieldCheck,
    summary: 'Human-in-the-loop checkpoints governing outreach, quotes and escalations.',
    items: [
      { title: 'Outbound prospect batch review', meta: 'Requires human sign-off before sending', badge: 'Approval on' },
      { title: 'Custom pricing enquiries', meta: 'Always routed to team — AI never quotes', badge: 'Enforced' },
    ],
  },
  {
    id: 'integrations',
    label: 'Integrations',
    icon: Plug,
    summary: 'Connected system categories configured around your approved business stack.',
    items: [
      { title: 'CRM & Calendar Layer', meta: 'Configured during product onboarding', badge: 'Configurable' },
      { title: 'Approved Email & Reporting Hooks', meta: 'Scoped permissions & documented data flow', badge: 'Configurable' },
    ],
  },
  {
    id: 'subscription',
    label: 'Subscription and usage',
    icon: CreditCard,
    summary: 'Transparent visibility of your managed configuration and ongoing operating usage.',
    items: [
      { title: 'Managed Product Configuration', meta: 'Active modules & support tier overview', badge: 'Managed' },
      { title: 'AI & Messaging Usage Monitor', meta: 'Agreed allowances & usage visibility', badge: 'Transparent' },
    ],
  },
];

const FOCUS_DARK =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:ring-offset-2 focus-visible:ring-offset-[#141720]';

export function AgenticLiveSimulation() {
  const [activeTab, setActiveTab] = useState<DemoTabId>('website');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const [selectedWorkflowNode, setSelectedWorkflowNode] = useState<number>(0);
  const [dashboardSection, setDashboardSection] = useState<DashboardSectionId>('overview');

  // Shared interactive assistant simulation state
  const [journey, setJourney] = useState<JourneyType>('none');
  const [step, setStep] = useState<number>(0);
  const [selectedDetail, setSelectedDetail] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: 'assistant',
      text: 'Hello! Welcome to this simulated Agentic Website experience. How can I help you today?',
    },
  ]);

  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleReset = () => {
    setJourney('none');
    setStep(0);
    setSelectedDetail('');
    setSelectedSlot(0);
    setSelectedWorkflowNode(0);
    setDashboardSection('overview');
    setMessages([
      {
        sender: 'assistant',
        text: 'Hello! Welcome to this simulated Agentic Website experience. How can I help you today?',
      },
    ]);
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (idx + 1) % DEMO_TABS.length;
      setActiveTab(DEMO_TABS[next].id);
      tabRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (idx - 1 + DEMO_TABS.length) % DEMO_TABS.length;
      setActiveTab(DEMO_TABS[prev].id);
      tabRefs.current[prev]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveTab(DEMO_TABS[0].id);
      tabRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      const last = DEMO_TABS.length - 1;
      setActiveTab(DEMO_TABS[last].id);
      tabRefs.current[last]?.focus();
    }
  };

  const handleSelectChoice = (choice: SimulationChoice) => {
    const nextJourney = choice.journey ?? journey;
    const nextDetail = choice.detailValue ?? selectedDetail;

    let assistantReply = '';
    if (choice.nextStep === 1) {
      if (nextJourney === 'quotation') {
        assistantReply =
          'Happy to help structure a quotation brief. Which example scope best matches what you would like to simulate?';
      } else if (nextJourney === 'booking') {
        assistantReply =
          'I can show how connected appointment requests work. Select an illustrative time slot below.';
      } else {
        assistantReply =
          'Sure — I can explain services using approved business information. Which example topic would you like to explore?';
      }
    } else if (choice.nextStep === 2) {
      if (nextJourney === 'quotation') {
        assistantReply = `Simulation updated — I have structured a fictional brief for "${nextDetail}", logged a sample CRM record and prepared an owner notification. Switch to Connected Workflows or Business Dashboard to see how it flows.`;
      } else if (nextJourney === 'booking') {
        assistantReply = `Simulation updated — "${nextDetail}" is provisionally held in the example booking flow, synced to the sample CRM and queued for owner confirmation.`;
      } else {
        assistantReply = `Simulation updated — I answered using approved service guidance for "${nextDetail}" and offered a discovery follow-up option without collecting sensitive data.`;
      }
      setSelectedWorkflowNode(4);
    }

    setJourney(nextJourney);
    setStep(choice.nextStep);
    setSelectedDetail(nextDetail);
    setMessages((prev) => [
      ...prev,
      { sender: 'visitor', text: choice.label },
      { sender: 'assistant', text: assistantReply },
    ]);
  };

  const triggerWebsiteAction = (type: 'quotation' | 'booking') => {
    setActiveTab('assistant');
    if (step === 0) {
      handleSelectChoice(
        type === 'quotation'
          ? { label: 'Request a service quotation', nextStep: 1, journey: 'quotation' }
          : { label: 'Book an appointment', nextStep: 1, journey: 'booking' }
      );
    }
  };

  const getChoices = (): SimulationChoice[] => {
    if (step === 0) {
      return [
        { label: 'Request a service quotation', nextStep: 1, journey: 'quotation' },
        { label: 'Book an appointment', nextStep: 1, journey: 'booking' },
        { label: 'Ask about a business service', nextStep: 1, journey: 'service' },
      ];
    }
    if (step === 1) {
      if (journey === 'quotation') {
        return [
          {
            label: 'New Agentic Website configuration',
            nextStep: 2,
            detailValue: 'New Agentic Website configuration',
          },
          {
            label: 'Commercial Fleet Branding project',
            nextStep: 2,
            detailValue: 'Commercial Fleet Branding project',
          },
        ];
      }
      if (journey === 'booking') {
        return SAMPLE_BOOKING_SLOTS.slice(0, 2).map((slot) => ({
          label: `${slot} (UK)`,
          nextStep: 2,
          detailValue: `${slot} (UK)`,
        }));
      }
      return [
        {
          label: 'Upgrading an existing business website',
          nextStep: 2,
          detailValue: 'Upgrading an existing business website',
        },
        {
          label: 'How human approval controls work',
          nextStep: 2,
          detailValue: 'How human approval controls work',
        },
      ];
    }
    return [];
  };

  const workflowStages = [
    {
      number: '01',
      title: 'Customer enquiry',
      icon: Inbox,
      status: step >= 1 ? 'Simulated input received' : 'Waiting for interaction',
      detail:
        step >= 1
          ? `Visitor selected: ${
              journey === 'booking'
                ? 'Appointment request'
                : journey === 'service'
                  ? 'Service question'
                  : 'Service quotation'
            }.`
          : 'A visitor submits a structured request or initiates chat on your website.',
    },
    {
      number: '02',
      title: 'AI assistance',
      icon: Bot,
      status: step >= 1 ? 'Guided qualification active' : 'Standing by',
      detail:
        'Answers routine questions from approved business guidelines and gathers structured context without requiring sensitive data.',
    },
    {
      number: '03',
      title: 'CRM activity',
      icon: Database,
      status: step >= 2 ? 'Sample record synced' : step === 1 ? 'Drafting record' : 'Idle',
      detail: selectedDetail
        ? `Sample CRM entry tagged with "${selectedDetail}" and assigned to the right pipeline stage.`
        : 'Organises the enquiry inside your connected CRM or lead database automatically.',
    },
    {
      number: '04',
      title: 'Booking or follow-up',
      icon: CalendarClock,
      status: step >= 2 ? 'Next action queued' : 'Ready',
      detail:
        journey === 'booking' && selectedDetail
          ? `Illustrative slot "${selectedDetail}" queued for calendar confirmation and reminder rules.`
          : 'Connects to agreed booking calendars or schedules polite, rule-based follow-ups.',
    },
    {
      number: '05',
      title: 'Business notification',
      icon: Bell,
      status: step >= 2 ? 'Owner summary prepared' : 'Waiting',
      detail:
        'Delivers a concise, structured notification to your team so human review and action happen promptly.',
    },
  ];

  const activeWorkflowStage = workflowStages[selectedWorkflowNode] ?? workflowStages[0];
  const activeDashboard =
    DASHBOARD_SECTIONS.find((s) => s.id === dashboardSection) ?? DASHBOARD_SECTIONS[0];
  const ActiveDashIcon = activeDashboard.icon;

  return (
    <div className="space-y-4">
      {/* Top Bar: 4 Interactive Demo Tabs + Reset Control */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Interactive Agentic Websites product demonstration views"
          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-[#141720] border border-white/12 flex-1"
        >
          {DEMO_TABS.map((tab, idx) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`demo-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`demo-panel-${tab.id}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${FOCUS_DARK} ${
                  isSelected
                    ? 'bg-[#FF1935] text-white shadow-sm'
                    : 'text-white/70 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden md:inline truncate">{tab.label}</span>
                <span className="md:hidden truncate">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleReset}
          className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#141720] border border-white/15 text-xs font-bold text-white/85 hover:bg-white hover:text-[#101114] transition-colors motion-reduce:transition-none cursor-pointer shrink-0 ${FOCUS_DARK}`}
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset Simulation</span>
        </button>
      </div>

      {/* Consistent-Height Interactive Stage */}
      <div
        id={`demo-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`demo-tab-${activeTab}`}
        className="rounded-2xl overflow-hidden bg-[#101114] border border-white/12 shadow-2xl min-h-[460px] flex flex-col"
      >
        {/* TAB 1: WEBSITE EXPERIENCE */}
        {activeTab === 'website' && (
          <div className="flex-1 flex flex-col justify-between p-5 sm:p-6 gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FF1935]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
                  <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
                </div>
                <span className="px-2.5 py-1 rounded bg-white/[0.05] border border-white/10 font-mono text-[11px] text-white/65">
                  example-uk-business.co.uk
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/50 hidden sm:inline">
                  Simulated Website Preview
                </span>
                <div
                  role="group"
                  aria-label="Website preview viewport"
                  className="inline-flex items-center p-0.5 rounded-lg bg-white/[0.05] border border-white/10"
                >
                  <button
                    type="button"
                    onClick={() => setViewport('desktop')}
                    aria-pressed={viewport === 'desktop'}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${FOCUS_DARK} ${
                      viewport === 'desktop' ? 'bg-[#FF1935] text-white' : 'text-white/65 hover:text-white'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewport('mobile')}
                    aria-pressed={viewport === 'mobile'}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${FOCUS_DARK} ${
                      viewport === 'mobile' ? 'bg-[#FF1935] text-white' : 'text-white/65 hover:text-white'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Mobile</span>
                  </button>
                </div>
              </div>
            </div>

            {viewport === 'desktop' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 items-stretch">
                <div className="lg:col-span-7 rounded-xl bg-[#151924] border border-white/10 p-5 sm:p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#FF1935] font-bold">
                      Customer-Facing Website
                    </span>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-white leading-snug">
                      Clear service positioning connected directly to live enquiry &amp; booking tools.
                    </h3>
                    <p className="text-sm text-white/70 leading-relaxed">
                      Visitors browse your services as normal — and when they are ready to ask a
                      question, request a quotation or pick a consultation slot, the website
                      routes the interaction cleanly into your connected workflow.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => triggerWebsiteAction('quotation')}
                      className={`px-4 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-white hover:text-[#101114] transition-colors cursor-pointer ${FOCUS_DARK}`}
                    >
                      Simulate Quotation Request →
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerWebsiteAction('booking')}
                      className={`px-4 py-2.5 rounded-full border border-white/20 text-white text-xs font-bold hover:bg-white hover:text-[#101114] transition-colors cursor-pointer ${FOCUS_DARK}`}
                    >
                      Simulate Appointment Request →
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-xl bg-[#151924] border border-white/10 p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-white">
                        <CalendarClock className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
                        Example Booking Widget
                      </span>
                      <span className="font-mono text-[10px] text-white/45">Illustrative</span>
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      {SAMPLE_BOOKING_SLOTS.map((slot, idx) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setSelectedSlot(idx)}
                          aria-pressed={selectedSlot === idx}
                          className={`px-3.5 py-2.5 rounded-lg border text-left text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${FOCUS_DARK} ${
                            selectedSlot === idx
                              ? 'bg-[#FF1935]/15 border-[#FF1935] text-white'
                              : 'bg-[#0D1018] border-white/10 text-white/75 hover:border-white/25'
                          }`}
                        >
                          <span>{slot} (UK)</span>
                          <span className="font-mono text-[10px] text-[#FF1935]">
                            {selectedSlot === idx ? 'Selected' : 'Select'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-lg bg-[#0D1018] border border-white/10 p-3 flex items-center justify-between gap-2 text-[11px] text-white/70">
                    <span>Selected slot: {SAMPLE_BOOKING_SLOTS[selectedSlot]}</span>
                    <button
                      type="button"
                      onClick={() => triggerWebsiteAction('booking')}
                      className={`font-bold text-[#FF1935] hover:underline cursor-pointer ${FOCUS_DARK}`}
                    >
                      Continue in Assistant →
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col sm:flex-row items-center justify-center gap-6 py-2">
                <div className="w-[260px] rounded-[26px] bg-[#151924] border-2 border-white/15 p-4 space-y-3.5 shadow-xl">
                  <div className="w-12 h-1 rounded-full bg-white/20 mx-auto" aria-hidden="true" />
                  <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#FF1935]">
                    Mobile Website View
                  </p>
                  <p className="text-sm font-extrabold text-white leading-snug">
                    Enquire or book smoothly from any phone.
                  </p>
                  <div className="space-y-1.5">
                    {SAMPLE_BOOKING_SLOTS.map((slot, idx) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setSelectedSlot(idx)}
                        aria-pressed={selectedSlot === idx}
                        className={`w-full py-2 px-3 rounded-lg border text-[11px] font-semibold text-left cursor-pointer ${FOCUS_DARK} ${
                          selectedSlot === idx
                            ? 'bg-[#FF1935] border-[#FF1935] text-white'
                            : 'bg-[#0D1018] border-white/10 text-white/75'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerWebsiteAction('quotation')}
                    className={`w-full py-2 rounded-lg bg-white text-[#101114] text-xs font-bold hover:bg-[#FF1935] hover:text-white transition-colors cursor-pointer ${FOCUS_DARK}`}
                  >
                    Open AI Assistant →
                  </button>
                </div>

                <div className="max-w-xs space-y-3 text-xs text-white/70 leading-relaxed">
                  <p className="font-bold text-white text-sm">Responsive by design</p>
                  <p>
                    Every Agentic Website adapts cleanly across mobile, tablet and desktop so
                    visitors can browse services, interact with the assistant and submit enquiries
                    effortlessly on the move.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: AI CUSTOMER ASSISTANT */}
        {activeTab === 'assistant' && (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-8 flex flex-col justify-between p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-white/10 bg-[#141720]">
              <div className="flex items-center justify-between pb-3.5 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-[#FF1935] text-white flex items-center justify-center">
                    <Bot className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-white">AI Customer Assistant</p>
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/55">
                      Simulated conversation · No data submitted
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[10px] text-[#FF1935]">Step {step} / 2</span>
              </div>

              <div className="py-5 space-y-3 flex-1 overflow-y-auto" aria-live="polite">
                {messages.map((msg, idx) => (
                  <div
                    key={`${msg.sender}-${idx}`}
                    className={`flex items-start gap-2.5 ${
                      msg.sender === 'visitor' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {msg.sender === 'assistant' && (
                      <span className="w-7 h-7 rounded-full bg-[#FF1935]/15 border border-[#FF1935]/40 text-[#FF1935] flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    )}
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        msg.sender === 'visitor'
                          ? 'bg-[#FF1935] text-white font-medium rounded-tr-sm'
                          : 'bg-[#0D1018] border border-white/10 text-white/85 rounded-tl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                    {msg.sender === 'visitor' && (
                      <span className="w-7 h-7 rounded-full bg-white/10 text-white flex items-center justify-center shrink-0 mt-0.5">
                        <User className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-white/10">
                {getChoices().length > 0 ? (
                  <div className="space-y-2">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/45">
                      Choose a simulated visitor prompt
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {getChoices().map((choice) => (
                        <button
                          key={choice.label}
                          type="button"
                          onClick={() => handleSelectChoice(choice)}
                          className={`px-4 py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-xs sm:text-sm font-semibold text-white hover:bg-[#FF1935] hover:border-[#FF1935] transition-colors cursor-pointer ${FOCUS_DARK}`}
                        >
                          {choice.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#0D1018] border border-white/10 px-4 py-3">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-white/85">
                      <CheckCircle2 className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
                      Interaction simulated — inspect the workflow or dashboard tabs.
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('workflows')}
                      className={`text-xs font-bold text-[#FF1935] hover:underline cursor-pointer ${FOCUS_DARK}`}
                    >
                      View Connected Workflows →
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Guardrails & Live State Summary */}
            <div className="lg:col-span-4 p-5 sm:p-6 bg-[#0C0E14] flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                  Live Simulation State
                </p>
                <div className="rounded-xl bg-[#141824] border border-white/10 p-4 space-y-2 text-xs">
                  <p className="text-white/55">Journey path</p>
                  <p className="font-bold text-white">
                    {journey === 'none'
                      ? 'Awaiting visitor prompt'
                      : journey === 'quotation'
                        ? 'Service quotation intake'
                        : journey === 'booking'
                          ? 'Appointment booking request'
                          : 'Business service guidance'}
                  </p>
                  {selectedDetail && (
                    <p className="font-mono text-[10px] text-[#FF1935] pt-1">
                      Captured: {selectedDetail}
                    </p>
                  )}
                </div>

                <div className="rounded-xl bg-[#141824] border border-white/10 p-4 space-y-2 text-xs text-white/75">
                  <p className="font-bold text-white flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
                    Bounded Assistant Rules
                  </p>
                  <p className="leading-relaxed">
                    Responds only from approved business guidance, escalates complex enquiries to
                    staff and never requests sensitive personal details inside this simulation.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className={`w-full py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-xs font-bold text-white hover:bg-[#FF1935] hover:border-[#FF1935] transition-colors cursor-pointer ${FOCUS_DARK}`}
              >
                Preview Business Dashboard Concept →
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: CONNECTED WORKFLOWS */}
        {activeTab === 'workflows' && (
          <div className="flex-1 flex flex-col justify-between p-5 sm:p-6 gap-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
              <div>
                <p className="text-sm font-extrabold text-white">
                  End-to-End Connected Workflow Trace
                </p>
                <p className="text-xs text-white/60">
                  Select any stage below to see how an example enquiry progresses across connected tools.
                </p>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#FF1935]">
                Simulated Flow
              </span>
            </div>

            {/* 5 Connected Pipeline Nodes */}
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              {workflowStages.map((stage, idx) => {
                const Icon = stage.icon;
                const isSelected = idx === selectedWorkflowNode;
                return (
                  <button
                    key={stage.number}
                    type="button"
                    onClick={() => setSelectedWorkflowNode(idx)}
                    aria-pressed={isSelected}
                    className={`rounded-xl p-4 border text-left transition-colors cursor-pointer flex flex-col justify-between gap-3 ${FOCUS_DARK} ${
                      isSelected
                        ? 'bg-[#1A2030] border-[#FF1935]'
                        : 'bg-[#141720] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          isSelected
                            ? 'bg-[#FF1935] text-white'
                            : 'bg-white/[0.06] text-[#FF1935]'
                        }`}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-[10px] text-white/45">{stage.number}</span>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-white leading-snug">{stage.title}</p>
                      <p className="font-mono text-[10px] text-white/55">{stage.status}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Stage Inspector */}
            <div className="rounded-xl bg-[#151924] border border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                  Stage {activeWorkflowStage.number} · {activeWorkflowStage.title}
                </p>
                <p className="text-sm text-white/85 leading-relaxed">
                  {activeWorkflowStage.detail}
                </p>
              </div>
              <span className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0D1018] border border-white/10 font-mono text-[11px] text-white/80">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#FF1935]" aria-hidden="true" />
                {activeWorkflowStage.status}
              </span>
            </div>
          </div>
        )}

        {/* TAB 4: BUSINESS DASHBOARD (EXPLICITLY LABELLED PRODUCT DASHBOARD CONCEPT) */}
        {activeTab === 'dashboard' && (
          <div className="flex-1 flex flex-col">
            <div className="px-5 py-3.5 border-b border-white/10 bg-[#161A25] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <LayoutDashboard className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-extrabold text-white">
                  Business Control Centre
                </span>
              </div>
              <span className="px-2.5 py-1 rounded-md border border-white/20 bg-white/[0.06] font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-white/85">
                Product Dashboard Concept
              </span>
            </div>

            <div className="flex-1 grid grid-cols-1 md:grid-cols-12">
              {/* Left Sidebar: All 9 Proposed Views */}
              <div className="md:col-span-4 lg:col-span-3 p-3 bg-[#0D1018] border-b md:border-b-0 md:border-r border-white/10">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-1 gap-1">
                  {DASHBOARD_SECTIONS.map((sec) => {
                    const Icon = sec.icon;
                    const isSelected = sec.id === dashboardSection;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setDashboardSection(sec.id)}
                        aria-pressed={isSelected}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-left text-xs font-semibold transition-colors cursor-pointer ${FOCUS_DARK} ${
                          isSelected
                            ? 'bg-[#FF1935] text-white'
                            : 'text-white/70 hover:text-white hover:bg-white/[0.06]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{sec.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Concept Detail Pane */}
              <div className="md:col-span-8 lg:col-span-9 p-5 sm:p-6 bg-[#131722] flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-[#FF1935]/15 text-[#FF1935] flex items-center justify-center">
                        <ActiveDashIcon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="text-base font-extrabold text-white">
                          {activeDashboard.label}
                        </h3>
                        <p className="text-xs text-white/65">{activeDashboard.summary}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {activeDashboard.items.map((item) => (
                      <div
                        key={item.title}
                        className="rounded-xl bg-[#0D1018] border border-white/10 px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-white truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-white/60 mt-0.5">{item.meta}</p>
                        </div>
                        <span className="shrink-0 px-2.5 py-1 rounded-md bg-white/[0.05] border border-white/10 font-mono text-[10px] text-[#FF1935]">
                          {item.badge}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="text-[11px] text-white/50 pt-2 border-t border-white/10">
                  Product Dashboard Concept — illustrates a proposed customer control centre using
                  fictional sample records rather than an operational live portal.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mandatory Simulation Disclaimer */}
      <p className="text-xs text-[#555B66] dark:text-white/55 leading-relaxed">
        Simulated demonstration using fictional sample records. No real enquiry, booking, CRM update
        or external message is submitted through this interface.
      </p>
    </div>
  );
}
