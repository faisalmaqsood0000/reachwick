import React, { useEffect, useRef, useState } from 'react';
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
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Compass,
  Cpu,
  Globe,
  Hammer,
  Handshake,
  HelpCircle,
  Layers,
  LifeBuoy,
  Lock,
  Megaphone,
  MessageSquare,
  Palette,
  Phone,
  RefreshCw,
  Rocket,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Target,
  Users,
  Wrench,
} from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { AGENCY_CONTACT, BRAND_ASSETS } from '../data/agencyData';
import { MediaImage } from '../components/MediaImage';
import { HeroServiceShowcase } from '../components/HeroServiceShowcase';
import { SmoothAccordionPanel } from '../components/SmoothAccordionPanel';

const HOME_TITLE = 'ReachWick | Creative, Web & AI Solutions for UK Businesses';
const HOME_DESCRIPTION =
  'ReachWick brings website development, AI automation, vehicle wrap design and white-label creative services together for businesses and agencies.';

const ORGANIZATION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'ReachWick',
  url: 'https://reachwick.co.uk',
  logo: 'https://reachwick.co.uk/assets/reachwick-logo-transparent.png',
  description: HOME_DESCRIPTION,
  email: AGENCY_CONTACT.email,
  telephone: AGENCY_CONTACT.phoneHref,
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Dagenham, London',
    addressCountry: 'GB',
  },
};

function HtmlComment({ text }: { text: string }) {
  const anchorRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = anchorRef.current;
    if (!el || !el.parentNode) return;
    const comment = document.createComment(` ${text} `);
    el.parentNode.insertBefore(comment, el);
    return () => {
      if (comment.parentNode) {
        comment.parentNode.removeChild(comment);
      }
    };
  }, [text]);

  return <span ref={anchorRef} hidden aria-hidden="true" />;
}

/**
 * Clean visual artwork for the third Selected Work concept card (Connected Business Workflow).
 */
function ConnectedWorkflowVisual() {
  return (
    <div
      className="w-full h-full bg-[#101114] p-5 flex flex-col justify-between"
      role="img"
      aria-label="System demonstration diagram of a connected website, AI assistant, CRM sync, and reporting workflow"
    >
      <div className="flex items-center justify-between text-[10px] font-mono text-white/55">
        <span className="text-[#FF1935] font-bold">CONNECTED WORKFLOW</span>
        <span>SYSTEM VIEW</span>
      </div>
      <div className="grid grid-cols-2 gap-2.5 my-3">
        {[
          { step: '01', title: 'Website Intake', icon: Globe },
          { step: '02', title: 'AI Triage', icon: Bot },
          { step: '03', title: 'CRM & Calendar', icon: CalendarClock },
          { step: '04', title: 'Owner Summary', icon: BarChart3 },
        ].map((node) => {
          const Icon = node.icon;
          return (
            <div
              key={node.step}
              className="rounded-lg bg-[#171B26] border border-white/10 p-3 space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <Icon className="w-3.5 h-3.5 text-[#FF1935]" aria-hidden="true" />
                <span className="font-mono text-[10px] text-white/45">{node.step}</span>
              </div>
              <p className="text-xs font-bold text-white">{node.title}</p>
            </div>
          );
        })}
      </div>
      <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
        <div className="h-full w-2/3 bg-[#FF1935]" />
      </div>
    </div>
  );
}

const CAPABILITY_STRIP_ITEMS = [
  { label: 'Creative & Digital Design', icon: Palette },
  { label: 'Website Development', icon: Globe },
  { label: 'AI & Automation', icon: Bot },
  { label: 'White-Label Services', icon: Layers },
];

const CORE_EXPERTISE: Array<{
  title: string;
  category?: string;
  description: string;
  to: string;
  linkText: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    title: 'Agentic Websites',
    category: 'Managed Technology Product',
    description:
      'An intelligent business website that connects customer interactions, AI assistance, lead management and configurable automation in one connected system.',
    to: '/solutions/agentic-websites',
    linkText: 'Explore the Product',
    icon: Sparkles,
  },
  {
    title: 'White-Label Vehicle Wrap Design',
    description:
      'Specialist commercial vehicle graphics, fleet liveries and production artwork delivered behind the scenes for wrap shops and signmakers.',
    to: '/services/white-label-vehicle-wrap-design',
    linkText: 'Explore White-Label Wrap Design',
    icon: Car,
  },
  {
    title: 'Agentic AI & Automation',
    description:
      'Connect customer enquiries, sales follow-ups and everyday business operations through intelligent automation tailored to your workflows.',
    to: '/solutions',
    linkText: 'Explore AI & Automation',
    icon: Bot,
  },
  {
    title: 'White-Label Website Creation',
    description:
      "Extend your agency's creative and development capabilities with website design and development delivered under your own brand.",
    to: '/services/white-label-website-creation',
    linkText: 'Explore White-Label Websites',
    icon: Layers,
  },
];

