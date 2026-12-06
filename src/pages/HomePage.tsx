import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Globe,
  Layers,
  MapPin,
  Megaphone,
  Palette,
  Phone,
  Quote,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from '../hooks/useRouter';
import { usePublicContent } from '../context/PublicContentContext';
import {
  AGENCY_CONTACT,
  BRAND_ASSETS,
  ENGAGEMENT_MODELS,
  REACHWICK_INDUSTRIES,
  REACHWICK_SERVICES,
  REACHWICK_SOLUTIONS,
  REACHWICK_TESTIMONIALS,
} from '../data/agencyData';
import { formatRecordDate } from '../lib/cmsService';
import type { ProjectRecord } from '../types/cms';
import { MediaImage } from '../components/MediaImage';
import { FuturisticHeroCanvas } from '../components/FuturisticHeroCanvas';
import { HeroInteractiveShowcase } from '../components/HeroInteractiveShowcase';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { Reveal } from '../components/Reveal';
import { QuoteProjectModal } from '../components/QuoteProjectModal';

const SERVICE_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  'agentic-ai-automation': Bot,
  'software-mobile-apps': Code2,
  'small-business-websites': Globe,
  'business-growth-marketing': Megaphone,
  'ecommerce-connected-commerce': ShoppingBag,
  'branding-creative-design': Palette,
  'vehicle-wrap-fleet-design': Car,
};

const WORKFLOW_STEPS = [
  {
    step: '01',
    label: 'Customer request',
    title: 'Inbound enquiry arrives by phone, web chat, or form',
    detail:
      'A prospective customer asks about availability, pricing guidance, or order status — inside or outside standard office hours.',
    safeguard: 'All inbound interactions are timestamped and logged cleanly.',
  },
  {
    step: '02',
    label: 'AI agent',
    title: 'Agent reads context and consults approved knowledge',
    detail:
      'Rather than replying with generic guesswork, the AI agent references only your approved service catalogue, FAQs, and coverage areas.',
    safeguard: 'Strictly grounded in verified company documents and instructions.',
  },
  {
    step: '03',
    label: 'Business rules',
    title: 'Request is checked against permissions and thresholds',
    detail:
      'Defined logic confirms postcode coverage, required brief details, and whether the task is allowed to proceed automatically.',
    safeguard: 'Explicit scope boundaries prevent unapproved commitments.',
  },
  {
    step: '04',
    label: 'Approved action',
    title: 'Agent drafts reply, qualifies lead, or proposes a slot',
    detail:
      'Within permitted limits, the agent gathers missing details, proposes open calendar windows, or prepares a clear summary.',
    safeguard: 'High-impact actions like quotes or refunds require sign-off.',
  },
  {
    step: '05',
    label: 'CRM / software',
    title: 'Connected business tools stay cleanly updated',
    detail:
      'Structured contact details, service tags, and conversation notes sync straight into your CRM, calendar, or inbox.',
    safeguard: 'Full audit trail visible to your team without manual copy-paste.',
  },
  {
    step: '06',
    label: 'Human escalation',
    title: 'Complex or sensitive cases hand off seamlessly to people',
    detail:
      'Whenever uncertainty, urgency, or a bespoke commercial request arises, a human team member receives the full brief immediately.',
    safeguard: 'People remain firmly in control of customer relationships.',
  },
];

const HOW_WE_WORK_STAGES = [
  {
    step: '01',
    title: 'Discovery',
    summary:
      'We listen carefully to how your business currently operates — where enquiries slow down, where manual admin drains capacity, and where your brand or website needs to work harder.',
    deliverable: 'Clear Objectives, Technical & Commercial Scope',
  },
  {
    step: '02',
    title: 'Strategy',
    summary:
      'We map out the right architecture before writing code or designing layouts — choosing practical tools, defining AI permission rules, and aligning priorities with realistic commercial goals.',
    deliverable: 'Workflow Blueprint, Wireframes & Tailored Quotation',
  },
  {
    step: '03',
    title: 'Design & Build',
    summary:
      'Whether engineering custom software, configuring AI workflows, building an accessible business website, or crafting a fleet wrap concept, we work in clear, reviewable milestones.',
    deliverable: 'Staging Previews, Creative Proofs & Connected Systems',
  },
  {
    step: '04',
    title: 'Testing & Launch',
    summary:
      'Every form, integration, approval rule, responsive breakpoint, and print specification is tested thoroughly prior to go-live so launch day stays calm and predictable.',
    deliverable: 'QA Checklist, Smooth Rollout & Team Handover',
  },
  {
    step: '05',
    title: 'Support & Improve',
    summary:
      'Technology and markets keep moving. Through flexible monthly care or growth partnerships, we monitor reliability, refine workflows, and support the next stage of your roadmap.',
    deliverable: 'Ongoing Monitoring, Refinements & Honest Reviews',
  },
];

