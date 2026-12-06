import React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { REACHWICK_SERVICES, REACHWICK_SOLUTIONS } from '../data/agencyData';
import { Reveal } from '../components/Reveal';
import { AnimatedSubPageHero } from '../components/AnimatedSubPageHero';

interface SolutionsPageProps {
  slug?: string;
}

export function SolutionsPage({ slug }: SolutionsPageProps) {
  if (slug) {
    const solution = REACHWICK_SOLUTIONS.find((s) => s.slug === slug);

    if (!solution) {
      return (
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 py-24 text-center space-y-5">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
            Solution Not Found
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#101114] dark:text-white">
            Explore our practical business solutions.
          </h1>
          <Link
            to="/solutions"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#101114] dark:bg-white text-white dark:text-[#101114] text-sm font-bold"
          >
            View All Solutions
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      );
    }

    const recommendedService = REACHWICK_SERVICES.find(
      (svc) => svc.slug === solution.recommendedServiceSlug
    );
    const otherSolutions = REACHWICK_SOLUTIONS.filter((s) => s.slug !== solution.slug).slice(0, 3);

    return (
      <div className="w-full overflow-x-hidden">
        {/* Animated Hero */}
        <AnimatedSubPageHero innerClassName="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 py-16 lg:py-24">
          <Link
            to="/solutions"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-white/65 hover:text-[#FF1935] transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            All Business Solutions
          </Link>

          <div className="max-w-4xl space-y-5">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
              Solution · {solution.kicker}
            </p>
            <h1 className="text-3xl sm:text-5xl xl:text-[54px] font-extrabold leading-[1.06] tracking-tight text-white">
              {solution.headline}
            </h1>
            <p className="text-base sm:text-lg text-white/75 max-w-3xl leading-relaxed">
              {solution.summary}
            </p>
            <div className="flex flex-wrap items-center gap-3.5 pt-3">
              <Link
                to={`/contact?service=${encodeURIComponent(
                  recommendedService?.title || 'Agentic AI & Business Automation'
                )}&solution=${encodeURIComponent(solution.title)}`}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors"
              >
                {solution.ctaLabel}
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              {recommendedService && (
                <Link
                  to={`/services/${recommendedService.slug}`}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/8 border border-white/20 text-white text-sm font-bold hover:border-[#FF1935] transition-colors"
                >
                  View {recommendedService.shortTitle}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>
        </AnimatedSubPageHero>

        {/* Problem, Workflow, Practical Scenario & Dependencies */}
        <section className="w-full py-16 lg:py-24 bg-[#F6F6F4] dark:bg-[#0A0C11] border-b border-[#E4E5E7] dark:border-white/10">
          <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-8">
              <Reveal>
                <div className="bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 rounded-3xl p-8">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                    The Business Challenge
                  </p>
                  <h2 className="text-2xl font-extrabold text-[#101114] dark:text-white mt-2">
                    Why teams look for {solution.title}
                  </h2>
                  <p className="text-base text-[#5C626B] dark:text-white/70 mt-3 leading-relaxed">
                    {solution.problem}
                  </p>
                </div>
              </Reveal>

              <Reveal delay={0.06}>
                <div className="bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 rounded-3xl p-8">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                    Step-by-Step Workflow
                  </p>
                  <h2 className="text-2xl font-extrabold text-[#101114] dark:text-white mt-2">
                    How the system operates in practice
                  </h2>
                  <div className="mt-6 space-y-4">
                    {solution.howItWorks.map((stepText, idx) => (
                      <div
                        key={stepText}
                        className="flex items-start gap-4 p-4 rounded-2xl bg-[#F6F6F4] dark:bg-white/5 border border-[#E4E5E7] dark:border-white/10"
                      >
                        <span className="font-mono text-xs font-bold text-white bg-[#101114] dark:bg-[#FF1935] w-8 h-8 rounded-xl flex items-center justify-center shrink-0">
                          0{idx + 1}
                        </span>
                        <p className="text-sm text-[#101114] dark:text-white/85 leading-relaxed pt-1">
                          {stepText}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </Reveal>

              <Reveal delay={0.1}>
                <div className="bg-[#101114] text-white border border-white/10 rounded-3xl p-8">
                  <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                    <Bot className="w-4 h-4" />
                    <span>Illustrative Business Scenario</span>
                  </div>
                  <h2 className="text-2xl font-extrabold mt-2">
                    What this looks like day to day
                  </h2>
                  <p className="text-base text-white/75 mt-3 leading-relaxed">
                    {solution.practicalScenario}
                  </p>
                </div>
              </Reveal>
            </div>

            <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-28">
              <Reveal>
                <div className="bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 rounded-3xl p-7 space-y-5">
                  <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[#101114] dark:text-white">
                    <AlertCircle className="w-4 h-4 text-[#FF1935]" />
                    <span>Implementation Dependencies &amp; Limits</span>
                  </div>
                  <p className="text-sm text-[#5C626B] dark:text-white/65 leading-relaxed">
                    We prefer transparent expectations upfront rather than unrealistic promises:
                  </p>
                  <ul className="space-y-3">
                    {solution.dependencies.map((dep) => (
                      <li
                        key={dep}
                        className="flex items-start gap-2.5 text-sm text-[#101114] dark:text-white/80"
                      >
                        <ShieldCheck className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5" />
                        <span>{dep}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>

              {recommendedService && (
                <Reveal delay={0.08}>
                  <div className="bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 rounded-3xl p-7 space-y-4">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                      Delivered Through
                    </p>
                    <h3 className="text-xl font-extrabold text-[#101114] dark:text-white">
                      {recommendedService.title}
                    </h3>
                    <p className="text-sm text-[#5C626B] dark:text-white/65 leading-relaxed">
                      {recommendedService.tagline}
                    </p>
                    <div className="pt-2 flex flex-col gap-2.5">
                      <Link
                        to={`/contact?service=${encodeURIComponent(
                          recommendedService.title
                        )}&solution=${encodeURIComponent(solution.title)}`}
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-[#101114] dark:hover:bg-white dark:hover:text-[#101114] transition-colors"
                      >
                        {solution.ctaLabel}
                        <ArrowUpRight className="w-4 h-4" />
                      </Link>
                      <Link
                        to={`/services/${recommendedService.slug}`}
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full border border-[#E4E5E7] dark:border-white/15 text-sm font-bold text-[#101114] dark:text-white hover:border-[#FF1935] transition-colors"
                      >
                        Explore Full Service Scope
                      </Link>
                    </div>
                  </div>
                </Reveal>
              )}
            </div>
          </div>
        </section>

        {/* Other Solutions */}
        <section className="w-full py-16 lg:py-20 bg-white dark:bg-[#0B0D12]">
          <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                  Related Solutions
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#101114] dark:text-white mt-1">
                  Other workflows we help automate
                </h2>
              </div>
              <Link
                to="/solutions"
                className="text-sm font-bold text-[#101114] dark:text-white hover:text-[#FF1935] inline-flex items-center gap-1.5"
              >
                All Solutions
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {otherSolutions.map((other) => (
                <Link
                  key={other.slug}
                  to={`/solutions/${other.slug}`}
                  className="group bg-[#F6F6F4] dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 hover:border-[#FF1935]/40 rounded-2xl p-6 flex flex-col justify-between transition-all"
                >
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                      {other.kicker}
                    </p>
                    <h3 className="text-lg font-extrabold text-[#101114] dark:text-white mt-2 group-hover:text-[#FF1935] transition-colors">
                      {other.title}
                    </h3>
                    <p className="text-sm text-[#5C626B] dark:text-white/65 mt-2 leading-relaxed">
                      {other.summary}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#101114] dark:text-white">
                    Inspect solution
                    <ArrowRight className="w-3.5 h-3.5 text-[#FF1935]" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // Solutions Overview (/solutions)
  return (
    <div className="w-full overflow-x-hidden">
      <AnimatedSubPageHero innerClassName="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 py-16 lg:py-24">
        <div className="max-w-3xl space-y-5">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
            Business Solutions
          </p>
          <h1 className="text-4xl sm:text-5xl xl:text-[58px] font-extrabold leading-[1.05] tracking-tight text-white">
            Practical automation for everyday operational bottlenecks.
          </h1>
          <p className="text-base sm:text-lg text-white/75 leading-relaxed">
            Our Services define our specialist disciplines; our Solutions focus directly on the
            business problems you want solved — from missed phone enquiries to disconnected
            e-commerce operations.
          </p>
        </div>
      </AnimatedSubPageHero>

      <section className="w-full py-16 lg:py-24 bg-[#F6F6F4] dark:bg-[#0A0C11] border-b border-[#E4E5E7] dark:border-white/10">
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {REACHWICK_SOLUTIONS.map((sol, idx) => (
              <Reveal key={sol.slug} delay={(idx % 3) * 0.06}>
                <Link
                  to={`/solutions/${sol.slug}`}
                  className="group h-full bg-white dark:bg-[#12151E] border border-[#E4E5E7] dark:border-white/10 hover:border-[#FF1935]/45 rounded-3xl p-7 flex flex-col justify-between transition-all hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="font-mono text-xs font-bold text-[#FF1935]">
                        0{idx + 1} · {sol.kicker}
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-[#5C626B] dark:text-white/40 group-hover:text-[#FF1935] transition-colors" />
                    </div>
                    <h2 className="text-xl font-extrabold text-[#101114] dark:text-white group-hover:text-[#FF1935] transition-colors">
                      {sol.title}
                    </h2>
                    <p className="text-sm text-[#5C626B] dark:text-white/65 mt-2.5 leading-relaxed">
                      {sol.summary}
                    </p>
                    <ul className="mt-5 space-y-2">
                      {sol.howItWorks.slice(0, 2).map((step) => (
                        <li
                          key={step}
                          className="flex items-start gap-2 text-xs text-[#101114]/80 dark:text-white/75"
                        >
                          <Check className="w-3.5 h-3.5 text-[#FF1935] shrink-0 mt-0.5" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-5 mt-6 border-t border-[#E4E5E7] dark:border-white/10 flex items-center justify-between text-xs font-bold text-[#101114] dark:text-white">
                    <span>See workflow &amp; safeguards</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#FF1935] group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="w-full py-16 lg:py-20 bg-white dark:bg-[#0B0D12]">
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10">
          <div className="rounded-3xl bg-[#101114] text-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                <Layers className="w-4 h-4" />
                <span>Not Sure Where to Begin?</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight">
                Tell us which manual task slows your team down most.
              </h2>
              <p className="text-sm sm:text-base text-white/70 leading-relaxed">
                We will advise honestly whether a lightweight workflow automation, an AI assistant,
                or a simple software improvement is the most practical first step.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/contact?service=Agentic+AI+%26+Business+Automation"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors"
              >
                Book an AI Consultation
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link
                to="/services/agentic-ai-automation"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/10 border border-white/15 text-white text-sm font-bold hover:border-[#FF1935] transition-colors"
              >
                Explore Agentic AI Service
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
