import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bot,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Globe,
  Mail,
  MapPin,
  Phone,
  Sparkles,
} from 'lucide-react';
import { Link, useRouter } from '../hooks/useRouter';
import { submitPublicEnquiry } from '../lib/cmsService';
import { AGENCY_CONTACT, REACHWICK_SERVICES } from '../data/agencyData';
import { Reveal } from '../components/Reveal';
import { AnimatedSubPageHero } from '../components/AnimatedSubPageHero';
import { ThemeSelect } from '../components/ThemeSelect';

const AGENTIC_PRODUCT_VALUE = 'Agentic Websites';

const AGENTIC_STARTING_POINTS = [
  { value: 'new-website', label: 'New Agentic Website' },
  { value: 'upgrade-existing', label: 'Upgrade Existing Website' },
  { value: 'undecided', label: 'Not sure yet' },
] as const;

const AGENTIC_PLAN_OPTIONS = [
  { value: 'essential', label: 'Agentic Essential (Proposed)' },
  { value: 'growth', label: 'Agentic Growth (Proposed)' },
  { value: 'business', label: 'Agentic Business (Proposed)' },
  { value: 'custom', label: 'Not sure yet / Tailored Configuration' },
] as const;

const AGENTIC_INDUSTRY_OPTIONS = [
  { value: '', label: 'Select your industry (optional)' },
  { value: 'Trades & Local Services', label: 'Trades & Local Services' },
  { value: 'Wrap Shops & Signmakers', label: 'Wrap Shops & Signmakers' },
  { value: 'Professional Services', label: 'Professional Services' },
  { value: 'E-commerce Businesses', label: 'E-commerce Businesses' },
  { value: 'Agencies & B2B Companies', label: 'Agencies & B2B Companies' },
  { value: 'Appointment-Based Businesses', label: 'Appointment-Based Businesses' },
  { value: 'Other UK Business', label: 'Other UK Business' },
];

const AGENTIC_CAPABILITY_OPTIONS = [
  'AI Chat Assistant',
  'AI Voice Assistant',
  'Prospect Discovery',
  'Outreach Automation',
  'Intelligent Follow-Ups',
  'Appointment Booking',
  'Lead & CRM Management',
  'Customer Re-engagement',
  'Business Reporting',
  'Human Oversight',
];

const PLAN_DEFAULT_CAPABILITIES: Record<string, string[]> = {
  essential: ['AI Chat Assistant', 'Appointment Booking', 'Business Reporting'],
  growth: [
    'AI Chat Assistant',
    'Prospect Discovery',
    'Outreach Automation',
    'Intelligent Follow-Ups',
    'Appointment Booking',
    'Lead & CRM Management',
    'Customer Re-engagement',
    'Business Reporting',
  ],
  business: [
    'AI Chat Assistant',
    'AI Voice Assistant',
    'Prospect Discovery',
    'Outreach Automation',
    'Intelligent Follow-Ups',
    'Appointment Booking',
    'Lead & CRM Management',
    'Customer Re-engagement',
    'Business Reporting',
    'Human Oversight',
  ],
};

function formatStartingPointLabel(value: string): string {
  const found = AGENTIC_STARTING_POINTS.find((o) => o.value === value);
  return found ? found.label : value;
}

function formatPlanLabel(value: string): string {
  const found = AGENTIC_PLAN_OPTIONS.find((o) => o.value === value);
  return found ? found.label.replace(' (Proposed)', '') : value;
}

const BASE_SERVICE_OPTIONS = [
  {
    value: AGENTIC_PRODUCT_VALUE,
    label: 'Agentic Websites (Managed Product)',
  },
  ...REACHWICK_SERVICES.map((svc) => ({
    value: svc.title,
    label: svc.title,
  })),
  {
    value: 'Growth Plan — Business Essentials',
    label: 'Growth Plan — Business Essentials',
  },
  {
    value: 'Growth Plan — Growth Partner',
    label: 'Growth Plan — Growth Partner',
  },
  {
    value: 'Growth Plan — Technology & AI Partner',
    label: 'Growth Plan — Technology & AI Partner',
  },
  {
    value: 'White-Label Wrap Design Partnership',
    label: 'White-Label Wrap Design Partnership',
  },
  { value: 'Multiple Services', label: 'Multiple Services' },
];

