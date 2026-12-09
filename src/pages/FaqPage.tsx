import React, { useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronRight, Phone } from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { AGENCY_CONTACT, REACHWICK_FAQS } from '../data/agencyData';
import { Reveal } from '../components/Reveal';
import { AnimatedSubPageHero } from '../components/AnimatedSubPageHero';
import { SmoothAccordionPanel } from '../components/SmoothAccordionPanel';

export function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="bg-[#F4F6FA] dark:bg-[#07090E] text-[#0E1015] dark:text-white min-h-screen">
      <AnimatedSubPageHero innerClassName="max-w-4xl mx-auto px-4 sm:px-8 py-14 lg:py-20">
        <div className="flex items-center gap-2 text-xs font-semibold text-white/60 mb-5">
          <Link to="/" className="hover:text-[#FF1935] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          <span className="text-[#FF1935]">FAQs</span>
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
          Common Questions
        </p>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-white mt-2">
          Frequently Asked Questions
        </h1>
        <p className="text-base text-white/75 mt-3 max-w-2xl leading-relaxed">
          Clear answers on commercial vehicle wrap design scope, AI governance and human oversight,
          software ownership, tailored quotations, and ongoing Growth Plans.
        </p>
      </AnimatedSubPageHero>

      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-12 lg:py-16 space-y-10">

        <div className="space-y-3">
          {REACHWICK_FAQS.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <Reveal key={faq.q} delay={idx * 0.04}>
                <div className="bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    id={`faq-page-btn-${idx}`}
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                    aria-expanded={isOpen}
                    aria-controls={`faq-page-panel-${idx}`}
                  >
                    <span className="font-display font-extrabold text-base">{faq.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#586070] dark:text-white/55 shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                        isOpen ? 'rotate-180 text-[#FF1935]' : ''
                      }`}
                    />
                  </button>
                  <SmoothAccordionPanel
                    id={`faq-page-panel-${idx}`}
                    labelledBy={`faq-page-btn-${idx}`}
                    isOpen={isOpen}
                    className="px-6 pb-6 text-sm text-[#586070] dark:text-white/75 leading-relaxed border-t border-[#E3E6EC] dark:border-white/10 pt-4"
                  >
                    {faq.a}
                  </SmoothAccordionPanel>
                </div>
              </Reveal>
            );
          })}
        </div>

        <div className="bg-[#0B0D14] text-white border border-white/10 rounded-3xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h2 className="text-xl font-extrabold">Still have a specific question?</h2>
            <p className="text-sm text-white/70 mt-1">
              Call us directly on {AGENCY_CONTACT.phoneDisplay} or send a note to our Dagenham,
              London, UK &amp; Lahore, Pakistan studio desk.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href={`tel:${AGENCY_CONTACT.phoneHref}`}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-white/20 text-white text-xs font-bold hover:border-[#FF1935]/45"
            >
              <Phone className="w-3.5 h-3.5 text-[#FF1935]" />
              Call Desk
            </a>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-white hover:text-[#0B0D12] transition-colors"
            >
              Contact Us
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
