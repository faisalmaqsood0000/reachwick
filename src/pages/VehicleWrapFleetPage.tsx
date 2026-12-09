import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Box,
  Briefcase,
  Building2,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Eye,
  FileCheck2,
  FileCode2,
  Handshake,
  HelpCircle,
  Layers,
  Lock,
  Palette,
  PenTool,
  Printer,
  Ruler,
  ShieldCheck,
  Truck,
  Type,
  Wrench,
} from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { BRAND_ASSETS } from '../data/agencyData';
import { usePublicContent } from '../context/PublicContentContext';
import { MediaImage } from '../components/MediaImage';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { SmoothAccordionPanel } from '../components/SmoothAccordionPanel';

const PAGE_TITLE = 'Vehicle Wrap & Fleet Design UK | ReachWick';
const PAGE_DESCRIPTION =
  'Professional vehicle wrap design, commercial van graphics, fleet livery and production-ready artwork for UK businesses, wrap shops and signmakers.';
const PAGE_CANONICAL = 'https://reachwick.co.uk/services/vehicle-wrap-fleet-design';

const SERVICE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Service',
  name: 'Commercial Vehicle Wrap & Fleet Design',
  serviceType: 'Vehicle Wrap Design & Fleet Livery',
  areaServed: 'GB',
  provider: {
    '@type': 'Organization',
    name: 'ReachWick',
    url: 'https://reachwick.co.uk',
  },
  description: PAGE_DESCRIPTION,
  url: PAGE_CANONICAL,
};

const BUSINESS_CHALLENGES = [
  {
    number: '01',
    title: 'Poor Brand Visibility',
    description:
      'Overcrowded layouts, unclear messaging and weak visual hierarchy make businesses difficult to recognise.',
    icon: Eye,
  },
  {
    number: '02',
    title: 'Inconsistent Fleet Branding',
    description:
      'Different vehicle models and configurations can create an inconsistent brand appearance without a considered design system.',
    icon: Truck,
  },
  {
    number: '03',
    title: 'Production Challenges',
    description:
      'Incorrect scaling, unsuitable artwork and insufficient production considerations can lead to unnecessary revisions and delays.',
    icon: AlertTriangle,
  },
  {
    number: '04',
    title: 'Limited Design Capacity',
    description:
      'Wrap shops and signmakers may require additional specialist design support when project workloads increase.',
    icon: Layers,
  },
];

const SERVICE_CAPABILITIES = [
  {
    number: '01',
    title: 'Commercial Vehicle Wrap Design',
    description:
      'Full, half and partial wrap designs tailored to your vehicle, brand identity and commercial objectives.',
    icon: Car,
  },
  {
    number: '02',
    title: 'Fleet Livery Systems',
    description:
      'Consistent branding across multiple vehicle types, sizes and configurations, while respecting the characteristics of each vehicle.',
    icon: Truck,
  },
  {
    number: '03',
    title: 'White-Label Wrap Design',
    description:
      'Confidential outsourced design support for vehicle wrap shops, signmakers and creative agencies.',
    icon: ShieldCheck,
  },
  {
    number: '04',
    title: 'Vehicle Signage & Lettering',
    description:
      'Practical cut-vinyl graphics, business lettering and partial vehicle branding for commercial and trade vehicles.',
    icon: Type,
  },
  {
    number: '05',
    title: '3D Vehicle Visualisation',
    description:
      'Realistic visual presentations that help you understand the proposed vehicle graphics before production.',
    icon: Box,
  },
  {
    number: '06',
    title: 'Multi-Angle Vehicle Mockups',
    description:
      'Clear vehicle design presentations for client review, stakeholder feedback and design approval.',
    icon: Layers,
  },
  {
    number: '07',
    title: 'Production-Ready Artwork',
    description:
      'Artwork prepared around confirmed vehicle dimensions and agreed print production specifications.',
    icon: FileCode2,
  },
];

const CORE_DELIVERABLES = [
  'Vehicle-specific design layouts',
  'Brand identity and colour application',
  'Multi-angle visual approval proofs',
  'Agreed design revisions',
  'Scaled production artwork',
  'Bleed, panel and window considerations',
  'Agreed print specifications and artwork handover',
  'Multi-vehicle fleet adaptation files, where included in scope',
];

