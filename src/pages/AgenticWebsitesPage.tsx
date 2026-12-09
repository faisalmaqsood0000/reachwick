import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  Briefcase,
  Building2,
  CalendarClock,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  Database,
  Globe,
  Hammer,
  HelpCircle,
  Info,
  Layers,
  Lock,
  Mail,
  MessageCircle,
  MessageSquare,
  Mic,
  RefreshCw,
  Rocket,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  UserCheck,
  Workflow,
  Wrench,
} from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { AGENCY_CONTACT } from '../data/agencyData';
import { AgenticHeroControlCentre } from '../components/AgenticHeroControlCentre';
import { AgenticWorkflowExplorer } from '../components/AgenticWorkflowExplorer';
import { AgenticLiveSimulation } from '../components/AgenticLiveSimulation';
import { SmoothAccordionPanel } from '../components/SmoothAccordionPanel';

const PAGE_TITLE = 'Agentic Websites | Intelligent Business Websites UK | ReachWick';
const PAGE_DESCRIPTION =
  'Discover Agentic Websites by ReachWick. Connect your website with AI customer assistance, lead management, booking and intelligent business automation.';
const CANONICAL_URL = 'https://reachwick.co.uk/solutions/agentic-websites';

const COMPARISON_ROWS = [
  {
    traditional: 'Presents business information',
    agentic: 'Connects information with business actions',
  },
  {
    traditional: 'Standard contact forms',
    agentic: 'AI-assisted enquiry handling',
  },
  {
    traditional: 'Manual customer follow-ups',
    agentic: 'Configured follow-up workflows',
  },
  {
    traditional: 'Manual appointment coordination',
    agentic: 'Connected booking processes',
  },
  {
    traditional: 'Separate business tools',
    agentic: 'Integrated business systems',
  },
  {
    traditional: 'Manual prospect research',
    agentic: 'Assisted prospect discovery',
  },
  {
    traditional: 'Standard website analytics',
    agentic: 'Connected activity reporting',
  },
];

const CORE_WEBSITE_MODULE = {
  number: '01',
  group: 'Core Foundation',
  title: 'Core Website',
  description:
    'Professional business website development and a customer-facing digital experience.',
  icon: Globe,
};

const CONFIGURABLE_MODULES = [
  {
    number: '02',
    group: 'Customer Assistance',
    title: 'AI Chat Assistant',
    description:
      'AI-assisted website interactions, customer questions and enquiry capture.',
    icon: MessageSquare,
  },
  {
    number: '03',
    group: 'Customer Assistance',
    title: 'AI Voice Assistant',
    description:
      'Voice-based customer assistance where supported and configured.',
    icon: Mic,
  },
  {
    number: '04',
    group: 'Acquisition',
    title: 'Prospect Discovery',
    description:
      'Research relevant business opportunities using approved data sources and targeting criteria.',
    icon: Search,
  },
  {
    number: '05',
    group: 'Acquisition',
    title: 'Outreach Automation',
    description:
      'Connect approved communication channels with configured outreach workflows.',
    icon: Send,
  },
  {
    number: '06',
    group: 'Engagement',
    title: 'Intelligent Follow-Ups',
    description:
      'Support customer conversations through scheduled and event-based follow-up processes.',
    icon: RefreshCw,
  },
  {
    number: '07',
    group: 'Operations',
    title: 'Appointment Booking',
    description:
      'Connect customer interactions with supported appointment and booking systems.',
    icon: CalendarClock,
  },
  {
    number: '08',
    group: 'Operations',
    title: 'Lead & CRM Management',
    description:
      'Capture and organise relevant customer information within connected business tools.',
    icon: Database,
  },
  {
    number: '09',
    group: 'Retention',
    title: 'Customer Re-engagement',
    description:
      'Reconnect with existing customers where appropriate permissions and communication requirements are satisfied.',
    icon: Mail,
  },
  {
    number: '10',
    group: 'Visibility',
    title: 'Business Reporting',
    description:
      'Bring relevant customer activity and workflow information into structured summaries.',
    icon: BarChart3,
  },
  {
    number: '11',
    group: 'Governance',
    title: 'Human Oversight',
    description:
      'Define permissions, approval stages, escalation rules and automation boundaries.',
    icon: ShieldCheck,
  },
];

const BUSINESS_USE_CASES = [
  {
    title: 'Trades & Local Services',
    description:
      'Support service enquiries, quotation requests, appointments and customer follow-ups.',
    flow: ['Enquiry Intake', 'Quote Request', 'Follow-Up'],
    icon: Wrench,
  },
  {
    title: 'Wrap Shops & Signmakers',
    description:
      'Collect vehicle details, organise design enquiries and connect customer communications.',
    flow: ['Vehicle Details', 'Design Brief', 'Client Comms'],
    icon: Car,
  },
  {
    title: 'Professional Services',
    description:
      'Support enquiry qualification, consultations and client onboarding.',
    flow: ['Qualification', 'Consultation', 'Onboarding'],
    icon: Briefcase,
  },
  {
    title: 'E-commerce Businesses',
    description:
      'Assist with product enquiries, customer interactions and appropriate re-engagement.',
    flow: ['Product Help', 'Customer Assist', 'Re-engagement'],
    icon: ShoppingBag,
  },
  {
    title: 'Agencies & B2B Companies',
    description:
      'Support prospect research, lead management and sales follow-up processes.',
    flow: ['Prospect Research', 'CRM Sync', 'Sales Follow-Up'],
    icon: Building2,
  },
  {
    title: 'Appointment-Based Businesses',
    description:
      'Connect customer assistance with appointment requests, reminders and booking workflows.',
    flow: ['Visitor Assist', 'Booking Request', 'Reminders'],
    icon: CalendarClock,
  },
];

