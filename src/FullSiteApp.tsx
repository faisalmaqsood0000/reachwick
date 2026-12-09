import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useRouter } from './hooks/useRouter';
import { AuthProvider } from './context/AuthContext';
import { PublicContentProvider } from './context/PublicContentContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { SmoothScrollProvider } from './components/SmoothScrollProvider';
import { LiveVoiceAssistant } from './components/LiveVoiceAssistant';
import { HomePage } from './pages/HomePage';
import { WorkPage } from './pages/WorkPage';
import { CaseStudyDetailPage } from './pages/CaseStudyDetailPage';
import { ServicesPage } from './pages/ServicesPage';
import { ServiceDetailPage } from './pages/ServiceDetailPage';
import { VehicleWrapFleetPage } from './pages/VehicleWrapFleetPage';
import { SolutionsPage } from './pages/SolutionsPage';
import { AgenticWebsitesPage } from './pages/AgenticWebsitesPage';
import { GrowthPlansPage } from './pages/GrowthPlansPage';
import { IndustriesPage } from './pages/IndustriesPage';
import { AboutPage } from './pages/AboutPage';
import { InsightsPage } from './pages/InsightsPage';
import { BlogDetailPage } from './pages/BlogDetailPage';
import { FaqPage } from './pages/FaqPage';
import { ContactPage } from './pages/ContactPage';
import { BookCallPage } from './pages/BookCallPage';
import { ThankYouPage } from './pages/ThankYouPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import {
  PublishedRuntimeRenderer,
  getPublishedRuntimePages,
  subscribePublishedRuntimePages,
} from './components/PublishedRuntimeRenderer';
import { RouteSeoHead } from './components/RouteSeoHead';
import type { RuntimeCreatedPageConfig } from './types/runtimeEditing';

