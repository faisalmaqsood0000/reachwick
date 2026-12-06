import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { RouterProvider, useRouter } from './hooks/useRouter';
import { ThemeProvider } from './context/ThemeContext';
import { WrapConceptLandingPage } from './pages/WrapConceptLandingPage';

const FullSiteApp = React.lazy(() =>
  import('./FullSiteApp').then((m) => ({ default: m.FullSiteApp }))
);

function AppEntry() {
  const { pathname } = useRouter();
  const cleanPath = pathname.replace(/\/+$/, '') || '/';

  // Standalone unlisted campaign landing page — zero global nav, zero full footer,
  // zero chat widget, and zero heavy site/CMS/animation bundles on initial paint.
  if (cleanPath === '/lp/wrap-design-concept') {
    return <WrapConceptLandingPage />;
  }

  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F6F4] dark:bg-[#07090E]" aria-busy="true" />
      }
    >
      <FullSiteApp />
    </React.Suspense>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <RouterProvider>
          <AppEntry />
        </RouterProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