const INTEGRATION_CATEGORIES = [
  {
    id: 'crm',
    title: 'Customer Relationship Management',
    role: 'Centralised contact records',
    detail:
      'Structured capture and synchronisation of enquiry details, service interest and conversation context with supported CRM systems.',
    icon: Database,
  },
  {
    id: 'calendar-booking',
    title: 'Calendar & Booking',
    role: 'Appointment coordination',
    detail:
      'Connects customer availability requests with supported booking calendars, consultation slots and reminder workflows.',
    icon: CalendarClock,
  },
  {
    id: 'email-communication',
    title: 'Email Communication',
    role: 'Approved email workflows',
    detail:
      'Supports confirmations, follow-ups and permitted outreach through approved business email channels.',
    icon: Mail,
  },
  {
    id: 'messaging',
    title: 'Messaging',
    role: 'Conversational channels',
    detail:
      'Connects configured website chat and supported messaging channels with routing rules and human handover.',
    icon: MessageCircle,
  },
  {
    id: 'ai-models',
    title: 'AI Models',
    role: 'Scoped intelligence layer',
    detail:
      'Applies selected AI models within approved business knowledge boundaries, usage limits and human oversight rules.',
    icon: Bot,
  },
  {
    id: 'business-reporting',
    title: 'Business Reporting',
    role: 'Operational summaries',
    detail:
      'Brings enquiries, appointment activity and workflow outcomes into clear, structured summaries for your team.',
    icon: BarChart3,
  },
  {
    id: 'website-platforms',
    title: 'Website Platforms',
    role: 'New or existing websites',
    detail:
      'Built as a new Agentic Website or assessed for integration alongside compatible existing website platforms.',
    icon: Globe,
  },
  {
    id: 'automation-tools',
    title: 'Automation Tools',
    role: 'Connected workflow routing',
    detail:
      'Orchestrates triggers, approval gates, notifications and handovers between your website and operational tools.',
    icon: Workflow,
  },
];

const BUSINESS_BENEFITS = [
  {
    benefit: 'Less Repetitive Work',
    explanation: 'Reduce unnecessary manual handling of routine customer interactions.',
  },
  {
    benefit: 'More Consistent Follow-Ups',
    explanation: 'Configure processes that help keep customer conversations moving.',
  },
  {
    benefit: 'Extended Customer Assistance',
    explanation: 'Support customer interactions outside normal working hours where configured.',
  },
  {
    benefit: 'Connected Information',
    explanation: 'Bring relevant customer activity into connected business tools.',
  },
  {
    benefit: 'Better Business Visibility',
    explanation: 'Understand enquiries, appointments and workflow activity through structured reporting.',
  },
  {
    benefit: 'Human Oversight',
    explanation: 'Define permissions, approval requirements and escalation rules.',
  },
];

const ONBOARDING_STEPS = [
  {
    number: '01',
    title: 'Choose Your Requirements',
    description:
      'Discuss your business objectives, current website, customer interactions and required product capabilities.',
    icon: Search,
  },
  {
    number: '02',
    title: 'Configure Your Product',
    description:
      'Agree the appropriate modules, integrations, commercial terms and automation boundaries.',
    icon: SlidersHorizontal,
  },
  {
    number: '03',
    title: 'Build & Connect',
    description:
      'Develop or extend your website and configure the agreed product functionality.',
    icon: Hammer,
  },
  {
    number: '04',
    title: 'Test & Launch',
    description:
      'Review customer journeys, permissions, integrations and workflow behaviour before deployment.',
    icon: Rocket,
  },
  {
    number: '05',
    title: 'Manage & Improve',
    description:
      'Review ongoing usage, operating requirements, support and agreed product improvements.',
    icon: RefreshCw,
  },
];

interface ProposedPlan {
  id: string;
  tier: string;
  name: string;
  audience: string;
  features: string[];
  commercialModel: string;
  ctaLabel: string;
  ctaHref: string;
  emphasizedSurface?: boolean;
}

const PROPOSED_PLANS: ProposedPlan[] = [
  {
    id: 'essential',
    tier: 'Proposed Configuration 01',
    name: 'Agentic Essential',
    audience:
      'For small and local businesses looking to connect their website with intelligent customer interactions.',
    features: [
      'Professional business website',
      'AI website chat assistant',
      'Intelligent enquiry capture',
      'Appointment booking integration',
      'Basic activity reporting',
    ],
    commercialModel: 'Initial setup + recurring subscription',
    ctaLabel: 'Discuss Essential',
    ctaHref: '/contact?service=Agentic+Websites&plan=essential',
  },
  {
    id: 'growth',
    tier: 'Proposed Configuration 02',
    name: 'Agentic Growth',
    audience:
      'For businesses looking to connect customer acquisition, lead management and engagement processes.',
    features: [
      'Essential capabilities',
      'Prospect discovery workflows',
      'Approved outreach automation',
      'Intelligent follow-ups',
      'CRM integration',
      'Customer re-engagement',
      'Advanced activity reporting',
    ],
    commercialModel: 'Initial setup + recurring subscription',
    ctaLabel: 'Discuss Growth',
    ctaHref: '/contact?service=Agentic+Websites&plan=growth',
    emphasizedSurface: true,
  },
  {
    id: 'business',
    tier: 'Proposed Configuration 03',
    name: 'Agentic Business',
    audience:
      'For businesses requiring more advanced connected operations and integrations.',
    features: [
      'Growth capabilities',
      'AI voice assistance',
      'Advanced business workflows',
      'Custom integrations',
      'Human approval controls',
      'Custom reporting',
      'Agreed ongoing support',
    ],
    commercialModel: 'Custom setup + recurring subscription',
    ctaLabel: 'Discuss Business',
    ctaHref: '/contact?service=Agentic+Websites&plan=business',
  },
];

const ONGOING_COST_ITEMS = [
  'Hosting',
  'AI model usage',
  'Voice minutes',
  'Communication services',
  'Third-party subscriptions',
  'Automation usage',
  'Maintenance and support',
];

