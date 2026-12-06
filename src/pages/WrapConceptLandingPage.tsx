import React, { useEffect, useRef, useState } from 'react';
import { Link } from '../hooks/useRouter';

const LOGO_SRC = '/assets/reachwick-logo-transparent.png';

const MINI_FAQ_ITEMS = [
  {
    question: 'Is the first concept really free?',
    answer: 'Yes — one free concept per shop, no obligation to continue.',
  },
  {
    question: 'Do you install the wrap?',
    answer: 'No — design only. You or your installer handle material and fitting.',
  },
  {
    question: 'Will my client know ReachWick was involved?',
    answer: 'No — fully white-label, delivered ready to present as your own work.',
  },
] as const;

function WrapConceptIllustration() {
  return (
    <figure className="relative overflow-hidden rounded-2xl border border-[#DCE0E8] dark:border-white/12 bg-[#12151C] text-white">
      <svg
        viewBox="0 0 960 430"
        role="img"
        aria-label="Flat vehicle wrap concept visualisation"
        className="block w-full h-auto"
      >
        <defs>
          <pattern id="rw-lp-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke="rgba(255,255,255,0.05)"
              strokeWidth="1"
            />
          </pattern>
          <linearGradient id="rw-lp-van-body" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F5F6F8" />
            <stop offset="100%" stopColor="#DDE2EA" />
          </linearGradient>
          <linearGradient id="rw-lp-wrap-dark" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1A1F2B" />
            <stop offset="100%" stopColor="#262D3D" />
          </linearGradient>
          <linearGradient id="rw-lp-wrap-red" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FF1935" />
            <stop offset="100%" stopColor="#D9122B" />
          </linearGradient>
          <clipPath id="rw-van-clip">
            <path
              d="M 150 306
                 L 150 144
                 Q 150 120 176 118
                 L 584 118
                 Q 624 118 656 142
                 L 724 194
                 L 808 208
                 Q 834 214 836 242
                 L 836 300
                 Q 836 314 818 314
                 L 164 314
                 Q 150 314 150 306 Z"
            />
          </clipPath>
        </defs>

        <rect width="960" height="430" fill="#12151C" />
        <rect width="960" height="430" fill="url(#rw-lp-grid)" />

        {/* Baseline & panel registration guides */}
        <line
          x1="72"
          y1="342"
          x2="888"
          y2="342"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1.5"
        />
        <line
          x1="154"
          y1="84"
          x2="154"
          y2="342"
          stroke="rgba(255,25,53,0.22)"
          strokeWidth="1"
          strokeDasharray="3 5"
        />
        <line
          x1="604"
          y1="84"
          x2="604"
          y2="342"
          stroke="rgba(255,25,53,0.22)"
          strokeWidth="1"
          strokeDasharray="3 5"
        />

        {/* Ground shadow */}
        <ellipse cx="482" cy="342" rx="342" ry="12" fill="rgba(0,0,0,0.45)" />

        {/* Flat UK commercial van vector with unbranded geometric wrap concept */}
        <g>
          <path
            d="M 150 306
               L 150 144
               Q 150 120 176 118
               L 584 118
               Q 624 118 656 142
               L 724 194
               L 808 208
               Q 834 214 836 242
               L 836 300
               Q 836 314 818 314
               L 774 314
               A 52 52 0 0 0 670 314
               L 322 314
               A 52 52 0 0 0 218 314
               L 164 314
               Q 150 314 150 306 Z"
            fill="url(#rw-lp-van-body)"
            stroke="#101114"
            strokeWidth="2"
          />

          <g clipPath="url(#rw-van-clip)">
            <polygon points="148,118 438,118 356,318 148,318" fill="url(#rw-lp-wrap-dark)" />
            <polygon points="434,118 492,118 410,318 352,318" fill="url(#rw-lp-wrap-red)" />
            <polygon points="504,118 520,118 438,318 422,318" fill="#181D27" />
            <rect x="148" y="290" width="692" height="28" fill="#171B24" />
            {/* Abstract neutral placeholder bars — no third-party brand identity */}
            <rect x="192" y="184" width="128" height="14" rx="2" fill="rgba(255,255,255,0.88)" />
            <rect x="192" y="208" width="90" height="8" rx="2" fill="rgba(255,255,255,0.42)" />
            <rect x="192" y="224" width="64" height="6" rx="2" fill="#FF1935" />
          </g>

          {/* Cab glass */}
          <path
            d="M 604 136 L 648 144 L 710 194 L 604 194 Z"
            fill="#1D2432"
            stroke="#101114"
            strokeWidth="2"
          />
          <polygon points="622,142 646,146 672,192 648,192" fill="rgba(255,255,255,0.08)" />

          {/* Panel seams, handle, mirror, lights */}
          <line x1="596" y1="120" x2="596" y2="290" stroke="rgba(16,17,20,0.28)" strokeWidth="1.5" />
          <line x1="406" y1="120" x2="406" y2="290" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
          <rect x="614" y="218" width="22" height="5" rx="2.5" fill="#181D27" />
          <rect x="692" y="186" width="14" height="22" rx="4" fill="#181D27" />
          <path d="M 812 234 L 835 238 L 835 258 L 814 256 Z" fill="#FFFFFF" opacity="0.92" />
          <rect x="150" y="228" width="10" height="34" rx="2" fill="#FF1935" />

          {/* Wheels */}
          <g>
            <circle cx="270" cy="310" r="44" fill="#10131A" stroke="#2D3546" strokeWidth="3" />
            <circle cx="270" cy="310" r="24" fill="#232A38" stroke="#6E788E" strokeWidth="2" />
            <circle cx="270" cy="310" r="8" fill="#C9D0DE" />
          </g>
          <g>
            <circle cx="722" cy="310" r="44" fill="#10131A" stroke="#2D3546" strokeWidth="3" />
            <circle cx="722" cy="310" r="24" fill="#232A38" stroke="#6E788E" strokeWidth="2" />
            <circle cx="722" cy="310" r="8" fill="#C9D0DE" />
          </g>
        </g>

        {/* Minimal colour swatch circles (non-verbal visual detail only) */}
        <g transform="translate(838, 28)" aria-hidden="true">
          <circle cx="0" cy="12" r="7" fill="#1A1F2B" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />
          <circle cx="22" cy="12" r="7" fill="#FF1935" />
          <circle cx="44" cy="12" r="7" fill="#ECEFF4" />
        </g>
      </svg>

      {/* High-presence small-caps concept label directly on the image */}
      <figcaption className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 inline-flex items-center gap-2 rounded-md bg-[#0B0D12]/92 border border-white/25 px-3.5 py-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em] text-white shadow-sm">
        <span className="h-2 w-2 rounded-full bg-[#FF1935] shrink-0" aria-hidden="true" />
        <span>Concept visualisation, not a client project</span>
      </figcaption>
    </figure>
  );
}

export function WrapConceptLandingPage() {
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const formSectionRef = useRef<HTMLElement | null>(null);

  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Client-side reinforcement of noindex, follow and title (also injected server-side in server.ts)
  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Free Wrap Concept Design — 48hr Turnaround | ReachWick';

    let robotsMeta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const createdMeta = !robotsMeta;
    const previousRobotsContent = robotsMeta?.getAttribute('content') ?? null;

    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.name = 'robots';
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute('content', 'noindex, follow');

    return () => {
      document.title = previousTitle;
      if (createdMeta && robotsMeta?.parentNode) {
        robotsMeta.parentNode.removeChild(robotsMeta);
      } else if (robotsMeta) {
        if (previousRobotsContent !== null) {
          robotsMeta.setAttribute('content', previousRobotsContent);
        } else {
          robotsMeta.removeAttribute('content');
        }
      }
    };
  }, []);

  const scrollToForm = () => {
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => {
      nameInputRef.current?.focus({ preventScroll: true });
    }, 320);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedBusiness = businessName.trim();
    const trimmedPhone = phone.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your name.');
      nameInputRef.current?.focus();
      return;
    }
    if (trimmedBusiness.length < 2) {
      setError('Please enter your business name.');
      return;
    }
    if (trimmedPhone.length < 7) {
      setError('Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    const compiledMessage = [
      'Campaign Landing Page Lead (/lp/wrap-design-concept)',
      `Business name: ${trimmedBusiness}`,
      `Phone/WhatsApp: ${trimmedPhone}`,
      'Offer: Free first white-label wrap concept (48-hour delivery after vehicle brief).',
    ].join('\n');

    setSubmitting(true);
    try {
      // Lazy-load Firebase enquiry module ONLY on submit so initial page paint has zero Firebase JS overhead
      const { submitPublicEnquiry } = await import('../lib/cmsService');
      await submitPublicEnquiry({
        name: trimmedName,
        company: trimmedBusiness,
        phone: trimmedPhone,
        email: trimmedEmail,
        serviceInterest: 'Free Wrap Concept (48hr Campaign)',
        budget: 'Free First Concept',
        message: compiledMessage,
      });

      void fetch('/api/emails/lead-notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'enquiry',
          name: trimmedName,
          email: trimmedEmail,
          phone: trimmedPhone,
          service: 'Free Wrap Concept (48hr Campaign)',
          budget: 'Free First Concept',
          message: compiledMessage,
        }),
      }).catch(() => undefined);

      setSubmitted(true);
    } catch (err) {
      console.error('Failed to submit wrap concept enquiry:', err);
      setError('Could not submit your details right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F8] dark:bg-[#0B0D12] text-[#0E1015] dark:text-[#F4F6FA] flex flex-col">
      {/* Header — Logo only, small, top-left, quiet escape hatch to homepage. No nav, no CTA button. */}
      <header className="w-full max-w-[720px] mx-auto px-5 sm:px-6 pt-5 pb-3">
        <Link
          to="/"
          aria-label="ReachWick"
          className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935]"
        >
          <img
            src={LOGO_SRC}
            alt="ReachWick"
            width={132}
            height={34}
            className="h-8 w-auto object-contain dark:brightness-110"
          />
        </Link>
      </header>

      <main className="flex-1 w-full max-w-[720px] mx-auto px-5 sm:px-6 pt-2 pb-10 sm:pb-14">
        {/* Hero: Eyebrow -> H1 -> Subhead -> Concept Image -> Single Feature Line -> CTA + Expectation Line */}
        <section aria-labelledby="lp-hero-heading" className="space-y-4 sm:space-y-5">
          <div className="space-y-2.5">
            <p className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.16em] text-[#FF1935]">
              FOR UK WRAP SHOPS &amp; SHOWROOM OWNERS
            </p>

            <h1
              id="lp-hero-heading"
              className="text-[2rem] sm:text-[2.75rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#0E1015] dark:text-white [text-wrap:balance]"
            >
              Free Wrap Concept Design. Delivered in 48 Hours.
            </h1>

            <p className="text-base sm:text-[18px] leading-[1.55] text-[#454C59] dark:text-[#C4CAD6] max-w-[60ch]">
              White-label vehicle wrap concepts built to your client&apos;s exact make, model and
              colour brief — ready to present as your own.
            </p>
          </div>

          <WrapConceptIllustration />

          <p className="text-[15px] sm:text-base font-semibold text-[#0E1015] dark:text-white border-l-2 border-[#FF1935] pl-3.5 py-0.5">
            White-label. Your client never knows we&apos;re involved.
          </p>

          <div className="pt-1 space-y-2.5">
            <button
              type="button"
              onClick={scrollToForm}
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-[#FF1935] hover:bg-[#D9122B] active:scale-[0.99] text-white font-bold text-base sm:text-[17px] px-8 py-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#FF1935] dark:focus-visible:ring-offset-[#0B0D12]"
            >
              Get Your Free Concept →
            </button>

            <p className="text-sm sm:text-[15px] leading-relaxed text-[#383F4C] dark:text-[#C1C7D4] max-w-[60ch]">
              Submit your details → we&apos;ll contact you within 24 hours to get your vehicle brief
              and deliver your concept within 48 hours.
            </p>
          </div>
        </section>

        {/* Lead Form — 4 fields only (Name, Business name, Phone/WhatsApp, Email), single step, no progress bar */}
        <section
          ref={formSectionRef}
          id="concept-lead-form"
          aria-labelledby="lp-form-sr-heading"
          className="mt-7 sm:mt-9 rounded-2xl bg-white dark:bg-[#141720] border border-[#E3E6EC] dark:border-white/10 p-5 sm:p-6"
        >
          <h2 id="lp-form-sr-heading" className="sr-only">
            Get Your Free Concept
          </h2>

          {submitted ? (
            <div className="py-3 space-y-2.5" role="status" aria-live="polite">
              <p className="text-base sm:text-lg font-extrabold text-[#0E1015] dark:text-white">
                Details received.
              </p>
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#383F4C] dark:text-[#C4CAD6]">
                We&apos;ll contact you within 24 hours to get your vehicle brief and deliver your
                concept within 48 hours.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#FF1935]/35 bg-[#FF1935]/8 px-4 py-3 text-sm font-medium text-[#C81028] dark:text-[#FF7A8A]"
                >
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="lp-name"
                    className="block text-sm font-semibold text-[#1E222B] dark:text-[#E5E8F0]"
                  >
                    Name
                  </label>
                  <input
                    ref={nameInputRef}
                    id="lp-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-12 rounded-xl border border-[#D4D9E2] dark:border-white/15 bg-[#FAFBFC] dark:bg-[#0D1017] px-4 text-base text-[#0E1015] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:border-[#FF1935]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="lp-business"
                    className="block text-sm font-semibold text-[#1E222B] dark:text-[#E5E8F0]"
                  >
                    Business name
                  </label>
                  <input
                    id="lp-business"
                    name="businessName"
                    type="text"
                    required
                    autoComplete="organization"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="w-full h-12 rounded-xl border border-[#D4D9E2] dark:border-white/15 bg-[#FAFBFC] dark:bg-[#0D1017] px-4 text-base text-[#0E1015] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:border-[#FF1935]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="lp-phone"
                    className="block text-sm font-semibold text-[#1E222B] dark:text-[#E5E8F0]"
                  >
                    Phone/WhatsApp
                  </label>
                  <input
                    id="lp-phone"
                    name="phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-12 rounded-xl border border-[#D4D9E2] dark:border-white/15 bg-[#FAFBFC] dark:bg-[#0D1017] px-4 text-base text-[#0E1015] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:border-[#FF1935]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="lp-email"
                    className="block text-sm font-semibold text-[#1E222B] dark:text-[#E5E8F0]"
                  >
                    Email
                  </label>
                  <input
                    id="lp-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-12 rounded-xl border border-[#D4D9E2] dark:border-white/15 bg-[#FAFBFC] dark:bg-[#0D1017] px-4 text-base text-[#0E1015] dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:border-[#FF1935]"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center rounded-full bg-[#FF1935] hover:bg-[#D9122B] disabled:opacity-65 text-white font-bold text-base sm:text-[17px] px-7 py-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#FF1935] dark:focus-visible:ring-offset-[#141720]"
                >
                  {submitting ? 'Submitting...' : 'Get Your Free Concept →'}
                </button>

                <p className="text-sm leading-relaxed text-[#383F4C] dark:text-[#C1C7D4]">
                  Submit your details → we&apos;ll contact you within 24 hours to get your vehicle
                  brief and deliver your concept within 48 hours.
                </p>
              </div>
            </form>
          )}
        </section>

        {/* Mini-FAQ — 3 items max, all expanded by default, no accordion */}
        <section aria-labelledby="lp-faq-sr-heading" className="mt-8 sm:mt-10">
          <h2 id="lp-faq-sr-heading" className="sr-only">
            Frequently asked questions
          </h2>
          <dl className="divide-y divide-[#E3E6EC] dark:divide-white/10 border-t border-b border-[#E3E6EC] dark:border-white/10">
            {MINI_FAQ_ITEMS.map((item) => (
              <div key={item.question} className="py-3.5 sm:py-4 space-y-1">
                <dt className="text-[15px] sm:text-base font-bold text-[#0E1015] dark:text-white">
                  {item.question}
                </dt>
                <dd className="text-sm sm:text-[15px] leading-relaxed text-[#454C59] dark:text-[#C4CAD6]">
                  {item.answer}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      {/* Minimal Footer — Logo, one line, required Privacy Policy link only */}
      <footer className="w-full border-t border-[#E3E6EC] dark:border-white/10">
        <div className="max-w-[720px] mx-auto px-5 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-sm text-[#586070] dark:text-[#9CA3B4]">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3.5">
            <img
              src={LOGO_SRC}
              alt="ReachWick"
              width={100}
              height={24}
              className="h-6 w-auto object-contain self-start sm:self-auto dark:brightness-110"
            />
            <span>UK-based · We design, you handle material &amp; install</span>
          </div>
          <Link
            to="/privacy-policy"
            className="underline underline-offset-4 hover:text-[#0E1015] dark:hover:text-white transition-colors self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] rounded-sm"
          >
            Privacy Policy
          </Link>
        </div>
      </footer>
    </div>
  );
}
