import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Lock,
  Phone,
  Receipt,
  ShieldCheck,
} from 'lucide-react';
import { Link } from '../hooks/useRouter';
import {
  AGENCY_CONTACT,
  BRAND_ASSETS,
  LEGACY_SERVICE_SLUG_MAP,
  REACHWICK_SERVICES,
} from '../data/agencyData';
import { usePublicContent } from '../context/PublicContentContext';
import type { ProjectRecord } from '../types/cms';
import { MediaImage } from '../components/MediaImage';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { QuoteProjectModal } from '../components/QuoteProjectModal';
import { Reveal } from '../components/Reveal';
import { AnimatedSubPageHero } from '../components/AnimatedSubPageHero';
import { SmoothAccordionPanel } from '../components/SmoothAccordionPanel';

interface ServiceDetailPageProps {
  slug: string;
}

const AGENTIC_STEPS = [
  {
    step: '01',
    title: 'Inbound trigger',
    detail: 'A customer calls, submits a form, sends an email, or requests a status update.',
  },
  {
    step: '02',
    title: 'Intent & context check',
    detail: 'The AI agent identifies the request type and gathers missing fields politely.',
  },
  {
    step: '03',
    title: 'Approved knowledge lookup',
    detail: 'Consults only verified company policies, coverage areas, and service guides.',
  },
  {
    step: '04',
    title: 'Permission boundary',
    detail: 'Verifies whether the requested action is permitted automatically or requires approval.',
  },
  {
    step: '05',
    title: 'Tool / API call',
    detail: 'Checks calendar availability, logs CRM fields, or queries order status cleanly.',
  },
  {
    step: '06',
    title: 'Structured response',
    detail: 'Delivers a clear reply or prepares a reviewable draft for your team.',
  },
  {
    step: '07',
    title: 'Activity log',
    detail: 'Every prompt, tool call, and output is stored transparently for review.',
  },
  {
    step: '08',
    title: 'Human escalation',
    detail: 'Complex quotes, complaints, or exceptions route directly to a real person.',
  },
];

const AGENTIC_USE_CASES = [
  {
    sector: 'Tradespeople',
    headline: 'Capture missed job enquiries while on site',
    problem:
      'Engineers and contractors miss phone calls during jobs, losing warm work to competitors who answer first.',
    workflow:
      'An AI voice and web receptionist collects postcode, job description, and urgency, checks service area rules, proposes inspection slots, and sends a clean brief to your phone.',
  },
  {
    sector: 'E-commerce Stores',
    headline: 'Reduce repetitive order-status and delivery tickets',
    problem:
      'Support teams spend hours answering routine "where is my order?" and returns-policy messages manually.',
    workflow:
      'Connected to Shopify or WooCommerce and published store policies, an AI assistant answers routine tracking questions accurately while routing damaged-item claims straight to staff.',
  },
  {
    sector: 'Appointment Businesses',
    headline: 'Streamline booking enquiries and rescheduling',
    problem:
      'Clinics, salons, and consultants juggle back-and-forth messages just to find an open consultation slot.',
    workflow:
      'An enquiry assistant answers common preparation questions, shares live calendar windows, records client details cleanly, and sends clear reminders.',
  },
  {
    sector: 'Professional Services',
    headline: 'Accelerate intake, document triage, and drafting',
    problem:
      'Accountants, surveyors, and advisory teams spend hours sorting incoming briefs and drafting repetitive follow-ups.',
    workflow:
      'An internal AI copilot extracts key intake details from incoming emails and PDFs, updates CRM records, and drafts structured responses for partner review.',
  },
];

