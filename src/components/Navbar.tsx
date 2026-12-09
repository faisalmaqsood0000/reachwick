import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  Car,
  ChevronDown,
  Compass,
  Cpu,
  FolderKanban,
  Globe,
  HelpCircle,
  Layers,
  Mail,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  Palette,
  PhoneCall,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { Link, useRouter } from '../hooks/useRouter';
import { useTheme } from '../context/ThemeContext';
import { AGENCY_CONTACT, BRAND_ASSETS } from '../data/agencyData';
import {
  NAV_COMPANY,
  NAV_SERVICES_DIRECT,
  NAV_SERVICES_WHITE_LABEL,
  NAV_SOLUTIONS_AUTOMATION,
  NAV_SOLUTIONS_PRODUCT,
  type NavIconKey,
  type NavItem,
} from '../data/navigationData';
import { SmoothAccordionPanel } from './SmoothAccordionPanel';

type DropdownKey = 'services' | 'solutions' | 'company';

const MENU_ICONS: Record<NavIconKey, React.ComponentType<{ className?: string }>> = {
  globe: Globe,
  layers: Layers,
  car: Car,
  'shield-check': ShieldCheck,
  palette: Palette,
  megaphone: Megaphone,
  'shopping-bag': ShoppingBag,
  sparkles: Sparkles,
  'phone-call': PhoneCall,
  workflow: Workflow,
  'message-square': MessageSquare,
  cpu: Cpu,
  users: Users,
  briefcase: Briefcase,
  'book-open': BookOpen,
  'help-circle': HelpCircle,
  mail: Mail,
};