const AGENTIC_WORKFLOW_STAGES = [
  {
    number: '01',
    title: 'Discover Opportunities',
    shortTitle: 'Discover',
    description:
      'Support relevant prospect research using approved data sources and targeting criteria.',
    detail:
      'Structure prospect research around your target UK regions, sectors and commercial criteria so outreach begins with relevant opportunities.',
    inputLabel: 'Targeting criteria & approved sources',
    actionLabel: 'Structured prospect research workflow',
    outputLabel: 'Reviewed shortlist ready for engagement',
    icon: Search,
  },
  {
    number: '02',
    title: 'Connect with Customers',
    shortTitle: 'Connect',
    description: 'Connect approved communication channels with customer engagement workflows.',
    detail:
      'Coordinate structured, brand-consistent initial outreach across approved communication channels configured around your business rules.',
    inputLabel: 'Approved messaging & channel rules',
    actionLabel: 'Contextual initial customer outreach',
    outputLabel: 'Logged conversation inside pipeline',
    icon: Send,
  },
  {
    number: '03',
    title: 'Follow Up',
    shortTitle: 'Follow Up',
    description:
      'Keep enquiries and customer conversations moving through configured follow-up processes.',
    detail:
      'Maintain timely follow-ups with open enquiries and warm prospects so opportunities do not stall between busy workdays.',
    inputLabel: 'Open enquiry or quotation status',
    actionLabel: 'Timed, rule-based follow-up check-in',
    outputLabel: 'Paused automatically on human reply',
    icon: RefreshCw,
  },
  {
    number: '04',
    title: 'Assist Visitors',
    shortTitle: 'Assist',
    description: 'Support website enquiries, customer questions and appointment requests.',
    detail:
      'Give website visitors immediate guidance through intelligent assistance, structured enquiry intake and connected appointment booking pathways.',
    inputLabel: 'Live website visitor question',
    actionLabel: 'AI-assisted guidance & booking intake',
    outputLabel: 'Structured brief & provisional slot',
    icon: MessageSquare,
  },
  {
    number: '05',
    title: 'Stay Informed',
    shortTitle: 'Stay Informed',
    description: 'Bring relevant customer activity and workflow reporting together.',
    detail:
      'Consolidate enquiries, bookings and connected workflow activity into clear summaries so you always see what your website is contributing.',
    inputLabel: 'Enquiries, follow-ups & bookings',
    actionLabel: 'Automated activity summary view',
    outputLabel: 'Clear owner visibility & oversight',
    icon: BarChart3,
  },
];

const WHITE_LABEL_BENEFITS = [
  {
    title: 'Confidential Collaboration',
    description: 'Work under your own brand.',
    icon: Lock,
  },
  {
    title: 'Your Client Relationships',
    description: 'Maintain ownership of your customer relationships.',
    icon: Handshake,
  },
  {
    title: 'Additional Expertise',
    description: 'Access specialist design and development support.',
    icon: Layers,
  },
  {
    title: 'Professional Handover',
    description: 'Deliverables prepared around your agreed project requirements.',
    icon: CheckCircle2,
  },
];

const ADDITIONAL_SERVICES = [
  {
    title: 'Website Creation',
    description:
      'Fast, conversion-focused business websites tailored to your audience, services and growth objectives.',
    to: '/services/website-creation',
    icon: Globe,
  },
  {
    title: 'Vehicle Wrap & Fleet Design',
    description:
      'Commercial van graphics, fleet liveries and production-ready artwork engineered to stand out on the road.',
    to: '/services/vehicle-wrap-fleet-design',
    icon: Car,
  },
  {
    title: 'Graphics & Brand Design',
    description:
      'Cohesive visual identities, logos and marketing collateral designed to give your business lasting presence.',
    to: '/services/graphics-brand-design',
    icon: Palette,
  },
  {
    title: 'Digital Marketing & Advertising',
    description:
      'Targeted search, social and paid advertising campaigns structured to bring in relevant commercial enquiries.',
    to: '/services/digital-marketing-advertising',
    icon: Megaphone,
  },
  {
    title: 'E-commerce & Connected Commerce',
    description:
      'Online storefronts and connected commerce workflows built for smooth purchasing and streamlined operations.',
    to: '/services/ecommerce-connected-commerce',
    icon: ShoppingBag,
  },
];

const ORIGINAL_CONCEPT_SHOWCASE = [
  {
    id: 'concept-fleet',
    title: 'Commercial Fleet Branding',
    label: 'Design Concept',
    description:
      'Original commercial van wrap concept balancing high road legibility, strong visual hierarchy and panel-aware artwork structure.',
    image: BRAND_ASSETS.wrapAfter,
    imageAlt: 'Original ReachWick commercial van fleet branding design concept',
    to: '/services/vehicle-wrap-fleet-design',
    linkText: 'Explore Vehicle Wrap & Fleet Design',
  },
  {
    id: 'concept-website',
    title: 'Business Website Experience',
    label: 'Website Concept',
    description:
      'Original commercial website interface concept structured for clear positioning, responsive readability and streamlined customer enquiries.',
    image: BRAND_ASSETS.webPlatform,
    imageAlt: 'Original ReachWick business website interface design concept',
    to: '/services/website-creation',
    linkText: 'Explore Website Creation',
  },
  {
    id: 'concept-workflow',
    title: 'Connected Business Workflow',
    label: 'System Demonstration',
    description:
      'Workflow architecture demonstrating how website intake, AI assistance, CRM updates and activity reporting connect in one system.',
    image: null,
    imageAlt: 'Connected business workflow system demonstration',
    to: '/solutions/agentic-websites',
    linkText: 'Explore Agentic Websites',
  },
];

