import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Bot,
  Car,
  ChevronDown,
  Code2,
  Globe,
  HelpCircle,
  Layers,
  Mail,
  Menu,
  Moon,
  Palette,
  Phone,
  ShoppingBag,
  Sparkles,
  Sun,
  TrendingUp,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Link, useRouter } from '../hooks/useRouter';
import { useTheme } from '../context/ThemeContext';
import {
  AGENCY_CONTACT,
  BRAND_ASSETS,
  REACHWICK_SERVICES,
  REACHWICK_SOLUTIONS,
} from '../data/agencyData';

const SERVICE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'agentic-ai-automation': Bot,
  'software-mobile-apps': Code2,
  'small-business-websites': Globe,
  'business-growth-marketing': TrendingUp,
  'ecommerce-connected-commerce': ShoppingBag,
  'branding-creative-design': Palette,
  'vehicle-wrap-fleet-design': Car,
};

export function Navbar() {
  const { pathname } = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [openMenu, setOpenMenu] = useState<'services' | 'solutions' | 'company' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<'services' | 'solutions' | 'company' | null>(
    'services'
  );
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const isDarkSurface = scrolled || theme === 'dark';

  const techServices = REACHWICK_SERVICES.filter((s) => s.group === 'Technology');
  const creativeServices = REACHWICK_SERVICES.filter((s) => s.group === 'Creative');
  const growthServices = REACHWICK_SERVICES.filter((s) => s.group === 'Growth');

  return (
    <>
      {/* Subtle Top Announcement Bar */}
      <div className="w-full bg-[#101114] text-white border-b border-white/10">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
          <Link
            to="/services/vehicle-wrap-fleet-design"
            className="inline-flex items-center gap-2 group"
          >
            <span className="text-white/85 group-hover:text-white transition-colors">
              Commercial Vehicle Wrap &amp; Fleet Design — initial concept proofs in 48 hours.
            </span>
            <span className="text-[#FF1935] font-semibold inline-flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform whitespace-nowrap">
              Get a Wrap Quote
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-5 text-white/65">
            <a
              href={`tel:${AGENCY_CONTACT.phoneHref}`}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-white/85 hover:text-[#FF1935] transition-colors"
            >
              <Phone className="w-3 h-3 text-[#FF1935]" />
              {AGENCY_CONTACT.phoneDisplay}
            </a>
          </div>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header
        id="site-navbar"
        ref={navRef}
        className={`sticky top-0 z-50 w-full transition-[padding] duration-200 ${
          scrolled ? 'pt-3 px-3 sm:px-6 lg:px-10' : 'pt-0 px-0'
        }`}
      >
        <div
          className={`w-full transition-[background-color,border-color,border-radius,height] duration-200 ${
            scrolled
              ? 'max-w-[1360px] mx-auto rounded-full bg-[#101114] text-white border border-white/15 shadow-[0_14px_36px_rgba(0,0,0,0.36)] px-5 sm:px-8 h-16'
              : 'bg-white dark:bg-[#0B0D12] text-[#101114] dark:text-white border-b border-[#E4E5E7] dark:border-white/10 px-4 sm:px-8 lg:px-12 h-[74px]'
          } flex items-center justify-between gap-8`}
        >
          {/* Zone 1: Brand Mark */}
          <Link
            to="/"
            aria-label="ReachWick Home"
            className="flex items-center shrink-0 group py-1"
          >
            <img
              src={BRAND_ASSETS.logoTransparent}
              alt="ReachWick"
              width={92}
              height={38}
              className="h-8 sm:h-9 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.03]"
            />
          </Link>

          {/* Zone 2: Clean 5-Link Primary Navigation */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Primary">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'services' ? null : 'services'))}
              className={`inline-flex items-center gap-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                pathname.startsWith('/services') || openMenu === 'services'
                  ? 'text-[#FF1935]'
                  : isDarkSurface
                    ? 'text-white/90 hover:text-[#FF1935]'
                    : 'text-[#101114] hover:text-[#FF1935]'
              }`}
              aria-expanded={openMenu === 'services'}
            >
              Services
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  openMenu === 'services' ? 'rotate-180' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'solutions' ? null : 'solutions'))}
              className={`inline-flex items-center gap-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                pathname.startsWith('/solutions') || openMenu === 'solutions'
                  ? 'text-[#FF1935]'
                  : isDarkSurface
                    ? 'text-white/90 hover:text-[#FF1935]'
                    : 'text-[#101114] hover:text-[#FF1935]'
              }`}
              aria-expanded={openMenu === 'solutions'}
            >
              Solutions
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  openMenu === 'solutions' ? 'rotate-180' : ''
                }`}
              />
            </button>

            <Link
              to="/work"
              className={`text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                pathname.startsWith('/work')
                  ? 'text-[#FF1935]'
                  : isDarkSurface
                    ? 'text-white/90 hover:text-[#FF1935]'
                    : 'text-[#101114] hover:text-[#FF1935]'
              }`}
            >
              Case Studies
            </Link>

            <Link
              to="/industries"
              className={`text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                pathname === '/industries'
                  ? 'text-[#FF1935]'
                  : isDarkSurface
                    ? 'text-white/90 hover:text-[#FF1935]'
                    : 'text-[#101114] hover:text-[#FF1935]'
              }`}
            >
              Industries
            </Link>

            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'company' ? null : 'company'))}
              className={`inline-flex items-center gap-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                ['/about', '/growth-plans', '/insights', '/faq', '/contact'].some((p) =>
                  pathname.startsWith(p)
                ) || openMenu === 'company'
                  ? 'text-[#FF1935]'
                  : isDarkSurface
                    ? 'text-white/90 hover:text-[#FF1935]'
                    : 'text-[#101114] hover:text-[#FF1935]'
              }`}
              aria-expanded={openMenu === 'company'}
            >
              Company
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  openMenu === 'company' ? 'rotate-180' : ''
                }`}
              />
            </button>
          </nav>

          {/* Zone 3: Theme Toggle + Primary CTA */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className={`w-9 h-9 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                isDarkSurface
                  ? 'border-white/15 bg-white/5 text-white hover:border-[#FF1935]/45 hover:text-[#FF1935]'
                  : 'border-[#E4E5E7] bg-[#F6F6F4] text-[#101114] hover:border-[#101114]'
              }`}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <Link
              to="/book-a-call"
              className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                scrolled
                  ? 'bg-[#FF1935] text-white hover:bg-white hover:text-[#101114]'
                  : 'bg-[#101114] dark:bg-[#FF1935] text-white hover:bg-[#FF1935] dark:hover:bg-white dark:hover:text-[#101114]'
              }`}
            >
              Book a Call
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Mobile Controls */}
          <div className="lg:hidden flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark and light mode"
              className={`p-2 rounded-full border cursor-pointer ${
                isDarkSurface
                  ? 'border-white/15 text-white'
                  : 'border-[#E4E5E7] text-[#101114]'
              }`}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className={`p-2 rounded-xl cursor-pointer ${
                isDarkSurface ? 'text-white hover:bg-white/10' : 'text-[#101114] hover:bg-[#F6F6F4]'
              }`}
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Refined Boxed Desktop Mega Menus */}
        <AnimatePresence>
          {openMenu && (
            <motion.div
              key={openMenu}
              initial={{ opacity: 0, y: 8, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.99 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="hidden lg:block absolute left-1/2 -translate-x-1/2 top-full mt-3 w-[900px] max-w-[94vw] rounded-2xl bg-white dark:bg-[#0D1018] border border-[#E4E5E7] dark:border-white/15 shadow-[0_24px_64px_rgba(0,0,0,0.22)] overflow-hidden"
            >
              <div className="h-[2px] w-full bg-gradient-to-r from-[#FF1935] via-[#FF1935]/40 to-transparent" />

              {/* SERVICES MEGA MENU — Grouped into Technology, Creative & Growth */}
              {openMenu === 'services' && (
                <div className="p-6 grid grid-cols-12 gap-6">
                  {/* Technology Group */}
                  <div className="col-span-6 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-[#E4E5E7] dark:border-white/10">
                      <p className="text-xs font-semibold text-[#5C626B] dark:text-white/55">
                        Technology &amp; AI
                      </p>
                      <Link
                        to="/services"
                        className="text-xs font-semibold text-[#FF1935] hover:underline"
                      >
                        All 7 Services →
                      </Link>
                    </div>
                    <div className="space-y-1.5">
                      {techServices.map((svc) => {
                        const Icon = SERVICE_ICONS[svc.slug] || Layers;
                        const isFlagship = svc.slug === 'agentic-ai-automation';
                        return (
                          <Link
                            key={svc.slug}
                            to={`/services/${svc.slug}`}
                            className={`group p-3 rounded-xl border transition-colors flex items-start gap-3 ${
                              isFlagship
                                ? 'bg-[#F6F6F4] dark:bg-white/[0.04] border-[#E4E5E7] dark:border-white/10 hover:border-[#FF1935]/40'
                                : 'border-transparent hover:bg-[#F6F6F4] dark:hover:bg-white/[0.04]'
                            }`}
                          >
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                isFlagship
                                  ? 'bg-[#FF1935] text-white'
                                  : 'bg-[#F6F6F4] dark:bg-white/8 text-[#101114] dark:text-white group-hover:bg-[#FF1935] group-hover:text-white transition-colors'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#101114] dark:text-white group-hover:text-[#FF1935] transition-colors">
                                {svc.title}
                              </p>
                              <p className="text-xs text-[#5C626B] dark:text-white/60 line-clamp-1 mt-0.5">
                                {svc.tagline}
                              </p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>

                  {/* Creative & Growth Groups */}
                  <div className="col-span-6 space-y-5">
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-[#5C626B] dark:text-white/55 pb-2 border-b border-[#E4E5E7] dark:border-white/10">
                        Creative &amp; Specialist Design
                      </p>
                      <div className="space-y-1.5">
                        {creativeServices.map((svc) => {
                          const Icon = SERVICE_ICONS[svc.slug] || Layers;
                          const isWrapFeatured = svc.slug === 'vehicle-wrap-fleet-design';
                          return (
                            <Link
                              key={svc.slug}
                              to={`/services/${svc.slug}`}
                              className={`group p-3 rounded-xl border transition-colors flex items-start gap-3 ${
                                isWrapFeatured
                                  ? 'bg-[#F6F6F4] dark:bg-white/[0.05] border-[#FF1935]/40 hover:border-[#FF1935]'
                                  : 'border-transparent hover:bg-[#F6F6F4] dark:hover:bg-white/[0.04]'
                              }`}
                            >
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                  isWrapFeatured
                                    ? 'bg-[#FF1935] text-white'
                                    : 'bg-[#F6F6F4] dark:bg-white/8 text-[#101114] dark:text-white group-hover:bg-[#FF1935] group-hover:text-white'
                                }`}
                              >
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-[#101114] dark:text-white group-hover:text-[#FF1935] transition-colors">
                                  {svc.title}
                                  {isWrapFeatured && (
                                    <span className="ml-2 text-[10px] font-semibold text-[#FF1935]">
                                      Featured
                                    </span>
                                  )}
                                </p>
                                <p className="text-xs text-[#5C626B] dark:text-white/60 line-clamp-1 mt-0.5">
                                  {svc.tagline}
                                </p>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-[#5C626B] dark:text-white/55 pb-2 border-b border-[#E4E5E7] dark:border-white/10">
                        Growth &amp; Ongoing Support
                      </p>
                      <div className="space-y-1.5">
                        {growthServices.map((svc) => {
                          const Icon = SERVICE_ICONS[svc.slug] || TrendingUp;
                          return (
                            <Link
                              key={svc.slug}
                              to={`/services/${svc.slug}`}
                              className="group p-3 rounded-xl hover:bg-[#F6F6F4] dark:hover:bg-white/[0.04] transition-colors flex items-start gap-3"
                            >
                              <div className="w-8 h-8 rounded-lg bg-[#F6F6F4] dark:bg-white/8 text-[#101114] dark:text-white group-hover:bg-[#FF1935] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-[#101114] dark:text-white group-hover:text-[#FF1935] transition-colors">
                                  {svc.title}
                                </p>
                                <p className="text-xs text-[#5C626B] dark:text-white/60 line-clamp-1 mt-0.5">
                                  {svc.tagline}
                                </p>
                              </div>
                            </Link>
                          );
                        })}
                        <Link
                          to="/growth-plans"
                          className="group p-3 rounded-xl bg-[#101114] text-white hover:bg-[#1A1D24] transition-colors flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-sm font-bold">Growth Plans &amp; Retainers</p>
                            <p className="text-xs text-white/65 mt-0.5">
                              Flexible monthly care, marketing, and AI support
                            </p>
                          </div>
                          <ArrowUpRight className="w-4 h-4 text-[#FF1935] shrink-0" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SOLUTIONS MEGA MENU */}
              {openMenu === 'solutions' && (
                <div className="p-6 grid grid-cols-12 gap-6">
                  <div className="col-span-8 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-[#E4E5E7] dark:border-white/10">
                      <p className="text-xs font-semibold text-[#5C626B] dark:text-white/55">
                        Practical Business Solutions
                      </p>
                      <Link
                        to="/solutions"
                        className="text-xs font-semibold text-[#FF1935] hover:underline"
                      >
                        All Solutions →
                      </Link>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {REACHWICK_SOLUTIONS.map((sol) => (
                        <Link
                          key={sol.slug}
                          to={`/solutions/${sol.slug}`}
                          className="group p-3 rounded-xl hover:bg-[#F6F6F4] dark:hover:bg-white/[0.04] transition-colors flex items-start gap-3"
                        >
                          <div className="w-8 h-8 rounded-lg bg-[#F6F6F4] dark:bg-white/8 text-[#FF1935] flex items-center justify-center shrink-0">
                            <Workflow className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#101114] dark:text-white group-hover:text-[#FF1935] transition-colors">
                              {sol.title}
                            </p>
                            <p className="text-xs text-[#5C626B] dark:text-white/60 line-clamp-2 mt-0.5">
                              {sol.summary}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="col-span-4 rounded-xl bg-[#101114] text-white p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[#FF1935]">Built with Control</p>
                      <h4 className="text-base font-bold leading-snug">
                        Not sure which workflows are worth automating first?
                      </h4>
                      <p className="text-xs text-white/70 leading-relaxed">
                        We map your enquiry, CRM, and admin handoffs first and recommend practical
                        steps with clear human oversight.
                      </p>
                    </div>
                    <Link
                      to="/contact?service=Agentic+AI+%26+Business+Automation"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-semibold hover:bg-white hover:text-[#101114] transition-colors"
                    >
                      Book an AI Consultation
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              )}

              {/* COMPANY MEGA MENU (Admin Portal Completely Removed) */}
              {openMenu === 'company' && (
                <div className="p-6 grid grid-cols-12 gap-6">
                  <div className="col-span-7 space-y-3">
                    <p className="text-xs font-semibold text-[#5C626B] dark:text-white/55 pb-2 border-b border-[#E4E5E7] dark:border-white/10">
                      ReachWick
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        {
                          to: '/about',
                          title: 'About Us',
                          desc: 'Our positioning and approach',
                          icon: Users,
                        },
                        {
                          to: '/growth-plans',
                          title: 'Growth Plans',
                          desc: 'Ongoing care & monthly partnerships',
                          icon: Sparkles,
                        },
                        {
                          to: '/insights',
                          title: 'Insights',
                          desc: 'Practical guides on AI, web & design',
                          icon: BookOpen,
                        },
                        {
                          to: '/faq',
                          title: 'FAQs',
                          desc: 'Process, ownership & governance',
                          icon: HelpCircle,
                        },
                        {
                          to: '/contact',
                          title: 'Contact',
                          desc: 'Discuss your project or request a quote',
                          icon: Mail,
                        },
                      ].map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.to}
                            to={item.to}
                            className="group p-3 rounded-xl hover:bg-[#F6F6F4] dark:hover:bg-white/[0.04] transition-colors flex items-start gap-3"
                          >
                            <div className="w-8 h-8 rounded-lg bg-[#F6F6F4] dark:bg-white/8 text-[#101114] dark:text-white group-hover:bg-[#FF1935] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                              <Icon className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-[#101114] dark:text-white group-hover:text-[#FF1935] transition-colors">
                                {item.title}
                              </p>
                              <p className="text-xs text-[#5C626B] dark:text-white/60 mt-0.5">
                                {item.desc}
                              </p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>

                  <div className="col-span-5 rounded-xl bg-[#101114] text-white p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[#FF1935]">
                        {AGENCY_CONTACT.tagline}
                      </p>
                      <h4 className="text-base font-bold leading-snug">
                        An independent technology and creative growth partner for modern businesses.
                      </h4>
                      <p className="text-xs text-white/65">{AGENCY_CONTACT.locationsShort}</p>
                    </div>
                    <a
                      href={`tel:${AGENCY_CONTACT.phoneHref}`}
                      className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-white/90 hover:text-[#FF1935]"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#FF1935]" />
                      {AGENCY_CONTACT.phoneDisplay}
                    </a>
                  </div>
                </div>
              )}

              {/* Clean Dropdown Bottom Bar */}
              <div className="px-6 py-3 bg-[#F6F6F4] dark:bg-white/[0.03] border-t border-[#E4E5E7] dark:border-white/10 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-4 text-[#5C626B] dark:text-white/60">
                  <a
                    href={`mailto:${AGENCY_CONTACT.email}`}
                    className="inline-flex items-center gap-1.5 font-mono font-medium hover:text-[#FF1935] transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#FF1935]" />
                    {AGENCY_CONTACT.email}
                  </a>
                  <span className="opacity-30">·</span>
                  <a
                    href={`tel:${AGENCY_CONTACT.phoneHref}`}
                    className="inline-flex items-center gap-1.5 font-mono font-medium hover:text-[#FF1935] transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#FF1935]" />
                    {AGENCY_CONTACT.phoneDisplay}
                  </a>
                </div>
                <Link
                  to="/book-a-call"
                  className="inline-flex items-center gap-1 font-semibold text-[#FF1935] hover:underline"
                >
                  Book a Discovery Call
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Drawer (Admin Portal Removed) */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="lg:hidden mt-2 mx-2 rounded-2xl bg-white dark:bg-[#0D1018] border border-[#E4E5E7] dark:border-white/15 shadow-2xl overflow-hidden max-h-[82vh] overflow-y-auto"
            >
              <div className="h-[2px] w-full bg-[#FF1935]" />
              <div className="px-5 py-5 space-y-3">
                {/* Services Collapsible */}
                <div className="rounded-xl border border-[#E4E5E7] dark:border-white/10 overflow-hidden">
                  <button
                    type="button"
                    onClick={() =>
                      setMobileSection((s) => (s === 'services' ? null : 'services'))
                    }
                    className="w-full px-4 py-3 flex items-center justify-between text-sm font-bold text-[#101114] dark:text-white bg-[#F6F6F4] dark:bg-white/[0.04] cursor-pointer"
                  >
                    <span>Services</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#FF1935] transition-transform duration-200 ${
                        mobileSection === 'services' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {mobileSection === 'services' && (
                    <div className="p-2 space-y-1 bg-white dark:bg-[#0D1018]">
                      {REACHWICK_SERVICES.map((svc) => (
                        <Link
                          key={svc.slug}
                          to={`/services/${svc.slug}`}
                          className="block px-3 py-2 rounded-lg text-xs font-semibold text-[#101114] dark:text-white/85 hover:bg-[#F6F6F4] dark:hover:bg-white/5"
                        >
                          {svc.title}
                        </Link>
                      ))}
                      <Link
                        to="/services"
                        className="block px-3 py-2 rounded-lg text-xs font-semibold text-[#FF1935]"
                      >
                        View All Services →
                      </Link>
                    </div>
                  )}
                </div>

                {/* Solutions Collapsible */}
                <div className="rounded-xl border border-[#E4E5E7] dark:border-white/10 overflow-hidden">
                  <button
                    type="button"
                    onClick={() =>
                      setMobileSection((s) => (s === 'solutions' ? null : 'solutions'))
                    }
                    className="w-full px-4 py-3 flex items-center justify-between text-sm font-bold text-[#101114] dark:text-white bg-[#F6F6F4] dark:bg-white/[0.04] cursor-pointer"
                  >
                    <span>Solutions</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#FF1935] transition-transform duration-200 ${
                        mobileSection === 'solutions' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {mobileSection === 'solutions' && (
                    <div className="p-2 space-y-1 bg-white dark:bg-[#0D1018]">
                      {REACHWICK_SOLUTIONS.map((sol) => (
                        <Link
                          key={sol.slug}
                          to={`/solutions/${sol.slug}`}
                          className="block px-3 py-2 rounded-lg text-xs font-semibold text-[#101114] dark:text-white/85 hover:bg-[#F6F6F4] dark:hover:bg-white/5"
                        >
                          {sol.title}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  to="/work"
                  className="block px-3 py-2.5 rounded-xl text-sm font-bold text-[#101114] dark:text-white hover:bg-[#F6F6F4] dark:hover:bg-white/5"
                >
                  Case Studies
                </Link>

                <Link
                  to="/industries"
                  className="block px-3 py-2.5 rounded-xl text-sm font-bold text-[#101114] dark:text-white hover:bg-[#F6F6F4] dark:hover:bg-white/5"
                >
                  Industries
                </Link>

                {/* Company Collapsible (NO Admin link) */}
                <div className="rounded-xl border border-[#E4E5E7] dark:border-white/10 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setMobileSection((s) => (s === 'company' ? null : 'company'))}
                    className="w-full px-4 py-3 flex items-center justify-between text-sm font-bold text-[#101114] dark:text-white bg-[#F6F6F4] dark:bg-white/[0.04] cursor-pointer"
                  >
                    <span>Company</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#FF1935] transition-transform duration-200 ${
                        mobileSection === 'company' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {mobileSection === 'company' && (
                    <div className="p-2 grid grid-cols-2 gap-1 bg-white dark:bg-[#0D1018]">
                      {[
                        { to: '/about', label: 'About Us' },
                        { to: '/growth-plans', label: 'Growth Plans' },
                        { to: '/insights', label: 'Insights' },
                        { to: '/faq', label: 'FAQs' },
                        { to: '/contact', label: 'Contact' },
                      ].map((item) => (
                        <Link
                          key={item.to}
                          to={item.to}
                          className="px-3 py-2 rounded-lg text-xs font-semibold text-[#101114] dark:text-white/85 hover:bg-[#F6F6F4] dark:hover:bg-white/5"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  to="/book-a-call"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#FF1935] text-white text-sm font-semibold"
                >
                  Book a Call · {AGENCY_CONTACT.phoneDisplay}
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
