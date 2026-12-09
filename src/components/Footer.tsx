import React from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Link } from '../hooks/useRouter';
import { usePublicContent } from '../context/PublicContentContext';
import { AGENCY_CONTACT, BRAND_ASSETS } from '../data/agencyData';
import { NAV_COMPANY, NAV_SERVICES, NAV_SOLUTIONS } from '../data/navigationData';

function isSafeExternalUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function Footer() {
  const { siteSettings } = usePublicContent();

  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101114] rounded-sm';

  const socialLinks: Array<{ id: string; label: string; href: string; icon: React.ReactNode }> = [
    {
      id: 'facebook',
      label: 'Facebook',
      href: siteSettings.socialFacebook,
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2V7.5c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.3v3.2h2.8V21h3.4z" />
        </svg>
      ),
    },
    {
      id: 'instagram',
      label: 'Instagram',
      href: siteSettings.socialInstagram,
      icon: (
        <svg
          viewBox="0 0 24 24"
          className="w-4 h-4 fill-none stroke-current"
          strokeWidth="2"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
        </svg>
      ),
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: siteSettings.socialLinkedin,
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M6.9 8.5H3.6V19h3.3V8.5zM5.2 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM20.4 12.8c0-3.1-1.7-4.6-4-4.6-1.8 0-2.7 1-3.1 1.7V8.5H10V19h3.3v-5.6c0-1.5.3-2.9 2.1-2.9 1.8 0 1.8 1.7 1.8 3V19h3.2v-6.2z" />
        </svg>
      ),
    },
    {
      id: 'youtube',
      label: 'YouTube',
      href: siteSettings.socialYoutube,
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15.1V8.9l5.2 3.1-5.2 3.1z" />
        </svg>
      ),
    },
    {
      id: 'tiktok',
      label: 'TikTok',
      href: siteSettings.socialTiktok,
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M16.6 5.8A4.8 4.8 0 0 1 15 2.5h-2.9v12.4a2.3 2.3 0 1 1-1.6-2.2V9.8a5.2 5.2 0 1 0 4.5 5.1V8.4a7.5 7.5 0 0 0 4.4 1.4V7a4.7 4.7 0 0 1-2.8-1.2z" />
        </svg>
      ),
    },
    {
      id: 'x',
      label: 'X',
      href: siteSettings.socialX,
      icon: (
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
          <path d="M18.2 3h3l-6.6 7.6L22.4 21h-6.1l-4.8-6.3L6 21H3l7.1-8.1L2.6 3h6.3l4.3 5.7L18.2 3zm-1.1 16.2h1.7L7.9 4.7H6.1l11 14.5z" />
        </svg>
      ),
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      href: siteSettings.socialWhatsapp,
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.6 14.2c-.2.7-1.4 1.3-1.9 1.4-.5.1-1.1.1-1.8-.1-.4-.1-1-.3-1.7-.6-3-1.3-5-4.3-5.1-4.5-.1-.2-1.2-1.6-1.2-3.1 0-1.5.8-2.2 1-2.5.3-.3.6-.4.8-.4h.6c.2 0 .4-.1.7.5.2.6.8 2.1.9 2.2.1.2.1.3 0 .5-.1.2-.2.3-.3.5-.1.2-.3.4-.4.5-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.2 1.4 2.5 1.5.3.1.5.1.7-.1.2-.2.8-.9 1-1.2.2-.3.4-.3.7-.2.3.1 1.8.9 2.1 1 .3.2.5.2.6.4.1.2.1.9-.1 1.6z" />
        </svg>
      ),
    },
  ].filter((item) => isSafeExternalUrl(item.href));

  return (
    <footer
      id="site-footer"
      className="relative bg-[#101114] text-white border-t border-white/10 overflow-hidden"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-14 border-b border-white/10">
          {/* Brand Column */}
          <div className="md:col-span-4 space-y-5">
            <Link to="/" aria-label="ReachWick Home" className={`inline-block ${focusRing}`}>
              <img
                src={BRAND_ASSETS.logoTransparent}
                alt="ReachWick"
                width={118}
                height={49}
                className="h-10 w-auto object-contain"
              />
            </Link>
            <p className="text-xs font-semibold text-[#FF1935]">{AGENCY_CONTACT.tagline}</p>
            <p className="text-sm text-white/70 leading-relaxed max-w-sm">
              An independent creative and technology partner bringing together intelligent digital
              solutions, specialist design and business growth services.
            </p>
            <div className="space-y-2.5 text-sm text-white/80 pt-1">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{AGENCY_CONTACT.locationsFull}</span>
              </p>
              <a
                href={`tel:${AGENCY_CONTACT.phoneHref}`}
                className={`inline-flex items-center gap-2.5 hover:text-[#FF1935] transition-colors font-mono text-xs ${focusRing}`}
              >
                <Phone className="w-4 h-4 text-[#FF1935] shrink-0" aria-hidden="true" />
                {AGENCY_CONTACT.phoneDisplay}
              </a>
              <br />
              <a
                href={`mailto:${AGENCY_CONTACT.email}`}
                className={`inline-flex items-center gap-2.5 hover:text-[#FF1935] transition-colors text-xs ${focusRing}`}
              >
                <Mail className="w-4 h-4 text-[#FF1935] shrink-0" aria-hidden="true" />
                {AGENCY_CONTACT.email}
              </a>
            </div>

            {socialLinks.length > 0 && (
              <div className="pt-2 flex flex-wrap items-center gap-2">
                {socialLinks.map((social) => (
                  <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`ReachWick on ${social.label}`}
                    title={social.label}
                    className={`w-9 h-9 rounded-full bg-white/[0.06] border border-white/10 text-white/75 hover:bg-[#FF1935] hover:border-[#FF1935] hover:text-white flex items-center justify-center transition-colors ${focusRing}`}
                  >
                    {social.icon}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Services Column — mirrors Part 1 */}
          <div className="md:col-span-3 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-white/55">
              Services
            </h2>
            <ul className="space-y-2.5 text-sm">
              {NAV_SERVICES.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={`text-white/75 hover:text-[#FF1935] transition-colors ${focusRing}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Solutions Column — mirrors Part 1 */}
          <div className="md:col-span-3 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-white/55">
              Solutions
            </h2>
            <ul className="space-y-2.5 text-sm">
              {NAV_SOLUTIONS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={`text-white/75 hover:text-[#FF1935] transition-colors ${focusRing}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Column — mirrors Part 1 */}
          <div className="md:col-span-2 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-white/55">
              Company
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  to="/work"
                  className={`text-white/75 hover:text-[#FF1935] transition-colors ${focusRing}`}
                >
                  Case Studies
                </Link>
              </li>
              <li>
                <Link
                  to="/industries"
                  className={`text-white/75 hover:text-[#FF1935] transition-colors ${focusRing}`}
                >
                  Industries
                </Link>
              </li>
              {NAV_COMPANY.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={`text-white/75 hover:text-[#FF1935] transition-colors ${focusRing}`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Quiet Footer Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/55">
          <p>
            © {new Date().getFullYear()} ReachWick · {AGENCY_CONTACT.locationsShort}
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/privacy" className={`hover:text-white transition-colors ${focusRing}`}>
              Privacy Policy
            </Link>
            <Link to="/faq" className={`hover:text-white transition-colors ${focusRing}`}>
              FAQs
            </Link>
            <Link to="/contact" className={`hover:text-white transition-colors ${focusRing}`}>
              Contact Desk
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