const WHO_WE_WORK_WITH = [
  {
    title: 'Wrap shops & installers',
    description:
      'Specialist vehicle graphics, visual proofs and production artwork prepared seamlessly behind your brand.',
    icon: Car,
  },
  {
    title: 'Agencies & freelancers',
    description:
      'White-label website design and development support that expands your delivery capability.',
    icon: Layers,
  },
  {
    title: 'Local & growing businesses',
    description:
      'Websites, commercial vehicle branding and practical automation built to support everyday growth.',
    icon: Building2,
  },
  {
    title: 'E-commerce brands',
    description:
      'Conversion-ready online storefronts paired with connected order, enquiry and digital marketing workflows.',
    icon: Store,
  },
];

const WHY_REACHWICK_DIFFERENTIATORS = [
  {
    title: 'Creative & Technical Expertise',
    description: 'Design and technology brought together within one partner.',
    icon: Compass,
  },
  {
    title: 'Business-Focused Solutions',
    description: 'Projects shaped around practical business requirements.',
    icon: Target,
  },
  {
    title: 'White-Label Collaboration',
    description: 'Specialist support that fits your brand and client relationships.',
    icon: ShieldCheck,
  },
  {
    title: 'Connected Digital Thinking',
    description: 'Websites, automation and business tools designed to work together.',
    icon: Cpu,
  },
  {
    title: 'Flexible Working Models',
    description: 'Project-based work, recurring support and ongoing partnerships.',
    icon: Briefcase,
  },
  {
    title: 'Clear Project Scope',
    description: 'Agreed deliverables, responsibilities and project expectations.',
    icon: ClipboardCheck,
  },
];

const HOW_WE_WORK_STAGES = [
  {
    number: '01',
    title: 'Discovery & Strategy',
    description:
      'Understand your objectives, audience, requirements and the right approach for your project.',
    icon: Search,
  },
  {
    number: '02',
    title: 'Design & Development',
    description: 'Bring the agreed creative and technical solution to life.',
    icon: Hammer,
  },
  {
    number: '03',
    title: 'Review & Launch',
    description: 'Refine, test and prepare your project for deployment or professional handover.',
    icon: Rocket,
  },
  {
    number: '04',
    title: 'Ongoing Support',
    description:
      'Explore continued creative, technical or automation support as your business evolves.',
    icon: LifeBuoy,
  },
];

const ENGAGEMENT_MODELS = [
  {
    title: 'Project-Based Engagement',
    description:
      'Ideal for businesses with a defined creative, website or technology requirement. Agreed scope, deliverables and project quotation.',
    icon: Wrench,
  },
  {
    title: 'Monthly Creative & Technical Support',
    description:
      'Recurring support for businesses and agencies with ongoing design, development or automation requirements.',
    icon: CalendarClock,
  },
  {
    title: 'Long-Term Partnerships',
    description:
      'An ongoing creative and technology relationship that evolves alongside your business needs.',
    icon: Users,
  },
];

const HOMEPAGE_FAQS = [
  {
    q: 'What does ReachWick do?',
    a: 'We bring website creation, creative design, vehicle wrap design, digital marketing and AI automation into one service offering.',
  },
  {
    q: 'What is an Agentic Website?',
    a: "Agentic Websites is ReachWick's managed technology product, combining professional website development with AI-assisted customer interactions and configurable business automation. The available capabilities are selected around your business requirements.",
  },
  {
    q: 'Can you work with my existing website?',
    a: 'Yes — we can review your current platform and requirements to determine whether integration or a rebuild is the better fit for what you need.',
  },
  {
    q: 'Do you work with agencies and wrap shops?',
    a: 'Yes — white-label website creation and vehicle wrap design are core parts of what we offer. Delivery and branding requirements are agreed during discovery.',
  },
  {
    q: 'How much does a project cost?',
    a: 'Our creative and technology services are priced according to project requirements. Agentic Websites follows a managed product model with an initial setup investment and applicable recurring operating costs, depending on the selected configuration.',
  },
  {
    q: 'How long does a project take?',
    a: "Timelines depend on the agreed deliverables and feedback process — we'll confirm a schedule before work begins.",
  },
  {
    q: 'Can I arrange ongoing support?',
    a: 'Yes — Monthly Creative & Technical Support is one of our standard engagement models, designed for businesses and agencies that want continuous updates and improvements rather than a one-off project.',
  },
  {
    q: "Is my data, and my customers' data, handled securely?",
    a: 'Enquiries submitted through our website are transmitted over HTTPS and stored in our access-restricted database solely to respond to your request or deliver agreed work, in line with our Privacy Policy. For client projects involving websites, CRM platforms or customer data, specific data-handling responsibilities and UK GDPR compliance requirements are confirmed in writing during discovery.',
    confirmComment:
      'CONFIRM BEFORE PUBLISHING: verify FAQ 8 data-handling description matches any external CRM or email tools connected before launch',
  },
];