const WHITE_LABEL_BENEFITS = [
  {
    title: 'Confidential Collaboration',
    description:
      'A discreet working relationship that respects your client relationships and agreed confidentiality requirements.',
    icon: Lock,
  },
  {
    title: 'Your Brand, Not Ours',
    description: 'Design deliverables prepared for presentation under your own business identity.',
    icon: Handshake,
  },
  {
    title: 'Project-Based Design Support',
    description:
      'Additional specialist design support based on your project requirements and agreed scope.',
    icon: Briefcase,
  },
  {
    title: 'Production-Focused Delivery',
    description: 'Artwork prepared around the vehicle and agreed production specifications.',
    icon: Printer,
  },
];

const PRACTICAL_OUTCOMES = [
  {
    title: 'Stronger Brand Recognition',
    description:
      'Clear vehicle graphics designed to help people recognise your business on the road.',
    icon: Eye,
  },
  {
    title: 'Consistent Fleet Identity',
    description:
      'A considered visual approach across different commercial vehicle types and configurations.',
    icon: Truck,
  },
  {
    title: 'Clearer Production Handover',
    description:
      'Artwork and visual proofs prepared around agreed requirements for your chosen print and installation partner.',
    icon: FileCheck2,
  },
];

const WHO_WE_WORK_WITH = [
  {
    title: 'Trades & Contractors',
    description: 'Electricians, plumbers, builders, heating engineers and other trade businesses.',
    icon: Wrench,
  },
  {
    title: 'Commercial Fleet Operators',
    description: 'Businesses looking to maintain a consistent visual identity across multiple vehicles.',
    icon: Truck,
  },
  {
    title: 'Service & Delivery Businesses',
    description: 'Companies using commercial vehicles as part of their everyday operations.',
    icon: Building2,
  },
  {
    title: 'Wrap Shops & Signmakers',
    description: 'Vehicle graphics specialists requiring additional design and artwork support.',
    icon: Palette,
  },
];

const DELIVERY_PROCESS = [
  {
    number: '01',
    title: 'Project Brief & Vehicle Verification',
    description:
      'We establish your branding requirements, vehicle make, model, year, wheelbase, roof height, wrap coverage and intended production method.',
    icon: ClipboardCheck,
  },
  {
    number: '02',
    title: 'Creative Design Development',
    description:
      'We develop vehicle-specific layouts focused on brand recognition, visual balance and practical application.',
    icon: PenTool,
  },
  {
    number: '03',
    title: 'Visual Proofs & Approval',
    description:
      'You review the proposed design through vehicle mockups and request revisions within the agreed project scope.',
    icon: CheckCircle2,
  },
  {
    number: '04',
    title: 'Artwork Preparation & Handover',
    description:
      'Approved designs are prepared according to agreed production specifications and delivered to you or your appointed print and installation partner.',
    icon: FileCode2,
  },
];

const WRAP_FAQS = [
  {
    q: 'Do you print and install vehicle wraps?',
    a: 'ReachWick specialises in vehicle graphics design, visualisation and artwork preparation. Physical vinyl printing and installation are handled by your chosen print and installation partner.',
  },
  {
    q: 'How much does vehicle wrap design cost?',
    a: 'Pricing depends on the vehicle type, wrap coverage, design complexity, number of vehicles and required deliverables. Share your project requirements with us and we will provide a tailored quotation.',
  },
  {
    q: 'How long does a vehicle wrap design take?',
    a: 'Project timelines depend on the design brief, vehicle details, design complexity and revision requirements. An estimated timeline is agreed before work begins.',
  },
  {
    q: 'Do you offer white-label vehicle wrap design?',
    a: 'Yes. We provide confidential design support for wrap shops, signmakers and agencies, with deliverables prepared for presentation under your own brand.',
  },
  {
    q: 'Can you design graphics for an entire fleet?',
    a: 'Yes. We develop consistent fleet livery systems across different vehicle models, sizes and configurations while maintaining a unified brand identity.',
  },
  {
    q: 'What information do you need to get started?',
    a: 'We typically require the vehicle make, model, year, wheelbase and roof height, along with your logo, brand assets, business information, preferred wrap coverage and design requirements. Photographs of the actual vehicle and any available production specifications are also helpful.',
  },
  {
    q: 'Can I use my own printer and installer?',
    a: 'Yes. Artwork is prepared according to agreed production specifications for handover to your chosen print and installation partner. You are not required to use a particular supplier.',
  },
  {
    q: 'Are design revisions included?',
    a: 'Revision allowances are agreed as part of your project quotation. Any additional revisions or changes outside the original scope are discussed before further work proceeds.',
  },
];

