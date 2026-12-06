import React from 'react';
import { ArrowRight, CheckCircle2, Phone } from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { AGENCY_CONTACT } from '../data/agencyData';
import { FuturisticHeroCanvas } from '../components/FuturisticHeroCanvas';

export function ThankYouPage() {
  return (
    <div className="relative overflow-hidden bg-[#07080C] text-white min-h-[76vh] flex items-center justify-center px-4 py-20">
      <FuturisticHeroCanvas variant="subpage" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-[#07080C]/75 via-[#07080C]/55 to-[#07080C]/90"
      />
      <div className="relative z-10 max-w-xl w-full bg-[#0E1119]/90 backdrop-blur-md border border-white/15 rounded-3xl p-10 text-center space-y-5 shadow-2xl">
        <div className="w-14 h-14 rounded-2xl bg-[#FF1935]/15 border border-[#FF1935]/30 text-[#FF1935] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
          Enquiry Received
        </p>
        <h1 className="text-3xl font-extrabold text-white">Thank you for getting in touch.</h1>
        <p className="text-sm text-white/75 leading-relaxed">
          Your enquiry has been logged directly into our Dagenham, London, UK &amp; Lahore,
          Pakistan studio desk. A ReachWick senior strategist will respond within one business day.
        </p>
        <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/services/vehicle-wrap-fleet-design"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-white hover:text-[#0B0D12] transition-colors"
          >
            Explore Vehicle Wrap Design
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href={`tel:${AGENCY_CONTACT.phoneHref}`}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/20 text-white text-xs font-bold hover:border-[#FF1935] transition-colors"
          >
            <Phone className="w-3.5 h-3.5 text-[#FF1935]" />
            {AGENCY_CONTACT.phoneDisplay}
          </a>
        </div>
      </div>
    </div>
  );
}