export function ContactPage() {
  const { navigate, search } = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [serviceInterest, setServiceInterest] = useState(REACHWICK_SERVICES[0].title);
  const [budget, setBudget] = useState('Tailored Quotation');
  const [timeline, setTimeline] = useState('Within 1–2 months');
  const [contactPreference, setContactPreference] = useState('Email or Phone');
  const [aiProcess, setAiProcess] = useState('');
  const [currentSoftware, setCurrentSoftware] = useState('');
  const [wrapProjectType, setWrapProjectType] = useState('Commercial Vehicle Wrap');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleCount, setVehicleCount] = useState('1 vehicle');

  // Agentic Websites product configuration state
  const [agenticIndustry, setAgenticIndustry] = useState('');
  const [agenticWebsiteUrl, setAgenticWebsiteUrl] = useState('');
  const [agenticStartingPoint, setAgenticStartingPoint] = useState('undecided');
  const [agenticPlan, setAgenticPlan] = useState('custom');
  const [agenticCapabilities, setAgenticCapabilities] = useState<string[]>([]);
  const [agenticExistingTools, setAgenticExistingTools] = useState('');

  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Preselect service, product plan, or starting point when arriving via query parameters
  useEffect(() => {
    const params = new URLSearchParams(search);
    const svcParam = params.get('service');
    const solParam = params.get('solution');
    const planParam = params.get('plan')?.toLowerCase().trim() || '';
    const startingPointParam = params.get('startingPoint')?.toLowerCase().trim() || '';

    const normalizedSvc = svcParam?.toLowerCase().trim() || '';
    const isAgenticQuery =
      normalizedSvc === 'agentic websites' ||
      normalizedSvc === 'agentic-websites' ||
      Boolean(planParam) ||
      Boolean(startingPointParam);

    if (isAgenticQuery) {
      setServiceInterest(AGENTIC_PRODUCT_VALUE);
    } else if (svcParam) {
      const exact = BASE_SERVICE_OPTIONS.find(
        (opt) => opt.value.toLowerCase() === normalizedSvc
      );
      if (exact) {
        setServiceInterest(exact.value);
      } else {
        const partial = BASE_SERVICE_OPTIONS.find((opt) =>
          opt.value.toLowerCase().includes(normalizedSvc)
        );
        setServiceInterest(partial ? partial.value : svcParam);
      }
    }

    if (
      planParam === 'essential' ||
      planParam === 'growth' ||
      planParam === 'business' ||
      planParam === 'custom'
    ) {
      setAgenticPlan(planParam);
      if (PLAN_DEFAULT_CAPABILITIES[planParam]) {
        setAgenticCapabilities(PLAN_DEFAULT_CAPABILITIES[planParam]);
      }
    }

    if (
      startingPointParam === 'new-website' ||
      startingPointParam === 'upgrade-existing' ||
      startingPointParam === 'undecided'
    ) {
      setAgenticStartingPoint(startingPointParam);
    } else if (solParam) {
      const lowerSol = solParam.toLowerCase();
      if (lowerSol.includes('new agentic website')) {
        setAgenticStartingPoint('new-website');
      } else if (lowerSol.includes('upgrade')) {
        setAgenticStartingPoint('upgrade-existing');
      } else {
        setAiProcess((prev) => prev || solParam);
      }
    }
  }, [search]);

  const serviceOptions = useMemo(() => {
    const exists = BASE_SERVICE_OPTIONS.some((o) => o.value === serviceInterest);
    return exists
      ? BASE_SERVICE_OPTIONS
      : [{ value: serviceInterest, label: serviceInterest }, ...BASE_SERVICE_OPTIONS];
  }, [serviceInterest]);

  const isAgenticProduct = serviceInterest === AGENTIC_PRODUCT_VALUE;

  const showAiFields =
    !isAgenticProduct &&
    (serviceInterest.toLowerCase().includes('ai') ||
      serviceInterest.toLowerCase().includes('automation'));

  const showWrapFields =
    !isAgenticProduct &&
    (serviceInterest.toLowerCase().includes('wrap') ||
      serviceInterest.toLowerCase().includes('fleet'));

  const toggleAgenticCapability = (cap: string) => {
    setAgenticCapabilities((prev) =>
      prev.includes(cap) ? prev.filter((item) => item !== cap) : [...prev, cap]
    );
  };

  const bookCallHref = useMemo(() => {
    if (!isAgenticProduct) return '/book-a-call';
    const qs = new URLSearchParams({ topic: 'agentic-websites' });
    if (agenticPlan && agenticPlan !== 'custom') qs.set('plan', agenticPlan);
    if (agenticStartingPoint && agenticStartingPoint !== 'undecided') {
      qs.set('startingPoint', agenticStartingPoint);
    }
    return `/book-a-call?${qs.toString()}`;
  }, [isAgenticProduct, agenticPlan, agenticStartingPoint]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.includes('@') || email.trim().length < 5) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (!isAgenticProduct && message.trim().length < 10) {
      setError('Please share at least a brief overview of your project (10+ characters).');
      return;
    }

    const extraContext: string[] = [];

    if (isAgenticProduct) {
      extraContext.push('Enquiry Type: Agentic Websites Product Configuration');
      extraContext.push(`Starting Point: ${formatStartingPointLabel(agenticStartingPoint)}`);
      extraContext.push(`Preferred Product Configuration: ${formatPlanLabel(agenticPlan)}`);
      if (agenticIndustry.trim()) {
        extraContext.push(`Industry: ${agenticIndustry.trim()}`);
      }
      if (agenticWebsiteUrl.trim()) {
        extraContext.push(`Existing Website URL: ${agenticWebsiteUrl.trim()}`);
      }
      if (agenticCapabilities.length > 0) {
        extraContext.push(`Required AI & Automation Capabilities: ${agenticCapabilities.join(', ')}`);
      }
      if (agenticExistingTools.trim()) {
        extraContext.push(`Existing Business Tools: ${agenticExistingTools.trim()}`);
      }
    }

    extraContext.push(`Preferred Timeline: ${timeline}`);
    extraContext.push(`Contact Preference: ${contactPreference}`);

    if (showAiFields && aiProcess.trim()) {
      extraContext.push(`Business Process to Automate: ${aiProcess.trim()}`);
    }
    if (showAiFields && currentSoftware.trim()) {
      extraContext.push(`Current Software / CRM: ${currentSoftware.trim()}`);
    }
    if (showWrapFields) {
      extraContext.push(`Wrap Project Type: ${wrapProjectType}`);
      if (vehicleModel.trim()) {
        extraContext.push(`Vehicle Make & Model: ${vehicleModel.trim()}`);
      }
      if (vehicleCount.trim()) {
        extraContext.push(`Number of Vehicles: ${vehicleCount.trim()}`);
      }
    }

    const primaryNote =
      message.trim() ||
      (isAgenticProduct
        ? `Agentic Websites configuration enquiry (${formatPlanLabel(agenticPlan)} · ${formatStartingPointLabel(agenticStartingPoint)}).`
        : '');

    const compiledMessage = `${primaryNote}\n\n---\n${extraContext.join('\n')}`;

    setSubmitting(true);
    try {
      await submitPublicEnquiry({
        name,
        email,
        phone,
        company,
        serviceInterest,
        budget: isAgenticProduct
          ? `Product Configuration — ${formatPlanLabel(agenticPlan)}`
          : budget,
        message: compiledMessage,
      });
      void fetch('/api/emails/lead-notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: isAgenticProduct ? 'agentic_product_enquiry' : 'enquiry',
          name,
          email,
          phone,
          service: serviceInterest,
          budget: isAgenticProduct
            ? `Product Configuration — ${formatPlanLabel(agenticPlan)}`
            : budget,
          message: compiledMessage,
        }),
      }).catch(() => undefined);

      if (isAgenticProduct) {
        const thankYouQs = new URLSearchParams({
          service: AGENTIC_PRODUCT_VALUE,
          plan: agenticPlan,
          startingPoint: agenticStartingPoint,
        });
        navigate(`/thank-you?${thankYouQs.toString()}`);
      } else {
        navigate('/thank-you');
      }
    } catch (err) {
      console.error('Failed to submit enquiry:', err);
      setError(
        'We could not submit your enquiry right now. Please check all fields and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F6F6F4] dark:bg-[#07090E] text-[#101114] dark:text-white min-h-screen">
      {/* Header */}
      <AnimatedSubPageHero innerClassName="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 py-12 lg:py-16">
        <div className="flex items-center gap-2 text-xs font-semibold text-white/60 mb-5">
          <Link to="/" className="hover:text-[#FF1935] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          <span className="text-[#FF1935]">Contact &amp; Locations</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
              Start a Conversation
            </p>
            <h1 className="text-4xl sm:text-5xl xl:text-[54px] font-extrabold tracking-tight text-white leading-[1.06]">
              Tell us what you would like your business to do better.
            </h1>
            <p className="text-base sm:text-lg text-white/75 max-w-2xl leading-relaxed">
              Share a brief below for a tailored vehicle wrap or digital quotation, call us
              directly, or reserve a discovery call straight onto our calendar.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white/[0.07] backdrop-blur-md text-white border border-white/15 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-2xl">
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF1935] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  Discovery Calls Open
                </p>
                <p className="text-base font-extrabold">Prefer to talk things through?</p>
                <p className="text-xs text-white/70">
                  Reserve a focused 25-minute discovery &amp; scoping call online.
                </p>
              </div>
              <Link
                to={bookCallHref}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-white hover:text-[#101114] transition-colors shrink-0"
              >
                <Calendar className="w-4 h-4" />
                {isAgenticProduct ? 'Book Product Call' : 'Book a Call'}
              </Link>
            </div>
          </div>
        </div>
      </AnimatedSubPageHero>

      {/* Contact Info & Locations Strip */}
      <section className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 pt-12">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          <Reveal>
            <a
              href={`tel:${AGENCY_CONTACT.phoneHref}`}
              className="group h-full block bg-white dark:bg-[#11141D] border border-[#E4E5E7] dark:border-white/10 hover:border-[#FF1935]/40 rounded-3xl p-6 transition-colors space-y-3"
            >
              <div className="w-11 h-11 rounded-2xl bg-[#FF1935]/10 text-[#FF1935] flex items-center justify-center">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C626B] dark:text-white/55">
                  Direct Phone / WhatsApp
                </p>
                <p className="font-mono text-lg font-extrabold mt-1 group-hover:text-[#FF1935] transition-colors">
                  {AGENCY_CONTACT.phoneDisplay}
                </p>
                <p className="text-xs text-[#5C626B] dark:text-white/60 mt-1">
                  Mon–Sat · UK Business Hours
                </p>
              </div>
            </a>
          </Reveal>

          <Reveal delay={0.05}>
            <a
              href={`mailto:${AGENCY_CONTACT.email}`}
              className="group h-full block bg-white dark:bg-[#11141D] border border-[#E4E5E7] dark:border-white/10 hover:border-[#FF1935]/40 rounded-3xl p-6 transition-colors space-y-3"
            >
              <div className="w-11 h-11 rounded-2xl bg-[#FF1935]/10 text-[#FF1935] flex items-center justify-center">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C626B] dark:text-white/55">
                  Studio Email Desk
                </p>
                <p className="text-base font-extrabold mt-1 break-all group-hover:text-[#FF1935] transition-colors">
                  {AGENCY_CONTACT.email}
                </p>
                <p className="text-xs text-[#5C626B] dark:text-white/60 mt-1">
                  Reviewed directly by our studio team
                </p>
              </div>
            </a>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="h-full bg-white dark:bg-[#11141D] border border-[#E4E5E7] dark:border-white/10 rounded-3xl p-6 space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#FF1935]/10 text-[#FF1935] flex items-center justify-center">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                  Location 01 · United Kingdom
                </p>
                <p className="text-lg font-extrabold mt-1">Dagenham, London, UK</p>
                <p className="text-xs text-[#5C626B] dark:text-white/65 mt-1 leading-relaxed">
                  UK Client Consultations, AI &amp; Growth Direction, Commercial Fleet Accounts
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="h-full bg-white dark:bg-[#11141D] border border-[#E4E5E7] dark:border-white/10 rounded-3xl p-6 space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#FF1935]/10 text-[#FF1935] flex items-center justify-center">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                  Location 02 · Pakistan
                </p>
                <p className="text-lg font-extrabold mt-1">Lahore, Pakistan</p>
                <p className="text-xs text-[#5C626B] dark:text-white/65 mt-1 leading-relaxed">
                  AI Engineering, Software &amp; Web Development, Brand &amp; Wrap Production Studio
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Main Split: Info + Form */}
      <section className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#101114] text-white border border-white/10 rounded-3xl p-8 space-y-6 shadow-xl">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                What Happens Next
              </p>
              <ul className="space-y-4 text-sm text-white/80">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5" />
                  <span>We review your brief carefully rather than sending automated templates.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5" />
                  <span>
                    We outline honest options, clear deliverables, and a tailored quotation —
                    including any separate third-party or AI usage costs.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5" />
                  <span>
                    No obligation or aggressive sales pressure — just clear commercial advice.
                  </span>
                </li>
              </ul>

              <div className="pt-6 border-t border-white/10 space-y-4">
                <div className="flex items-center gap-2 text-xs text-white/65">
                  <Clock className="w-4 h-4 text-[#FF1935]" />
                  <span>Direct review by our studio team</span>
                </div>

                <Link
                  to={bookCallHref}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors"
                >
                  <Calendar className="w-4 h-4" />
                  {isAgenticProduct ? 'Book a Product Discovery Call' : 'Book a Discovery Call'}
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right Form */}
          <div className="lg:col-span-7 bg-white dark:bg-[#11141D] border border-[#E4E5E7] dark:border-white/10 rounded-3xl p-8 sm:p-10 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-extrabold">
                  {isAgenticProduct ? 'Agentic Websites Configuration Enquiry' : 'Project Enquiry Form'}
                </h2>
                <p className="text-xs text-[#5C626B] dark:text-white/60 mt-1">
                  {isAgenticProduct
                    ? 'Configure your requirements below. Only your name and email are required to start the conversation.'
                    : 'Share as much or as little detail as you have right now.'}
                </p>
              </div>
              <Link
                to={bookCallHref}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E4E5E7] dark:border-white/15 text-xs font-bold hover:border-[#FF1935] hover:text-[#FF1935] transition-colors"
              >
                <Calendar className="w-3.5 h-3.5 text-[#FF1935]" />
                Prefer a Call? Book Slot
              </Link>
            </div>

            {isAgenticProduct && (
              <div className="mb-6 rounded-2xl bg-[#101114] text-white border border-white/12 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    Selected Product Context
                  </span>
                  <Link
                    to="/solutions/agentic-websites#plans"
                    className="text-[11px] font-semibold text-white/70 hover:text-white underline underline-offset-2"
                  >
                    Review Product Plans
                  </Link>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-md bg-white/[0.08] border border-white/12 font-semibold">
                    Product: Agentic Websites
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-white/[0.08] border border-white/12 font-semibold">
                    Starting Point: {formatStartingPointLabel(agenticStartingPoint)}
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-[#FF1935]/20 border border-[#FF1935]/40 text-white font-semibold">
                    Configuration: {formatPlanLabel(agenticPlan)}
                  </span>
                </div>
                <p className="text-[11px] text-white/60 leading-relaxed">
                  No payment is collected online. We review your configuration, technical
                  compatibility and commercial terms with you before work begins.
                </p>
              </div>
            )}

            {error && (
              <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-600 dark:text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-4 py-3 rounded-xl border border-[#E4E5E7] dark:border-white/10 bg-[#F6F6F4] dark:bg-white/5 text-sm text-[#101114] dark:text-white focus:outline-none focus:border-[#FF1935]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                    Work Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.co.uk"
                    className="w-full px-4 py-3 rounded-xl border border-[#E4E5E7] dark:border-white/10 bg-[#F6F6F4] dark:bg-white/5 text-sm text-[#101114] dark:text-white focus:outline-none focus:border-[#FF1935]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+44 7723 122581"
                    className="w-full px-4 py-3 rounded-xl border border-[#E4E5E7] dark:border-white/10 bg-[#F6F6F4] dark:bg-white/5 text-sm text-[#101114] dark:text-white focus:outline-none focus:border-[#FF1935]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                    Business Name
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Company name"
                    className="w-full px-4 py-3 rounded-xl border border-[#E4E5E7] dark:border-white/10 bg-[#F6F6F4] dark:bg-white/5 text-sm text-[#101114] dark:text-white focus:outline-none focus:border-[#FF1935]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                    {isAgenticProduct ? 'Product / Service *' : 'Primary Service *'}
                  </label>
                  <ThemeSelect
                    ariaLabel="Primary Service"
                    value={serviceInterest}
                    onChange={setServiceInterest}
                    options={serviceOptions}
                  />
                </div>

                {isAgenticProduct ? (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                      Industry
                    </label>
                    <ThemeSelect
                      ariaLabel="Industry"
                      value={agenticIndustry}
                      onChange={setAgenticIndustry}
                      options={AGENTIC_INDUSTRY_OPTIONS}
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                      Typical Investment Range
                    </label>
                    <ThemeSelect
                      ariaLabel="Typical Investment Range"
                      value={budget}
                      onChange={setBudget}
                      options={[
                        { value: 'Tailored Quotation', label: 'Not sure yet — tailored quotation' },
                        { value: 'Under £1,500', label: 'Under £1,500' },
                        { value: '£1,500 – £3,500', label: '£1,500 – £3,500' },
                        { value: '£3,500 – £7,500', label: '£3,500 – £7,500' },
                        { value: '£7,500 – £15,000', label: '£7,500 – £15,000' },
                        { value: '£15,000+', label: '£15,000+' },
                        { value: 'Monthly Partnership', label: 'Monthly Growth Plan' },
                      ]}
                    />
                  </div>
                )}
              </div>

              {isAgenticProduct && (
                <div className="rounded-2xl bg-[#F6F6F4] dark:bg-white/[0.04] border border-[#E4E5E7] dark:border-white/10 p-5 sm:p-6 space-y-5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#FF1935]">
                    <Bot className="w-4 h-4" aria-hidden="true" />
                    <span>Agentic Websites Configuration Details</span>
                  </div>

                  {/* New website or existing website upgrade */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                      Starting Point (New Website or Existing Upgrade)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {AGENTIC_STARTING_POINTS.map((opt) => {
                        const active = agenticStartingPoint === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setAgenticStartingPoint(opt.value)}
                            aria-pressed={active}
                            className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold text-left transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#101114] dark:bg-[#FF1935] text-white border-[#101114] dark:border-[#FF1935]'
                                : 'bg-white dark:bg-[#11141D] text-[#101114] dark:text-white/80 border-[#E4E5E7] dark:border-white/12 hover:border-[#FF1935]/50'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Preferred product configuration + Existing website URL */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                        Preferred Product Configuration
                      </label>
                      <ThemeSelect
                        ariaLabel="Preferred Product Configuration"
                        value={agenticPlan}
                        onChange={(val) => {
                          setAgenticPlan(val);
                          if (PLAN_DEFAULT_CAPABILITIES[val] && agenticCapabilities.length === 0) {
                            setAgenticCapabilities(PLAN_DEFAULT_CAPABILITIES[val]);
                          }
                        }}
                        options={AGENTIC_PLAN_OPTIONS.map((o) => ({
                          value: o.value,
                          label: o.label,
                        }))}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                        Existing Website URL (If Applicable)
                      </label>
                      <input
                        type="text"
                        value={agenticWebsiteUrl}
                        onChange={(e) => setAgenticWebsiteUrl(e.target.value)}
                        placeholder="https://yourbusiness.co.uk"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E5E7] dark:border-white/10 bg-white dark:bg-[#11141D] text-sm text-[#101114] dark:text-white focus:outline-none focus:border-[#FF1935]"
                      />
                    </div>
                  </div>

                  {/* Required AI & automation capabilities */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                      Required AI &amp; Automation Capabilities (Optional)
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {AGENTIC_CAPABILITY_OPTIONS.map((cap) => {
                        const selected = agenticCapabilities.includes(cap);
                        return (
                          <button
                            key={cap}
                            type="button"
                            onClick={() => toggleAgenticCapability(cap)}
                            aria-pressed={selected}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#FF1935] text-white border-[#FF1935]'
                                : 'bg-white dark:bg-[#11141D] text-[#101114] dark:text-white/80 border-[#E4E5E7] dark:border-white/12 hover:border-[#FF1935]/50'
                            }`}
                          >
                            {cap}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Existing business tools */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                      Existing Business Tools (Optional)
                    </label>
                    <input
                      type="text"
                      value={agenticExistingTools}
                      onChange={(e) => setAgenticExistingTools(e.target.value)}
                      placeholder="e.g. CRM, booking calendar, email provider, current website platform"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E5E7] dark:border-white/10 bg-white dark:bg-[#11141D] text-sm text-[#101114] dark:text-white focus:outline-none focus:border-[#FF1935]"
                    />
                  </div>
                </div>
              )}

              {showWrapFields && (
                <div className="rounded-2xl bg-[#F6F6F4] dark:bg-white/[0.04] border border-[#E4E5E7] dark:border-white/10 p-5 space-y-4">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#FF1935]">
                    Vehicle Wrap Details (Optional)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                        Project Type
                      </label>
                      <ThemeSelect
                        ariaLabel="Wrap Project Type"
                        value={wrapProjectType}
                        onChange={setWrapProjectType}
                        options={[
                          { value: 'Commercial Vehicle Wrap', label: 'Commercial Vehicle Wrap' },
                          { value: 'Fleet Livery System', label: 'Fleet Livery System' },
                          {
                            value: 'Vehicle Signage & Lettering',
                            label: 'Vehicle Signage & Lettering',
                          },
                          { value: 'White-Label Wrap Design', label: 'White-Label Wrap Design' },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                        Vehicle Make &amp; Model
                      </label>
                      <input
                        type="text"
                        value={vehicleModel}
                        onChange={(e) => setVehicleModel(e.target.value)}
                        placeholder="e.g. Ford Transit Custom L2H1"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E5E7] dark:border-white/10 bg-white dark:bg-white/5 text-sm text-[#101114] dark:text-white focus:outline-none focus:border-[#FF1935]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                        Number of Vehicles
                      </label>
                      <input
                        type="text"
                        value={vehicleCount}
                        onChange={(e) => setVehicleCount(e.target.value)}
                        placeholder="e.g. 1 vehicle or 5 vans"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E5E7] dark:border-white/10 bg-white dark:bg-white/5 text-sm text-[#101114] dark:text-white focus:outline-none focus:border-[#FF1935]"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                    Preferred Timeline
                  </label>
                  <ThemeSelect
                    ariaLabel="Preferred Timeline"
                    value={timeline}
                    onChange={setTimeline}
                    options={[
                      { value: 'As soon as possible', label: 'As soon as possible' },
                      { value: 'Within 1–2 months', label: 'Within 1–2 months' },
                      { value: 'Next quarter', label: 'Next quarter' },
                      { value: 'Exploratory / Planning', label: 'Exploratory / Planning' },
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                    Contact Preference
                  </label>
                  <ThemeSelect
                    ariaLabel="Contact Preference"
                    value={contactPreference}
                    onChange={setContactPreference}
                    options={[
                      { value: 'Email or Phone', label: 'Email or Phone' },
                      { value: 'Email Only', label: 'Email Only' },
                      { value: 'Phone / WhatsApp', label: 'Phone / WhatsApp' },
                      { value: 'Video Call', label: 'Video Call' },
                    ]}
                  />
                </div>
              </div>

              {showAiFields && (
                <div className="rounded-2xl bg-[#F6F6F4] dark:bg-white/5 border border-[#E4E5E7] dark:border-white/10 p-5 space-y-4">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#FF1935]">
                    <Bot className="w-4 h-4" />
                    <span>Optional AI &amp; Automation Details</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#5C626B] dark:text-white/65 mb-1.5">
                        Business Process to Automate
                      </label>
                      <input
                        type="text"
                        value={aiProcess}
                        onChange={(e) => setAiProcess(e.target.value)}
                        placeholder="e.g. Missed calls, CRM lead follow-ups, order support"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E5E7] dark:border-white/10 bg-white dark:bg-[#11141D] text-sm text-[#101114] dark:text-white focus:outline-none focus:border-[#FF1935]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#5C626B] dark:text-white/65 mb-1.5">
                        Current Software / CRM Used
                      </label>
                      <input
                        type="text"
                        value={currentSoftware}
                        onChange={(e) => setCurrentSoftware(e.target.value)}
                        placeholder="e.g. HubSpot, Shopify, Google Workspace, Xero"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E5E7] dark:border-white/10 bg-white dark:bg-[#11141D] text-sm text-[#101114] dark:text-white focus:outline-none focus:border-[#FF1935]"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/65 mb-2">
                  {isAgenticProduct ? 'Additional Requirements (Optional)' : 'Project Overview *'}
                </label>
                <textarea
                  required={!isAgenticProduct}
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    isAgenticProduct
                      ? 'Share any goals, customer journey details, compliance considerations or questions about Agentic Websites...'
                      : 'Tell us about your business, what problem you want to solve, or any links we should review...'
                  }
                  className="w-full px-4 py-3 rounded-xl border border-[#E4E5E7] dark:border-white/10 bg-[#F6F6F4] dark:bg-white/5 text-sm text-[#101114] dark:text-white focus:outline-none focus:border-[#FF1935]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-[#101114] dark:hover:bg-white dark:hover:text-[#101114] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submitting
                  ? 'Sending Enquiry...'
                  : isAgenticProduct
                  ? 'Submit Product Configuration Enquiry'
                  : 'Submit Project Enquiry'}
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