const AdminLayout = React.lazy(() =>
  import('./pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);

function RuntimeCustomPage({ config }: { config: RuntimeCreatedPageConfig }) {
  useEffect(() => {
    if (config.seoTitle || config.title) {
      document.title = config.seoTitle || config.title;
    }
  }, [config.seoTitle, config.title]);

  return (
    <div className="pt-28 pb-20 px-6 max-w-6xl mx-auto space-y-10" data-rw-id={`runtime-page-${config.slug.replace(/[^a-z0-9]/g, '-')}`}>
      <section className="rounded-3xl bg-[#101114] text-white p-10 md:p-14 border border-white/10">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF1935] mb-3">
          ReachWick Studio Page
        </p>
        <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight">
          {config.title}
        </h1>
        {config.subtitle && (
          <p className="mt-4 text-base md:text-lg text-white/75 max-w-2xl leading-relaxed">
            {config.subtitle}
          </p>
        )}
      </section>

      {config.sections.map((sec) => (
        <section
          key={sec.instanceId}
          data-rw-id={sec.instanceId}
          className="rounded-2xl bg-white dark:bg-[#12151E] border border-[#E5E7EB] dark:border-white/10 p-8 md:p-10 shadow-sm"
        >
          <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-[#FF1935] mb-2">
            {sec.templateId.replace(/-/g, ' ')}
          </span>
          <h2 className="text-2xl md:text-3xl font-extrabold text-[#101114] dark:text-white">
            {sec.title}
          </h2>
          {sec.subtitle && (
            <p className="mt-3 text-sm md:text-base text-[#555B66] dark:text-white/70 max-w-2xl leading-relaxed">
              {sec.subtitle}
            </p>
          )}
          {sec.ctaLabel && sec.ctaHref && (
            <div className="mt-6">
              <a
                href={sec.ctaHref}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#FF1935] text-white text-sm font-bold hover:bg-[#101114] transition-colors"
              >
                {sec.ctaLabel}
              </a>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}

function FullSiteRoutes() {
  const { pathname } = useRouter();
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const [transitioning, setTransitioning] = useState(false);
  const [runtimePages, setRuntimePages] = useState<RuntimeCreatedPageConfig[]>(() =>
    getPublishedRuntimePages()
  );

  useEffect(() => subscribePublishedRuntimePages(setRuntimePages), []);

  useEffect(() => {
    setTransitioning(true);
    const t = window.setTimeout(() => setTransitioning(false), 320);
    return () => window.clearTimeout(t);
  }, [cleanPath]);

  // Private Admin CMS Portal (unlinked from public navigation & lazy-loaded so public visitors never load Studio bundles)
  if (cleanPath === '/wickhome' || cleanPath.startsWith('/wickhome/')) {
    return (
      <React.Suspense
        fallback={
          <div className="min-h-screen bg-[#101114] text-white flex items-center justify-center text-sm">
            Loading ReachWick Studio Admin...
          </div>
        }
      >
        <AdminLayout />
      </React.Suspense>
    );
  }

  let page: React.ReactNode;
  const matchedRuntimePage = runtimePages.find(
    (rp) => (rp.slug.replace(/\/+$/, '') || '/') === cleanPath
  );

  if (cleanPath === '/') {
    page = <HomePage />;
  } else if (cleanPath === '/work') {
    page = <WorkPage />;
  } else if (cleanPath.startsWith('/work/')) {
    page = <CaseStudyDetailPage slug={decodeURIComponent(cleanPath.slice('/work/'.length))} />;
  } else if (cleanPath === '/services') {
    page = <ServicesPage />;
  } else if (
    cleanPath === '/pricing' ||
    cleanPath === '/engagement-models' ||
    cleanPath === '/services/growth-plans' ||
    cleanPath === '/growth-plans'
  ) {
    page = <GrowthPlansPage />;
  } else if (
    cleanPath === '/services/vehicle-wrap-fleet-design' ||
    cleanPath === '/services/vehicle-wrap-design'
  ) {
    page = <VehicleWrapFleetPage />;
  } else if (cleanPath.startsWith('/services/')) {
    page = (
      <ServiceDetailPage slug={decodeURIComponent(cleanPath.slice('/services/'.length))} />
    );
  } else if (cleanPath === '/solutions') {
    page = <SolutionsPage />;
  } else if (cleanPath === '/solutions/agentic-websites') {
    page = <AgenticWebsitesPage />;
  } else if (cleanPath.startsWith('/solutions/')) {
    page = <SolutionsPage slug={decodeURIComponent(cleanPath.slice('/solutions/'.length))} />;
  } else if (cleanPath === '/industries') {
    page = <IndustriesPage />;
  } else if (cleanPath === '/about') {
    page = <AboutPage />;
  } else if (cleanPath === '/insights') {
    page = <InsightsPage />;
  } else if (cleanPath.startsWith('/insights/')) {
    page = (
      <BlogDetailPage slug={decodeURIComponent(cleanPath.slice('/insights/'.length))} />
    );
  } else if (cleanPath === '/faq') {
    page = <FaqPage />;
  } else if (cleanPath === '/contact') {
    page = <ContactPage />;
  } else if (cleanPath === '/book-a-call') {
    page = <BookCallPage />;
  } else if (cleanPath === '/thank-you') {
    page = <ThankYouPage />;
  } else if (cleanPath === '/privacy' || cleanPath === '/privacy-policy') {
    page = <PrivacyPolicyPage />;
  } else if (matchedRuntimePage) {
    page = <RuntimeCustomPage config={matchedRuntimePage} />;
  } else {
    page = <HomePage />;
  }

  return (
    <SmoothScrollProvider enabled={true} routeKey={cleanPath}>
      <RouteSeoHead routePath={cleanPath} />
      <PublishedRuntimeRenderer routePath={cleanPath} />
      <div className="min-h-screen flex flex-col bg-[#F6F6F4] dark:bg-[#07090E] text-[#101114] dark:text-white transition-colors duration-300">
        <AnimatePresence>
          {transitioning && (
            <motion.div
              key={`bar-${cleanPath}`}
              initial={{ scaleX: 0, opacity: 1 }}
              animate={{ scaleX: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: '0% 50%' }}
              className="fixed top-0 left-0 right-0 h-[3px] z-[90] bg-gradient-to-r from-[#FF1935] via-[#ff6b7d] to-[#FF1935]"
            />
          )}
        </AnimatePresence>

        <Navbar />
        <main className="flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={cleanPath}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              {page}
            </motion.div>
          </AnimatePresence>
        </main>
        <Footer />
        <LiveVoiceAssistant />
      </div>
    </SmoothScrollProvider>
  );
}

export function FullSiteApp() {
  return (
    <AuthProvider>
      <PublicContentProvider>
        <FullSiteRoutes />
      </PublicContentProvider>
    </AuthProvider>
  );
}