/**
 * Original technical SVG blueprint showing commercial van elevation,
 * bleed margin, panel seams and window cut-out zones for Section 07.
 */
function VehicleBlueprintIllustration() {
  return (
    <div
      className="rounded-2xl bg-[#101114] text-white border border-white/10 p-6 space-y-4"
      role="img"
      aria-label="Technical commercial van artwork blueprint illustrating bleed margins, panel seams, window zones, and scaled layout panels"
    >
      <div className="flex items-center justify-between gap-3 text-[11px] font-mono text-white/65 border-b border-white/10 pb-3">
        <span className="inline-flex items-center gap-1.5 text-white font-semibold">
          <Ruler className="w-3.5 h-3.5 text-[#FF1935]" aria-hidden="true" />
          COMMERCIAL VAN ELEVATION · ARTWORK TEMPLATE
        </span>
        <span className="text-[#FF1935]">BLEED + PANEL ZONES</span>
      </div>

      <svg
        viewBox="0 0 520 260"
        className="w-full h-auto block"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="wrapBpGrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="520" height="260" rx="10" fill="#0B0E14" />
        <rect width="520" height="260" rx="10" fill="url(#wrapBpGrid)" />

        {/* Outer bleed guide */}
        <rect
          x="32"
          y="34"
          width="456"
          height="168"
          rx="6"
          stroke="#FF1935"
          strokeOpacity="0.45"
          strokeWidth="1.2"
          strokeDasharray="6 4"
        />
        <text x="42" y="48" fill="#FF1935" fontSize="9" fontFamily="monospace">
          PRINT BLEED BOUNDARY
        </text>

        {/* Van body elevation */}
        <g transform="translate(56, 62)">
          <path
            d="M 10 112 L 10 18 Q 10 6 26 6 L 284 6 Q 302 6 316 18 L 364 52 L 396 58 Q 408 62 408 78 L 408 112 L 366 112 A 26 26 0 0 0 314 112 L 116 112 A 26 26 0 0 0 64 112 Z"
            fill="#151924"
            stroke="#FFFFFF"
            strokeOpacity="0.82"
            strokeWidth="1.6"
          />

          {/* Livery zone shading */}
          <path
            d="M 12 86 L 218 22 L 268 22 L 122 110 L 12 110 Z"
            fill="#FF1935"
            fillOpacity="0.22"
            stroke="#FF1935"
            strokeWidth="1.2"
          />

          {/* Cab window cut-out */}
          <path
            d="M 294 18 L 350 52 L 294 52 Z"
            fill="#0B0E14"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="1.2"
            strokeDasharray="3 2"
          />

          {/* Panel seam vertical guides */}
          <line
            x1="138"
            y1="6"
            x2="138"
            y2="112"
            stroke="rgba(255,255,255,0.32)"
            strokeWidth="1"
            strokeDasharray="4 3"
          />
          <line
            x1="282"
            y1="6"
            x2="282"
            y2="112"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1.2"
          />

          {/* Safe typography box */}
          <rect
            x="30"
            y="30"
            width="234"
            height="46"
            rx="4"
            stroke="rgba(255,255,255,0.38)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <text x="42" y="50" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="sans-serif">
            SAFE BRAND &amp; MESSAGE ZONE
          </text>
          <text x="42" y="65" fill="rgba(255,255,255,0.6)" fontSize="9" fontFamily="monospace">
            CLEAR OF HANDLES, SEAMS &amp; ARCHES
          </text>

          {/* Wheel arches & wheels */}
          <circle cx="90" cy="112" r="22" fill="#0B0E14" stroke="#FFFFFF" strokeOpacity="0.7" />
          <circle cx="90" cy="112" r="10" stroke="rgba(255,255,255,0.35)" />
          <circle cx="340" cy="112" r="22" fill="#0B0E14" stroke="#FFFFFF" strokeOpacity="0.7" />
          <circle cx="340" cy="112" r="10" stroke="rgba(255,255,255,0.35)" />
        </g>

        {/* Bottom dimension bar */}
        <line x1="66" y1="226" x2="464" y2="226" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
        <line x1="66" y1="220" x2="66" y2="232" stroke="rgba(255,255,255,0.5)" strokeWidth="1" />
        <line x1="464" y1="220" x2="464" y2="232" stroke="rgba(255,255,255,0.5)" strokeWidth="1" />
        <text
          x="192"
          y="244"
          fill="rgba(255,255,255,0.65)"
          fontSize="9"
          fontFamily="monospace"
        >
          SCALED TO CONFIRMED WHEELBASE &amp; ROOF HEIGHT
        </text>
      </svg>

      <div className="grid grid-cols-3 gap-3 text-xs pt-1">
        <div className="rounded-lg bg-white/[0.04] border border-white/10 p-3">
          <p className="font-mono text-[10px] text-[#FF1935]">PANELS</p>
          <p className="font-semibold text-white mt-0.5">Side, Rear &amp; Bonnet</p>
        </div>
        <div className="rounded-lg bg-white/[0.04] border border-white/10 p-3">
          <p className="font-mono text-[10px] text-[#FF1935]">PROOFS</p>
          <p className="font-semibold text-white mt-0.5">Multi-Angle Review</p>
        </div>
        <div className="rounded-lg bg-white/[0.04] border border-white/10 p-3">
          <p className="font-mono text-[10px] text-[#FF1935]">HANDOVER</p>
          <p className="font-semibold text-white mt-0.5">Agreed Print Specs</p>
        </div>
      </div>
    </div>
  );
}