const AGENTIC_FAQS = [
  {
    q: 'What is an Agentic Website?',
    a: "Agentic Websites is ReachWick's managed technology product, combining professional website development with AI-assisted customer interactions and configurable business automation.",
  },
  {
    q: 'How is it different from a traditional website?',
    a: 'An Agentic Website extends a conventional website by connecting customer interactions with business actions such as enquiry handling, lead management, booking, follow-ups and reporting.',
  },
  {
    q: 'Can it find customers automatically?',
    a: 'Configured prospect discovery workflows can support research and identification of relevant business opportunities using approved sources and agreed targeting criteria. Actual functionality depends on the selected tools and applicable legal requirements.',
  },
  {
    q: 'Does it replace SEO and paid advertising?',
    a: 'No. Agentic workflows can support additional customer acquisition and engagement channels, but search visibility, advertising and other marketing activities may remain valuable.',
  },
  {
    q: 'Can I upgrade my existing website?',
    a: 'We assess your existing website and technology to determine which AI and automation capabilities can be integrated without necessarily rebuilding everything.',
  },
  {
    q: 'Can it contact my existing customers?',
    a: 'Customer re-engagement workflows can be configured where appropriate permissions, communication preferences and applicable legal requirements are satisfied.',
  },
  {
    q: 'Can I control what the AI does?',
    a: 'Workflows can be configured around agreed permissions, approval stages, escalation rules and human oversight.',
  },
  {
    q: 'Will it replace my employees?',
    a: 'The product is intended to support your team by reducing repetitive work and improving connected business processes rather than automatically replacing employees.',
  },
  {
    q: 'How much does an Agentic Website cost?',
    a: 'Pricing depends on the selected configuration, website requirements, AI modules, integrations and operating requirements. Setup and recurring costs are confirmed before work begins.',
  },
  {
    q: 'Are there ongoing monthly costs?',
    a: 'Depending on your configuration, ongoing costs may include the managed product subscription, hosting, AI usage, communication services, third-party platforms and support.',
  },
  {
    q: 'Can I change my product plan later?',
    a: 'Changes to your configuration, modules or usage requirements can be discussed as your business evolves. Availability, compatibility and any additional costs are assessed before changes are agreed.',
  },
  {
    q: 'Who owns my website and business data?',
    a: 'Website ownership, intellectual property, customer data access, export rights and third-party software licensing are defined in the agreed commercial terms before onboarding.',
  },
  {
    q: 'What happens if I cancel my subscription?',
    a: 'Cancellation arrangements, website continuity, data export, third-party services and access to automation capabilities are governed by the agreed subscription terms. These arrangements are explained before purchase.',
  },
  {
    q: 'How is customer data handled?',
    a: 'Data handling requirements, permissions, connected providers and applicable privacy obligations are assessed during product configuration. Specific safeguards depend on the agreed implementation.',
  },
  {
    q: 'How long does onboarding take?',
    a: 'Onboarding timelines depend on the website scope, selected modules, integrations and testing requirements. An estimated timeline is agreed before implementation begins.',
  },
];

const SERVICE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Service',
  name: 'Agentic Websites',
  serviceType: 'Intelligent Business Websites & AI Workflow Automation',
  provider: {
    '@type': 'Organization',
    name: 'ReachWick',
    url: 'https://reachwick.co.uk',
    email: AGENCY_CONTACT.email,
    telephone: AGENCY_CONTACT.phoneHref,
  },
  areaServed: {
    '@type': 'Country',
    name: 'United Kingdom',
  },
  url: CANONICAL_URL,
  description: PAGE_DESCRIPTION,
};

const FAQ_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: AGENTIC_FAQS.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.a,
    },
  })),
};

