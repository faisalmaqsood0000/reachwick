import React from 'react';
import { ArrowUpRight, ChevronRight } from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { REACHWICK_INDUSTRIES } from '../data/agencyData';
import { Reveal } from '../components/Reveal';
import { AnimatedSubPageHero } from '../components/AnimatedSubPageHero';

export function IndustriesPage() {
  return (
    <div className="bg-[#F6F6F4] dark:bg-[#07090E] text-[#101114] dark:text-white">
      <AnimatedSubPageHero>
        <div className="flex items-center gap-2 text-xs font-semibold text-white/60 mb-5">
          <Link to="/" className="hover:text-[#FF1935] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          <span className="text-[#FF1935]">Industries</span>
        </div>

        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
          Industries We Support
        </p>
        <h1 className="text-4xl sm:text-5xl xl:text-[58px] font-extrabold tracking-tight text-white mt-3 max-w-4xl leading-[1.06]">
          Technology and creativity built around how your sector works.
        </h1>
        <p className="text-base sm:text-lg text-white/75 mt-5 max-w-2xl leading-relaxed">
          Whether you run a local trade business, a multi-vehicle commercial fleet, an online
          store, or a growing professional practice, we combine practical AI, software, brand
          systems, and digital growth around real operational needs.
        </p>
      </AnimatedSubPageHero>

      <section className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 py-14 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {REACHWICK_INDUSTRIES.map((ind, idx) => (
            <Reveal key={ind.name} delay={(idx % 2) * 0.05}>
              <div className="h-full bg-white dark:bg-[#11141D] border border-[#E4E5E7] dark:border-white/10 hover:border-[#FF1935]/40 rounded-3xl p-8 flex flex-col justify-between space-y-6 transition-colors">
                <div className="space-y-4">
                  <span className="font-mono text-xs font-extrabold text-[#FF1935]">
                    0{idx + 1} · Sector Focus
                  </span>
                  <h2 className="text-2xl font-extrabold">{ind.name}</h2>

                  <div className="space-y-3 pt-1">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5C626B] dark:text-white/55">
                        Common Friction
                      </p>
                      <p className="text-sm text-[#5C626B] dark:text-white/70 mt-1 leading-relaxed">
                        {ind.challenge}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#FF1935]">
                        How ReachWick Helps
                      </p>
                      <p className="text-sm text-[#101114]/85 dark:text-white/85 mt-1 leading-relaxed">
                        {ind.solution}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-5 border-t border-[#E4E5E7] dark:border-white/10 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-xs font-semibold text-[#5C626B] dark:text-white/60">
                    {ind.services.join(' · ')}
                  </p>
                  <Link
                    to={`/contact?service=${encodeURIComponent(ind.services[0] || '')}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#FF1935] hover:underline shrink-0"
                  >
                    Discuss Your Sector
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}