const FEATURED_SOLUTION_SLUGS = [
  'ai-receptionist',
  'sales-crm-automation',
  'automated-business-operations',
  'customer-support-automation',
];

export function HomePage() {
  const { projects, blogs } = usePublicContent();
  const [activeWorkflowStep, setActiveWorkflowStep] = useState(0);
  const [activeProcess, setActiveProcess] = useState(0);
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [quoteProject, setQuoteProject] = useState<ProjectRecord | null>(null);

  const flagshipServices = REACHWICK_SERVICES.slice(0, 2);
  const secondaryServices = REACHWICK_SERVICES.slice(2);
  const featuredSolutions = REACHWICK_SOLUTIONS.filter((s) =>
    FEATURED_SOLUTION_SLUGS.includes(s.slug)
  );

  const featuredProjects = [
    ...projects.filter((p) => p.featured),
    ...projects.filter((p) => !p.featured),
  ].slice(0, 6);

  const latestBlogs = blogs.slice(0, 3);
  const activeTestimonial =
    REACHWICK_TESTIMONIALS.length > 0
      ? REACHWICK_TESTIMONIALS[testimonialIdx % REACHWICK_TESTIMONIALS.length]
      : null;

  return (
    <div className="w-full overflow-x-hidden">
      {/* 1. HERO SECTION */}
      <section
        id="hero-section"
        className="relative min-h-[84vh] w-full bg-[#101114] text-white overflow-hidden flex items-center border-b border-white/10"
        style={{ contain: 'layout paint' }}
      >
        <FuturisticHeroCanvas />

        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(96deg, rgba(16,17,20,0.95) 0%, rgba(16,17,20,0.78) 50%, rgba(16,17,20,0.28) 100%)',
          }}
        />

        <div className="relative z-10 w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 space-y-6"
            >
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF1935]">
                Featured: Vehicle Wrap &amp; Fleet Design · {AGENCY_CONTACT.positioning}
              </p>

              <h1 className="text-4xl sm:text-5xl xl:text-[60px] font-extrabold text-white leading-[1.04] tracking-tight">
                Standout vehicle wraps. Smarter businesses.{' '}
                <span className="text-[#FF1935]">Better growth.</span>
              </h1>

              <p className="text-base sm:text-lg text-white/75 max-w-xl leading-relaxed">
                Commercial van wrap design, fleet livery systems, and 48-hour initial concept
                proofs — alongside agentic AI automation, bespoke software, small business websites,
                branding, and digital growth under one accountable partner.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/contact?service=Vehicle+Wrap+%26+Fleet+Design"
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors"
                >
                  Get a Vehicle Wrap Quote
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/services/vehicle-wrap-fleet-design"
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-white/8 border border-white/20 text-white text-sm font-bold hover:border-[#FF1935]/50 hover:bg-[#FF1935]/15 transition-colors"
                >
                  Explore Wrap Design
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href={`tel:${AGENCY_CONTACT.phoneHref}`}
                  className="inline-flex items-center gap-2 px-3 py-3 text-sm font-mono font-semibold text-white/80 hover:text-[#FF1935] transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#FF1935]" />
                  {AGENCY_CONTACT.phoneDisplay}
                </a>
              </div>

              <div className="pt-7 border-t border-white/12 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-xl text-xs">
                <div>
                  <p className="font-bold text-white">48hr Wrap Concepts</p>
                  <p className="text-white/55 mt-1">From £450 / vehicle · multi-angle proofs</p>
                </div>
                <div>
                  <p className="font-bold text-white">White-Label Ready</p>
                  <p className="text-white/55 mt-1">Confidential studio support for installers</p>
                </div>
                <div>
                  <p className="font-bold text-white">AI, Software &amp; Growth</p>
                  <p className="text-white/55 mt-1">Connected digital &amp; automation partner</p>
                </div>
              </div>
            </motion.div>

            <div className="lg:col-span-6 lg:pl-2">
              <HeroInteractiveShowcase />
            </div>
          </div>
        </div>
      </section>

      {/* 2. CAPABILITY-LED CREDIBILITY STRIP */}
      <section
        id="credibility-strip-section"
        className="w-full bg-white dark:bg-[#0D0F15] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 py-6 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#5C626B] dark:text-white/60">
            <MapPin className="w-4 h-4 text-[#FF1935] shrink-0" />
            <span>{AGENCY_CONTACT.locationsFull}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2 text-xs sm:text-sm font-semibold text-[#101114] dark:text-white/80">
            <span>Commercial fleet wrap design</span>
            <span className="text-[#E4E5E7] dark:text-white/20 hidden sm:inline">·</span>
            <span>White-label installer support</span>
            <span className="text-[#E4E5E7] dark:text-white/20 hidden sm:inline">·</span>
            <span>Practical AI adoption</span>
            <span className="text-[#E4E5E7] dark:text-white/20 hidden sm:inline">·</span>
            <span>Connected business systems</span>
          </div>
        </div>
      </section>

      {/* 3. FEATURED SERVICE SPOTLIGHT: VEHICLE WRAP & FLEET DESIGN */}
      <section
        id="featured-wrap-section"
        className="w-full py-20 lg:py-24 bg-white dark:bg-[#0B0D12] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-14 items-center">
            <div className="lg:col-span-5 space-y-6">
              <Reveal>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                  Featured Lead Service · Vehicle Wrap &amp; Fleet Design
                </p>
                <h2 className="text-3xl sm:text-4xl xl:text-[42px] font-extrabold text-[#101114] dark:text-white mt-2 leading-tight tracking-tight">
                  Specialist design for businesses on the move.
                </h2>
                <p className="text-base text-[#5C626B] dark:text-white/70 mt-4 leading-relaxed">
                  Turn plain commercial vans into unmistakable mobile brand assets. ReachWick
                  delivers blueprint-accurate wrap concepts, 3D visual proofs in 48 hours, and
                  production-ready print artwork for direct UK fleets and white-label wrap shops.
                </p>
              </Reveal>

              <ul className="space-y-3 text-sm text-[#101114] dark:text-white/85">
                {[
                  'Commercial van wrap concepts engineered around exact vehicle blueprints',
                  'Multi-vehicle fleet livery consistency across mixed van models',
                  'Confidential white-label design overflow for wrap shops and installers',
                  'Design & production-ready artwork only (printing & fitting via your chosen installer)',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/contact?service=Vehicle+Wrap+%26+Fleet+Design"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-[#101114] dark:hover:bg-white dark:hover:text-[#101114] transition-colors"
                >
                  Request a Wrap Quote
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/services/vehicle-wrap-fleet-design"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full border border-[#E4E5E7] dark:border-white/15 text-sm font-bold text-[#101114] dark:text-white hover:border-[#FF1935] transition-colors"
                >
                  Full Wrap Details
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <BeforeAfterSlider
                beforeImage={BRAND_ASSETS.wrapBefore}
                afterImage={BRAND_ASSETS.wrapAfter}
                beforeLabel="Plain Commercial Van"
                afterLabel="ReachWick Wrap Concept"
                title="Commercial Van Livery Comparison"
                subtitle="Drag the divider to compare a standard white commercial van against a high-contrast fleet concept."
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. CORE CAPABILITIES (7 SERVICES + FLEXIBLE GROWTH PLANS) */}
      <section
        id="services-section"
        className="w-full py-20 lg:py-24 bg-[#F6F6F4] dark:bg-[#0A0C11] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10">
          <Reveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-3xl">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                  Core Capabilities
                </p>
                <h2 className="text-3xl sm:text-5xl font-extrabold text-[#101114] dark:text-white mt-2 tracking-tight">
                  Connected capabilities for modern businesses.
                </h2>
                <p className="text-base text-[#5C626B] dark:text-white/65 mt-3 max-w-2xl leading-relaxed">
                  Seven focused disciplines spanning AI automation, bespoke software, small business
                  websites, e-commerce, digital growth, branding, and specialist vehicle wrap
                  design.
                </p>
              </div>
              <Link
                to="/services"
                className="inline-flex items-center gap-2 text-sm font-bold text-[#101114] dark:text-white hover:text-[#FF1935] transition-colors shrink-0"
              >
                Explore all seven services
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </Reveal>

          {/* Flagship Row: Vehicle Wrap & Fleet Design (#01 Featured) + Agentic AI (#02) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {flagshipServices.map((svc, idx) => {
              const Icon = SERVICE_ICON_MAP[svc.slug] || Layers;
              const isFlagship = svc.slug === 'vehicle-wrap-fleet-design';
              return (
                <Reveal key={svc.slug} delay={idx * 0.06}>
                  <Link
                    to={`/services/${svc.slug}`}
                    className={`group h-full rounded-3xl p-8 sm:p-9 flex flex-col justify-between border transition-all duration-300 ${
                      isFlagship
                        ? 'bg-[#101114] text-white border-[#FF1935]/70 hover:border-[#FF1935] shadow-xl'
                        : 'bg-white dark:bg-[#12151E] text-[#101114] dark:text-white border-[#E4E5E7] dark:border-white/12 hover:border-[#FF1935]/45 hover:-translate-y-0.5 hover:shadow-lg'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-4 mb-6">
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
                              isFlagship
                                ? 'bg-[#FF1935] text-white'
                                : 'bg-[#101114] dark:bg-white/10 text-white group-hover:bg-[#FF1935]'
                            }`}
                          >
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="font-mono text-xs font-bold text-[#FF1935]">
                              {svc.number} · {svc.accentLabel}
                            </span>
                            <p
                              className={`text-xs ${
                                isFlagship ? 'text-white/60' : 'text-[#5C626B] dark:text-white/55'
                              }`}
                            >
                              {svc.group} Practice
                            </p>
                          </div>
                        </div>
                        <ArrowUpRight
                          className={`w-5 h-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                            isFlagship
                              ? 'text-[#FF1935]'
                              : 'text-[#5C626B] dark:text-white/40 group-hover:text-[#FF1935]'
                          }`}
                        />
                      </div>

                      <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                        {svc.title}
                      </h3>
                      <p
                        className={`text-sm sm:text-base mt-3 leading-relaxed ${
                          isFlagship ? 'text-white/75' : 'text-[#5C626B] dark:text-white/70'
                        }`}
                      >
                        {svc.description}
                      </p>

                      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-2">
                        {svc.subservices.slice(0, 4).map((sub) => (
                          <div
                            key={sub.name}
                            className={`flex items-center gap-2 text-xs font-medium ${
                              isFlagship ? 'text-white/80' : 'text-[#101114]/80 dark:text-white/75'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 text-[#FF1935] shrink-0" />
                            <span className="truncate">{sub.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div
                      className={`pt-6 mt-7 border-t flex items-center justify-between text-xs font-bold ${
                        isFlagship
                          ? 'border-white/12 text-white'
                          : 'border-[#E4E5E7] dark:border-white/10 text-[#101114] dark:text-white'
                      }`}
                    >
                      <span>{svc.turnaround}</span>
                      <span className="text-[#FF1935] inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                        Explore Service
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>

          {/* Remaining 5 Services + Flexible Growth Plans Companion Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {secondaryServices.map((svc, idx) => {
              const Icon = SERVICE_ICON_MAP[svc.slug] || Layers;
              return (
                <Reveal key={svc.slug} delay={(idx % 3) * 0.05}>
                  <Link
                    to={`/services/${svc.slug}`}
                    className="group h-full bg-white dark:bg-[#12151E] text-[#101114] dark:text-white border border-[#E4E5E7] dark:border-white/10 hover:border-[#FF1935]/40 rounded-3xl p-7 flex flex-col justify-between transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-2xl bg-[#F6F6F4] dark:bg-white/8 text-[#101114] dark:text-white group-hover:bg-[#FF1935] group-hover:text-white flex items-center justify-center transition-colors">
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="font-mono text-xs font-bold text-[#FF1935]">
                              {svc.number} · {svc.group}
                            </span>
                            <p className="text-[11px] text-[#5C626B] dark:text-white/55">
                              {svc.accentLabel}
                            </p>
                          </div>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-[#5C626B] dark:text-white/40 group-hover:text-[#FF1935] transition-colors" />
                      </div>

                      <h3 className="text-xl font-extrabold leading-snug">{svc.title}</h3>
                      <p className="text-sm text-[#5C626B] dark:text-white/65 mt-2.5 leading-relaxed">
                        {svc.tagline}
                      </p>
                    </div>

                    <div className="pt-5 mt-6 border-t border-[#E4E5E7] dark:border-white/10 flex items-center justify-between text-xs font-bold">
                      <span className="text-[#5C626B] dark:text-white/60">{svc.turnaround}</span>
                      <span className="text-[#FF1935] inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                        View details
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              );
            })}

            {/* Flexible Engagement Model Companion Card */}
            <Reveal delay={0.12}>
              <Link
                to="/growth-plans"
                className="group h-full bg-[#101114] dark:bg-[#151924] text-white border border-[#101114] dark:border-white/12 hover:border-[#FF1935] rounded-3xl p-7 flex flex-col justify-between transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-[#FF1935]/15 text-[#FF1935] flex items-center justify-center">
                        <TrendingUp className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="font-mono text-xs font-bold text-[#FF1935]">
                          Engagement Model
                        </span>
                        <p className="text-[11px] text-white/55">Ongoing Partnerships</p>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#FF1935]" />
                  </div>

                  <h3 className="text-xl font-extrabold leading-snug">Flexible Growth Plans</h3>
                  <p className="text-sm text-white/70 mt-2.5 leading-relaxed">
                    Need continuous website care, marketing execution, or ongoing AI and software
                    support? Explore our three tailored monthly partnership models.
                  </p>
                </div>

                <div className="pt-5 mt-6 border-t border-white/12 flex items-center justify-between text-xs font-bold">
                  <span className="text-white/60">Business · Growth · Tech & AI</span>
                  <span className="text-[#FF1935] inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    View Growth Plans
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4. FEATURED AI SOLUTIONS + INTERACTIVE WORKFLOW DIAGRAM */}
      <section
        id="ai-solutions-section"
        className="w-full py-20 lg:py-24 bg-white dark:bg-[#0B0D12] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 space-y-12">
          <Reveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-3xl">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                  Featured AI Solutions
                </p>
                <h2 className="text-3xl sm:text-5xl font-extrabold text-[#101114] dark:text-white mt-2 tracking-tight">
                  Less manual work. More room to grow.
                </h2>
                <p className="text-base text-[#5C626B] dark:text-white/65 mt-3 max-w-2xl leading-relaxed">
                  Move past hype and start with practical, controlled automations built around real
                  customer enquiries, CRM records, and daily team operations.
                </p>
              </div>
              <Link
                to="/solutions"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#101114] dark:bg-white text-white dark:text-[#101114] text-sm font-bold hover:bg-[#FF1935] dark:hover:bg-[#FF1935] dark:hover:text-white transition-colors self-start md:self-auto"
              >
                Discover What You Can Automate
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {featuredSolutions.map((sol, idx) => (
              <Reveal key={sol.slug} delay={idx * 0.05}>
                <Link
                  to={`/solutions/${sol.slug}`}
                  className="group h-full bg-[#F6F6F4] dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 hover:border-[#FF1935]/45 rounded-2xl p-6 flex flex-col justify-between transition-all hover:-translate-y-0.5"
                >
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                      {sol.kicker}
                    </p>
                    <h3 className="text-lg font-extrabold text-[#101114] dark:text-white mt-2 group-hover:text-[#FF1935] transition-colors">
                      {sol.title}
                    </h3>
                    <p className="text-sm text-[#5C626B] dark:text-white/65 mt-2.5 leading-relaxed">
                      {sol.summary}
                    </p>
                  </div>
                  <div className="pt-5 mt-5 border-t border-[#E4E5E7] dark:border-white/10 flex items-center justify-between text-xs font-bold text-[#101114] dark:text-white">
                    <span>Explore workflow</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#FF1935] group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>

          {/* Interactive 6-Step Agentic Workflow Diagram */}
          <Reveal>
            <div className="rounded-3xl bg-[#101114] text-white border border-white/10 p-6 sm:p-10">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                    How a Controlled AI Agent Works
                  </p>
                  <h3 className="text-2xl sm:text-3xl font-extrabold mt-1.5">
                    Transparent steps from enquiry to human escalation
                  </h3>
                </div>
                <p className="text-xs text-white/60 max-w-md">
                  Select any stage below to inspect how business rules, software integrations, and
                  human approval keep your automation safe and predictable.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {WORKFLOW_STEPS.map((item, idx) => {
                  const active = activeWorkflowStep === idx;
                  return (
                    <button
                      key={item.step}
                      type="button"
                      onClick={() => setActiveWorkflowStep(idx)}
                      className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#FF1935] text-white border-[#FF1935] shadow-lg'
                          : 'bg-white/5 text-white/80 border-white/10 hover:border-white/30 hover:bg-white/8'
                      }`}
                    >
                      <span
                        className={`font-mono text-[11px] font-bold block ${
                          active ? 'text-white/90' : 'text-[#FF1935]'
                        }`}
                      >
                        {item.step}
                      </span>
                      <span className="text-xs sm:text-sm font-bold mt-1 block leading-snug">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 rounded-2xl bg-white/5 border border-white/10 p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-8 space-y-2">
                  <p className="font-mono text-xs font-bold text-[#FF1935]">
                    Step {WORKFLOW_STEPS[activeWorkflowStep].step} ·{' '}
                    {WORKFLOW_STEPS[activeWorkflowStep].label}
                  </p>
                  <h4 className="text-xl sm:text-2xl font-extrabold text-white">
                    {WORKFLOW_STEPS[activeWorkflowStep].title}
                  </h4>
                  <p className="text-sm sm:text-base text-white/75 leading-relaxed">
                    {WORKFLOW_STEPS[activeWorkflowStep].detail}
                  </p>
                </div>
                <div className="lg:col-span-4 rounded-xl bg-white/5 border border-white/10 p-4 flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#FF1935] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-white">
                      Built-in Control
                    </p>
                    <p className="text-xs text-white/70 mt-1 leading-relaxed">
                      {WORKFLOW_STEPS[activeWorkflowStep].safeguard}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 5. FEATURED WORK */}
      <section
        id="featured-work-section"
        className="w-full py-20 lg:py-24 bg-[#F6F6F4] dark:bg-[#0A0C11] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10">
          <Reveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-3xl">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                  Selected Work &amp; Concept Demonstrations
                </p>
                <h2 className="text-3xl sm:text-5xl font-extrabold text-[#101114] dark:text-white mt-2 tracking-tight">
                  Good ideas. Thoughtful execution.
                </h2>
              </div>
              <Link
                to="/work"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#101114] dark:bg-white text-white dark:text-[#101114] text-sm font-bold hover:bg-[#FF1935] dark:hover:bg-[#FF1935] dark:hover:text-white transition-colors self-start md:self-auto"
              >
                Explore All Work
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-7">
            {featuredProjects.map((project, idx) => {
              const hasBeforeAfter =
                (project.enableBeforeAfter ?? Boolean(project.beforeImage && project.afterImage)) &&
                Boolean(project.beforeImage && project.afterImage);
              return (
                <Reveal key={project.id} delay={(idx % 3) * 0.06}>
                  <div className="group h-full bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 hover:border-[#FF1935]/40 rounded-3xl overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl">
                    <Link
                      to={`/work/${project.slug}`}
                      className="relative aspect-[16/10] bg-[#101114] overflow-hidden block"
                    >
                      <MediaImage
                        src={project.coverImage}
                        alt={project.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute top-3.5 right-3.5 font-mono text-xs font-bold text-white bg-[#101114]/85 px-2.5 py-1 rounded-lg">
                        {project.year}
                      </span>
                      {hasBeforeAfter && (
                        <span className="absolute bottom-3.5 left-3.5 text-[11px] font-bold uppercase tracking-[0.1em] text-white bg-[#FF1935]/95 px-2.5 py-1 rounded-lg">
                          Before / After Interactive
                        </span>
                      )}
                    </Link>

                    <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#FF1935]">
                          {project.category} · {project.industry}
                        </p>
                        <Link to={`/work/${project.slug}`}>
                          <h3 className="text-xl font-extrabold text-[#101114] dark:text-white mt-2 group-hover:text-[#FF1935] transition-colors leading-snug">
                            {project.title}
                          </h3>
                        </Link>
                        <p className="text-sm text-[#5C626B] dark:text-white/65 mt-2.5 line-clamp-2 leading-relaxed">
                          {project.summary}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#E4E5E7] dark:border-white/10 space-y-4">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#5C626B] dark:text-white/55 font-medium">
                            Typical Project Investment
                          </span>
                          <span className="font-mono font-bold text-[#101114] dark:text-white tabular-nums">
                            {project.estimatedCost || 'Tailored quotation'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setQuoteProject(project)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#101114] dark:hover:bg-white dark:hover:text-[#101114] transition-colors cursor-pointer"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            Request Similar Scope
                          </button>
                          <Link
                            to={`/work/${project.slug}`}
                            className="inline-flex items-center justify-center gap-1 px-4 py-2.5 rounded-full border border-[#E4E5E7] dark:border-white/15 text-xs font-bold text-[#101114] dark:text-white hover:border-[#101114] dark:hover:border-white transition-colors"
                          >
                            Details
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. HOW WE WORK (5 STAGES) */}
      <section
        id="how-we-work-section"
        className="w-full py-20 lg:py-24 bg-[#F6F6F4] dark:bg-[#0A0C11] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10">
          <Reveal>
            <div className="max-w-3xl mb-12">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                How We Work
              </p>
              <h2 className="text-3xl sm:text-5xl font-extrabold text-[#101114] dark:text-white mt-2 tracking-tight">
                From first conversation to lasting improvement.
              </h2>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-2.5">
              {HOW_WE_WORK_STAGES.map((item, idx) => (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setActiveProcess(idx)}
                  className={`w-full text-left p-5 rounded-2xl border transition-all cursor-pointer ${
                    activeProcess === idx
                      ? 'bg-[#101114] dark:bg-[#FF1935] text-white border-[#101114] dark:border-[#FF1935] shadow-md'
                      : 'bg-white dark:bg-[#12151E] text-[#101114] dark:text-white border-[#E4E5E7] dark:border-white/10 hover:border-[#FF1935]/40'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`font-mono text-xs font-bold ${
                        activeProcess === idx ? 'text-white' : 'text-[#FF1935]'
                      }`}
                    >
                      {item.step}
                    </span>
                    <span className="font-display font-bold text-base">{item.title}</span>
                  </div>
                </button>
              ))}
            </div>

            <div className="lg:col-span-7 bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 rounded-3xl p-8 lg:p-12 shadow-sm">
              <span className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                Stage {HOW_WE_WORK_STAGES[activeProcess].step} of 05
              </span>
              <h3 className="text-2xl sm:text-4xl font-extrabold text-[#101114] dark:text-white mt-3">
                {HOW_WE_WORK_STAGES[activeProcess].title}
              </h3>
              <p className="text-base text-[#5C626B] dark:text-white/70 mt-4 leading-relaxed">
                {HOW_WE_WORK_STAGES[activeProcess].summary}
              </p>
              <div className="mt-8 pt-6 border-t border-[#E4E5E7] dark:border-white/10 flex items-center gap-3">
                <Check className="w-5 h-5 text-[#FF1935] shrink-0" />
                <p className="text-sm font-bold text-[#101114] dark:text-white">
                  Key Output: {HOW_WE_WORK_STAGES[activeProcess].deliverable}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. INDUSTRIES (8 SECTORS) */}
      <section
        id="industries-section"
        className="w-full py-20 lg:py-24 bg-white dark:bg-[#0B0D12] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 space-y-16">
          <div>
            <Reveal>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
                <div className="max-w-3xl">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                    Industries We Support
                  </p>
                  <h2 className="text-3xl sm:text-5xl font-extrabold text-[#101114] dark:text-white mt-2 tracking-tight">
                    Technology and creativity for the way you work.
                  </h2>
                </div>
                <Link
                  to="/industries"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#101114] dark:text-white hover:text-[#FF1935] shrink-0"
                >
                  Explore all industries
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
              {REACHWICK_INDUSTRIES.map((ind, idx) => (
                <Reveal key={ind.name} delay={(idx % 4) * 0.04}>
                  <div className="h-full bg-[#F6F6F4] dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 rounded-2xl p-6 flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <h3 className="text-lg font-extrabold text-[#101114] dark:text-white">
                        {ind.name}
                      </h3>
                      <p className="text-xs text-[#5C626B] dark:text-white/65 leading-relaxed">
                        {ind.challenge}
                      </p>
                      <p className="text-xs text-[#101114]/85 dark:text-white/80 leading-relaxed pt-1">
                        <span className="font-bold text-[#FF1935]">How we help: </span>
                        {ind.solution}
                      </p>
                    </div>
                    <p className="text-[11px] font-semibold text-[#5C626B] dark:text-white/50 pt-4 mt-5 border-t border-[#E4E5E7] dark:border-white/10">
                      {ind.services.join(' · ')}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          {/* 9. ENGAGEMENT MODELS */}
          <div className="pt-8 border-t border-[#E4E5E7] dark:border-white/10">
            <Reveal>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                <div className="max-w-3xl">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                    Engagement Models
                  </p>
                  <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white mt-2 tracking-tight">
                    Work with us in a way that suits your business.
                  </h2>
                </div>
                <Link
                  to="/growth-plans"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#101114] dark:text-white hover:text-[#FF1935] shrink-0"
                >
                  Compare Growth Plans
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {ENGAGEMENT_MODELS.map((model, idx) => (
                <Reveal key={model.title} delay={idx * 0.06}>
                  <div className="h-full bg-[#F6F6F4] dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 rounded-3xl p-7 flex flex-col justify-between">
                    <div>
                      <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                        0{idx + 1} · {model.subtitle}
                      </p>
                      <h3 className="text-xl font-extrabold text-[#101114] dark:text-white mt-2">
                        {model.title}
                      </h3>
                      <p className="text-sm text-[#5C626B] dark:text-white/65 mt-3 leading-relaxed">
                        {model.description}
                      </p>
                    </div>
                    <ul className="space-y-2 pt-5 mt-6 border-t border-[#E4E5E7] dark:border-white/10">
                      {model.points.map((pt) => (
                        <li
                          key={pt}
                          className="flex items-start gap-2 text-xs text-[#101114]/80 dark:text-white/75"
                        >
                          <Check className="w-3.5 h-3.5 text-[#FF1935] shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          {/* 10. TESTIMONIALS (Shown ONLY when genuine verified testimonials exist) */}
          {activeTestimonial && (
            <Reveal>
              <div className="bg-[#101114] text-white border border-white/10 rounded-3xl p-8 sm:p-14">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                      Client Feedback
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">
                      What our clients say
                    </h2>
                  </div>
                  {REACHWICK_TESTIMONIALS.length > 1 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setTestimonialIdx(
                            (i) =>
                              (i - 1 + REACHWICK_TESTIMONIALS.length) %
                              REACHWICK_TESTIMONIALS.length
                          )
                        }
                        aria-label="Previous testimonial"
                        className="w-10 h-10 rounded-full border border-white/15 flex items-center justify-center hover:border-[#FF1935] transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTestimonialIdx((i) => (i + 1) % REACHWICK_TESTIMONIALS.length)
                        }
                        aria-label="Next testimonial"
                        className="w-10 h-10 rounded-full border border-white/15 flex items-center justify-center hover:border-[#FF1935] transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <Quote className="w-8 h-8 text-[#FF1935] mb-5" />
                <blockquote className="text-xl sm:text-3xl font-display font-bold leading-snug max-w-5xl">
                  “{activeTestimonial.quote}”
                </blockquote>
                <div className="mt-8 pt-6 border-t border-white/10">
                  <p className="font-bold text-white">{activeTestimonial.author}</p>
                  <p className="text-sm text-white/60">
                    {activeTestimonial.role}, {activeTestimonial.company}
                  </p>
                </div>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* 11. LATEST INSIGHTS */}
      <section
        id="insights-section"
        className="w-full py-20 lg:py-24 bg-[#F6F6F4] dark:bg-[#0A0C11] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10">
          <Reveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                  ReachWick Insights
                </p>
                <h2 className="text-3xl sm:text-5xl font-extrabold text-[#101114] dark:text-white mt-2 tracking-tight">
                  Ideas for smarter business.
                </h2>
              </div>
              <Link
                to="/insights"
                className="inline-flex items-center gap-2 text-sm font-bold text-[#101114] dark:text-white hover:text-[#FF1935]"
              >
                Read all insights
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {latestBlogs.map((post, idx) => (
              <Reveal key={post.id} delay={idx * 0.06}>
                <Link
                  to={`/insights/${post.slug}`}
                  className="group h-full bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 hover:border-[#FF1935]/40 rounded-3xl overflow-hidden flex flex-col transition-all hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div className="aspect-[16/10] bg-[#101114] overflow-hidden">
                    <MediaImage
                      src={post.coverImage}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#5C626B] dark:text-white/55">
                        <span className="text-[#FF1935]">{post.category}</span> · {post.readTime}
                      </p>
                      <h3 className="text-lg font-extrabold text-[#101114] dark:text-white mt-2 group-hover:text-[#FF1935] transition-colors leading-snug">
                        {post.title}
                      </h3>
                      <p className="text-sm text-[#5C626B] dark:text-white/65 mt-2.5 line-clamp-2 leading-relaxed">
                        {post.excerpt}
                      </p>
                    </div>
                    <div className="pt-5 mt-5 border-t border-[#E4E5E7] dark:border-white/10 flex items-center justify-between text-xs text-[#5C626B] dark:text-white/55">
                      <span>{post.authorName}</span>
                      <span>{formatRecordDate(post.createdAt)}</span>
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 12. FINAL CONVERSION BAND */}
      <section
        id="final-cta-section"
        className="w-full py-20 lg:py-24 bg-[#101114] text-white"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10">
          <Reveal>
            <div className="max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                Start the Conversation
              </p>
              <h2 className="text-3xl sm:text-5xl font-extrabold mt-3 leading-tight tracking-tight">
                What would you like your business to do better?
              </h2>
              <p className="text-base sm:text-lg text-white/70 mt-4 leading-relaxed">
                Whether you want to automate repetitive enquiries with AI, build bespoke software,
                launch a stronger small business website, or design a cohesive commercial fleet — let
                us talk through practical next steps.
              </p>
              <div className="flex flex-wrap items-center gap-4 mt-8">
                <Link
                  to="/book-a-call"
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors"
                >
                  Book a Discovery Call
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-full bg-white/10 border border-white/20 text-white text-sm font-bold hover:border-[#FF1935] hover:bg-[#FF1935]/15 transition-colors"
                >
                  Send Us a Message
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <QuoteProjectModal project={quoteProject} onClose={() => setQuoteProject(null)} />
    </div>
  );
}
