import React from 'react';
import { ArrowUpRight, ChevronRight, MapPin, Phone } from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { AGENCY_CONTACT, BRAND_ASSETS } from '../data/agencyData';
import { MediaImage } from '../components/MediaImage';
import { Reveal } from '../components/Reveal';
import { AnimatedSubPageHero } from '../components/AnimatedSubPageHero';

export function AboutPage() {
  return (
    <div className="bg-[#F6F6F4] dark:bg-[#07090E] text-[#101114] dark:text-white">
      <AnimatedSubPageHero>
        <div className="flex items-center gap-2 text-xs font-semibold text-white/60 mb-6">
          <Link to="/" className="hover:text-[#FF1935] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          <span className="text-[#FF1935]">About ReachWick</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
              {AGENCY_CONTACT.positioning}
            </p>
            <h1 className="text-4xl sm:text-5xl xl:text-[56px] font-extrabold tracking-tight text-white leading-[1.06]">
              Technology, creativity, and growth under one accountable partner.
            </h1>
            <p className="text-base sm:text-lg text-white/75 leading-relaxed">
              ReachWick exists to remove the friction growing businesses face when coordinating
              disconnected suppliers for commercial fleet graphics, AI automation, software,
              websites, digital marketing, and branding. We combine clear commercial thinking with
              dependable execution across {AGENCY_CONTACT.locationsFull}.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-bold text-white">
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/15">
                <MapPin className="w-3.5 h-3.5 text-[#FF1935]" />
                {AGENCY_CONTACT.locationsShort}
              </span>
              <a
                href={`tel:${AGENCY_CONTACT.phoneHref}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/15 hover:border-[#FF1935]/50 transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#FF1935]" />
                {AGENCY_CONTACT.phoneDisplay}
              </a>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="aspect-[4/3] rounded-3xl overflow-hidden border border-white/15 shadow-2xl">
              <MediaImage
                src={BRAND_ASSETS.heroStudio}
                alt="ReachWick technology and creative workspace"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </AnimatedSubPageHero>

      <section className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 py-16 lg:py-20 space-y-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {[
            {
              num: '01',
              title: 'Practical AI & Systems',
              copy: 'We recommend automation and bespoke software only where they remove real operational bottlenecks — always built with clear permissions, logging, and human oversight.',
            },
            {
              num: '02',
              title: 'Digital Meets Physical Brand',
              copy: 'From accessible business websites and connected e-commerce to brand identities and commercial vehicle wrap design, every customer touchpoint stays cohesive.',
            },
            {
              num: '03',
              title: 'Honest Scope & Ownership',
              copy: 'No inflated metrics, no hidden third-party markups, and no proprietary lock-in. You keep full ownership of your codebase, domains, ad accounts, and source files.',
            },
          ].map((val, i) => (
            <Reveal key={val.num} delay={i * 0.06}>
              <div className="h-full bg-white dark:bg-[#11141D] border border-[#E4E5E7] dark:border-white/10 rounded-3xl p-8 space-y-3">
                <span className="font-mono text-sm font-extrabold text-[#FF1935]">{val.num}</span>
                <h2 className="text-xl font-extrabold">{val.title}</h2>
                <p className="text-sm text-[#5C626B] dark:text-white/70 leading-relaxed">
                  {val.copy}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div className="bg-[#101114] text-white border border-white/10 rounded-3xl p-10 sm:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935]">
                Work With ReachWick
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold mt-2">
                What would you like your business to do better?
              </h2>
              <p className="text-white/75 mt-3 leading-relaxed">
                Call {AGENCY_CONTACT.phoneDisplay} or book a discovery call to discuss AI
                automation, software, websites, digital growth, branding, or specialist vehicle wrap
                design.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/book-a-call"
                className="inline-flex items-center gap-2 px-7 py-4 rounded-full bg-[#FF1935] text-white text-sm font-bold hover:bg-white hover:text-[#101114] transition-colors"
              >
                Book a Discovery Call
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-white/10 border border-white/15 text-white text-sm font-bold hover:border-[#FF1935] transition-colors"
              >
                Send a Message
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