export function HomePage() {
  const [activeStage, setActiveStage] = useState(0);
  const [openFaqs, setOpenFaqs] = useState<Record<number, boolean>>({ 0: true });
  const stageTabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = HOME_TITLE;

    const metaDesc = document.querySelector('meta[name="description"]');
    const previousDesc = metaDesc?.getAttribute('content') ?? null;
    if (metaDesc) {
      metaDesc.setAttribute('content', HOME_DESCRIPTION);
    }

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    const createdCanonical = !canonical;
    const previousCanonicalHref = canonical?.getAttribute('href') ?? null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = 'https://reachwick.co.uk/';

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

  const scrollToCoreExpertise = () => {
    const target = document.getElementById('core-expertise');
    if (!target) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
  };

  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (idx + 1) % AGENTIC_WORKFLOW_STAGES.length;
      setActiveStage(next);
      stageTabRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev =
        (idx - 1 + AGENTIC_WORKFLOW_STAGES.length) % AGENTIC_WORKFLOW_STAGES.length;
      setActiveStage(prev);
      stageTabRefs.current[prev]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveStage(0);
      stageTabRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      const last = AGENTIC_WORKFLOW_STAGES.length - 1;
      setActiveStage(last);
      stageTabRefs.current[last]?.focus();
    }
  };

  const toggleFaq = (idx: number) => {
    setOpenFaqs((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const allFaqsOpen = HOMEPAGE_FAQS.every((_, idx) => Boolean(openFaqs[idx]));

  const toggleAllFaqs = () => {
    if (allFaqsOpen) {
      setOpenFaqs({ 0: true });
    } else {
      const next: Record<number, boolean> = {};
      HOMEPAGE_FAQS.forEach((_, idx) => {
        next[idx] = true;
      });
      setOpenFaqs(next);
    }
  };

  const focusLight =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0B0D12]';
  const focusDark =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101114]';

  const currentStage = AGENTIC_WORKFLOW_STAGES[activeStage];
  const CurrentStageIcon = currentStage.icon;

  return (
    <div className="w-full overflow-x-hidden">
      {/* Organization Structured Data (JSON-LD) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_SCHEMA) }}
      />

      {/* 1. HERO */}
      <section
        id="hero-section"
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

        <div className="relative z-10 w-full max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12 pt-10 pb-14 sm:pt-12 sm:pb-16 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 xl:gap-12 items-start lg:items-center">
            <div className="lg:col-span-5 space-y-6">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF1935]">
                Creative expertise. Intelligent technology.
              </p>

              <h1 className="text-4xl sm:text-5xl xl:text-[56px] 2xl:text-[62px] font-extrabold text-white leading-[1.04] tracking-tight">
                Creative by design.
                <br />
                <span className="text-[#FF1935]">Intelligent by nature.</span>
              </h1>

              <p className="text-base sm:text-lg text-white/75 leading-relaxed max-w-xl">
                Specialist design, intelligent websites and AI-powered business solutions. Bringing
                creativity and technology together for businesses, agencies and wrap professionals.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={scrollToCoreExpertise}
                  className={`inline-flex items-center gap-2.5 px-6 sm:px-7 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors motion-reduce:transition-none cursor-pointer ${focusDark}`}
                >
                  <span>Explore Our Expertise</span>
                  <ArrowDown className="w-4 h-4" aria-hidden="true" />
                </button>

                <Link
                  to="/book-a-call"
                  className={`inline-flex items-center gap-2.5 px-6 sm:px-7 py-3.5 rounded-full border border-white/25 text-white text-sm font-bold hover:bg-white hover:text-[#101114] hover:border-white transition-colors motion-reduce:transition-none ${focusDark}`}
                >
                  <span>Book a Discovery Call</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="pt-1">
                <a
                  href={`tel:${AGENCY_CONTACT.phoneHref}`}
                  className={`inline-flex items-center gap-2.5 text-sm font-mono text-white/80 hover:text-[#FF1935] transition-colors motion-reduce:transition-none rounded-sm ${focusDark}`}
                >
                  <Phone className="w-4 h-4 text-[#FF1935] shrink-0" aria-hidden="true" />
                  <span>{AGENCY_CONTACT.phoneDisplay}</span>
                </a>
              </div>

              <p className="pt-5 border-t border-white/12 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
                Design · Development · Automation · White-Label
              </p>
            </div>

            <div className="lg:col-span-7">
              <HeroServiceShowcase />
            </div>
          </div>
        </div>
      </section>

      {/* 2. CAPABILITY STRIP */}
      <section
        id="capability-strip"
        aria-label="Core capability areas"
        className="w-full bg-white dark:bg-[#0D1018] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 py-5">
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-0 lg:divide-x lg:divide-[#E4E5E7] dark:lg:divide-white/10">
            {CAPABILITY_STRIP_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.label}
                  className="flex items-center lg:justify-center gap-2.5 text-sm font-semibold text-[#101114] dark:text-white/90 lg:px-4"
                >
                  <Icon className="w-4 h-4 text-[#FF1935] shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* 3. CORE EXPERTISE (4 EQUAL VISUAL IMPORTANCE OFFERINGS — NO FLAGSHIP BADGE) */}
      <section
        id="core-expertise"
        className="scroll-mt-24 w-full py-20 lg:py-24 bg-[#F6F6F4] dark:bg-[#0A0C11] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 space-y-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
              Core Expertise
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white tracking-tight leading-tight">
              Specialist expertise. Connected possibilities.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {CORE_EXPERTISE.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.to}
                  className="h-full rounded-2xl bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 p-7 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-4">
                    <div className="w-11 h-11 rounded-xl bg-[#F6F6F4] dark:bg-white/8 text-[#FF1935] flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      {item.category && (
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5C626B] dark:text-white/55">
                          {item.category}
                        </p>
                      )}
                      <h3 className="text-lg font-extrabold text-[#101114] dark:text-white leading-snug">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-sm text-[#5C626B] dark:text-white/70 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#E4E5E7] dark:border-white/10">
                    <Link
                      to={item.to}
                      className={`inline-flex items-center gap-1.5 text-sm font-bold text-[#101114] dark:text-white hover:text-[#FF1935] transition-colors motion-reduce:transition-none rounded-sm ${focusLight}`}
                    >
                      <span>{item.linkText}</span>
                      <ArrowUpRight className="w-4 h-4 text-[#FF1935] shrink-0" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. AGENTIC WEBSITES PRODUCT SHOWCASE */}
      <section
        id="agentic-websites-section"
        className="w-full py-20 lg:py-24 bg-white dark:bg-[#0B0D12] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                Agentic Websites by ReachWick
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#101114] dark:text-white tracking-tight leading-tight">
                Your website shouldn&apos;t just sit there.
              </h2>
              <p className="text-base sm:text-lg text-[#5C626B] dark:text-white/70 leading-relaxed">
                Move beyond a traditional online presence. Agentic Websites connect your website
                with intelligent customer interactions, business tools and configurable automation —
                helping your digital presence become an active part of your business.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto shrink-0">
              <Link
                to="/solutions/agentic-websites"
                className={`inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-[#101114] dark:hover:bg-white dark:hover:text-[#101114] transition-colors motion-reduce:transition-none ${focusLight}`}
              >
                <span>Explore Agentic Websites</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/solutions/agentic-websites#how-it-works"
                className={`inline-flex items-center gap-1.5 px-5 py-3 rounded-full border border-[#DCDFE5] dark:border-white/20 text-[#101114] dark:text-white text-sm font-bold hover:border-[#101114] dark:hover:border-white transition-colors motion-reduce:transition-none ${focusLight}`}
              >
                <span>See How It Works</span>
                <ArrowRight className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Interactive Product Walkthrough Shell */}
          <div className="rounded-2xl bg-[#101114] text-white border border-white/10 p-6 sm:p-8 lg:p-10 space-y-7">
            <div
              role="tablist"
              aria-label="Agentic Websites product capabilities walkthrough"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
            >
              {AGENTIC_WORKFLOW_STAGES.map((stage, idx) => {
                const isSelected = activeStage === idx;
                const Icon = stage.icon;
                return (
                  <button
                    key={stage.number}
                    ref={(el) => {
                      stageTabRefs.current[idx] = el;
                    }}
                    id={`workflow-stage-tab-${stage.number}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`workflow-stage-panel-${stage.number}`}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setActiveStage(idx)}
                    onKeyDown={(e) => handleStageKeyDown(e, idx)}
                    className={`text-left p-5 rounded-xl border transition-colors motion-reduce:transition-none cursor-pointer flex flex-col justify-between gap-4 ${focusDark} ${
                      isSelected
                        ? 'bg-[#FF1935] text-white border-[#FF1935]'
                        : 'bg-white/[0.04] text-white/90 border-white/10 hover:border-white/30 hover:bg-white/[0.08]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Icon
                        className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-[#FF1935]'}`}
                        aria-hidden="true"
                      />
                      <span
                        className={`font-mono text-xs font-bold ${
                          isSelected ? 'text-white' : 'text-white/50'
                        }`}
                      >
                        {stage.number}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[15px] font-extrabold block leading-snug">
                        {stage.title}
                      </span>
                      <span
                        className={`text-xs block leading-relaxed ${
                          isSelected ? 'text-white/90' : 'text-white/65'
                        }`}
                      >
                        {stage.description}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Stage Walkthrough View */}
            <div
              id={`workflow-stage-panel-${currentStage.number}`}
              role="tabpanel"
              aria-labelledby={`workflow-stage-tab-${currentStage.number}`}
              className="rounded-xl bg-[#161923] border border-white/10 p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
            >
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-[#FF1935]/15 text-[#FF1935] flex items-center justify-center shrink-0 mt-0.5">
                    <CurrentStageIcon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                      Stage {currentStage.number} / 05 · {currentStage.title}
                    </p>
                    <h3 className="text-xl font-extrabold text-white leading-snug">
                      {currentStage.description}
                    </h3>
                    <p className="text-sm sm:text-base text-white/75 leading-relaxed">
                      {currentStage.detail}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1 pl-0 sm:pl-15">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveStage(
                        (prev) =>
                          (prev - 1 + AGENTIC_WORKFLOW_STAGES.length) %
                          AGENTIC_WORKFLOW_STAGES.length
                      )
                    }
                    aria-label="Previous workflow stage"
                    className={`inline-flex items-center justify-center w-9 h-9 rounded-full border border-white/20 text-white hover:border-[#FF1935] hover:text-[#FF1935] transition-colors motion-reduce:transition-none cursor-pointer ${focusDark}`}
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveStage((prev) => (prev + 1) % AGENTIC_WORKFLOW_STAGES.length)
                    }
                    aria-label="Next workflow stage"
                    className={`inline-flex items-center justify-center w-9 h-9 rounded-full border border-white/20 text-white hover:border-[#FF1935] hover:text-[#FF1935] transition-colors motion-reduce:transition-none cursor-pointer ${focusDark}`}
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="ml-2 font-mono text-[11px] text-white/45">
                    Step {currentStage.number} of 05
                  </span>
                </div>
              </div>

              {/* Right: Original Product Walkthrough Step Preview */}
              <div className="lg:col-span-5 rounded-xl bg-[#0D1018] border border-white/10 p-4 space-y-2.5">
                <div className="flex items-center justify-between pb-2 border-b border-white/10 font-mono text-[10px]">
                  <span className="uppercase tracking-[0.12em] text-white/55">
                    Product Workflow View
                  </span>
                  <span className="text-[#FF1935] font-bold">{currentStage.shortTitle}</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="px-3 py-2 rounded-lg bg-white/[0.04] border border-white/8 flex items-center justify-between gap-2">
                    <span className="text-white/50 font-mono text-[10px] uppercase">Input</span>
                    <span className="text-white/90 font-medium text-right">
                      {currentStage.inputLabel}
                    </span>
                  </div>
                  <div className="px-3 py-2 rounded-lg bg-[#FF1935]/12 border border-[#FF1935]/35 flex items-center justify-between gap-2">
                    <span className="text-[#FF1935] font-mono text-[10px] uppercase font-bold">
                      Action
                    </span>
                    <span className="text-white font-semibold text-right">
                      {currentStage.actionLabel}
                    </span>
                  </div>
                  <div className="px-3 py-2 rounded-lg bg-white/[0.04] border border-white/8 flex items-center justify-between gap-2">
                    <span className="text-white/50 font-mono text-[10px] uppercase">Output</span>
                    <span className="text-white/90 font-medium text-right">
                      {currentStage.outputLabel}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Product Model Strip + Single Concise Clarification */}
            <div className="pt-4 border-t border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">
                Professional Website · Configurable AI Modules · Connected Workflows · Managed
                Operation
              </p>
              <p className="text-xs text-white/55">
                Example workflow. Available features and integrations depend on your selected
                configuration and agreed requirements.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. WHITE-LABEL PARTNERSHIPS */}
      <section
        id="white-label-partnerships"
        className="w-full py-20 lg:py-24 bg-[#F6F6F4] dark:bg-[#0A0C11] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                White-Label Partnerships
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white tracking-tight leading-tight">
                Your brand in front. Our expertise behind the scenes.
              </h2>
              <p className="text-base text-[#5C626B] dark:text-white/75 leading-relaxed">
                Expand your service offering without building every capability in-house. ReachWick
                provides white-label website development and specialist vehicle graphics design for
                agencies, freelancers, wrap shops and signmakers.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/contact"
                  className={`inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-[#101114] dark:hover:bg-white dark:hover:text-[#101114] transition-colors motion-reduce:transition-none ${focusLight}`}
                >
                  <span>Become a White-Label Partner</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="pt-4 border-t border-[#E4E5E7] dark:border-white/10 flex flex-wrap gap-x-6 gap-y-2 text-xs font-bold">
                <Link
                  to="/services/white-label-website-creation"
                  className={`inline-flex items-center gap-1 text-[#101114] dark:text-white hover:text-[#FF1935] transition-colors rounded-sm ${focusLight}`}
                >
                  <span>Website Creation for Agencies</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#FF1935]" aria-hidden="true" />
                </Link>
                <Link
                  to="/services/white-label-vehicle-wrap-design"
                  className={`inline-flex items-center gap-1 text-[#101114] dark:text-white hover:text-[#FF1935] transition-colors rounded-sm ${focusLight}`}
                >
                  <span>Vehicle Wrap Design for Wrap Shops</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#FF1935]" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {WHITE_LABEL_BENEFITS.map((benefit) => {
                const Icon = benefit.icon;
                return (
                  <div
                    key={benefit.title}
                    className="rounded-2xl bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 p-6 sm:p-7 space-y-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#F6F6F4] dark:bg-white/8 text-[#FF1935] flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-extrabold text-[#101114] dark:text-white">
                      {benefit.title}
                    </h3>
                    <p className="text-sm text-[#5C626B] dark:text-white/70 leading-relaxed">
                      {benefit.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. ADDITIONAL SERVICES */}
      <section
        id="additional-services"
        className="w-full py-20 lg:py-24 bg-white dark:bg-[#0B0D12] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                Additional Services
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white tracking-tight">
                More expertise, without more complexity.
              </h2>
            </div>

            <Link
              to="/services"
              className={`inline-flex items-center gap-1.5 text-sm font-bold text-[#101114] dark:text-white hover:text-[#FF1935] transition-colors motion-reduce:transition-none shrink-0 rounded-sm ${focusLight}`}
            >
              <span>View All Services</span>
              <ArrowRight className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
            </Link>
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
            {ADDITIONAL_SERVICES.map((svc) => {
              const Icon = svc.icon;
              return (
                <li key={svc.to}>
                  <Link
                    to={svc.to}
                    className={`group h-full rounded-2xl bg-[#F6F6F4] dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 hover:border-[#FF1935]/50 p-6 flex flex-col justify-between gap-4 transition-colors motion-reduce:transition-none ${focusLight}`}
                  >
                    <div className="space-y-3">
                      <div className="w-10 h-10 rounded-xl bg-white dark:bg-white/8 text-[#FF1935] flex items-center justify-center">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <h3 className="text-base font-extrabold text-[#101114] dark:text-white group-hover:text-[#FF1935] transition-colors">
                        {svc.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#5C626B] dark:text-white/70 leading-relaxed">
                        {svc.description}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#101114] dark:text-white group-hover:text-[#FF1935]">
                      <span>Explore {svc.title}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#FF1935]" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* 7. SELECTED WORK — ORIGINAL REACHWICK CONCEPTS CLEARLY LABELLED (NO FABRICATED CLIENT PROJECTS) */}
      <section
        id="selected-work-section"
        className="w-full py-20 lg:py-24 bg-[#F6F6F4] dark:bg-[#0A0C11] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                Selected Work &amp; Studio Concepts
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white tracking-tight">
                Explore our creative and technical approach.
              </h2>
              <p className="text-sm sm:text-base text-[#5C626B] dark:text-white/70 leading-relaxed">
                Original ReachWick concepts and demonstrations illustrating our visual quality and
                system thinking across fleet branding, web design and connected workflows.
              </p>
            </div>
            <Link
              to="/work"
              className={`inline-flex items-center gap-1.5 text-sm font-bold text-[#101114] dark:text-white hover:text-[#FF1935] transition-colors shrink-0 rounded-sm ${focusLight}`}
            >
              <span>Explore Our Work</span>
              <ArrowRight className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ORIGINAL_CONCEPT_SHOWCASE.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/10] bg-[#101114] overflow-hidden border-b border-[#E4E5E7] dark:border-white/10">
                    {item.image ? (
                      <MediaImage
                        src={item.image}
                        alt={item.imageAlt}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ConnectedWorkflowVisual />
                    )}
                  </div>
                  <div className="p-6 space-y-2.5">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#FF1935]">
                      {item.label}
                    </p>
                    <h3 className="text-lg font-extrabold text-[#101114] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#5C626B] dark:text-white/70 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-[#E4E5E7] dark:border-white/10">
                  <Link
                    to={item.to}
                    className={`inline-flex items-center gap-1.5 text-sm font-bold text-[#101114] dark:text-white hover:text-[#FF1935] rounded-sm ${focusLight}`}
                  >
                    <span>{item.linkText}</span>
                    <ArrowUpRight className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 8. WHO WE WORK WITH */}
      <section
        id="who-we-work-with"
        className="w-full py-20 lg:py-24 bg-white dark:bg-[#0B0D12] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                Who We Work With
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white tracking-tight">
                Different businesses. Different challenges.
              </h2>
            </div>

            <Link
              to="/industries"
              className={`inline-flex items-center gap-1.5 text-sm font-bold text-[#101114] dark:text-white hover:text-[#FF1935] transition-colors shrink-0 rounded-sm ${focusLight}`}
            >
              <span>Explore Industries</span>
              <ArrowRight className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WHO_WE_WORK_WITH.map((group) => {
              const Icon = group.icon;
              return (
                <div
                  key={group.title}
                  className="rounded-2xl bg-[#F6F6F4] dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 p-6 sm:p-7 space-y-3"
                >
                  <div className="w-11 h-11 rounded-xl bg-white dark:bg-white/8 text-[#FF1935] flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-extrabold text-[#101114] dark:text-white">
                    {group.title}
                  </h3>
                  <p className="text-sm text-[#5C626B] dark:text-white/70 leading-relaxed">
                    {group.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. WHY REACHWICK */}
      <section
        id="why-reachwick"
        className="w-full py-20 lg:py-24 bg-[#F6F6F4] dark:bg-[#0A0C11] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 space-y-12">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
              Why ReachWick
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white tracking-tight leading-tight">
              Creative thinking meets technical expertise.
            </h2>
            <p className="text-base text-[#5C626B] dark:text-white/75 leading-relaxed">
              Design, technology and business operations shouldn&apos;t exist in isolation.
              ReachWick brings these disciplines together to create considered solutions around your
              business objectives.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_REACHWICK_DIFFERENTIATORS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 p-6 sm:p-7 space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#F6F6F4] dark:bg-white/8 text-[#FF1935] flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-extrabold text-[#101114] dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#5C626B] dark:text-white/70 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. HOW WE WORK */}
      <section
        id="how-we-work"
        className="w-full py-20 lg:py-24 bg-white dark:bg-[#0B0D12] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 space-y-12">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
              How We Work
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white tracking-tight">
              From the first conversation to the final delivery.
            </h2>
          </div>

          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {HOW_WE_WORK_STAGES.map((stage) => {
              const Icon = stage.icon;
              return (
                <li
                  key={stage.number}
                  className="rounded-2xl bg-[#F6F6F4] dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 p-6 sm:p-7 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#FF1935]">
                      {stage.number}
                    </span>
                    <div className="w-9 h-9 rounded-lg bg-white dark:bg-white/8 text-[#FF1935] flex items-center justify-center">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                  </div>
                  <h3 className="text-lg font-extrabold text-[#101114] dark:text-white">
                    {stage.title}
                  </h3>
                  <p className="text-sm text-[#5C626B] dark:text-white/70 leading-relaxed">
                    {stage.description}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* 11. ENGAGEMENT MODELS */}
      <section
        id="engagement-models"
        className="w-full py-20 lg:py-24 bg-[#F6F6F4] dark:bg-[#0A0C11] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                Engagement Models
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white tracking-tight">
                Choose a way of working that fits your needs.
              </h2>
            </div>

            <Link
              to="/pricing"
              className={`inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#101114] dark:bg-white text-white dark:text-[#101114] text-sm font-bold hover:bg-[#FF1935] dark:hover:bg-[#FF1935] dark:hover:text-white transition-colors motion-reduce:transition-none self-start sm:self-auto shrink-0 ${focusLight}`}
            >
              <span>Explore Engagement Models</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ENGAGEMENT_MODELS.map((model) => {
              const Icon = model.icon;
              return (
                <div
                  key={model.title}
                  className="rounded-2xl bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 p-7 space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#F6F6F4] dark:bg-white/8 text-[#FF1935] flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-extrabold text-[#101114] dark:text-white">
                    {model.title}
                  </h3>
                  <p className="text-sm text-[#5C626B] dark:text-white/70 leading-relaxed">
                    {model.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Compact Product-Specific Text Link Strip */}
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#E4E5E7] dark:border-white/10 text-sm">
            <p className="text-[#5C626B] dark:text-white/70 leading-relaxed pt-3 sm:pt-4">
              Looking for a connected website with intelligent automation? Explore Agentic Websites
              and its managed product options.
            </p>
            <Link
              to="/solutions/agentic-websites#plans"
              className={`inline-flex items-center gap-1.5 font-bold text-[#101114] dark:text-white hover:text-[#FF1935] transition-colors motion-reduce:transition-none shrink-0 pt-0 sm:pt-4 rounded-sm ${focusLight}`}
            >
              <span>Explore Product Options</span>
              <ArrowUpRight className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 12. FAQS (ALL 8 QUESTIONS & COMPLETE ANSWERS) */}
      <section
        id="homepage-faqs"
        className="w-full py-20 lg:py-24 bg-white dark:bg-[#0B0D12] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1000px] mx-auto px-4 sm:px-8 lg:px-12 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-3">
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>FAQs</span>
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white tracking-tight">
                Frequently asked questions.
              </h2>
            </div>

            <button
              type="button"
              onClick={toggleAllFaqs}
              className={`text-xs font-bold text-[#5C626B] dark:text-white/65 hover:text-[#FF1935] transition-colors cursor-pointer self-start sm:self-auto rounded-sm ${focusLight}`}
            >
              {allFaqsOpen ? 'Collapse answers' : 'Expand all 8 answers'}
            </button>
          </div>

          <div className="divide-y divide-[#E4E5E7] dark:divide-white/10 rounded-2xl bg-[#F6F6F4] dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 overflow-hidden">
            {HOMEPAGE_FAQS.map((item, idx) => {
              const isOpen = Boolean(openFaqs[idx]);
              return (
                <div key={item.q}>
                  {item.confirmComment && <HtmlComment text={item.confirmComment} />}
                  <h3>
                    <button
                      type="button"
                      id={`home-faq-btn-${idx}`}
                      aria-expanded={isOpen}
                      aria-controls={`home-faq-panel-${idx}`}
                      onClick={() => toggleFaq(idx)}
                      className={`w-full px-6 py-5 text-left flex items-center justify-between gap-4 text-base font-bold text-[#101114] dark:text-white hover:text-[#FF1935] transition-colors motion-reduce:transition-none cursor-pointer ${focusLight}`}
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#FF1935] shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  <SmoothAccordionPanel
                    id={`home-faq-panel-${idx}`}
                    labelledBy={`home-faq-btn-${idx}`}
                    isOpen={isOpen}
                    className="px-6 pb-5 text-sm sm:text-base text-[#5C626B] dark:text-white/75 leading-relaxed"
                  >
                    {item.a}
                  </SmoothAccordionPanel>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 13. FINAL CTA */}
      <section id="final-cta-section" className="w-full py-20 lg:py-24 bg-[#101114] text-white">
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="max-w-3xl space-y-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF1935]">
              Let&apos;s Build What&apos;s Next
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-[1.08]">
              Your next idea deserves the right expertise.
            </h2>
            <p className="text-base sm:text-lg text-white/75 leading-relaxed max-w-2xl">
              From creative design and intelligent websites to white-label partnerships and
              connected business systems — let&apos;s explore what ReachWick can build with you.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/book-a-call"
                className={`inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors motion-reduce:transition-none ${focusDark}`}
              >
                <span>Book a Discovery Call</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/contact"
                className={`inline-flex items-center gap-2 px-7 py-3.5 rounded-full border border-white/25 text-white text-sm font-bold hover:bg-white hover:text-[#101114] hover:border-white transition-colors motion-reduce:transition-none ${focusDark}`}
              >
                <span>Send Us a Message</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
