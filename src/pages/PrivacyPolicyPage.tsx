import React, { useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown, ExternalLink, Mail, MapPin, Phone, Globe } from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { AGENCY_CONTACT } from '../data/agencyData';

interface PolicyNavItem {
  id: string;
  num: string;
  label: string;
}

const POLICY_SECTIONS: PolicyNavItem[] = [
  { id: 'introduction', num: '01', label: 'Introduction' },
  { id: 'who-we-are', num: '02', label: 'Who We Are' },
  { id: 'information-we-collect', num: '03', label: 'Information We Collect' },
  { id: 'how-we-use-information', num: '04', label: 'How We Use Your Information' },
  { id: 'legal-basis', num: '05', label: 'Legal Basis for Processing' },
  { id: 'business-research', num: '06', label: 'Business Research & Public Data' },
  { id: 'meta-advertising', num: '07', label: 'Facebook, Instagram & Ads' },
  { id: 'marketing-communications', num: '08', label: 'Marketing Communications' },
  { id: 'cookies-tracking', num: '09', label: 'Cookies & Tracking' },
  { id: 'sharing-information', num: '10', label: 'Sharing Your Information' },
  { id: 'international-transfers', num: '11', label: 'International Data Transfers' },
  { id: 'data-retention', num: '12', label: 'Data Retention' },
  { id: 'information-security', num: '13', label: 'Information Security' },
  { id: 'your-privacy-rights', num: '14', label: 'Your Privacy Rights' },
  { id: 'third-party-websites', num: '15', label: 'Third-Party Websites' },
  { id: 'childrens-privacy', num: '16', label: "Children's Privacy" },
  { id: 'automated-processing', num: '17', label: 'Automated Processing' },
  { id: 'policy-changes', num: '18', label: 'Changes to This Policy' },
  { id: 'contact-us', num: '19', label: 'Contact Us' },
];

const CANONICAL_URL = 'https://reachwick.co.uk/privacy';
const LAST_UPDATED = '9 December 2026';

