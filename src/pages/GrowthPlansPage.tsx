import React from 'react';
import { ArrowRight, ArrowUpRight, Check, Info, ShieldCheck } from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { ENGAGEMENT_MODELS, GROWTH_PLAN_TIERS } from '../data/agencyData';
import { Reveal } from '../components/Reveal';
import { AnimatedSubPageHero } from '../components/AnimatedSubPageHero';

export function GrowthPlansPage() {
  return (
    <div className="w-full overflow-x-hidden">
      {/* Animated Hero */}
      <AnimatedSubPageHero innerClassName="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 py-16 lg:py-24">
        <div className="max-w-3xl space-y-5">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
            Flexible Engagement Models
          </p>
          <h1 className="text-4xl sm:text-5xl xl:text-[56px] font-extrabold leading-[1.06] tracking-tight text-white">
            Ongoing partnerships built around your business stage.
          </h1>
          <p className="text-base sm:text-lg text-white/75 leading-relaxed">
            Growth Plans sit alongside our seven core services as an ongoing delivery model —
            giving your team dependable technical care, marketing momentum, and continuous AI or
            software improvements without hiring multiple separate agencies.
          </p>
        </div>
      </AnimatedSubPageHero>

      {/* Three Tailored Monthly Tiers */}
      <section className="w-full py-16 lg:py-24 bg-[#F6F6F4] dark:bg-[#0A0C11] border-b border-[#E4E5E7] dark:border-white/10">
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 space-y-10">
          <Reveal>
            <div className="max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                Monthly Care &amp; Partnerships
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white mt-2">
                Three structured ways to work with us continuously.
              </h2>
              <p className="text-base text-[#5C626B] dark:text-white/65 mt-3 leading-relaxed">
                Every business has different workload and tooling requirements. We scope and quote
                each plan transparently following a short discovery call.
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
            {GROWTH_PLAN_TIERS.map((tier, idx) => (
              <Reveal key={tier.name} delay={idx * 0.06}>
                <div
                  className={`h-full rounded-3xl p-8 flex flex-col justify-between border transition-all ${
                    tier.featured
                      ? 'bg-[#101114] text-white border-[#FF1935] shadow-xl'
                      : 'bg-white dark:bg-[#12151E] text-[#101114] dark:text-white border-[#E4E5E7] dark:border-white/10'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                        {tier.period}
                      </span>
                      {tier.featured && (
                        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/80">
                          Most Flexible
                        </span>
                      )}
                    </div>
                    <h3 className="text-2xl font-extrabold">{tier.name}</h3>
                    <p
                      className={`font-mono text-sm font-bold mt-2 ${
                        tier.featured ? 'text-white/85' : 'text-[#101114] dark:text-white/85'
                      }`}
                    >
                      {tier.price}
                    </p>
                    <p
                      className={`text-sm mt-4 leading-relaxed ${
                        tier.featured ? 'text-white/75' : 'text-[#5C626B] dark:text-white/65'
                      }`}
                    >
                      {tier.description}
                    </p>

                    <ul className="mt-7 space-y-3">
                      {tier.highlights.map((item) => (
                        <li key={item} className="flex items-start gap-2.5 text-sm">
                          <Check className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5" />
                          <span
                            className={
                              tier.featured ? 'text-white/85' : 'text-[#101114]/85 dark:text-white/80'
                            }
                          >
                            {item}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-7 mt-8 border-t border-current/10">
                    <Link
                      to={`/contact?service=${encodeURIComponent(`Growth Plan — ${tier.name}`)}`}
                      className={`w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-sm font-bold transition-colors ${
                        tier.featured
                          ? 'bg-[#FF1935] text-white hover:bg-white hover:text-[#101114]'
                          : 'bg-[#101114] dark:bg-white text-white dark:text-[#101114] hover:bg-[#FF1935] dark:hover:bg-[#FF1935] dark:hover:text-white'
                      }`}
                    >
                      Request a Tailored Quote
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          {/* Transparent third-party cost disclosure */}
          <div className="rounded-2xl bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 p-6 flex items-start gap-4">
            <Info className="w-5 h-5 text-[#FF1935] shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm">
              <p className="font-bold text-[#101114] dark:text-white">
                Transparent separation of third-party &amp; usage costs
              </p>
              <p className="text-[#5C626B] dark:text-white/65 leading-relaxed">
                Paid advertising budgets (Google Ads, Meta), cloud hosting, domain renewals, CRM
                licences, telephony minutes, and AI model API usage are always billed transparently
                and separately from ReachWick management fees. All accounts remain in your business
                name.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Engagement Models Comparison */}
      <section className="w-full py-16 lg:py-24 bg-white dark:bg-[#0B0D12]">
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 space-y-12">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
              How Engagements Work
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white mt-2">
              Start with one project or build a long-term roadmap.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {ENGAGEMENT_MODELS.map((model, idx) => (
              <div
                key={model.title}
                className="bg-[#F6F6F4] dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 rounded-3xl p-7 flex flex-col justify-between"
              >
                <div>
                  <p className="font-mono text-xs font-bold text-[#FF1935]">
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
                      <ShieldCheck className="w-3.5 h-3.5 text-[#FF1935] shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Compact Managed Products Subsection */}
          <div className="rounded-3xl bg-[#101114] text-white border border-white/12 p-7 sm:p-9 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                Managed Products
              </p>
              <h3 className="text-2xl font-extrabold text-white tracking-tight">
                Managed Technology Products
              </h3>
              <p className="text-sm sm:text-base text-white/75 leading-relaxed">
                Agentic Websites follows a managed product approach, combining an initial setup
                investment with applicable recurring subscription and operating costs. Product
                capabilities are configured around your business requirements.
              </p>
            </div>
            <Link
              to="/solutions/agentic-websites#plans"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors shrink-0"
            >
              <span>Explore Agentic Websites</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="pt-4 flex flex-wrap items-center gap-4">
            <Link
              to="/book-a-call"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-[#101114] dark:hover:bg-white dark:hover:text-[#101114] transition-colors"
            >
              Book a Discovery Call
              <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link
              to="/services"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#101114] dark:text-white hover:text-[#FF1935]"
            >
              Explore our seven core services
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