export function Navbar() {
  const { pathname } = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [openMenu, setOpenMenu] = useState<DropdownKey | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<DropdownKey | null>('services');
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const triggerRefs = useRef<Record<DropdownKey, HTMLButtonElement | null>>({
    services: null,
    solutions: null,
    company: null,
  });

  const cancelScheduledClose = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleClose = () => {
    cancelScheduledClose();
    closeTimerRef.current = window.setTimeout(() => {
      setOpenMenu(null);
      closeTimerRef.current = null;
    }, 170);
  };

  const handleOpenHover = (key: DropdownKey) => {
    cancelScheduledClose();
    setOpenMenu(key);
  };

  const handleToggleClick = (key: DropdownKey) => {
    cancelScheduledClose();
    setOpenMenu((current) => (current === key ? null : key));
  };

  useEffect(() => {
    cancelScheduledClose();
    setOpenMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    return () => cancelScheduledClose();
  }, []);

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
        cancelScheduledClose();
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cancelScheduledClose();
        if (openMenu) {
          const trigger = triggerRefs.current[openMenu];
          setOpenMenu(null);
          trigger?.focus();
        }
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu]);

  const isDarkSurface = scrolled || theme === 'dark';

  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0D1018]';

  const darkFocusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1935] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101114]';

  const activeRing = scrolled ? darkFocusRing : focusRing;

  const isCompanyActive = [
    '/about',
    '/pricing',
    '/growth-plans',
    '/insights',
    '/faq',
    '/contact',
  ].some((p) => pathname.startsWith(p));

  const renderDesktopItem = (item: NavItem) => {
    const Icon = MENU_ICONS[item.icon];
    const isActiveRoute = pathname === item.to;
    return (
      <li key={item.to}>
        <Link
          to={item.to}
          onClick={() => setOpenMenu(null)}
          className={`group flex items-start gap-3 p-3 rounded-xl border transition-colors duration-150 motion-reduce:transition-none ${focusRing} ${
            isActiveRoute
              ? 'bg-[#FFF5F6] dark:bg-[#FF1935]/10 border-[#FF1935]/30'
              : 'border-transparent hover:border-[#EAECEF] dark:hover:border-white/10 hover:bg-[#F6F6F4] dark:hover:bg-white/[0.04]'
          }`}
        >
          <span
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-150 motion-reduce:transition-none ${
              isActiveRoute
                ? 'bg-[#FF1935] text-white'
                : 'bg-[#F4F5F7] dark:bg-white/[0.06] text-[#101114] dark:text-white group-hover:bg-[#FF1935] group-hover:text-white'
            }`}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span
              className={`block text-[15px] font-semibold leading-snug transition-colors duration-150 motion-reduce:transition-none ${
                isActiveRoute
                  ? 'text-[#FF1935]'
                  : 'text-[#101114] dark:text-white group-hover:text-[#FF1935]'
              }`}
            >
              {item.label}
            </span>
            <span className="block text-[12.5px] text-[#5C626B] dark:text-white/60 leading-snug mt-0.5">
              {item.note}
            </span>
          </span>
        </Link>
      </li>
    );
  };

  return (
    <header
      id="site-navbar"
      ref={navRef}
      className={`sticky top-0 z-50 w-full transition-[padding] duration-200 motion-reduce:transition-none ${
        scrolled ? 'pt-3 px-3 sm:px-6 lg:px-10' : 'pt-0 px-0'
      }`}
    >
      <div
        className={`relative w-full transition-[background-color,border-color,border-radius,height] duration-200 motion-reduce:transition-none ${
          scrolled
            ? 'max-w-[1360px] mx-auto rounded-full bg-[#101114] text-white border border-white/15 shadow-[0_14px_36px_rgba(0,0,0,0.36)] px-5 sm:px-8 h-16'
            : 'bg-white dark:bg-[#0B0D12] text-[#101114] dark:text-white border-b border-[#E4E5E7] dark:border-white/10 px-4 sm:px-8 lg:px-12 h-[74px]'
        } flex items-center justify-between gap-6`}
      >
        {/* Brand Mark */}
        <Link
          to="/"
          aria-label="ReachWick Home"
          className={`flex items-center shrink-0 rounded-md py-1 ${activeRing}`}
        >
          <img
            src={BRAND_ASSETS.logoTransparent}
            alt="ReachWick"
            width={92}
            height={38}
            className="h-8 sm:h-9 w-auto object-contain"
          />
        </Link>

        {/* Primary Navigation */}
        <nav className="hidden lg:flex items-center gap-6" aria-label="Primary">
          {/* Services Trigger */}
          <div
            onMouseEnter={() => handleOpenHover('services')}
            onMouseLeave={scheduleClose}
            className="flex items-center"
          >
            <button
              ref={(el) => {
                triggerRefs.current.services = el;
              }}
              type="button"
              onClick={() => handleToggleClick('services')}
              className={`inline-flex items-center gap-1.5 text-sm font-semibold rounded-md px-2 py-1.5 transition-colors motion-reduce:transition-none whitespace-nowrap shrink-0 cursor-pointer ${activeRing} ${
                pathname.startsWith('/services') || openMenu === 'services'
                  ? 'text-[#FF1935]'
                  : isDarkSurface
                    ? 'text-white/90 hover:text-[#FF1935]'
                    : 'text-[#101114] hover:text-[#FF1935]'
              }`}
              aria-expanded={openMenu === 'services'}
              aria-haspopup="true"
              aria-controls="nav-dropdown-services"
            >
              <Layers className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
              <span>Services</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 motion-reduce:transition-none ${
                  openMenu === 'services' ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Solutions Trigger */}
          <div
            onMouseEnter={() => handleOpenHover('solutions')}
            onMouseLeave={scheduleClose}
            className="flex items-center"
          >
            <button
              ref={(el) => {
                triggerRefs.current.solutions = el;
              }}
              type="button"
              onClick={() => handleToggleClick('solutions')}
              className={`inline-flex items-center gap-1.5 text-sm font-semibold rounded-md px-2 py-1.5 transition-colors motion-reduce:transition-none whitespace-nowrap shrink-0 cursor-pointer ${activeRing} ${
                pathname.startsWith('/solutions') || openMenu === 'solutions'
                  ? 'text-[#FF1935]'
                  : isDarkSurface
                    ? 'text-white/90 hover:text-[#FF1935]'
                    : 'text-[#101114] hover:text-[#FF1935]'
              }`}
              aria-expanded={openMenu === 'solutions'}
              aria-haspopup="true"
              aria-controls="nav-dropdown-solutions"
            >
              <Bot className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
              <span>Solutions</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 motion-reduce:transition-none ${
                  openMenu === 'solutions' ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Direct Links: Case Studies & Industries */}
          <Link
            to="/work"
            onMouseEnter={() => setOpenMenu(null)}
            className={`inline-flex items-center gap-1.5 text-sm font-semibold rounded-md px-2 py-1.5 transition-colors motion-reduce:transition-none whitespace-nowrap shrink-0 ${activeRing} ${
              pathname.startsWith('/work')
                ? 'text-[#FF1935]'
                : isDarkSurface
                  ? 'text-white/90 hover:text-[#FF1935]'
                  : 'text-[#101114] hover:text-[#FF1935]'
            }`}
          >
            <FolderKanban className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
            <span>Case Studies</span>
          </Link>

          <Link
            to="/industries"
            onMouseEnter={() => setOpenMenu(null)}
            className={`inline-flex items-center gap-1.5 text-sm font-semibold rounded-md px-2 py-1.5 transition-colors motion-reduce:transition-none whitespace-nowrap shrink-0 ${activeRing} ${
              pathname === '/industries'
                ? 'text-[#FF1935]'
                : isDarkSurface
                  ? 'text-white/90 hover:text-[#FF1935]'
                  : 'text-[#101114] hover:text-[#FF1935]'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
            <span>Industries</span>
          </Link>

          {/* Company Trigger + Anchored Compact Single-Column Dropdown */}
          <div
            onMouseEnter={() => handleOpenHover('company')}
            onMouseLeave={scheduleClose}
            className="relative flex items-center"
          >
            <button
              ref={(el) => {
                triggerRefs.current.company = el;
              }}
              type="button"
              onClick={() => handleToggleClick('company')}
              className={`inline-flex items-center gap-1.5 text-sm font-semibold rounded-md px-2 py-1.5 transition-colors motion-reduce:transition-none whitespace-nowrap shrink-0 cursor-pointer ${activeRing} ${
                isCompanyActive || openMenu === 'company'
                  ? 'text-[#FF1935]'
                  : isDarkSurface
                    ? 'text-white/90 hover:text-[#FF1935]'
                    : 'text-[#101114] hover:text-[#FF1935]'
              }`}
              aria-expanded={openMenu === 'company'}
              aria-haspopup="true"
              aria-controls="nav-dropdown-company"
            >
              <Compass className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
              <span>Company</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 motion-reduce:transition-none ${
                  openMenu === 'company' ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {/* Compact Single-Column Company Dropdown (320px, anchored beneath Company) */}
            <div
              id="nav-dropdown-company"
              onMouseEnter={cancelScheduledClose}
              onMouseLeave={scheduleClose}
              aria-hidden={openMenu !== 'company'}
              className={`hidden lg:block absolute left-1/2 -translate-x-1/2 top-full pt-3 z-50 transition-all duration-200 ease-out motion-reduce:transition-none ${
                openMenu === 'company'
                  ? 'opacity-100 translate-y-0 pointer-events-auto visible'
                  : 'opacity-0 -translate-y-1.5 pointer-events-none invisible'
              }`}
            >
              <div className="w-[320px] max-w-[calc(100vw-32px)] rounded-2xl bg-white dark:bg-[#0D1018] border border-[#E4E5E7] dark:border-white/15 shadow-[0_24px_56px_rgba(0,0,0,0.2)] overflow-hidden">
                <div className="h-[2px] w-full bg-[#FF1935]" />
                <div className="p-3">
                  <ul className="space-y-0.5">{NAV_COMPANY.map(renderDesktopItem)}</ul>
                </div>
              </div>
            </div>
          </div>
        </nav>

        {/* Right Controls: Theme Toggle + Book a Call */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className={`w-9 h-9 rounded-full flex items-center justify-center border transition-colors motion-reduce:transition-none cursor-pointer ${activeRing} ${
              isDarkSurface
                ? 'border-white/15 bg-white/5 text-white hover:border-[#FF1935]/55 hover:text-[#FF1935]'
                : 'border-[#E4E5E7] bg-[#F6F6F4] text-[#101114] hover:border-[#101114]'
            }`}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <Link
            to="/book-a-call"
            className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-semibold transition-colors motion-reduce:transition-none whitespace-nowrap shrink-0 ${activeRing} ${
              scrolled
                ? 'bg-[#FF1935] text-white hover:bg-white hover:text-[#101114]'
                : 'bg-[#101114] dark:bg-[#FF1935] text-white hover:bg-[#FF1935] dark:hover:bg-white dark:hover:text-[#101114]'
            }`}
          >
            <span>Book a Call</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Mobile Controls */}
        <div className="lg:hidden flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className={`p-2 rounded-full border cursor-pointer ${activeRing} ${
              isDarkSurface
                ? 'border-white/15 text-white'
                : 'border-[#E4E5E7] text-[#101114]'
            }`}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className={`p-2 rounded-xl cursor-pointer ${activeRing} ${
              isDarkSurface ? 'text-white hover:bg-white/10' : 'text-[#101114] hover:bg-[#F6F6F4]'
            }`}
          >
            {mobileOpen ? (
              <X className="w-6 h-6" aria-hidden="true" />
            ) : (
              <Menu className="w-6 h-6" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* SERVICES MEGA MENU (920px, 2 Categorised Groups + White-Label Partnership Panel) */}
      <div
        id="nav-dropdown-services"
        onMouseEnter={cancelScheduledClose}
        onMouseLeave={scheduleClose}
        aria-hidden={openMenu !== 'services'}
        className={`hidden lg:block absolute left-1/2 -translate-x-1/2 top-full pt-2.5 z-50 transition-all duration-200 ease-out motion-reduce:transition-none ${
          openMenu === 'services'
            ? 'opacity-100 translate-y-0 pointer-events-auto visible'
            : 'opacity-0 -translate-y-1.5 pointer-events-none invisible'
        }`}
      >
        <div className="w-[min(920px,calc(100vw-32px))] rounded-2xl bg-white dark:bg-[#0D1018] border border-[#E4E5E7] dark:border-white/15 shadow-[0_24px_64px_rgba(0,0,0,0.22)] overflow-hidden">
          <div className="h-[2px] w-full bg-[#FF1935]" />

          <div className="p-6 space-y-5">
            {/* Top Utility Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#EAECEF] dark:border-white/10">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C626B] dark:text-white/55">
                Explore Our Services
              </p>
              <Link
                to="/services"
                onClick={() => setOpenMenu(null)}
                className={`inline-flex items-center gap-1 text-xs font-semibold text-[#FF1935] hover:underline rounded-sm ${focusRing}`}
              >
                <span>View all services</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            {/* Two Categorised Groups */}
            <div className="grid grid-cols-12 gap-6 items-start">
              {/* Left Column: Design & Digital Services (5 items) */}
              <div className="col-span-7 space-y-2.5">
                <p className="px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#7A8190] dark:text-white/45">
                  Design &amp; Digital Services
                </p>
                <ul className="space-y-0.5">{NAV_SERVICES_DIRECT.map(renderDesktopItem)}</ul>
              </div>

              {/* Right Column: White-Label Services (2 items) + Partnership CTA Panel */}
              <div className="col-span-5 pl-6 border-l border-[#EAECEF] dark:border-white/10 flex flex-col justify-between gap-4 h-full">
                <div className="space-y-2.5">
                  <p className="px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#7A8190] dark:text-white/45">
                    White-Label Services
                  </p>
                  <ul className="space-y-0.5">
                    {NAV_SERVICES_WHITE_LABEL.map(renderDesktopItem)}
                  </ul>
                </div>

                {/* Compact Partnership CTA Panel */}
                <div className="rounded-xl bg-[#F6F6F4] dark:bg-white/[0.04] border border-[#E4E5E7] dark:border-white/10 p-4 space-y-2.5">
                  <p className="text-sm font-extrabold text-[#101114] dark:text-white leading-snug">
                    Your brand. Our expertise.
                  </p>
                  <p className="text-xs text-[#5C626B] dark:text-white/65 leading-relaxed">
                    Specialist creative and technical support behind the scenes.
                  </p>
                  <Link
                    to="/contact?service=White-Label+Wrap+Design+Partnership"
                    onClick={() => setOpenMenu(null)}
                    className={`inline-flex items-center gap-1 text-xs font-bold text-[#FF1935] hover:underline pt-0.5 rounded-sm ${focusRing}`}
                  >
                    <span>Discuss a partnership</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Compact Contact Footer */}
          <div className="px-6 py-3 bg-[#F6F6F4] dark:bg-white/[0.03] border-t border-[#EAECEF] dark:border-white/10 flex items-center justify-between gap-4 text-xs">
            <a
              href={`mailto:${AGENCY_CONTACT.email}`}
              className={`inline-flex items-center gap-1.5 font-mono font-medium text-[#5C626B] dark:text-white/70 hover:text-[#FF1935] transition-colors rounded-sm ${focusRing}`}
            >
              <Mail className="w-3.5 h-3.5 text-[#FF1935]" aria-hidden="true" />
              <span>{AGENCY_CONTACT.email}</span>
            </a>
            <Link
              to="/book-a-call"
              onClick={() => setOpenMenu(null)}
              className={`inline-flex items-center gap-1 font-semibold text-[#FF1935] hover:underline rounded-sm ${focusRing}`}
            >
              <span>Book a Discovery Call</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* SOLUTIONS MEGA MENU (800px, 2 Categorised Groups, Consistent Treatment — No Badges) */}
      <div
        id="nav-dropdown-solutions"
        onMouseEnter={cancelScheduledClose}
        onMouseLeave={scheduleClose}
        aria-hidden={openMenu !== 'solutions'}
        className={`hidden lg:block absolute left-1/2 -translate-x-1/2 top-full pt-2.5 z-50 transition-all duration-200 ease-out motion-reduce:transition-none ${
          openMenu === 'solutions'
            ? 'opacity-100 translate-y-0 pointer-events-auto visible'
            : 'opacity-0 -translate-y-1.5 pointer-events-none invisible'
        }`}
      >
        <div className="w-[min(800px,calc(100vw-32px))] rounded-2xl bg-white dark:bg-[#0D1018] border border-[#E4E5E7] dark:border-white/15 shadow-[0_24px_64px_rgba(0,0,0,0.22)] overflow-hidden">
          <div className="h-[2px] w-full bg-[#FF1935]" />

          <div className="p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAECEF] dark:border-white/10">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C626B] dark:text-white/55">
                Intelligent Business Solutions
              </p>
              <Link
                to="/solutions"
                onClick={() => setOpenMenu(null)}
                className={`inline-flex items-center gap-1 text-xs font-semibold text-[#FF1935] hover:underline rounded-sm ${focusRing}`}
              >
                <span>View all solutions</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-12 gap-6 items-start">
              {/* Left Group: Managed Product — Agentic Websites */}
              <div className="col-span-5 space-y-2.5">
                <p className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#7A8190] dark:text-white/45">
                  Managed Product
                </p>

                <div className="rounded-xl bg-[#F6F6F4] dark:bg-white/[0.04] border border-[#E4E5E7] dark:border-white/12 p-4 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-9 h-9 rounded-lg bg-[#101114] dark:bg-white/10 text-[#FF1935] flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <span className="px-2 py-0.5 rounded-md border border-[#DCDFE5] dark:border-white/15 bg-white dark:bg-[#0D1018] font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5C626B] dark:text-white/70">
                      Product
                    </span>
                  </div>

                  {/* Compact Original Product Interface Illustration */}
                  <div
                    aria-hidden="true"
                    className="rounded-lg bg-[#101114] border border-white/10 p-2.5 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF1935]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-white/25" />
                        <span className="w-1.5 h-1.5 rounded-full bg-white/25" />
                      </div>
                      <span className="font-mono text-[9px] text-white/50">CONNECTED SYSTEM</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-[9px] font-mono text-white/80">
                      <span className="px-1.5 py-1 rounded bg-white/[0.06] border border-white/10 text-center">
                        Website
                      </span>
                      <span className="px-1.5 py-1 rounded bg-[#FF1935]/20 border border-[#FF1935]/40 text-white text-center">
                        AI Assist
                      </span>
                      <span className="px-1.5 py-1 rounded bg-white/[0.06] border border-white/10 text-center">
                        CRM Sync
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[15px] font-bold text-[#101114] dark:text-white leading-snug">
                      {NAV_SOLUTIONS_PRODUCT.label}
                    </p>
                    <p className="text-xs text-[#5C626B] dark:text-white/65 leading-relaxed">
                      {NAV_SOLUTIONS_PRODUCT.note}
                    </p>
                  </div>

                  <Link
                    to={NAV_SOLUTIONS_PRODUCT.to}
                    onClick={() => setOpenMenu(null)}
                    className={`inline-flex items-center gap-1 text-xs font-bold text-[#FF1935] hover:underline rounded-sm ${focusRing}`}
                  >
                    <span>Explore the Product</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {/* Right Group: AI & Business Automation (4 items) */}
              <div className="col-span-7 pl-6 border-l border-[#EAECEF] dark:border-white/10 space-y-2.5">
                <p className="px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#7A8190] dark:text-white/45">
                  AI &amp; Business Automation
                </p>
                <ul className="space-y-0.5">
                  {NAV_SOLUTIONS_AUTOMATION.map(renderDesktopItem)}
                </ul>
              </div>
            </div>
          </div>

          <div className="px-6 py-3 bg-[#F6F6F4] dark:bg-white/[0.03] border-t border-[#EAECEF] dark:border-white/10 flex items-center justify-between gap-4 text-xs">
            <span className="text-[#5C626B] dark:text-white/65">
              Explore what AI could do for your business.
            </span>
            <Link
              to="/book-a-call"
              onClick={() => setOpenMenu(null)}
              className={`inline-flex items-center gap-1 font-semibold text-[#FF1935] hover:underline rounded-sm ${focusRing}`}
            >
              <span>Book a Call</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer (Categorised Smooth Accordions) */}
      {mobileOpen && (
        <div
          id="mobile-navigation-drawer"
          className="lg:hidden mt-2 mx-2 rounded-2xl bg-white dark:bg-[#0D1018] border border-[#E4E5E7] dark:border-white/15 shadow-2xl overflow-hidden max-h-[82vh] overflow-y-auto"
        >
          <div className="h-[2px] w-full bg-[#FF1935]" />
          <nav aria-label="Mobile Navigation" className="px-4 py-4 space-y-2.5">
            {/* Mobile Services Accordion */}
            <div className="rounded-xl border border-[#E4E5E7] dark:border-white/10 overflow-hidden">
              <button
                type="button"
                id="mobile-btn-services"
                onClick={() =>
                  setMobileSection((s) => (s === 'services' ? null : 'services'))
                }
                aria-expanded={mobileSection === 'services'}
                aria-controls="mobile-panel-services"
                className={`w-full px-4 py-3 flex items-center justify-between text-sm font-bold text-[#101114] dark:text-white bg-[#F6F6F4] dark:bg-white/[0.04] cursor-pointer ${focusRing}`}
              >
                <span className="inline-flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
                  <span>Services</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#FF1935] transition-transform duration-300 motion-reduce:transition-none ${
                    mobileSection === 'services' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              <SmoothAccordionPanel
                id="mobile-panel-services"
                labelledBy="mobile-btn-services"
                isOpen={mobileSection === 'services'}
                className="p-3 space-y-3 bg-white dark:bg-[#0D1018]"
              >
                <div className="space-y-1">
                  <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A8190] dark:text-white/45">
                    Design &amp; Digital Services
                  </p>
                  <ul className="space-y-0.5">
                    {NAV_SERVICES_DIRECT.map((item) => {
                      const Icon = MENU_ICONS[item.icon];
                      return (
                        <li key={item.to}>
                          <Link
                            to={item.to}
                            className={`flex items-start gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#101114] dark:text-white/90 hover:bg-[#F6F6F4] dark:hover:bg-white/5 ${focusRing}`}
                          >
                            <Icon
                              className="w-3.5 h-3.5 text-[#FF1935] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>
                              <span className="block">{item.label}</span>
                              <span className="block text-[11px] font-normal text-[#5C626B] dark:text-white/55">
                                {item.note}
                              </span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="space-y-1 pt-2 border-t border-[#EAECEF] dark:border-white/10">
                  <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A8190] dark:text-white/45">
                    White-Label Services
                  </p>
                  <ul className="space-y-0.5">
                    {NAV_SERVICES_WHITE_LABEL.map((item) => {
                      const Icon = MENU_ICONS[item.icon];
                      return (
                        <li key={item.to}>
                          <Link
                            to={item.to}
                            className={`flex items-start gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#101114] dark:text-white/90 hover:bg-[#F6F6F4] dark:hover:bg-white/5 ${focusRing}`}
                          >
                            <Icon
                              className="w-3.5 h-3.5 text-[#FF1935] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>
                              <span className="block">{item.label}</span>
                              <span className="block text-[11px] font-normal text-[#5C626B] dark:text-white/55">
                                {item.note}
                              </span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <Link
                  to="/services"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#FF1935] ${focusRing}`}
                >
                  <span>View all services</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </SmoothAccordionPanel>
            </div>

            {/* Mobile Solutions Accordion */}
            <div className="rounded-xl border border-[#E4E5E7] dark:border-white/10 overflow-hidden">
              <button
                type="button"
                id="mobile-btn-solutions"
                onClick={() =>
                  setMobileSection((s) => (s === 'solutions' ? null : 'solutions'))
                }
                aria-expanded={mobileSection === 'solutions'}
                aria-controls="mobile-panel-solutions"
                className={`w-full px-4 py-3 flex items-center justify-between text-sm font-bold text-[#101114] dark:text-white bg-[#F6F6F4] dark:bg-white/[0.04] cursor-pointer ${focusRing}`}
              >
                <span className="inline-flex items-center gap-2">
                  <Bot className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
                  <span>Solutions</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#FF1935] transition-transform duration-300 motion-reduce:transition-none ${
                    mobileSection === 'solutions' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              <SmoothAccordionPanel
                id="mobile-panel-solutions"
                labelledBy="mobile-btn-solutions"
                isOpen={mobileSection === 'solutions'}
                className="p-3 space-y-3 bg-white dark:bg-[#0D1018]"
              >
                <div className="space-y-1.5">
                  <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A8190] dark:text-white/45">
                    Managed Product
                  </p>
                  <Link
                    to={NAV_SOLUTIONS_PRODUCT.to}
                    className={`flex items-start justify-between gap-2.5 px-3 py-2.5 rounded-xl bg-[#F6F6F4] dark:bg-white/[0.04] border border-[#E4E5E7] dark:border-white/10 text-xs font-semibold text-[#101114] dark:text-white ${focusRing}`}
                  >
                    <span className="flex items-start gap-2.5">
                      <Sparkles
                        className="w-3.5 h-3.5 text-[#FF1935] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>
                        <span className="block font-bold">{NAV_SOLUTIONS_PRODUCT.label}</span>
                        <span className="block text-[11px] font-normal text-[#5C626B] dark:text-white/60 mt-0.5">
                          {NAV_SOLUTIONS_PRODUCT.note}
                        </span>
                      </span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded border border-[#DCDFE5] dark:border-white/15 bg-white dark:bg-[#0D1018] font-mono text-[9px] uppercase tracking-[0.08em] text-[#5C626B] dark:text-white/70 shrink-0">
                      Product
                    </span>
                  </Link>
                </div>

                <div className="space-y-1 pt-2 border-t border-[#EAECEF] dark:border-white/10">
                  <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A8190] dark:text-white/45">
                    AI &amp; Business Automation
                  </p>
                  <ul className="space-y-0.5">
                    {NAV_SOLUTIONS_AUTOMATION.map((item) => {
                      const Icon = MENU_ICONS[item.icon];
                      return (
                        <li key={item.to}>
                          <Link
                            to={item.to}
                            className={`flex items-start gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#101114] dark:text-white/90 hover:bg-[#F6F6F4] dark:hover:bg-white/5 ${focusRing}`}
                          >
                            <Icon
                              className="w-3.5 h-3.5 text-[#FF1935] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>
                              <span className="block">{item.label}</span>
                              <span className="block text-[11px] font-normal text-[#5C626B] dark:text-white/55">
                                {item.note}
                              </span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <Link
                  to="/solutions"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#FF1935] ${focusRing}`}
                >
                  <span>View all solutions</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </SmoothAccordionPanel>
            </div>

            <Link
              to="/work"
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold text-[#101114] dark:text-white hover:bg-[#F6F6F4] dark:hover:bg-white/5 ${focusRing}`}
            >
              <FolderKanban className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
              <span>Case Studies</span>
            </Link>

            <Link
              to="/industries"
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold text-[#101114] dark:text-white hover:bg-[#F6F6F4] dark:hover:bg-white/5 ${focusRing}`}
            >
              <Building2 className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
              <span>Industries</span>
            </Link>

            {/* Mobile Company Accordion */}
            <div className="rounded-xl border border-[#E4E5E7] dark:border-white/10 overflow-hidden">
              <button
                type="button"
                id="mobile-btn-company"
                onClick={() => setMobileSection((s) => (s === 'company' ? null : 'company'))}
                aria-expanded={mobileSection === 'company'}
                aria-controls="mobile-panel-company"
                className={`w-full px-4 py-3 flex items-center justify-between text-sm font-bold text-[#101114] dark:text-white bg-[#F6F6F4] dark:bg-white/[0.04] cursor-pointer ${focusRing}`}
              >
                <span className="inline-flex items-center gap-2">
                  <Compass className="w-4 h-4 text-[#FF1935]" aria-hidden="true" />
                  <span>Company</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#FF1935] transition-transform duration-300 motion-reduce:transition-none ${
                    mobileSection === 'company' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              <SmoothAccordionPanel
                id="mobile-panel-company"
                labelledBy="mobile-btn-company"
                isOpen={mobileSection === 'company'}
                className="p-2.5 bg-white dark:bg-[#0D1018]"
              >
                <ul className="space-y-0.5">
                  {NAV_COMPANY.map((item) => {
                    const Icon = MENU_ICONS[item.icon];
                    return (
                      <li key={item.to}>
                        <Link
                          to={item.to}
                          className={`flex items-start gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#101114] dark:text-white/90 hover:bg-[#F6F6F4] dark:hover:bg-white/5 ${focusRing}`}
                        >
                          <Icon
                            className="w-3.5 h-3.5 text-[#FF1935] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>
                            <span className="block">{item.label}</span>
                            <span className="block text-[11px] font-normal text-[#5C626B] dark:text-white/55">
                              {item.note}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </SmoothAccordionPanel>
            </div>

            <Link
              to="/book-a-call"
              className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#FF1935] text-white text-sm font-semibold hover:bg-[#101114] transition-colors motion-reduce:transition-none ${focusRing}`}
            >
              <span>Book a Call</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
