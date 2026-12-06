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
import { SolutionsPage } from './pages/SolutionsPage';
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
import { PublishedRuntimeRenderer } from './components/PublishedRuntimeRenderer';

const AdminLayout = React.lazy(() =>
  import('./pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);

function FullSiteRoutes() {
  const { pathname } = useRouter();
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const [transitioning, setTransitioning] = useState(false);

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

  if (cleanPath === '/') {
    page = <HomePage />;
  } else if (cleanPath === '/work') {
    page = <WorkPage />;
  } else if (cleanPath.startsWith('/work/')) {
    page = <CaseStudyDetailPage slug={decodeURIComponent(cleanPath.slice('/work/'.length))} />;
  } else if (cleanPath === '/services') {
    page = <ServicesPage />;
  } else if (cleanPath === '/services/growth-plans' || cleanPath === '/growth-plans') {
    page = <GrowthPlansPage />;
  } else if (cleanPath.startsWith('/services/')) {
    page = (
      <ServiceDetailPage slug={decodeURIComponent(cleanPath.slice('/services/'.length))} />
    );
  } else if (cleanPath === '/solutions') {
    page = <SolutionsPage />;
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
  } else if (cleanPath === '/privacy-policy') {
    page = <PrivacyPolicyPage />;
  } else {
    page = <HomePage />;
  }

  return (
    <SmoothScrollProvider enabled={true} routeKey={cleanPath}>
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