/**
 * Custom vector workflow diagram showing the discreet white-label relationship
 * between a wrap shop, ReachWick design studio, and final branded client handover.
 */
function WhiteLabelFlowIllustration() {
  return (
    <div
      className="rounded-2xl bg-white/[0.04] border border-white/12 p-6 space-y-5"
      role="img"
      aria-label="White-label workflow diagram: Your wrap shop briefs ReachWick behind the scenes, and final proofs and artwork are delivered under your own brand"
    >
      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF1935]">
        White-Label Design Workflow
      </p>

      <div className="space-y-3">
        <div className="rounded-xl bg-[#161A25] border border-white/12 p-4 flex items-start gap-3.5">
          <div className="w-9 h-9 rounded-lg bg-white/10 text-white flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-mono text-white/55">01 · YOUR WRAP SHOP</p>
            <p className="text-sm font-bold text-white mt-0.5">
              You manage the client relationship &amp; brief
            </p>
            <p className="text-xs text-white/65 mt-1">
              Share vehicle details, customer branding and your print specifications with us.
            </p>
          </div>
        </div>

        <div className="flex justify-center">
          <ArrowDown className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
        </div>

        <div className="rounded-xl bg-[#161A25] border border-[#FF1935]/50 p-4 flex items-start gap-3.5">
          <div className="w-9 h-9 rounded-lg bg-[#FF1935] text-white flex items-center justify-center shrink-0">
            <PenTool className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-mono text-[#FF1935]">02 · REACHWICK (BEHIND THE SCENES)</p>
            <p className="text-sm font-bold text-white mt-0.5">
              Vehicle wrap concepts, proofs &amp; production artwork
            </p>
            <p className="text-xs text-white/65 mt-1">
              Prepared discreetly around your agreed scope, vehicle model and production requirements.
            </p>
          </div>
        </div>

        <div className="flex justify-center">
          <ArrowDown className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
        </div>

        <div className="rounded-xl bg-[#161A25] border border-white/12 p-4 flex items-start gap-3.5">
          <div className="w-9 h-9 rounded-lg bg-white/10 text-white flex items-center justify-center shrink-0">
            <FileCheck2 className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-mono text-white/55">03 · YOUR CLIENT HANDOVER</p>
            <p className="text-sm font-bold text-white mt-0.5">
              Presented, printed &amp; installed under your brand
            </p>
            <p className="text-xs text-white/65 mt-1">
              Deliverables ready to present as your own, then move straight to print and fitting.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function VehicleWrapFleetPage() {
  const { projects, isUsingFallbackShowcase } = usePublicContent();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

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
    canonical.href = PAGE_CANONICAL;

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

  // Section 04 rule: Only show genuine published vehicle wrap assets if available; otherwise omit section cleanly.
  const wrapPortfolioProjects = isUsingFallbackShowcase
    ? []
    : projects.filter(
        (p) =>
          !p.id.startsWith('showcase_proj_') &&
          (p.category.toLowerCase().includes('wrap') ||
            p.category.toLowerCase().includes('vehicle') ||
            p.services.some((s) => s.toLowerCase().includes('wrap')))
      );

  const scrollToWhiteLabel = () => {
    const target = document.getElementById('white-label-section');
    if (!target) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
  };

  const focusLight =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0B0D12]';
  const focusDark =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101114]';

  return (
    <div className="w-full overflow-x-hidden bg-[#F6F6F4] dark:bg-[#07090E] text-[#101114] dark:text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(SERVICE_SCHEMA) }}
      />

      {/* SECTION 01 (BREADCRUMB) & SECTION 02 (SERVICE HERO) */}
      <section className="relative w-full bg-[#101114] text-white border-b border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.1]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />

        <div className="relative z-10 w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 pt-8 pb-16 lg:pt-10 lg:pb-24 space-y-10">
          {/* Section 01 — Clean Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs font-semibold text-white/65 pb-6 border-b border-white/10"
          >
            <Link
              to="/"
              className={`hover:text-[#FF1935] transition-colors rounded-sm ${focusDark}`}
            >
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
            <Link
              to="/services"
              className={`hover:text-[#FF1935] transition-colors rounded-sm ${focusDark}`}
            >
              Services
            </Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
            <span className="text-[#FF1935]" aria-current="page">
              Vehicle Wrap &amp; Fleet Design
            </span>
          </nav>

          {/* Section 02 — Service Hero */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                Commercial Vehicle Graphics &amp; Fleet Branding
              </p>

              <div className="space-y-3">
                <h1 className="text-4xl sm:text-5xl xl:text-[52px] font-extrabold text-white tracking-tight leading-[1.06]">
                  Commercial Vehicle Wrap &amp; Fleet Design
                </h1>
                <p className="text-xl sm:text-2xl font-bold text-white/90 leading-snug">
                  Designed to stand out on the road. Built for production.
                </p>
              </div>

              <div className="space-y-3 text-base text-white/75 leading-relaxed max-w-xl">
                <p>
                  Professional vehicle wrap design, fleet branding and production-ready artwork for
                  businesses, signmakers and vehicle wrap specialists.
                </p>
                <p>
                  From a single commercial van to an entire fleet, we create vehicle graphics that
                  balance brand visibility, practical design and vehicle-specific precision — ready
                  for your chosen print and installation partner.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/contact?service=wrap"
                  className={`inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors motion-reduce:transition-none ${focusDark}`}
                >
                  <span>Get a Design Quote</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                <button
                  type="button"
                  onClick={scrollToWhiteLabel}
                  className={`inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-white/25 text-white text-sm font-bold hover:bg-white hover:text-[#101114] hover:border-white transition-colors motion-reduce:transition-none cursor-pointer ${focusDark}`}
                >
                  <span>Explore White-Label Partnerships</span>
                  <ArrowDown className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Capability Strip */}
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-7 border-t border-white/12 text-sm">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-white/50">
                    Specialisation
                  </dt>
                  <dd className="mt-1 font-bold text-white">Design &amp; Artwork</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-white/50">
                    Project Scope
                  </dt>
                  <dd className="mt-1 font-bold text-white">Single Vehicle to Fleet</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-white/50">
                    Delivery
                  </dt>
                  <dd className="mt-1 font-bold text-white">Direct &amp; White-Label</dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-6">
              <figure className="rounded-2xl overflow-hidden bg-[#151822] border border-white/12 shadow-2xl">
                <div className="relative aspect-[16/10] bg-[#0B0D12]">
                  <MediaImage
                    src={BRAND_ASSETS.wrapAfter}
                    alt="ReachWick commercial vehicle wrap design concept showing high-contrast fleet livery typography and graphics"
                    className="w-full h-full object-cover"
                  />
                </div>
                <figcaption className="px-5 py-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-white/70">
                  <span>Original Commercial Van Livery Visualisation</span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#FF1935]">
                    Design Concept
                  </span>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 03 — INTERACTIVE BEFORE & AFTER COMPARISON */}
      <section
        id="before-after-comparison"
        className="w-full py-20 lg:py-24 bg-white dark:bg-[#0B0D12] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 space-y-10">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
              Vehicle Branding in Action
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white tracking-tight">
              From everyday vehicle to recognisable brand.
            </h2>
            <p className="text-base text-[#5C626B] dark:text-white/70 leading-relaxed">
              Explore how considered typography, colour, layout and vehicle-specific design can
              transform an ordinary commercial vehicle into a distinctive brand presence.
            </p>
          </div>

          <BeforeAfterSlider
            beforeImage={BRAND_ASSETS.wrapBefore}
            afterImage={BRAND_ASSETS.wrapAfter}
            beforeLabel="Unbranded Vehicle"
            afterLabel="Branded Vehicle"
            interactionLabel="Drag to Compare"
            conceptBadge="Design Concept"
            title="Commercial Van Visual Transformation"
            subtitle="Compare an unbranded commercial van against a ReachWick vehicle wrap design concept."
            footnote="Design Concept — this interactive comparison demonstrates visual transformation only. Final seam alignment, vehicle measurements and installation tolerances are verified during production preparation with your chosen printer and installer."
          />
        </div>
      </section>

      {/* SECTION 04 — SELECTED WORK & DESIGN CONCEPTS (Omitted cleanly when no additional genuine wrap portfolio assets exist) */}
      {wrapPortfolioProjects.length > 0 && (
        <section
          id="selected-vehicle-graphics"
          className="w-full py-20 lg:py-24 bg-[#F6F6F4] dark:bg-[#0A0C11] border-b border-[#E4E5E7] dark:border-white/10"
        >
          <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 space-y-10">
            <div className="max-w-3xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                Selected Vehicle Graphics
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white tracking-tight">
                Different vehicles. Distinctive brands.
              </h2>
              <p className="text-base text-[#5C626B] dark:text-white/70 leading-relaxed">
                Explore vehicle graphics developed around different business identities, vehicle
                configurations and commercial branding requirements.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {wrapPortfolioProjects.map((project) => (
                <article
                  key={project.id}
                  className="rounded-2xl bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 overflow-hidden flex flex-col justify-between"
                >
                  <div className="aspect-[16/10] bg-[#101114] overflow-hidden">
                    <MediaImage
                      src={project.coverImage}
                      alt={project.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold uppercase tracking-[0.12em] text-[#FF1935]">
                        {project.category}
                      </span>
                      {project.slug.startsWith('concept-') && (
                        <span className="font-semibold text-[#5C626B] dark:text-white/60">
                          Design Concept
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-extrabold text-[#101114] dark:text-white">
                      {project.title}
                    </h3>
                    <p className="text-sm text-[#5C626B] dark:text-white/70 leading-relaxed">
                      {project.summary}
                    </p>
                    <Link
                      to={`/work/${project.slug}`}
                      className={`inline-flex items-center gap-1.5 text-sm font-bold text-[#101114] dark:text-white hover:text-[#FF1935] pt-1 rounded-sm ${focusLight}`}
                    >
                      <span>Inspect {project.title}</span>
                      <ArrowUpRight className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 05 — BUSINESS CHALLENGES */}
      <section
        id="design-challenges"
        className="w-full py-20 lg:py-24 bg-[#F6F6F4] dark:bg-[#0A0C11] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 space-y-12">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
              The Design Challenge
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white tracking-tight">
              Good vehicle branding is more than a logo on a van.
            </h2>
            <p className="text-base text-[#5C626B] dark:text-white/70 leading-relaxed">
              Commercial vehicle graphics need to communicate clearly, work around complex vehicle
              shapes and translate accurately from screen to production.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {BUSINESS_CHALLENGES.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.number}
                  className="rounded-2xl bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 p-6 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-[#F6F6F4] dark:bg-white/8 text-[#FF1935] flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-xs font-bold text-[#5C626B] dark:text-white/45">
                      {item.number}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-[#101114] dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#5C626B] dark:text-white/70 leading-relaxed">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 06 — SERVICE CAPABILITIES (ALL 7 CAPABILITIES) */}
      <section
        id="vehicle-graphics-capabilities"
        className="w-full py-20 lg:py-24 bg-white dark:bg-[#0B0D12] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 space-y-12">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
              Our Vehicle Graphics Expertise
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white tracking-tight">
              Specialist design for every commercial vehicle.
            </h2>
            <p className="text-base text-[#5C626B] dark:text-white/70 leading-relaxed">
              From initial design concepts to production artwork, our vehicle graphics services
              cover individual commercial vehicles, fleet branding and specialist design
              requirements.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICE_CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <article
                  key={cap.number}
                  className="rounded-2xl bg-[#F6F6F4] dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 p-6 sm:p-7 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-white dark:bg-white/8 text-[#FF1935] flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-xs font-bold text-[#FF1935]">{cap.number}</span>
                  </div>
                  <h3 className="text-lg font-extrabold text-[#101114] dark:text-white">
                    {cap.title}
                  </h3>
                  <p className="text-sm text-[#5C626B] dark:text-white/70 leading-relaxed">
                    {cap.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 07 — CORE DELIVERABLES */}
      <section
        id="core-deliverables"
        className="w-full py-20 lg:py-24 bg-[#F6F6F4] dark:bg-[#0A0C11] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                  What You Receive
                </p>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white tracking-tight">
                  Everything your design needs to move into production.
                </h2>
                <p className="text-base text-[#5C626B] dark:text-white/70 leading-relaxed">
                  Your project deliverables are agreed before work begins, ensuring a clear
                  transition from design development to artwork handover.
                </p>
              </div>

              <ul className="space-y-3">
                {CORE_DELIVERABLES.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 text-sm sm:text-base text-[#101114] dark:text-white/90"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#FF1935]/12 text-[#FF1935] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="rounded-xl bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 p-4 text-xs sm:text-sm text-[#5C626B] dark:text-white/70 leading-relaxed">
                <strong className="text-[#101114] dark:text-white">
                  Production Responsibility Note:{' '}
                </strong>
                Final vehicle measurements, material specifications and installation requirements
                should be confirmed by the appointed print and installation partner before
                production.
              </div>
            </div>

            <div className="lg:col-span-6">
              <VehicleBlueprintIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 08 — WHITE-LABEL PARTNERSHIP SPOTLIGHT */}
      <section
        id="white-label-section"
        className="scroll-mt-24 w-full py-20 lg:py-24 bg-[#101114] text-white border-b border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                  For Wrap Shops, Signmakers &amp; Agencies
                </p>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                  Your customers. Your brand. Our design expertise.
                </h2>
                <p className="text-base text-white/75 leading-relaxed">
                  Expand your vehicle graphics offering without building an additional in-house
                  design department.
                </p>
                <p className="text-base text-white/75 leading-relaxed">
                  ReachWick works behind the scenes, providing vehicle wrap designs, visual
                  presentations and artwork that you can present under your own brand.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {WHITE_LABEL_BENEFITS.map((benefit) => {
                  const Icon = benefit.icon;
                  return (
                    <div
                      key={benefit.title}
                      className="rounded-xl bg-white/[0.04] border border-white/10 p-5 space-y-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4 text-[#FF1935] shrink-0" aria-hidden="true" />
                        <h3 className="text-sm font-extrabold text-white">{benefit.title}</h3>
                      </div>
                      <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
                        {benefit.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2">
                <Link
                  to="/services/white-label-vehicle-wrap-design"
                  className={`inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors motion-reduce:transition-none ${focusDark}`}
                >
                  <span>Explore White-Label Partnerships</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <WhiteLabelFlowIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 09 — PRACTICAL OUTCOMES & IDEAL CLIENTS */}
      <section
        id="outcomes-and-clients"
        className="w-full py-20 lg:py-24 bg-white dark:bg-[#0B0D12] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 space-y-12">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
              Designed Around Your Business
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white tracking-tight">
              Vehicle graphics with a commercial purpose.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Practical Outcomes */}
            <div className="lg:col-span-5 rounded-2xl bg-[#F6F6F4] dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 p-7 space-y-6">
              <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                Practical Outcomes
              </h3>
              <ul className="space-y-5">
                {PRACTICAL_OUTCOMES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.title} className="flex items-start gap-3.5">
                      <div className="w-9 h-9 rounded-lg bg-white dark:bg-white/8 text-[#FF1935] flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-base font-extrabold text-[#101114] dark:text-white">
                          {item.title}
                        </p>
                        <p className="text-sm text-[#5C626B] dark:text-white/70 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Who We Work With */}
            <div className="lg:col-span-7 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-[#5C626B] dark:text-white/60">
                Who We Work With
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {WHO_WE_WORK_WITH.map((client) => {
                  const Icon = client.icon;
                  return (
                    <div
                      key={client.title}
                      className="rounded-2xl bg-[#F6F6F4] dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 p-6 space-y-2.5"
                    >
                      <div className="w-10 h-10 rounded-xl bg-white dark:bg-white/8 text-[#FF1935] flex items-center justify-center">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <p className="text-base font-extrabold text-[#101114] dark:text-white">
                        {client.title}
                      </p>
                      <p className="text-sm text-[#5C626B] dark:text-white/70 leading-relaxed">
                        {client.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 10 — FOUR-STEP DELIVERY PROCESS */}
      <section
        id="delivery-process"
        className="w-full py-20 lg:py-24 bg-[#F6F6F4] dark:bg-[#0A0C11] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 space-y-12">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
              How We Work
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white tracking-tight">
              Four clear stages from brief to handover.
            </h2>
            <p className="text-base text-[#5C626B] dark:text-white/70 leading-relaxed">
              A structured design process that keeps vehicle requirements, creative decisions and
              production considerations aligned throughout the project.
            </p>
          </div>

          <ol className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {DELIVERY_PROCESS.map((stage) => {
              const Icon = stage.icon;
              return (
                <li
                  key={stage.number}
                  className="rounded-2xl bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 p-6 sm:p-7 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#FF1935]">
                      Step {stage.number}
                    </span>
                    <div className="w-9 h-9 rounded-lg bg-[#F6F6F4] dark:bg-white/8 text-[#FF1935] flex items-center justify-center">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                  </div>
                  <h3 className="text-base font-extrabold text-[#101114] dark:text-white leading-snug">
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

      {/* SECTION 11 — FREQUENTLY ASKED QUESTIONS (8 Q&As) */}
      <section
        id="wrap-faqs"
        className="w-full py-20 lg:py-24 bg-white dark:bg-[#0B0D12] border-b border-[#E4E5E7] dark:border-white/10"
      >
        <div className="w-full max-w-[1000px] mx-auto px-4 sm:px-8 lg:px-12 space-y-10">
          <div className="space-y-3">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Before We Get Started</span>
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white tracking-tight">
              Frequently asked questions.
            </h2>
          </div>

          <div className="divide-y divide-[#E4E5E7] dark:divide-white/10 rounded-2xl bg-[#F6F6F4] dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 overflow-hidden">
            {WRAP_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <h3>
                    <button
                      type="button"
                      id={`wrap-faq-btn-${idx}`}
                      aria-expanded={isOpen}
                      aria-controls={`wrap-faq-panel-${idx}`}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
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
                    id={`wrap-faq-panel-${idx}`}
                    labelledBy={`wrap-faq-btn-${idx}`}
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

      {/* SECTION 12 — SERVICE-SPECIFIC FINAL CTA */}
      <section id="wrap-final-cta" className="w-full py-20 lg:py-24 bg-[#101114] text-white">
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="max-w-3xl space-y-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
              Let&apos;s Get Your Brand on the Road
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-[1.08]">
              One vehicle or an entire fleet. Let&apos;s design something worth noticing.
            </h2>
            <p className="text-base sm:text-lg text-white/75 leading-relaxed max-w-2xl">
              Tell us about your vehicle, business and branding requirements. We&apos;ll discuss
              the right design approach, deliverables and next steps for your project.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/contact?service=wrap"
                className={`inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors motion-reduce:transition-none ${focusDark}`}
              >
                <span>Request a Design Quote</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/services/white-label-vehicle-wrap-design"
                className={`inline-flex items-center gap-2 px-7 py-3.5 rounded-full border border-white/25 text-white text-sm font-bold hover:bg-white hover:text-[#101114] hover:border-white transition-colors motion-reduce:transition-none ${focusDark}`}
              >
                <span>Discuss White-Label Support</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