export function PrivacyPolicyPage() {
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Privacy Policy | ReachWick';

    const metaDesc = document.querySelector('meta[name="description"]');
    const previousDesc = metaDesc?.getAttribute('content') ?? null;
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        'Global Privacy Policy for ReachWick explaining how we collect, use, store, share, and protect personal data for website visitors, global enquiries, and Facebook/Instagram Lead Ads under UK GDPR and EU GDPR.'
      );
    }

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    const createdCanonical = !canonical;
    const previousCanonicalHref = canonical?.getAttribute('href') ?? null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = CANONICAL_URL;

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

  const handleJump = (id: string) => {
    setMobileTocOpen(false);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="bg-[#F6F6F4] dark:bg-[#07090E] text-[#101114] dark:text-white min-h-screen pt-28 pb-20 sm:pt-32 sm:pb-28">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-10">
        {/* Editorial Header */}
        <header className="pb-10 border-b border-[#E3E6EC] dark:border-white/10 space-y-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#586070] dark:text-[#A4ACBE] hover:text-[#FF1935] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to ReachWick</span>
          </Link>

          <div className="space-y-3 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#FF1935]">
              Global Data Protection &amp; Transparency
            </p>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.08]">
              Privacy Policy
            </h1>
            <p className="text-base sm:text-lg text-[#4B5262] dark:text-[#B4BCCD] leading-relaxed">
              How ReachWick collects, uses, stores, shares, and protects personal information across
              our website, global enquiries, client services, and Facebook &amp; Instagram
              advertising activities.
            </p>
          </div>

          {/* Clean Structured Metadata Bar */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 text-sm">
            <div className="border-t border-[#E3E6EC] dark:border-white/10 pt-3">
              <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-[#586070] dark:text-[#8E96A8]">
                Last Updated
              </dt>
              <dd className="mt-1 font-semibold text-[#101114] dark:text-white">{LAST_UPDATED}</dd>
            </div>
            <div className="border-t border-[#E3E6EC] dark:border-white/10 pt-3">
              <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-[#586070] dark:text-[#8E96A8]">
                Scope
              </dt>
              <dd className="mt-1 font-semibold text-[#101114] dark:text-white">
                Website, Meta Lead Ads &amp; Global Clients
              </dd>
            </div>
            <div className="border-t border-[#E3E6EC] dark:border-white/10 pt-3">
              <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-[#586070] dark:text-[#8E96A8]">
                Frameworks
              </dt>
              <dd className="mt-1 font-semibold text-[#101114] dark:text-white">
                UK GDPR, EU GDPR &amp; International
              </dd>
            </div>
            <div className="border-t border-[#E3E6EC] dark:border-white/10 pt-3">
              <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-[#586070] dark:text-[#8E96A8]">
                Privacy Contact
              </dt>
              <dd className="mt-1 font-semibold">
                <a
                  href={`mailto:${AGENCY_CONTACT.email}`}
                  className="text-[#FF1935] hover:underline underline-offset-2"
                >
                  {AGENCY_CONTACT.email}
                </a>
              </dd>
            </div>
          </dl>
        </header>

        {/* Mobile Contents Accordion */}
        <div className="lg:hidden mt-6">
          <button
            type="button"
            onClick={() => setMobileTocOpen((v) => !v)}
            aria-expanded={mobileTocOpen}
            className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 text-sm font-semibold text-[#101114] dark:text-white"
          >
            <span>Jump to Section (19 Sections)</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform ${mobileTocOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
          {mobileTocOpen && (
            <nav
              aria-label="Privacy policy sections"
              className="mt-2 p-3 rounded-xl bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-1"
            >
              {POLICY_SECTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleJump(item.id)}
                  className="flex items-center gap-2.5 text-left px-3 py-2 rounded-lg text-sm text-[#383E4A] dark:text-[#CBD1DE] hover:bg-[#F6F6F4] dark:hover:bg-white/5 hover:text-[#FF1935] transition-colors"
                >
                  <span className="font-mono text-xs text-[#8A92A4]">{item.num}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          )}
        </div>

        {/* Two-Column Document Layout */}
        <div className="mt-10 lg:mt-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Desktop Sticky Contents Index */}
          <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-28">
            <nav
              aria-label="Privacy policy table of contents"
              className="rounded-2xl bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#586070] dark:text-[#8E96A8] pb-3 mb-2 border-b border-[#E3E6EC] dark:border-white/10">
                Contents
              </p>
              <ol className="space-y-0.5 max-h-[calc(100vh-14rem)] overflow-y-auto pr-1">
                {POLICY_SECTIONS.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleJump(item.id)}
                      className="w-full flex items-baseline gap-3 text-left px-2.5 py-1.5 rounded-lg text-[13.5px] text-[#383E4A] dark:text-[#CBD1DE] hover:bg-[#F6F6F4] dark:hover:bg-white/5 hover:text-[#FF1935] transition-colors"
                    >
                      <span className="font-mono text-[11px] text-[#8A92A4] shrink-0">
                        {item.num}
                      </span>
                      <span className="leading-snug">{item.label}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          {/* Main Legal Document Body */}
          <article className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 p-6 sm:p-10 lg:p-12 text-[15.5px] leading-[1.75] text-[#383E4A] dark:text-[#CBD1DE] space-y-10">
            {/* 1. Introduction */}
            <section id="introduction" className="scroll-mt-28 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                1. Introduction
              </h2>
              <p>Welcome to ReachWick.</p>
              <p>
                At ReachWick, we respect your privacy and are committed to protecting your personal
                information. This Privacy Policy explains how we collect, use, store, share, and
                protect personal information when you visit our website, contact our team, request
                our services, interact with our advertisements, or submit information through our
                online forms.
              </p>
              <p>
                This policy applies to website visitors, prospective customers, existing clients,
                and business contacts worldwide. It is designed to provide clear transparency in
                accordance with applicable privacy and data protection laws, including the UK
                General Data Protection Regulation (UK GDPR), the EU General Data Protection
                Regulation (GDPR), the Data Protection Act 2018, and other applicable international
                privacy frameworks.
              </p>
              <p>
                By using our website, submitting a form, or engaging with our services, you
                acknowledge the practices described in this Privacy Policy.
              </p>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 2. Who We Are */}
            <section id="who-we-are" className="scroll-mt-28 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                2. Who We Are
              </h2>
              <p>
                ReachWick is a creative, digital, and technology studio providing vehicle wrap and
                fleet livery design, brand identity, graphic design, custom websites and web
                applications, AI workflow automation, and digital marketing solutions for
                businesses in the United Kingdom, Europe, and internationally.
              </p>
              <p>
                For the purposes of applicable data protection legislation, ReachWick acts as the
                data controller responsible for personal information collected through our website,
                enquiry channels, and advertising lead forms.
              </p>
              <div className="rounded-xl bg-[#F6F6F4] dark:bg-white/[0.03] border border-[#E3E6EC] dark:border-white/10 p-5 text-sm space-y-2">
                <p>
                  <span className="font-semibold text-[#101114] dark:text-white">
                    Business Name:
                  </span>{' '}
                  ReachWick
                </p>
                <p>
                  <span className="font-semibold text-[#101114] dark:text-white">
                    Primary Business Location:
                  </span>{' '}
                  Dagenham, London, United Kingdom (with creative &amp; technical delivery studio in
                  Lahore, Pakistan)
                </p>
                <p>
                  <span className="font-semibold text-[#101114] dark:text-white">Website:</span>{' '}
                  <a
                    href="https://reachwick.co.uk"
                    className="text-[#FF1935] hover:underline underline-offset-2"
                  >
                    https://reachwick.co.uk
                  </a>
                </p>
                <p>
                  <span className="font-semibold text-[#101114] dark:text-white">
                    Contact Email:
                  </span>{' '}
                  <a
                    href={`mailto:${AGENCY_CONTACT.email}`}
                    className="text-[#FF1935] hover:underline underline-offset-2"
                  >
                    {AGENCY_CONTACT.email}
                  </a>
                </p>
                <p>
                  <span className="font-semibold text-[#101114] dark:text-white">
                    Phone / WhatsApp:
                  </span>{' '}
                  <a
                    href={`tel:${AGENCY_CONTACT.phoneHref}`}
                    className="text-[#FF1935] hover:underline underline-offset-2"
                  >
                    {AGENCY_CONTACT.phoneDisplay}
                  </a>
                </p>
                <p>
                  <span className="font-semibold text-[#101114] dark:text-white">
                    Contact Page:
                  </span>{' '}
                  <Link
                    to="/contact"
                    className="text-[#FF1935] hover:underline underline-offset-2"
                  >
                    https://reachwick.co.uk/contact
                  </Link>
                </p>
              </div>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 3. Information We Collect */}
            <section id="information-we-collect" className="scroll-mt-28 space-y-5">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                3. Information We Collect
              </h2>
              <p>
                Depending on how you interact with ReachWick, we may collect and process the
                following categories of information:
              </p>

              <div className="space-y-4">
                <div className="space-y-2">
                  <h3 className="text-base font-bold text-[#101114] dark:text-white">
                    A. Personal Information
                  </h3>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>Full name and preferred contact name</li>
                    <li>Email address</li>
                    <li>Phone number and WhatsApp number</li>
                    <li>City, region, or country</li>
                    <li>
                      Messages, project briefs, files, and communication records you send to us
                    </li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <h3 className="text-base font-bold text-[#101114] dark:text-white">
                    B. Business Information
                  </h3>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>Company, trade, or organisation name</li>
                    <li>Job title or role within the business</li>
                    <li>Business website URL and social media profiles</li>
                    <li>
                      Vehicle fleet details, wrap dimensions, branding assets, logos, website
                      requirements, or commercial project specifications
                    </li>
                    <li>
                      Billing, invoicing, and contract details when you become a client
                    </li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <h3 className="text-base font-bold text-[#101114] dark:text-white">
                    C. Information Submitted Through Facebook &amp; Instagram Lead Forms
                  </h3>
                  <p>
                    When you respond to a ReachWick advertisement on Facebook or Instagram (Meta
                    Lead Ads / Instant Forms), we receive the information you voluntarily submit
                    through that form, which may include:
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>Full name and business name</li>
                    <li>Email address and telephone / WhatsApp number</li>
                    <li>City, postcode area, or country</li>
                    <li>
                      Answers to service-related questions (such as vehicle type, fleet size,
                      design concept preferences, project timeline, or requested service)
                    </li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <h3 className="text-base font-bold text-[#101114] dark:text-white">
                    D. Technical &amp; Website Usage Information
                  </h3>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>IP address and approximate geographic region</li>
                    <li>Browser type, device type, operating system, and screen resolution</li>
                    <li>Pages visited, referral sources, timestamps, and session interactions</li>
                    <li>Cookie preferences and diagnostic or security logs</li>
                  </ul>
                </div>
              </div>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 4. How We Use Your Information */}
            <section id="how-we-use-information" className="scroll-mt-28 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                4. How We Use Your Information
              </h2>
              <p>We use the information we collect for legitimate, clearly defined business purposes:</p>
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  To respond promptly to your website enquiries, discovery call bookings, quote
                  requests, and messages.
                </li>
                <li>
                  To prepare and deliver requested creative concepts, vehicle wrap mockups, design
                  proposals, technical scopes, and project estimates.
                </li>
                <li>
                  To deliver, manage, and support contracted design, development, AI automation, and
                  marketing services.
                </li>
                <li>
                  To communicate with you by email, telephone, WhatsApp, or other business messaging
                  channels regarding your enquiry or ongoing project.
                </li>
                <li>
                  To manage client onboarding, approvals, revisions, file delivery, invoicing, and
                  account administration.
                </li>
                <li>
                  To receive, follow up on, and qualify enquiries submitted via Facebook and
                  Instagram Lead Ads.
                </li>
                <li>
                  To maintain, troubleshoot, and improve our website performance, user experience,
                  and service quality.
                </li>
                <li>
                  To measure, analyse, and optimise the effectiveness of our marketing and
                  advertising campaigns.
                </li>
                <li>
                  To send relevant service updates, portfolio examples, or commercial offers where
                  permitted by applicable law and your communication preferences.
                </li>
                <li>
                  To protect our website, systems, and clients against spam, fraud, abuse, and
                  unauthorised access.
                </li>
                <li>
                  To satisfy legal, regulatory, accounting, tax, and dispute-resolution obligations.
                </li>
              </ol>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 5. Legal Basis for Processing */}
            <section id="legal-basis" className="scroll-mt-28 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                5. Legal Basis for Processing
              </h2>
              <p>
                Where UK GDPR, EU GDPR, or similar data protection regulations apply, we only process
                personal information when we have a valid lawful basis to do so:
              </p>
              <ul className="space-y-3">
                <li>
                  <strong className="text-[#101114] dark:text-white">Consent:</strong> When you
                  explicitly agree to receive marketing communications, submit optional preferences,
                  or accept non-essential cookies or tracking technologies. You may withdraw your
                  consent at any time.
                </li>
                <li>
                  <strong className="text-[#101114] dark:text-white">
                    Contractual Necessity:
                  </strong>{' '}
                  When processing is necessary to take steps at your request prior to entering into
                  a contract (such as preparing a proposal or design concept) or to fulfil a
                  contract for services you have commissioned.
                </li>
                <li>
                  <strong className="text-[#101114] dark:text-white">Legitimate Interests:</strong>{' '}
                  When processing is necessary for our legitimate business interests — including
                  responding to business-to-business enquiries, operating and securing our website,
                  improving our services, maintaining commercial records, and conducting relevant
                  B2B outreach — provided those interests are not overridden by your data protection
                  rights.
                </li>
                <li>
                  <strong className="text-[#101114] dark:text-white">Legal Obligations:</strong>{' '}
                  When we are required to retain or disclose information to comply with applicable
                  laws, tax and accounting rules, or lawful regulatory requests.
                </li>
              </ul>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 6. Business Research and Publicly Available Information */}
            <section id="business-research" className="scroll-mt-28 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                6. Business Research and Publicly Available Information
              </h2>
              <p>
                Because ReachWick works primarily with commercial organisations, wrap shops, trade
                businesses, and corporate fleets, we may occasionally research and compile publicly
                available business contact details from public company websites, business
                directories, trade listings, and public business profiles.
              </p>
              <p>
                Such business-to-business information is used strictly for relevant professional
                introductions and commercial communications related to our creative, design, and
                digital services, in compliance with applicable B2B marketing and data protection
                rules.
              </p>
              <p>
                Every recipient has the clear right to object to business outreach or request
                immediate removal from our contact records. Upon receiving an opt-out or deletion
                request, we promptly suppress or remove the contact details so no further outreach
                is sent.
              </p>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 7. Facebook, Instagram and Advertising Services */}
            <section id="meta-advertising" className="scroll-mt-28 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                7. Facebook, Instagram and Advertising Services
              </h2>
              <p>
                ReachWick uses Meta Platforms (including Facebook and Instagram) and other digital
                advertising networks to promote our services, generate enquiries, and measure
                campaign performance.
              </p>

              <div className="space-y-2">
                <h3 className="text-base font-bold text-[#101114] dark:text-white">
                  Meta Lead Generation (Facebook &amp; Instagram Lead Ads)
                </h3>
                <p>
                  When you complete a Facebook or Instagram Instant Form for ReachWick, the details
                  you provide are shared with ReachWick so our team can contact you regarding the
                  service, free design concept, or consultation you requested. We use Lead Ad
                  submissions solely to respond to your enquiry, deliver requested materials, and
                  manage any resulting business communication in accordance with this Privacy Policy.
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="text-base font-bold text-[#101114] dark:text-white">
                  Custom Audiences &amp; Advertising Matching
                </h3>
                <p>
                  Where permitted by law and subject to applicable consent and opt-out rules, we may
                  use advertising tools such as Meta Custom Audiences, Lookalike Audiences, or
                  conversion measurement APIs. This may involve matching securely hashed contact
                  identifiers or website interaction events to measure campaign results, deliver
                  relevant business advertisements, or exclude individuals who have opted out or
                  already enquired.
                </p>
              </div>

              <p>
                Meta Platforms processes data under its own terms and privacy framework. You can
                review how Meta handles your information and manage your ad preferences directly
                through Meta&apos;s Privacy Policy:{' '}
                <a
                  href="https://www.facebook.com/privacy/policy/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#FF1935] hover:underline underline-offset-2"
                >
                  <span>https://www.facebook.com/privacy/policy/</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                .
              </p>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 8. Marketing Communications */}
            <section id="marketing-communications" className="scroll-mt-28 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                8. Marketing Communications
              </h2>
              <p>
                We may send you service updates, relevant case studies, promotional offers, or
                business communications where you have requested information, consented to receive
                updates, or where permitted under applicable business-to-business marketing rules.
              </p>
              <p>
                You are always in control of your communication preferences. You can opt out of
                marketing messages at any time by:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Clicking the unsubscribe link included in our marketing emails</li>
                <li>Replying &ldquo;STOP&rdquo; or &ldquo;Unsubscribe&rdquo; to any email or WhatsApp message</li>
                <li>
                  Emailing{' '}
                  <a
                    href={`mailto:${AGENCY_CONTACT.email}`}
                    className="font-semibold text-[#FF1935] hover:underline underline-offset-2"
                  >
                    {AGENCY_CONTACT.email}
                  </a>{' '}
                  with your opt-out request
                </li>
              </ul>
              <p>
                Opting out of marketing messages will not affect essential service or transactional
                communications relating to an active project, quotation, or contract.
              </p>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 9. Cookies and Tracking Technologies */}
            <section id="cookies-tracking" className="scroll-mt-28 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                9. Cookies and Tracking Technologies
              </h2>
              <p>
                Our website may use cookies, local storage, pixels, and similar technologies to
                ensure reliable operation, remember user preferences (such as light or dark display
                mode), understand visitor traffic, and evaluate advertising performance.
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong className="text-[#101114] dark:text-white">Essential Cookies:</strong>{' '}
                  Required for core site navigation, form submission, and security.
                </li>
                <li>
                  <strong className="text-[#101114] dark:text-white">
                    Preference &amp; Functional Storage:
                  </strong>{' '}
                  Remembers interface settings to deliver a smooth browsing experience.
                </li>
                <li>
                  <strong className="text-[#101114] dark:text-white">
                    Analytics &amp; Advertising Technologies:
                  </strong>{' '}
                  Helps us understand which pages and campaigns generate genuine interest and
                  measure enquiries (such as analytics or Meta conversion tools where enabled).
                </li>
              </ul>
              <p>
                You can block, restrict, or clear cookies at any time through your browser settings
                or device privacy controls. Please note that disabling essential cookies may affect
                certain website features.
              </p>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 10. Sharing Your Information */}
            <section id="sharing-information" className="scroll-mt-28 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                10. Sharing Your Information
              </h2>
              <p>
                We do <strong>not</strong> sell, rent, or trade your personal information to third
                parties. We only share information where strictly necessary to operate our business,
                deliver requested services, or meet legal requirements, including with:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Cloud hosting, database, and infrastructure providers</strong> that securely
                  host our website, forms, and project files
                </li>
                <li>
                  <strong>Communication and CRM tools</strong> used to manage enquiries, email
                  correspondence, bookings, and WhatsApp messaging
                </li>
                <li>
                  <strong>Advertising and analytics platforms</strong> (such as Meta Platforms) for
                  lead delivery and campaign measurement
                </li>
                <li>
                  <strong>Authorised team members, designers, and specialist contractors</strong>{' '}
                  bound by confidentiality and data protection obligations
                </li>
                <li>
                  <strong>Accounting, banking, and payment service providers</strong> for client
                  invoicing and financial compliance
                </li>
                <li>
                  <strong>Legal advisers, regulators, or public authorities</strong> where
                  disclosure is required by law or necessary to protect our legal rights
                </li>
              </ul>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 11. International Data Transfers */}
            <section id="international-transfers" className="scroll-mt-28 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                11. International Data Transfers
              </h2>
              <p>
                ReachWick serves businesses globally and operates with client coordination in the
                United Kingdom and creative and technical delivery personnel in Pakistan, alongside
                trusted global cloud infrastructure providers. As a result, personal information may
                be accessed from or transferred to countries outside the UK or the European Economic
                Area (EEA).
              </p>
              <p>
                Whenever personal data is transferred internationally, we implement appropriate
                safeguards to ensure an equivalent level of data protection — including contractual
                protections such as UK International Data Transfer Addendum / Standard Contractual
                Clauses where applicable, strict access permissions, encrypted transmission, and
                vetted service providers.
              </p>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 12. Data Retention */}
            <section id="data-retention" className="scroll-mt-28 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                12. Data Retention
              </h2>
              <p>
                We retain personal information only for as long as necessary to fulfil the purposes
                for which it was collected, including handling enquiries, delivering design or
                development work, maintaining client relationships, and satisfying legal, tax, and
                accounting obligations.
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Enquiries &amp; Lead Records:</strong> Retained while your request is
                  active and for a reasonable follow-up period unless you request earlier deletion.
                </li>
                <li>
                  <strong>Client Project &amp; Financial Records:</strong> Retained for the duration
                  of our engagement and for statutory record-keeping periods (typically up to 6 years
                  under UK accounting and tax rules).
                </li>
                <li>
                  <strong>Opt-Out &amp; Suppression Records:</strong> Minimal contact details may be
                  retained on a suppression list solely to ensure we honour your preference not to
                  receive future marketing communications.
                </li>
              </ul>
              <p>
                When personal information is no longer required, it is securely deleted or
                irreversibly anonymised.
              </p>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 13. Information Security */}
            <section id="information-security" className="scroll-mt-28 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                13. Information Security
              </h2>
              <p>
                We take the security of your information seriously and maintain appropriate
                technical and organisational safeguards designed to protect personal data against
                unauthorised access, alteration, disclosure, or loss. These measures include:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>HTTPS / TLS encryption for data transmitted through our website and forms</li>
                <li>Role-based access controls and authenticated administrative portals</li>
                <li>Restricted access limited to authorised personnel who need the information</li>
                <li>Reputable cloud hosting infrastructure with automated security controls</li>
              </ul>
              <p>
                While we follow industry-standard security practices, no method of electronic
                transmission or storage over the internet can be guaranteed 100% secure. If you
                suspect any security concern relating to your interaction with ReachWick, please
                notify us immediately.
              </p>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 14. Your Privacy Rights */}
            <section id="your-privacy-rights" className="scroll-mt-28 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                14. Your Privacy Rights
              </h2>
              <p>
                Depending on your location and applicable privacy legislation (including UK GDPR, EU
                GDPR, and international data protection laws), you may have the following rights
                regarding your personal information:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong className="text-[#101114] dark:text-white">Right of Access:</strong>{' '}
                  Request a copy of the personal data we hold about you.
                </li>
                <li>
                  <strong className="text-[#101114] dark:text-white">
                    Right to Rectification:
                  </strong>{' '}
                  Ask us to correct inaccurate or incomplete information.
                </li>
                <li>
                  <strong className="text-[#101114] dark:text-white">
                    Right to Erasure:
                  </strong>{' '}
                  Request deletion of your personal data where there is no compelling legal reason
                  for us to continue holding it.
                </li>
                <li>
                  <strong className="text-[#101114] dark:text-white">
                    Right to Restrict Processing:
                  </strong>{' '}
                  Ask us to limit how we use your data in certain circumstances.
                </li>
                <li>
                  <strong className="text-[#101114] dark:text-white">
                    Right to Data Portability:
                  </strong>{' '}
                  Request transfer of data you provided to us in a structured, commonly used
                  electronic format where applicable.
                </li>
                <li>
                  <strong className="text-[#101114] dark:text-white">Right to Object:</strong>{' '}
                  Object to processing based on legitimate interests, and an absolute right to
                  object to direct marketing at any time.
                </li>
                <li>
                  <strong className="text-[#101114] dark:text-white">
                    Right to Withdraw Consent:
                  </strong>{' '}
                  Withdraw previously granted consent at any time without affecting the lawfulness
                  of processing before withdrawal.
                </li>
                <li>
                  <strong className="text-[#101114] dark:text-white">
                    Right to Lodge a Complaint:
                  </strong>{' '}
                  File a complaint with a relevant data protection supervisory authority — such as
                  the UK Information Commissioner&apos;s Office (ICO) at{' '}
                  <a
                    href="https://ico.org.uk"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#FF1935] hover:underline underline-offset-2"
                  >
                    https://ico.org.uk
                  </a>{' '}
                  or your local EU/international authority.
                </li>
              </ul>
              <p>
                To exercise any of these rights, contact us at{' '}
                <a
                  href={`mailto:${AGENCY_CONTACT.email}`}
                  className="font-semibold text-[#FF1935] hover:underline underline-offset-2"
                >
                  {AGENCY_CONTACT.email}
                </a>
                . We may ask to verify your identity before fulfilling your request and will respond
                within the timeframes required by applicable law (typically within 30 days).
              </p>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 15. Third-Party Websites */}
            <section id="third-party-websites" className="scroll-mt-28 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                15. Third-Party Websites
              </h2>
              <p>
                Our website and communications may contain links to third-party websites, social
                media platforms, or external services (such as Facebook, Instagram, LinkedIn,
                YouTube, or WhatsApp). ReachWick is not responsible for the privacy practices,
                security, or content of external websites. We encourage you to review the privacy
                policy of every third-party site you visit.
              </p>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 16. Children's Privacy */}
            <section id="childrens-privacy" className="scroll-mt-28 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                16. Children&apos;s Privacy
              </h2>
              <p>
                Our website, advertisements, and commercial services are intended for businesses and
                adults. We do not knowingly collect or solicit personal information from children
                under the age of 16 (or the applicable age of digital consent in your jurisdiction).
                If you believe a child has submitted personal information to ReachWick, please
                contact us at{' '}
                <a
                  href={`mailto:${AGENCY_CONTACT.email}`}
                  className="font-semibold text-[#FF1935] hover:underline underline-offset-2"
                >
                  {AGENCY_CONTACT.email}
                </a>{' '}
                and we will delete it promptly.
              </p>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 17. Automated Processing */}
            <section id="automated-processing" className="scroll-mt-28 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                17. Automated Processing
              </h2>
              <p>
                We may use automated workflow tools — such as enquiry routing, instant confirmation
                messages, CRM categorisation, and digital advertising optimisation — to respond
                efficiently and keep our services relevant. ReachWick does not make solely automated
                decisions without human oversight that produce legal effects or similarly
                significant impacts on individuals.
              </p>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 18. Changes to This Privacy Policy */}
            <section id="policy-changes" className="scroll-mt-28 space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                18. Changes to This Privacy Policy
              </h2>
              <p>
                We may update this Privacy Policy from time to time to reflect changes in our
                services, marketing practices, technology stack, or legal requirements. When we make
                updates, we will revise the &ldquo;Last Updated&rdquo; date at the top of this page
                and publish the updated version at{' '}
                <a
                  href={CANONICAL_URL}
                  className="font-semibold text-[#FF1935] hover:underline underline-offset-2"
                >
                  {CANONICAL_URL}
                </a>
                . We encourage you to review this page periodically to stay informed.
              </p>
            </section>

            <hr className="border-[#E3E6EC] dark:border-white/10" />

            {/* 19. Contact Us */}
            <section id="contact-us" className="scroll-mt-28 space-y-5">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#101114] dark:text-white">
                19. Contact Us
              </h2>
              <p>
                If you have any questions about this Privacy Policy, how ReachWick handles personal
                information, or if you wish to exercise your privacy rights or opt out of
                communications, please contact us directly:
              </p>

              <div className="rounded-xl bg-[#F6F6F4] dark:bg-white/[0.03] border border-[#E3E6EC] dark:border-white/10 p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#FF1935] shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#586070] dark:text-[#8E96A8]">
                      Email
                    </p>
                    <a
                      href={`mailto:${AGENCY_CONTACT.email}`}
                      className="font-semibold text-[#101114] dark:text-white hover:text-[#FF1935] transition-colors"
                    >
                      {AGENCY_CONTACT.email}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#FF1935] shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#586070] dark:text-[#8E96A8]">
                      Phone / WhatsApp
                    </p>
                    <a
                      href={`tel:${AGENCY_CONTACT.phoneHref}`}
                      className="font-semibold text-[#101114] dark:text-white hover:text-[#FF1935] transition-colors"
                    >
                      {AGENCY_CONTACT.phoneDisplay}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#FF1935] shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#586070] dark:text-[#8E96A8]">
                      Business Location
                    </p>
                    <p className="font-semibold text-[#101114] dark:text-white">
                      Dagenham, London, United Kingdom
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Globe className="w-4 h-4 text-[#FF1935] shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#586070] dark:text-[#8E96A8]">
                      Website &amp; Contact Form
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <a
                        href="https://reachwick.co.uk"
                        className="font-semibold text-[#FF1935] hover:underline underline-offset-2"
                      >
                        reachwick.co.uk
                      </a>
                      <span className="text-[#8A92A4]" aria-hidden="true">
                        ·
                      </span>
                      <Link
                        to="/contact"
                        className="font-semibold text-[#FF1935] hover:underline underline-offset-2"
                      >
                        Contact Page
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-[#E3E6EC] dark:border-white/10">
                <p className="text-sm font-semibold text-[#101114] dark:text-white">
                  ReachWick — You Wrap. We Design.
                </p>
                <p className="text-sm text-[#586070] dark:text-[#A4ACBE]">
                  Professional Creative &amp; Digital Solutions for Businesses Worldwide.
                </p>
              </div>
            </section>
          </article>
        </div>
      </div>
    </div>
  );
}