export function AgenticWebsitesPage() {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    INTEGRATION_CATEGORIES[0].id
  );
  const [openFaqs, setOpenFaqs] = useState<Record<number, boolean>>({ 0: true });

  useEffect(() => {
    const previousTitle = document.title;
    document.title = PAGE_TITLE;

    const metaDesc = document.querySelector('meta[name="description"]');
    const previousDesc = metaDesc?.getAttribute('content') ?? null;
    if (metaDesc) {
      metaDesc.setAttribute('content', PAGE_DESCRIPTION);
    }

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    const createdCanonical = !canonical;
    const previousCanonicalHref = canonical?.getAttribute('href') ?? null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = CANONICAL_URL;

    return () => {
      document.title = previousTitle;
      if (metaDesc && previousDesc !== null) {
        metaDesc.setAttribute('content', previousDesc);
      }
      if (canonical) {
        if (createdCanonical) {
          canonical.remove();
        } else if (previousCanonicalHref !== null) {
          canonical.setAttribute('href', previousCanonicalHref);
        }
      }
    };
  }, []);

  const scrollToSection = (sectionId: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    e.preventDefault();
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `/solutions/agentic-websites#${sectionId}`);
    }
  };

  const toggleFaq = (idx: number) => {
    setOpenFaqs((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const allFaqsOpen = AGENTIC_FAQS.every((_, idx) => Boolean(openFaqs[idx]));

  const toggleAllFaqs = () => {
    if (allFaqsOpen) {
      setOpenFaqs({ 0: true });
    } else {
      const next: Record<number, boolean> = {};
      AGENTIC_FAQS.forEach((_, idx) => {
        next[idx] = true;
      });
      setOpenFaqs(next);
    }
  };

  const activeCategory =
    INTEGRATION_CATEGORIES.find((cat) => cat.id === selectedCategoryId) ??
    INTEGRATION_CATEGORIES[0];
  const ActiveCategoryIcon = activeCategory.icon;
  const CoreWebsiteIcon = CORE_WEBSITE_MODULE.icon;

  const focusLight =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0B0D12]';
  const focusDark =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101114]';

  return (
    <div className="w-full overflow-x-hidden">
      {/* Structured Data (JSON-LD) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(SERVICE_SCHEMA) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_SCHEMA) }}
      />

      {/* 01 & 02. BREADCRUMB + PRODUCT HERO */}
      <section
        id="agentic-hero"
        className="relative w-full bg-[#101114] text-white border-b border-white/10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.1]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />

        <div className="relative z-10 w-full max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12 pt-8 pb-14 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-20">
          {/* 01. Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="mb-8 flex flex-wrap items-center gap-2 text-xs font-medium text-white/55"
          >
            <Link to="/" className={`hover:text-white transition-colors rounded-sm ${focusDark}`}>
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-white/35" aria-hidden="true" />
            <Link
              to="/solutions"
              className={`hover:text-white transition-colors rounded-sm ${focusDark}`}
            >
              Solutions
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-white/35" aria-hidden="true" />
            <span className="text-white font-semibold" aria-current="page">
              Agentic Websites
            </span>
          </nav>

          {/* 02. Product Hero Two-Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start lg:items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF1935]">
                AGENTIC WEBSITES BY REACHWICK
              </p>

              <div className="space-y-2.5">
                <h1 className="text-4xl sm:text-5xl xl:text-[60px] font-extrabold text-white leading-[1.02] tracking-tight">
                  Agentic Websites
                </h1>
                <p className="text-2xl sm:text-3xl xl:text-[32px] font-extrabold text-white/95 leading-[1.15] tracking-tight">
                  Your website.{' '}
                  <span className="text-[#FF1935]">An active part of your business.</span>
                </p>
              </div>

              <div className="space-y-3 max-w-xl text-base sm:text-[17px] text-white/75 leading-relaxed">
                <p>
                  More than a traditional business website. Agentic Websites combine professional
                  website development, intelligent customer interactions and configurable automation
                  within one connected system.
                </p>
                <p className="text-sm sm:text-base text-white/65">
                  From customer enquiries and appointment requests to lead management, follow-ups
                  and business reporting, build a website that supports the way your business
                  operates.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <a
                  href="#plans"
                  onClick={scrollToSection('plans')}
                  className={`inline-flex items-center gap-2.5 px-6 sm:px-7 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors motion-reduce:transition-none cursor-pointer ${focusDark}`}
                >
                  <span>Explore Product Plans</span>
                  <ArrowDown className="w-4 h-4" aria-hidden="true" />
                </a>

                <a
                  href="#product-demo"
                  onClick={scrollToSection('product-demo')}
                  className={`inline-flex items-center gap-2.5 px-6 sm:px-7 py-3.5 rounded-full border border-white/25 text-white text-sm font-bold hover:bg-white hover:text-[#101114] hover:border-white transition-colors motion-reduce:transition-none cursor-pointer ${focusDark}`}
                >
                  <span>Experience the Demo</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>

              {/* Supporting capability strip */}
              <div className="pt-6 border-t border-white/12">
                <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-white/75">
                  {[
                    'Intelligent Website',
                    'AI Assistance',
                    'Connected Workflows',
                    'Managed Product',
                  ].map((item, idx, arr) => (
                    <li key={item} className="inline-flex items-center gap-3">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-[#FF1935] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </span>
                      {idx < arr.length - 1 && (
                        <span className="text-white/25" aria-hidden="true">
                          ·
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-6">
              <AgenticHeroControlCentre />
            </div>
          </div>
        </div>
      </section>

      {/* 03. TRADITIONAL WEBSITE VS AGENTIC WEBSITE */}
      <section
        id="traditional-vs-agentic"
        className="w-full bg-white dark:bg-[#0D1018] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-20 lg:py-24 space-y-10">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF1935]">
              Beyond a Traditional Website
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#101114] dark:text-white leading-[1.1] tracking-tight">
              A website that waits. Or a website that works with you.
            </h2>
            <p className="text-base sm:text-lg text-[#555B66] dark:text-white/70 leading-relaxed">
              A traditional website provides an online presence. An Agentic Website extends that
              experience by connecting customer interactions with intelligent tools and configurable
              business workflows.
            </p>
          </div>

          {/* Factual Architectural Comparison Table */}
          <div className="rounded-2xl overflow-hidden border border-[#E4E5E7] dark:border-white/12 bg-[#FAFAFA] dark:bg-[#121621]">
            <div className="hidden sm:grid sm:grid-cols-2 bg-[#101114] text-white">
              <div className="px-6 py-4 text-xs font-bold uppercase tracking-[0.16em] text-white/65 border-r border-white/10">
                Traditional Website
              </div>
              <div className="px-6 py-4 text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                Agentic Website
              </div>
            </div>

            <div className="divide-y divide-[#E4E5E7] dark:divide-white/10">
              {COMPARISON_ROWS.map((row) => (
                <div key={row.traditional} className="grid grid-cols-1 sm:grid-cols-2">
                  <div className="px-5 sm:px-6 py-4 sm:border-r border-[#E4E5E7] dark:border-white/10 flex flex-col gap-1">
                    <span className="sm:hidden text-[10px] font-mono uppercase tracking-[0.14em] text-[#7A8190]">
                      Traditional Website
                    </span>
                    <span className="text-sm sm:text-[15px] text-[#555B66] dark:text-white/65">
                      {row.traditional}
                    </span>
                  </div>
                  <div className="px-5 sm:px-6 py-4 bg-white dark:bg-[#151A26] flex flex-col gap-1">
                    <span className="sm:hidden text-[10px] font-mono uppercase tracking-[0.14em] text-[#FF1935]">
                      Agentic Website
                    </span>
                    <span className="inline-flex items-start gap-2.5 text-sm sm:text-[15px] font-semibold text-[#101114] dark:text-white">
                      <CheckCircle2
                        className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{row.agentic}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 max-w-3xl">
            <p className="text-lg sm:text-xl font-bold text-[#101114] dark:text-white leading-snug border-l-2 border-[#FF1935] pl-5">
              Your website becomes more than a destination. It becomes a connected part of how your
              business operates.
            </p>
            <p className="text-xs text-[#555B66] dark:text-white/55 pl-5 leading-relaxed">
              Conventional websites can also support individual plugins or integrations; Agentic
              Websites bring website development, AI assistance and workflow configuration together
              within one coordinated, managed product.
            </p>
          </div>
        </div>
      </section>

      {/* 04. INTERACTIVE PRODUCT WORKFLOW */}
      <section
        id="how-it-works"
        className="w-full bg-[#101114] text-white border-b border-white/10 scroll-mt-20"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-20 lg:py-24 space-y-10">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF1935]">
              How Agentic Websites Work
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-white leading-[1.1] tracking-tight">
              From discovering opportunities to keeping you informed.
            </h2>
            <p className="text-base sm:text-lg text-white/70 leading-relaxed">
              Explore how different stages of your customer journey can be connected through
              intelligent workflows designed around your business requirements.
            </p>
          </div>

          <AgenticWorkflowExplorer />
        </div>
      </section>

      {/* 05. PRODUCT MODULES & CAPABILITIES */}
      <section
        id="product-modules"
        className="w-full bg-[#F6F6F4] dark:bg-[#0B0D12] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-20 lg:py-24 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF1935]">
                Configure Your Agentic Website
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#101114] dark:text-white leading-[1.1] tracking-tight">
                One connected product. Capabilities built around your business.
              </h2>
            </div>
            <p className="text-sm sm:text-base text-[#555B66] dark:text-white/65 max-w-md leading-relaxed">
              Select the capabilities relevant to your business rather than paying for unnecessary
              complexity. Agentic Websites is designed around a core website experience with
              configurable AI and automation modules.
            </p>
          </div>

          {/* Core Website Foundation Module */}
          <article className="rounded-2xl bg-[#101114] text-white border border-white/12 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4 max-w-2xl">
              <span className="w-11 h-11 rounded-xl bg-[#FF1935] text-white flex items-center justify-center shrink-0">
                <CoreWebsiteIcon className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-[11px] text-[#FF1935]">
                    {CORE_WEBSITE_MODULE.number}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/55">
                    {CORE_WEBSITE_MODULE.group}
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-white">
                  {CORE_WEBSITE_MODULE.title}
                </h3>
                <p className="text-sm sm:text-base text-white/75 leading-relaxed">
                  {CORE_WEBSITE_MODULE.description}
                </p>
              </div>
            </div>
            <span className="self-start md:self-center shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] px-3 py-1.5 rounded-md bg-white/[0.08] border border-white/12 text-white/80">
              Base Website Layer
            </span>
          </article>

          {/* 10 Configurable Product Modules */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 border-t border-l border-[#DCDFE5] dark:border-white/10">
            {CONFIGURABLE_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <article
                  key={mod.number}
                  className="p-6 bg-white dark:bg-[#11151F] border-r border-b border-[#DCDFE5] dark:border-white/10 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="w-9 h-9 rounded-lg bg-[#F6F6F4] dark:bg-white/[0.06] text-[#FF1935] flex items-center justify-center">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-[11px] text-[#7A8190] dark:text-white/40">
                        {mod.number}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-base font-extrabold text-[#101114] dark:text-white leading-snug">
                        {mod.title}
                      </h3>
                      <p className="text-sm text-[#555B66] dark:text-white/65 leading-relaxed">
                        {mod.description}
                      </p>
                    </div>
                  </div>

                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7A8190] dark:text-white/45 pt-3 border-t border-[#ECEDF0] dark:border-white/8">
                    {mod.group} · Configurable
                  </p>
                </article>
              );
            })}
          </div>

          <p className="text-xs text-[#555B66] dark:text-white/55 leading-relaxed">
            Each module is configured around your agreed product scope, technical compatibility and
            applicable legal requirements before implementation begins.
          </p>
        </div>
      </section>

      {/* 06. INTERACTIVE PRODUCT DEMONSTRATION */}
      <section
        id="product-demo"
        className="w-full bg-white dark:bg-[#0D1018] border-b border-[#E4E5E7] dark:border-white/10 scroll-mt-20"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-20 lg:py-24 space-y-10">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF1935]">
              Experience Agentic Websites
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#101114] dark:text-white leading-[1.1] tracking-tight">
              See the customer journey. Explore the connected system.
            </h2>
            <p className="text-base sm:text-lg text-[#555B66] dark:text-white/70 leading-relaxed">
              Experience how a customer interaction can move through an intelligent website and
              connected business workflow.
            </p>
          </div>

          <AgenticLiveSimulation />
        </div>
      </section>

      {/* 07. NEW WEBSITE & EXISTING WEBSITE UPGRADE */}
      <section
        id="new-or-existing-website"
        className="w-full bg-[#F6F6F4] dark:bg-[#0B0D12] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-20 lg:py-24 space-y-10">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF1935]">
              Choose Your Starting Point
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#101114] dark:text-white leading-[1.1] tracking-tight">
              Start from scratch. Or build on what you already have.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Option 01 — New Agentic Website */}
            <div className="rounded-2xl bg-[#101114] text-white border border-white/12 p-7 sm:p-9 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#FF1935] text-white flex items-center justify-center">
                    <Globe className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/50">
                    Option 01
                  </span>
                </div>

                <h3 className="text-2xl font-extrabold text-white tracking-tight">
                  New Agentic Website
                </h3>

                <p className="text-sm sm:text-base text-white/75 leading-relaxed">
                  Create a new business website with intelligent customer interactions and
                  connected workflows considered from the beginning.
                </p>

                <div className="pt-2 space-y-3">
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/50">
                    Includes, according to the agreed scope:
                  </p>
                  <ul className="space-y-2.5">
                    {[
                      'Professional website design and development',
                      'Selected AI capabilities',
                      'Connected business workflows',
                      'Relevant integrations',
                      'Product onboarding',
                    ].map((item) => (
                      <li key={item} className="flex items-center gap-2.5 text-sm text-white/85">
                        <CheckCircle2
                          className="w-4 h-4 text-[#FF1935] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div>
                <Link
                  to="/contact?service=Agentic+Websites&startingPoint=new-website"
                  className={`inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors motion-reduce:transition-none ${focusDark}`}
                >
                  <span>Build My Agentic Website</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Option 02 — Upgrade Your Existing Website */}
            <div className="rounded-2xl bg-white dark:bg-[#131722] border border-[#E4E5E7] dark:border-white/12 p-7 sm:p-9 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#F6F6F4] dark:bg-white/[0.08] text-[#FF1935] flex items-center justify-center">
                    <Layers className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#7A8190] dark:text-white/50">
                    Option 02
                  </span>
                </div>

                <h3 className="text-2xl font-extrabold text-[#101114] dark:text-white tracking-tight">
                  Upgrade Your Existing Website
                </h3>

                <p className="text-sm sm:text-base text-[#555B66] dark:text-white/75 leading-relaxed">
                  Explore how your existing website can be extended with AI assistance and business
                  automation without necessarily rebuilding everything.
                </p>

                <div className="pt-2 space-y-3">
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#7A8190] dark:text-white/50">
                    Includes, according to compatibility:
                  </p>
                  <ul className="space-y-2.5">
                    {[
                      'Existing website assessment',
                      'AI assistant integration',
                      'Connected business tools',
                      'Selected automation modules',
                      'Customer engagement workflows',
                    ].map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2.5 text-sm text-[#101114] dark:text-white/85"
                      >
                        <CheckCircle2
                          className="w-4 h-4 text-[#FF1935] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div>
                <Link
                  to="/contact?service=Agentic+Websites&startingPoint=upgrade-existing"
                  className={`inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#101114] dark:bg-white text-white dark:text-[#101114] text-sm font-bold hover:bg-[#FF1935] hover:text-white dark:hover:bg-[#FF1935] dark:hover:text-white transition-colors motion-reduce:transition-none ${focusLight}`}
                >
                  <span>Assess My Existing Website</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          <p className="text-xs text-[#555B66] dark:text-white/55 leading-relaxed">
            Compatibility depends on your current website platform, hosting setup and connected
            systems. We assess technical feasibility before recommending an upgrade or new build.
          </p>
        </div>
      </section>

      {/* 08. BUSINESS USE CASES */}
      <section
        id="business-use-cases"
        className="w-full bg-white dark:bg-[#0D1018] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-20 lg:py-24 space-y-12">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF1935]">
              Built Around Business Needs
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#101114] dark:text-white leading-[1.1] tracking-tight">
              Different businesses. Connected possibilities.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {BUSINESS_USE_CASES.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="rounded-2xl bg-[#FAFAFA] dark:bg-[#121621] border border-[#E4E5E7] dark:border-white/10 p-6 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-4">
                    <span className="w-10 h-10 rounded-xl bg-white dark:bg-white/[0.06] border border-[#E4E5E7] dark:border-white/10 text-[#FF1935] flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div className="space-y-2">
                      <h3 className="text-lg font-extrabold text-[#101114] dark:text-white">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#555B66] dark:text-white/70 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  {/* Compact Example Workflow Illustration */}
                  <div
                    className="pt-4 border-t border-[#E4E5E7] dark:border-white/10 flex flex-wrap items-center gap-1.5"
                    aria-label={`Example workflow for ${item.title}`}
                  >
                    {item.flow.map((step, i) => (
                      <React.Fragment key={step}>
                        <span className="px-2.5 py-1 rounded-md bg-white dark:bg-[#0B0D14] border border-[#E4E5E7] dark:border-white/12 font-mono text-[10px] font-semibold text-[#101114] dark:text-white/85">
                          {step}
                        </span>
                        {i < item.flow.length - 1 && (
                          <ArrowRight
                            className="w-3 h-3 text-[#FF1935] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 09. CONNECTED TOOLS & INTEGRATIONS */}
      <section
        id="connected-ecosystem"
        className="w-full bg-[#101114] text-white border-b border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-20 lg:py-24 space-y-10">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF1935]">
              Your Connected Business Ecosystem
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-white leading-[1.1] tracking-tight">
              Bring your website and business tools together.
            </h2>
            <p className="text-base sm:text-lg text-white/70 leading-relaxed">
              Connect your customer-facing website with the systems behind your business through
              supported integrations and configured workflows.
            </p>
          </div>

          {/* Original Connected Ecosystem Diagram (8 Categories) */}
          <div className="rounded-2xl bg-[#141720] border border-white/12 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: 8 Integration Categories */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                  <Workflow className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
                  Connected integration categories
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/45">
                  Select a category
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {INTEGRATION_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = cat.id === selectedCategoryId;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      aria-pressed={isSelected}
                      className={`text-left rounded-xl p-3.5 border transition-colors motion-reduce:transition-none cursor-pointer flex items-start gap-3 ${focusDark} ${
                        isSelected
                          ? 'bg-[#1B2030] border-[#FF1935]'
                          : 'bg-[#0D1018] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-[#FF1935] text-white'
                            : 'bg-white/[0.06] text-[#FF1935]'
                        }`}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-white leading-snug">
                          {cat.title}
                        </span>
                        <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-white/50 mt-0.5">
                          {cat.role}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Central Agentic Core + Selected Category Summary */}
            <div className="lg:col-span-5 rounded-2xl bg-[#0C0E14] border border-white/10 p-6 space-y-5">
              {/* Visual Hub Link Diagram */}
              <div className="rounded-xl bg-[#131722] border border-white/10 p-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-[#FF1935] text-white flex items-center justify-center shrink-0">
                    <Globe className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">Agentic Website Core</p>
                    <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/45">
                      Configured Hub
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#FF1935] shrink-0" aria-hidden="true" />
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-[#FF1935]/15 border border-[#FF1935]/40 text-[#FF1935] flex items-center justify-center shrink-0">
                    <ActiveCategoryIcon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold text-white truncate">
                    {activeCategory.title}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#FF1935]">
                  {activeCategory.role}
                </p>
                <h3 className="text-lg font-extrabold text-white">{activeCategory.title}</h3>
                <p className="text-sm text-white/75 leading-relaxed">{activeCategory.detail}</p>
              </div>

              <div className="pt-4 border-t border-white/10 space-y-2 text-xs text-white/65">
                <p className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-[#FF1935] shrink-0" aria-hidden="true" />
                  <span>Connected around your verified business tools</span>
                </p>
                <p className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#FF1935] shrink-0" aria-hidden="true" />
                  <span>Scoped access permissions &amp; documented data flow</span>
                </p>
              </div>
            </div>
          </div>

          <p className="text-xs text-white/55 leading-relaxed">
            Specific third-party software, APIs and communication providers are verified for
            technical compatibility and commercial licensing during product configuration. ReachWick
            does not imply official partnership with third-party platforms.
          </p>
        </div>
      </section>

      {/* 10. PRODUCT BENEFITS & HUMAN CONTROL */}
      <section
        id="benefits-and-control"
        className="w-full bg-white dark:bg-[#0D1018] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-20 lg:py-24 space-y-12">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF1935]">
              Intelligent Technology. Business Control.
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#101114] dark:text-white leading-[1.1] tracking-tight">
              Automate the routine. Stay in control of what matters.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* 6 Product Benefits */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {BUSINESS_BENEFITS.map((item) => (
                <div
                  key={item.benefit}
                  className="rounded-xl bg-[#FAFAFA] dark:bg-[#121621] border border-[#E4E5E7] dark:border-white/10 p-5 space-y-2"
                >
                  <h3 className="text-base font-extrabold text-[#101114] dark:text-white flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#FF1935] shrink-0" aria-hidden="true" />
                    <span>{item.benefit}</span>
                  </h3>
                  <p className="text-sm text-[#555B66] dark:text-white/70 leading-relaxed">
                    {item.explanation}
                  </p>
                </div>
              ))}
            </div>

            {/* Responsible Automation Governance Panel */}
            <aside className="lg:col-span-5 rounded-2xl bg-[#101114] text-white border border-white/12 p-7 sm:p-8 space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                <UserCheck className="w-4 h-4" aria-hidden="true" />
                <span>Responsible Automation</span>
              </div>

              <h3 className="text-2xl font-extrabold text-white tracking-tight">
                Your business. Your rules.
              </h3>

              <p className="text-sm sm:text-base text-white/75 leading-relaxed">
                Agentic Websites should support your business within agreed operational boundaries.
                Workflows can be configured around appropriate permissions, human oversight,
                communication preferences and applicable data protection requirements.
              </p>

              <ul className="space-y-2.5 pt-2 border-t border-white/10 text-xs sm:text-sm text-white/80">
                {[
                  'Human approval stages and escalation paths built into workflow architecture',
                  'Communication permissions and opt-out rules enforced at system level',
                  'UK data protection and privacy obligations addressed in implementation',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <ShieldCheck
                      className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </div>
      </section>

      {/* 11. PRODUCT ONBOARDING */}
      <section
        id="onboarding"
        className="w-full bg-[#F6F6F4] dark:bg-[#0B0D12] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-20 lg:py-24 space-y-12">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF1935]">
              Getting Started
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#101114] dark:text-white leading-[1.1] tracking-tight">
              From your business requirements to a connected website.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
            {ONBOARDING_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <article
                  key={step.number}
                  className="rounded-2xl bg-white dark:bg-[#121621] border border-[#E4E5E7] dark:border-white/10 p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[#FF1935]">
                        Step {step.number}
                      </span>
                      <span className="w-8 h-8 rounded-lg bg-[#F6F6F4] dark:bg-white/[0.06] text-[#101114] dark:text-white flex items-center justify-center">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-base font-extrabold text-[#101114] dark:text-white leading-snug">
                        {step.title}
                      </h3>
                      <p className="text-sm text-[#555B66] dark:text-white/70 leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <p className="text-xs text-[#555B66] dark:text-white/55 leading-relaxed">
            Every onboarding follows a structured discovery, configuration and testing process
            agreed with your team prior to launch.
          </p>
        </div>
      </section>

      {/* 12. PRODUCT PLANS & PRICING (PROPOSED CONFIGURATIONS) */}
      <section
        id="plans"
        className="w-full bg-white dark:bg-[#0D1018] border-b border-[#E4E5E7] dark:border-white/10 scroll-mt-20"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-20 lg:py-24 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF1935]">
                Agentic Website Plans
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#101114] dark:text-white leading-[1.1] tracking-tight">
                Choose the capabilities your business needs.
              </h2>
            </div>
            <p className="text-sm sm:text-base text-[#555B66] dark:text-white/70 max-w-md leading-relaxed">
              Start with an intelligent website experience and extend your configuration as your
              business requirements evolve.
            </p>
          </div>

          {/* 3 Proposed Product Configurations — No unapproved pricing or Most Popular badge */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {PROPOSED_PLANS.map((plan) => {
              const isDarkCard = Boolean(plan.emphasizedSurface);
              return (
                <article
                  key={plan.id}
                  className={`rounded-2xl p-7 sm:p-8 flex flex-col justify-between gap-8 border ${
                    isDarkCard
                      ? 'bg-[#101114] text-white border-white/15'
                      : 'bg-[#FAFAFA] dark:bg-[#121621] text-[#101114] dark:text-white border-[#E4E5E7] dark:border-white/12'
                  }`}
                >
                  <div className="space-y-6">
                    <div className="space-y-2.5">
                      <span
                        className={`inline-block font-mono text-[10px] uppercase tracking-[0.14em] px-2.5 py-1 rounded-md border ${
                          isDarkCard
                            ? 'bg-white/[0.06] border-white/15 text-white/75'
                            : 'bg-white dark:bg-white/[0.06] border-[#DCDFE5] dark:border-white/12 text-[#555B66] dark:text-white/70'
                        }`}
                      >
                        {plan.tier}
                      </span>
                      <h3
                        className={`text-2xl font-extrabold tracking-tight ${
                          isDarkCard ? 'text-white' : 'text-[#101114] dark:text-white'
                        }`}
                      >
                        {plan.name}
                      </h3>
                      <p
                        className={`text-sm leading-relaxed ${
                          isDarkCard ? 'text-white/75' : 'text-[#555B66] dark:text-white/70'
                        }`}
                      >
                        {plan.audience}
                      </p>
                    </div>

                    <div
                      className={`pt-5 border-t space-y-3 ${
                        isDarkCard
                          ? 'border-white/10'
                          : 'border-[#E4E5E7] dark:border-white/10'
                      }`}
                    >
                      <p
                        className={`font-mono text-[10px] uppercase tracking-[0.14em] ${
                          isDarkCard ? 'text-white/50' : 'text-[#7A8190] dark:text-white/45'
                        }`}
                      >
                        Proposed configuration
                      </p>
                      <ul className="space-y-2.5">
                        {plan.features.map((feature) => (
                          <li
                            key={feature}
                            className={`flex items-start gap-2.5 text-sm ${
                              isDarkCard ? 'text-white/85' : 'text-[#101114] dark:text-white/85'
                            }`}
                          >
                            <CheckCircle2
                              className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div
                    className={`pt-5 border-t space-y-4 ${
                      isDarkCard
                        ? 'border-white/10'
                        : 'border-[#E4E5E7] dark:border-white/10'
                    }`}
                  >
                    <div>
                      <p
                        className={`font-mono text-[10px] uppercase tracking-[0.14em] ${
                          isDarkCard ? 'text-white/45' : 'text-[#7A8190] dark:text-white/45'
                        }`}
                      >
                        Commercial model
                      </p>
                      <p
                        className={`text-sm font-bold mt-1 ${
                          isDarkCard ? 'text-white' : 'text-[#101114] dark:text-white'
                        }`}
                      >
                        {plan.commercialModel}
                      </p>
                      <p
                        className={`text-xs mt-1 ${
                          isDarkCard ? 'text-white/60' : 'text-[#555B66] dark:text-white/60'
                        }`}
                      >
                        Exact setup and recurring figures confirmed after configuration review.
                      </p>
                    </div>

                    <Link
                      to={plan.ctaHref}
                      className={`w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-sm font-bold transition-colors motion-reduce:transition-none ${
                        isDarkCard
                          ? `bg-[#FF1935] text-white hover:bg-white hover:text-[#101114] ${focusDark}`
                          : `bg-[#101114] dark:bg-white text-white dark:text-[#101114] hover:bg-[#FF1935] hover:text-white dark:hover:bg-[#FF1935] dark:hover:text-white ${focusLight}`
                      }`}
                    >
                      <span>{plan.ctaLabel}</span>
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Commercial Cost Clarification */}
          <div className="rounded-2xl bg-[#F6F6F4] dark:bg-[#121621] border border-[#E4E5E7] dark:border-white/12 p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-lg bg-white dark:bg-white/[0.06] border border-[#E4E5E7] dark:border-white/10 text-[#FF1935] flex items-center justify-center shrink-0">
                <Info className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="space-y-1.5">
                <h3 className="text-lg font-extrabold text-[#101114] dark:text-white">
                  Commercial Structure &amp; Ongoing Operating Costs
                </h3>
                <p className="text-sm text-[#555B66] dark:text-white/70 leading-relaxed max-w-3xl">
                  Initial product setup and ongoing operation are structured separately. Depending on
                  your selected configuration and integrations, applicable ongoing costs may include:
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
              {ONGOING_COST_ITEMS.map((item) => (
                <div
                  key={item}
                  className="rounded-lg bg-white dark:bg-[#0C0E14] border border-[#E4E5E7] dark:border-white/10 px-3 py-2.5 text-xs font-semibold text-[#101114] dark:text-white/85 flex items-center gap-2"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF1935] shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <p className="text-xs text-[#555B66] dark:text-white/60 leading-relaxed pt-1 border-t border-[#E4E5E7] dark:border-white/10">
              Included allowances, additional usage charges and commercial terms are confirmed and
              agreed in writing before purchase. ReachWick does not advertise unlimited AI usage or
              unverified free third-party services.
            </p>
          </div>
        </div>
      </section>

      {/* 13. PRODUCT FAQS (ALL 15 VERBATIM QUESTIONS & ANSWERS) */}
      <section
        id="agentic-faqs"
        className="w-full bg-[#F6F6F4] dark:bg-[#0B0D12] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1100px] mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-20 lg:py-24 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF1935] inline-flex items-center gap-2">
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Product FAQs</span>
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white leading-[1.1] tracking-tight">
                Practical questions about Agentic Websites.
              </h2>
            </div>

            <button
              type="button"
              onClick={toggleAllFaqs}
              className={`self-start sm:self-auto px-4 py-2 rounded-lg border border-[#DCDFE5] dark:border-white/15 bg-white dark:bg-[#121621] text-xs font-bold text-[#101114] dark:text-white hover:border-[#FF1935] transition-colors cursor-pointer ${focusLight}`}
            >
              {allFaqsOpen ? 'Collapse answers' : `Expand all ${AGENTIC_FAQS.length} answers`}
            </button>
          </div>

          <div className="space-y-3">
            {AGENTIC_FAQS.map((item, idx) => {
              const isOpen = Boolean(openFaqs[idx]);
              const panelId = `agentic-faq-panel-${idx}`;
              const triggerId = `agentic-faq-trigger-${idx}`;
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-[#E4E5E7] dark:border-white/10 bg-white dark:bg-[#121621] overflow-hidden"
                >
                  <h3>
                    <button
                      id={triggerId}
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      className={`w-full px-5 sm:px-6 py-4 sm:py-5 text-left flex items-center justify-between gap-4 hover:bg-[#FAFAFA] dark:hover:bg-white/[0.03] transition-colors cursor-pointer ${focusLight}`}
                    >
                      <span className="text-sm sm:text-base font-bold text-[#101114] dark:text-white leading-snug">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#FF1935] shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>

                  <SmoothAccordionPanel isOpen={isOpen} id={panelId} labelledBy={triggerId}>
                    <div className="px-5 sm:px-6 pb-5 pt-1 text-sm text-[#555B66] dark:text-white/75 leading-relaxed border-t border-[#F0F1F3] dark:border-white/8">
                      {item.a}
                    </div>
                  </SmoothAccordionPanel>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 14. FINAL PRODUCT CTA */}
      <section className="w-full bg-[#101114] text-white">
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-20 lg:py-24">
          <div className="rounded-3xl bg-[#161922] border border-white/12 p-8 sm:p-12 lg:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF1935]">
                YOUR WEBSITE. REIMAGINED.
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-white leading-[1.08] tracking-tight">
                Ready for a website that does more?
              </h2>
              <p className="text-base sm:text-lg text-white/75 leading-relaxed">
                Discover how intelligent customer interactions, connected business tools and
                configurable automation could work together within your business.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 shrink-0">
              <Link
                to="/contact?service=Agentic+Websites"
                className={`inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors motion-reduce:transition-none ${focusDark}`}
              >
                <span>Get Started with Agentic Websites</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/book-a-call?topic=agentic-websites"
                className={`inline-flex items-center gap-2.5 px-7 py-4 rounded-full border border-white/25 text-white text-sm font-bold hover:bg-white hover:text-[#101114] hover:border-white transition-colors motion-reduce:transition-none ${focusDark}`}
              >
                <span>Book a Product Discovery Call</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