const AI_COMPARISON_ROWS = [
  {
    type: 'Basic Chatbots',
    capability: 'Fixed decision trees and simple FAQ answers inside a chat widget',
    control: 'High predictability, low flexibility',
    bestFor: 'Static answers that rarely change',
  },
  {
    type: 'Workflow Automation',
    capability: 'Rule-based triggers moving structured data between connected apps',
    control: 'Deterministic step-by-step execution',
    bestFor: 'Predictable form-to-CRM or invoice notifications',
  },
  {
    type: 'AI Assistants / Copilots',
    capability: 'Drafting replies, summarising notes, and searching approved documents',
    control: 'Human initiates and reviews every output',
    bestFor: 'Internal team speed and knowledge access',
  },
  {
    type: 'Agentic AI Systems',
    capability: 'Handles unstructured requests, consults approved data, uses tools, and escalates',
    control: 'Scoped tool permissions, activity logs & human approval gates',
    bestFor: 'End-to-end enquiry handling, booking, and connected operations',
  },
];

export function ServiceDetailPage({ slug }: ServiceDetailPageProps) {
  const { projects } = usePublicContent();
  const [quoteProject, setQuoteProject] = useState<ProjectRecord | null>(null);
  const [activeAgentStep, setActiveAgentStep] = useState(0);
  const [activeUseCase, setActiveUseCase] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const resolvedSlug = LEGACY_SERVICE_SLUG_MAP[slug] || slug;
  const service = REACHWICK_SERVICES.find((s) => s.slug === resolvedSlug);

  if (!service) {
    return (
      <div className="min-h-[60vh] bg-[#F6F6F4] dark:bg-[#07090E] text-[#101114] dark:text-white flex items-center justify-center px-4 py-24">
        <div className="text-center space-y-5">
          <h1 className="text-3xl font-extrabold">Service not found</h1>
          <Link
            to="/services"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF1935] text-white text-sm font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            View All Services
          </Link>
        </div>
      </div>
    );
  }

  const isAgenticAI = service.slug === 'agentic-ai-automation';
  const isVehicleWrap = service.slug === 'vehicle-wrap-fleet-design';

  const matchingProjects = projects.filter(
    (p) =>
      p.category.toLowerCase() === service.categoryMatch.toLowerCase() ||
      p.services.some((s) => s.toLowerCase().includes(service.shortTitle.toLowerCase()))
  );

  return (
    <div className="bg-[#F6F6F4] dark:bg-[#07090E] text-[#101114] dark:text-white">
      {/* Shared Animated Three.js Sub-Page Hero */}
      <AnimatedSubPageHero innerClassName="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 pt-10 pb-14 lg:pt-14 lg:pb-20">
        {/* Breadcrumb & quick service switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-8 mb-8 border-b border-white/10">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs font-semibold text-white/60"
          >
            <Link to="/" className="hover:text-[#FF1935] transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            <Link to="/services" className="hover:text-[#FF1935] transition-colors">
              Services
            </Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            <span className="text-[#FF1935]">{service.title}</span>
          </nav>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {REACHWICK_SERVICES.map((item) => (
              <Link
                key={item.slug}
                to={`/services/${item.slug}`}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap ${
                  item.slug === service.slug
                    ? 'bg-[#FF1935] text-white'
                    : 'bg-white/8 text-white/70 hover:text-white hover:bg-white/14'
                }`}
              >
                {item.number} · {item.shortTitle}
              </Link>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
              Service {service.number} · {service.accentLabel}
            </p>

            <h1 className="text-3xl sm:text-5xl xl:text-[54px] font-extrabold tracking-tight leading-[1.06] text-white">
              {service.headline}
            </h1>

            <p className="text-base sm:text-lg font-medium text-white/85 max-w-2xl leading-relaxed">
              {service.tagline}
            </p>

            <p className="text-base text-white/70 leading-relaxed max-w-2xl">
              {service.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 max-w-2xl">
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/12">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/55 flex items-center gap-1">
                  <Receipt className="w-3 h-3 text-[#FF1935]" />
                  Typical Investment
                </p>
                <p className="font-mono text-sm font-extrabold text-white mt-1">
                  {service.startingEstimate}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/12">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/55 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#FF1935]" />
                  Delivery Approach
                </p>
                <p className="font-mono text-sm font-extrabold text-white mt-1">
                  {service.turnaround}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/12">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/55 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-[#FF1935]" />
                  Practice Group
                </p>
                <p className="text-xs font-extrabold text-white mt-1">{service.group} Practice</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3.5 pt-3">
              <Link
                to={`/contact?service=${encodeURIComponent(service.title)}`}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors"
              >
                {service.primaryCta}
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              {service.secondaryCta ? (
                <Link
                  to={service.secondaryCta.to}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/8 border border-white/20 text-white text-sm font-bold hover:border-[#FF1935] transition-colors"
                >
                  {service.secondaryCta.label}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <a
                  href={`tel:${AGENCY_CONTACT.phoneHref}`}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/8 border border-white/20 text-white text-sm font-bold hover:border-[#FF1935] transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#FF1935]" />
                  {AGENCY_CONTACT.phoneDisplay}
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="p-3 rounded-[2rem] bg-white/5 border border-white/15 shadow-2xl">
              <div className="aspect-[4/3] rounded-[1.4rem] overflow-hidden bg-[#101114]">
                <MediaImage
                  src={service.heroImage}
                  alt={service.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="mt-3 px-3 pb-1 flex items-center justify-between text-xs text-white">
                <span className="font-bold">{service.title}</span>
                <span className="font-mono text-[#FF1935] font-bold">
                  {service.subservices.length} Capabilities
                </span>
              </div>
            </div>
          </div>
        </div>
      </AnimatedSubPageHero>

      {/* Interactive Before & After Showcase for Vehicle Wrap Ad Landing Page */}
      {isVehicleWrap && (
        <section className="w-full bg-white dark:bg-[#0B0D14] border-b border-[#E4E5E7] dark:border-white/10 py-14 lg:py-20">
          <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10">
            <BeforeAfterSlider
              beforeImage={BRAND_ASSETS.wrapBefore}
              afterImage={BRAND_ASSETS.wrapAfter}
              beforeLabel="Plain Commercial Van"
              afterLabel="ReachWick Wrap Concept"
              title="Interactive Commercial Van Wrap Transformation"
              subtitle="Slide left or right to inspect road legibility, panel seam alignment, and commercial contrast before print."
            />
          </div>
        </section>
      )}

      {/* Problem & Sub-Services Matrix */}
      <section className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 py-16 lg:py-20 space-y-12">
        <div className="bg-white dark:bg-[#11141D] border border-[#E4E5E7] dark:border-white/10 rounded-3xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-4">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
              The Operational Challenge
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-2 leading-tight">
              Why businesses invest in {service.shortTitle}
            </h2>
          </div>
          <div className="lg:col-span-8">
            <p className="text-base sm:text-lg text-[#5C626B] dark:text-white/75 leading-relaxed">
              {service.problemStatement}
            </p>
          </div>
        </div>

        <div>
          <Reveal>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
              Capabilities Breakdown
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold mt-2 mb-8">
              What we deliver within {service.title}
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {service.subservices.map((sub, idx) => (
              <Reveal key={sub.name} delay={(idx % 3) * 0.04}>
                <div className="h-full bg-white dark:bg-[#11141D] border border-[#E4E5E7] dark:border-white/10 rounded-2xl p-6 space-y-2 hover:border-[#FF1935]/40 transition-colors">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-extrabold">{sub.name}</h3>
                    <span className="font-mono text-xs font-bold text-[#FF1935]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <p className="text-sm text-[#5C626B] dark:text-white/65 leading-relaxed">
                    {sub.detail}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* DEDICATED AGENTIC AI INTERACTIVE SECTIONS */}
      {isAgenticAI && (
        <section className="w-full bg-white dark:bg-[#0B0D14] border-y border-[#E4E5E7] dark:border-white/10 py-16 lg:py-24">
          <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 space-y-16">
            {/* 8-Step Interactive Workflow */}
            <div className="rounded-3xl bg-[#101114] text-white border border-white/10 p-7 sm:p-10 space-y-8">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                    <Bot className="w-4 h-4" />
                    <span>Interactive Agentic Workflow</span>
                  </div>
                  <h2 className="text-2xl sm:text-4xl font-extrabold mt-2">
                    Eight structured stages with human control built in
                  </h2>
                </div>
                <p className="text-xs text-white/60 max-w-md">
                  Click any stage to inspect how our agentic systems combine tool usage with
                  strict permissions and activity logging.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {AGENTIC_STEPS.map((item, idx) => (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveAgentStep(idx)}
                    className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      activeAgentStep === idx
                        ? 'bg-[#FF1935] text-white border-[#FF1935]'
                        : 'bg-white/5 text-white/80 border-white/10 hover:border-white/30'
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] font-bold ${
                        activeAgentStep === idx ? 'text-white' : 'text-[#FF1935]'
                      }`}
                    >
                      {item.step}
                    </span>
                    <p className="text-xs sm:text-sm font-bold mt-1">{item.title}</p>
                  </button>
                ))}
              </div>

              <div className="rounded-2xl bg-white/5 border border-white/10 p-6">
                <p className="font-mono text-xs font-bold text-[#FF1935]">
                  Stage {AGENTIC_STEPS[activeAgentStep].step} ·{' '}
                  {AGENTIC_STEPS[activeAgentStep].title}
                </p>
                <p className="text-base sm:text-lg text-white/85 mt-2 leading-relaxed">
                  {AGENTIC_STEPS[activeAgentStep].detail}
                </p>
              </div>
            </div>

            {/* Use-Case Switcher */}
            <div className="space-y-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                  Practical Scenarios
                </p>
                <h2 className="text-3xl font-extrabold mt-2">
                  How different sectors apply Agentic AI
                </h2>
              </div>

              <div className="flex flex-wrap gap-2">
                {AGENTIC_USE_CASES.map((uc, idx) => (
                  <button
                    key={uc.sector}
                    type="button"
                    onClick={() => setActiveUseCase(idx)}
                    className={`px-5 py-2.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      activeUseCase === idx
                        ? 'bg-[#101114] dark:bg-[#FF1935] text-white'
                        : 'bg-[#F6F6F4] dark:bg-white/5 text-[#5C626B] dark:text-white/70 hover:text-[#101114] dark:hover:text-white'
                    }`}
                  >
                    {uc.sector}
                  </button>
                ))}
              </div>

              <div className="bg-[#F6F6F4] dark:bg-[#11141D] border border-[#E4E5E7] dark:border-white/10 rounded-3xl p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-5 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                    {AGENTIC_USE_CASES[activeUseCase].sector}
                  </p>
                  <h3 className="text-2xl font-extrabold">
                    {AGENTIC_USE_CASES[activeUseCase].headline}
                  </h3>
                  <p className="text-sm text-[#5C626B] dark:text-white/65 leading-relaxed pt-1">
                    {AGENTIC_USE_CASES[activeUseCase].problem}
                  </p>
                </div>
                <div className="lg:col-span-7 bg-white dark:bg-[#0B0D14] border border-[#E4E5E7] dark:border-white/10 rounded-2xl p-6 flex flex-col justify-center">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#101114] dark:text-white mb-2">
                    Connected Workflow
                  </p>
                  <p className="text-sm sm:text-base text-[#5C626B] dark:text-white/75 leading-relaxed">
                    {AGENTIC_USE_CASES[activeUseCase].workflow}
                  </p>
                </div>
              </div>
            </div>

            {/* Comparison Matrix */}
            <div className="space-y-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                  Choosing the Right Tool
                </p>
                <h2 className="text-3xl font-extrabold mt-2">
                  Chatbots vs Workflow Automation vs AI Assistants vs Agentic AI
                </h2>
              </div>

              <div className="overflow-x-auto rounded-3xl border border-[#E4E5E7] dark:border-white/10">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#101114] text-white">
                      <th className="py-4 px-6 font-bold">Approach</th>
                      <th className="py-4 px-6 font-bold">What It Does</th>
                      <th className="py-4 px-6 font-bold">Control Model</th>
                      <th className="py-4 px-6 font-bold">Best Fit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E5E7] dark:divide-white/10 bg-white dark:bg-[#11141D]">
                    {AI_COMPARISON_ROWS.map((row) => (
                      <tr key={row.type}>
                        <td className="py-4 px-6 font-extrabold text-[#101114] dark:text-white whitespace-nowrap">
                          {row.type}
                        </td>
                        <td className="py-4 px-6 text-[#5C626B] dark:text-white/70">
                          {row.capability}
                        </td>
                        <td className="py-4 px-6 text-[#5C626B] dark:text-white/70">
                          {row.control}
                        </td>
                        <td className="py-4 px-6 text-[#101114] dark:text-white/85 font-medium">
                          {row.bestFor}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Governance: Built with control in mind */}
            <div className="rounded-3xl bg-[#F6F6F4] dark:bg-[#11141D] border border-[#E4E5E7] dark:border-white/10 p-8 sm:p-10 space-y-6">
              <div className="max-w-3xl">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                  <Lock className="w-4 h-4" />
                  <span>Governance &amp; Safeguards</span>
                </div>
                <h2 className="text-2xl sm:text-4xl font-extrabold mt-2">
                  Built with control in mind.
                </h2>
                <p className="text-sm sm:text-base text-[#5C626B] dark:text-white/70 mt-2 leading-relaxed">
                  Practical AI deployment requires clear operational guardrails rather than
                  unchecked autonomy. Every system we configure follows structured governance
                  principles:
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  {
                    title: 'Data Minimisation',
                    text: 'Share only the approved business data needed for the specific workflow.',
                  },
                  {
                    title: 'Scoped Permissions',
                    text: 'Limit exactly which tools, folders, and CRM fields an agent may read or write.',
                  },
                  {
                    title: 'Human Oversight',
                    text: 'Require human approval before quotes, refunds, or sensitive client decisions.',
                  },
                  {
                    title: 'Activity Logs',
                    text: 'Maintain transparent logs of inputs, tool actions, and outcomes for auditing.',
                  },
                  {
                    title: 'Clear Escalation',
                    text: 'Hand off uncertainty, complaints, or urgent edge cases directly to staff.',
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="bg-white dark:bg-[#0B0D14] border border-[#E4E5E7] dark:border-white/10 rounded-2xl p-5 space-y-2"
                  >
                    <ShieldCheck className="w-5 h-5 text-[#FF1935]" />
                    <h3 className="text-sm font-extrabold">{item.title}</h3>
                    <p className="text-xs text-[#5C626B] dark:text-white/65 leading-relaxed">
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Deliverables, Outcomes & Ideal For */}
      <section className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-6">
            <Reveal>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                Core Deliverables
              </p>
              <h2 className="text-3xl font-extrabold mt-2">What is included in delivery</h2>
            </Reveal>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {service.deliverables.map((item, idx) => (
                <Reveal key={item} delay={(idx % 2) * 0.04}>
                  <div className="h-full p-5 rounded-2xl bg-white dark:bg-[#11141D] border border-[#E4E5E7] dark:border-white/10 flex items-start gap-3.5">
                    <span className="font-mono text-xs font-extrabold text-[#FF1935] mt-0.5">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-sm font-bold leading-snug">{item}</span>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <Reveal>
              <div className="bg-white dark:bg-[#11141D] border border-[#E4E5E7] dark:border-white/10 rounded-3xl p-7 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                  Practical Outcomes
                </h3>
                <ul className="space-y-3">
                  {service.outcomes.map((o) => (
                    <li
                      key={o}
                      className="flex items-start gap-3 text-sm text-[#101114]/85 dark:text-white/80"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5" />
                      <span>{o}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            <Reveal delay={0.06}>
              <div className="bg-white dark:bg-[#11141D] border border-[#E4E5E7] dark:border-white/10 rounded-3xl p-7 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#101114] dark:text-white">
                  Ideal For
                </h3>
                <ul className="space-y-2.5 text-sm text-[#5C626B] dark:text-white/70">
                  {service.idealFor.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Delivery Process */}
      <section className="bg-[#101114] text-white py-16 lg:py-20 border-y border-white/10">
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
            How We Deliver
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold mt-2 mb-10">
            Four clear stages from scope to handover
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {service.processSteps.map((step, i) => (
              <Reveal key={step.title} delay={i * 0.05}>
                <div className="h-full bg-[#171A24] border border-white/10 rounded-3xl p-7 space-y-3">
                  <span className="font-mono text-xs font-extrabold text-[#FF1935]">
                    0{i + 1}
                  </span>
                  <h3 className="text-lg font-extrabold">{step.title}</h3>
                  <p className="text-sm text-white/70 leading-relaxed">{step.detail}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Related Case Studies */}
      {matchingProjects.length > 0 && (
        <section className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 py-16 lg:py-20">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold">
              Related {service.shortTitle} Work
            </h2>
            <Link to="/work" className="text-xs font-bold text-[#FF1935] hover:underline">
              Explore All Work →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-7">
            {matchingProjects.slice(0, 3).map((proj) => (
              <div
                key={proj.id}
                className="group bg-white dark:bg-[#11141D] border border-[#E4E5E7] dark:border-white/10 rounded-3xl overflow-hidden flex flex-col hover:border-[#FF1935]/40 transition-colors"
              >
                <Link
                  to={`/work/${proj.slug}`}
                  className="aspect-[16/10] bg-[#101114] overflow-hidden relative block"
                >
                  <MediaImage
                    src={proj.coverImage}
                    alt={proj.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {proj.estimatedCost && (
                    <span className="absolute bottom-3 left-3 font-mono text-[11px] font-bold text-white bg-[#101114]/90 px-3 py-1 rounded-lg">
                      {proj.estimatedCost}
                    </span>
                  )}
                </Link>
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#FF1935]">
                      {proj.category}
                    </p>
                    <Link to={`/work/${proj.slug}`}>
                      <h3 className="text-base font-extrabold mt-1.5 group-hover:text-[#FF1935] transition-colors">
                        {proj.title}
                      </h3>
                    </Link>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#E4E5E7] dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => setQuoteProject(proj)}
                      className="text-xs font-bold text-[#FF1935] hover:underline cursor-pointer"
                    >
                      Request Similar Scope
                    </button>
                    <Link
                      to={`/work/${proj.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-bold hover:text-[#FF1935]"
                    >
                      Details <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Service FAQs */}
      <section className="bg-white dark:bg-[#0B0D14] border-t border-[#E4E5E7] dark:border-white/10 py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-8 space-y-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold">Frequently Asked Questions</h2>
          <div className="divide-y divide-[#E4E5E7] dark:divide-white/10 rounded-2xl bg-[#F6F6F4] dark:bg-[#11141D] border border-[#E4E5E7] dark:border-white/10 overflow-hidden">
            {service.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q}>
                  <h3>
                    <button
                      type="button"
                      id={`service-faq-btn-${idx}`}
                      aria-expanded={isOpen}
                      aria-controls={`service-faq-panel-${idx}`}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 text-base font-extrabold text-[#101114] dark:text-white hover:text-[#FF1935] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935]"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#FF1935] shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  <SmoothAccordionPanel
                    id={`service-faq-panel-${idx}`}
                    labelledBy={`service-faq-btn-${idx}`}
                    isOpen={isOpen}
                    className="px-6 pb-5 text-sm text-[#5C626B] dark:text-white/70 leading-relaxed"
                  >
                    {faq.a}
                  </SmoothAccordionPanel>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <QuoteProjectModal project={quoteProject} onClose={() => setQuoteProject(null)} />
    </div>
  );
}
