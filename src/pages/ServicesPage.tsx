import React from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Clock,
  Phone,
  Receipt,
} from 'lucide-react';
import { Link } from '../hooks/useRouter';
import {
  AGENCY_CONTACT,
  GROWTH_PLAN_TIERS,
  REACHWICK_SERVICES,
  type ServiceGroup,
} from '../data/agencyData';
import { MediaImage } from '../components/MediaImage';
import { Reveal } from '../components/Reveal';
import { AnimatedSubPageHero } from '../components/AnimatedSubPageHero';

const SERVICE_GROUPS: { group: ServiceGroup; label: string; description: string }[] = [
  {
    group: 'Creative',
    label: 'Vehicle Wrap, Fleet & Brand Design',
    description:
      'Led by our featured Commercial Vehicle Wrap & Fleet Design desk, alongside brand identity systems, packaging, and campaign creative.',
  },
  {
    group: 'Technology',
    label: 'Technology & AI',
    description:
      'Agentic AI automation, bespoke software, mobile applications, small business websites, and connected e-commerce.',
  },
  {
    group: 'Growth',
    label: 'Business Growth',
    description:
      'Search visibility, local SEO, paid acquisition, conversion improvements, and connected CRM marketing.',
  },
];

export function ServicesPage() {
  return (
    <div className="bg-[#F6F6F4] dark:bg-[#07090E] text-[#101114] dark:text-white">
      {/* Shared Animated Three.js Sub-Page Hero */}
      <AnimatedSubPageHero>
        <div className="flex items-center gap-2 text-xs font-semibold text-white/60 mb-6">
          <Link to="/" className="hover:text-[#FF1935] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          <span className="text-[#FF1935]">Services</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
          <div className="lg:col-span-8 space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
              Featured: Vehicle Wrap &amp; Fleet Design · Seven Core Services
            </p>
            <h1 className="text-4xl sm:text-5xl xl:text-[58px] font-extrabold tracking-tight leading-[1.05] text-white">
              Vehicle wraps, technology, and growth working as one system.
            </h1>
          </div>
          <div className="lg:col-span-4 space-y-4">
            <p className="text-base text-white/75 leading-relaxed">
              Engage ReachWick for specialist commercial vehicle wrap design or combine AI,
              software, websites, and marketing under one accountable team across{' '}
              {AGENCY_CONTACT.locationsFull}.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/contact?service=Vehicle+Wrap+%26+Fleet+Design"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-white hover:text-[#101114] transition-colors"
              >
                Get a Wrap Quote
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
              <a
                href={`tel:${AGENCY_CONTACT.phoneHref}`}
                className="inline-flex items-center gap-2 text-xs font-mono font-bold text-white/85 hover:text-[#FF1935]"
              >
                <Phone className="w-3.5 h-3.5 text-[#FF1935]" />
                {AGENCY_CONTACT.phoneDisplay}
              </a>
            </div>
          </div>
        </div>
      </AnimatedSubPageHero>

      {/* Grouped Services List — Vehicle Wrap & Fleet Design Featured First */}
      <section className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 py-14 lg:py-20 space-y-16">
        {SERVICE_GROUPS.map(({ group, label, description }) => {
          const items = REACHWICK_SERVICES.filter((s) => s.group === group);
          return (
            <div key={group} className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E4E5E7] dark:border-white/10">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                    {group} Practice
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">{label}</h2>
                </div>
                <p className="text-sm text-[#5C626B] dark:text-white/65 max-w-xl">{description}</p>
              </div>

              <div className="space-y-6">
                {items.map((svc, idx) => {
                  const isFlagship = svc.slug === 'vehicle-wrap-fleet-design';
                  return (
                    <Reveal key={svc.slug} delay={(idx % 2) * 0.04}>
                      <div
                        className={`rounded-3xl p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border transition-colors ${
                          isFlagship
                            ? 'bg-[#101114] text-white border-[#FF1935]/80 shadow-xl'
                            : 'bg-white dark:bg-[#11141D] border-[#E4E5E7] dark:border-white/10 hover:border-[#FF1935]/40'
                        }`}
                      >
                        <div className="lg:col-span-5 space-y-4">
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-sm font-extrabold text-[#FF1935]">
                              {svc.number}
                            </span>
                            <span
                              className={`text-[11px] font-bold uppercase tracking-[0.14em] ${
                                isFlagship ? 'text-white/80' : 'text-[#5C626B] dark:text-white/60'
                              }`}
                            >
                              {svc.accentLabel}
                            </span>
                          </div>
                          <h3 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                            {svc.title}
                          </h3>
                          <p
                            className={`text-sm leading-relaxed ${
                              isFlagship ? 'text-white/75' : 'text-[#5C626B] dark:text-white/70'
                            }`}
                          >
                            {svc.description}
                          </p>
                          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-mono">
                            <span className="inline-flex items-center gap-1.5 font-bold">
                              <Receipt className="w-3.5 h-3.5 text-[#FF1935]" />
                              {svc.startingEstimate}
                            </span>
                            <span className="inline-flex items-center gap-1.5 opacity-80">
                              <Clock className="w-3.5 h-3.5 text-[#FF1935]" />
                              {svc.turnaround}
                            </span>
                          </div>
                          <div className="pt-2 flex flex-wrap items-center gap-3">
                            <Link
                              to={`/services/${svc.slug}`}
                              className={`inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold transition-colors ${
                                isFlagship
                                  ? 'bg-[#FF1935] text-white hover:bg-white hover:text-[#101114]'
                                  : 'bg-[#101114] dark:bg-white text-white dark:text-[#101114] hover:bg-[#FF1935] dark:hover:bg-[#FF1935] dark:hover:text-white'
                              }`}
                            >
                              Explore {svc.shortTitle}
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </Link>
                            <Link
                              to={`/contact?service=${encodeURIComponent(svc.title)}`}
                              className={`text-xs font-bold hover:text-[#FF1935] transition-colors ${
                                isFlagship ? 'text-white/80' : 'text-[#5C626B] dark:text-white/70'
                              }`}
                            >
                              {svc.primaryCta} →
                            </Link>
                          </div>
                        </div>

                        <div className="lg:col-span-4 grid grid-cols-1 gap-2">
                          {svc.subservices.slice(0, 6).map((sub) => (
                            <div
                              key={sub.name}
                              className={`rounded-xl px-4 py-2.5 flex items-center gap-2.5 text-xs font-semibold border ${
                                isFlagship
                                  ? 'bg-white/5 border-white/10 text-white'
                                  : 'bg-[#F6F6F4] dark:bg-white/5 border-[#E4E5E7] dark:border-white/10'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5 text-[#FF1935] shrink-0" />
                              <span>{sub.name}</span>
                            </div>
                          ))}
                        </div>

                        <div className="lg:col-span-3">
                          <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-white/10 bg-[#101114]">
                            <MediaImage
                              src={svc.heroImage}
                              alt={svc.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </div>
                      </div>
                    </Reveal>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      {/* Growth Plans Engagement Model Preview */}
      <section className="bg-white dark:bg-[#0B0D14] border-t border-[#E4E5E7] dark:border-white/10 py-16 lg:py-24">
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                Engagement Model · Ongoing Partnerships
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold mt-2">
                Flexible Growth Plans for continuous support.
              </h2>
              <p className="text-sm text-[#5C626B] dark:text-white/65 mt-2.5 leading-relaxed">
                Alongside project delivery, our monthly plans give growing companies reliable care
                across websites, digital marketing, software, and AI workflows.
              </p>
            </div>
            <Link
              to="/growth-plans"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#101114] dark:text-white hover:text-[#FF1935] shrink-0"
            >
              View full Growth Plans page
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
            {GROWTH_PLAN_TIERS.map((tier, idx) => (
              <Reveal key={tier.name} delay={idx * 0.06}>
                <div
                  className={`h-full rounded-3xl p-8 flex flex-col justify-between border ${
                    tier.featured
                      ? 'bg-[#101114] text-white border-[#FF1935] shadow-xl'
                      : 'bg-[#F6F6F4] dark:bg-[#11141D] border-[#E4E5E7] dark:border-white/10'
                  }`}
                >
                  <div>
                    <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                      {tier.period}
                    </p>
                    <h3 className="text-2xl font-extrabold mt-2">{tier.name}</h3>
                    <p className="font-mono text-sm font-bold mt-2 opacity-85">{tier.price}</p>
                    <p
                      className={`text-sm mt-3 leading-relaxed ${
                        tier.featured ? 'text-white/75' : 'text-[#5C626B] dark:text-white/70'
                      }`}
                    >
                      {tier.description}
                    </p>
                    <ul className="mt-6 space-y-2.5 text-sm">
                      {tier.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2.5">
                          <Check className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    to={`/contact?service=${encodeURIComponent(`Growth Plan — ${tier.name}`)}`}
                    className={`mt-8 w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full text-xs font-bold transition-colors ${
                      tier.featured
                        ? 'bg-[#FF1935] text-white hover:bg-white hover:text-[#101114]'
                        : 'bg-[#101114] dark:bg-white text-white dark:text-[#101114] hover:bg-[#FF1935] dark:hover:bg-[#FF1935] dark:hover:text-white'
                    }`}
                  >
                    Discuss {tier.name}
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
