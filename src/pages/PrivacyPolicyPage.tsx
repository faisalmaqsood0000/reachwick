import React, { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { AGENCY_CONTACT } from '../data/agencyData';

export function PrivacyPolicyPage() {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Privacy Policy | ReachWick';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  return (
    <div className="bg-[#F6F6F4] dark:bg-[#07090E] text-[#101114] dark:text-white min-h-screen py-14 sm:py-20">
      <div className="max-w-[820px] mx-auto px-5 sm:px-8 space-y-8">
        <div className="space-y-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#586070] dark:text-[#A4ACBE] hover:text-[#FF1935] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to ReachWick</span>
          </Link>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
            Data Protection &amp; UK GDPR
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-sm text-[#586070] dark:text-[#A4ACBE]">
            ReachWick ({AGENCY_CONTACT.locationsShort}) · Contact: {AGENCY_CONTACT.email}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 p-6 sm:p-8 space-y-6 text-[15px] leading-relaxed text-[#383E4A] dark:text-[#CBD1DE]">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#101114] dark:text-white">
              1. Information we collect
            </h2>
            <p>
              When you submit a contact, booking, or free wrap concept request form on our
              website, we collect the contact details you provide — including your name, business
              name, phone or WhatsApp number, email address, and any project details you share.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#101114] dark:text-white">
              2. How we use your information
            </h2>
            <p>
              We use your details solely to respond to your enquiry, gather your vehicle or
              project brief, deliver requested concepts or proposals, and manage any ongoing
              client relationship. We do not sell, rent, or trade your personal data to third
              parties.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#101114] dark:text-white">
              3. Lawful basis &amp; retention
            </h2>
            <p>
              Under UK GDPR, we process enquiry data on the basis of legitimate interest and steps
              taken at your request prior to entering into a contract. We retain enquiry records
              only for as long as needed to handle your request, deliver services, or comply with
              legal obligations.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#101114] dark:text-white">
              4. Storage &amp; security
            </h2>
            <p>
              Submitted form records are stored securely with access restricted to authorised
              ReachWick personnel responsible for handling client enquiries and design briefs.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#101114] dark:text-white">
              5. Your rights
            </h2>
            <p>
              You have the right to request access to, correction of, or deletion of the personal
              information we hold about you, or to object to its processing. To exercise these
              rights, email{' '}
              <a
                href={`mailto:${AGENCY_CONTACT.email}`}
                className="font-semibold text-[#FF1935] underline underline-offset-2"
              >
                {AGENCY_CONTACT.email}
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
