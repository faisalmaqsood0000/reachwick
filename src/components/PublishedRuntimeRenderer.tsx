import { useEffect, useRef } from 'react';
import type { PublishedRuntimeBundle } from '../types/runtimeEditing';
import {
  applyRuntimeOperationsToDocument,
  applySeoOverridesToDocument,
} from '../lib/runtimeDomEngine';
import { fetchPublishedRuntimeFromFirestore } from '../lib/cmsService';

interface PublishedRuntimeRendererProps {
  routePath: string;
}

/**
 * Dynamically loads and applies the published No-Build runtime configuration to the live public website.
 * - Completely inactive on /wickhome admin routes.
 * - In Studio draft preview (?rw_studio_draft=1): injects noindex/nofollow meta tag and blocks
 *   accidental real form submissions/enquiries/bookings so preview testing stays strictly isolated.
 * - Supports both Express (/api/runtime/published with ETag 304) and static hosting (/runtime/pages.json + Firestore).
 */
export function PublishedRuntimeRenderer({ routePath }: PublishedRuntimeRendererProps) {
  const bundleRef = useRef<PublishedRuntimeBundle | null>(null);
  const etagRef = useRef<string>('');

  const isStudioPreview =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('rw_studio_draft') === '1';

  const isAdminRoute = routePath === '/wickhome' || routePath.startsWith('/wickhome/');

  // Studio Draft Preview Isolation: prevent search indexing & accidental live form/order submissions
  useEffect(() => {
    if (!isStudioPreview) return;

    let robotsMeta = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.setAttribute('name', 'robots');
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute('content', 'noindex, nofollow');

    const blockLiveFormSubmit = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
    };
    document.addEventListener('submit', blockLiveFormSubmit, true);
    return () => {
      document.removeEventListener('submit', blockLiveFormSubmit, true);
    };
  }, [isStudioPreview]);

  // Public Website Published Runtime Loader
  useEffect(() => {
    if (isAdminRoute || isStudioPreview) return;

    let cancelled = false;

    const applyCurrentBundle = () => {
      const b = bundleRef.current;
      if (!b || cancelled) return;
      applyRuntimeOperationsToDocument(document, {
        pagePath: routePath,
        viewport: 'desktop',
        operations: b.operations || [],
        useRealMediaQueries: true,
      });
      applySeoOverridesToDocument(document, routePath, b.seoOverrides || []);
    };

    const loadPublished = async () => {
      try {
        const headers: Record<string, string> = {};
        if (etagRef.current) headers['If-None-Match'] = etagRef.current;

        const res = await fetch('/api/runtime/published', { headers });
        if (res.status === 304 && bundleRef.current) {
          applyCurrentBundle();
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as PublishedRuntimeBundle;
          etagRef.current = res.headers.get('ETag') || data.etag || '';
          bundleRef.current = data;
          applyCurrentBundle();
          return;
        }
      } catch {
        // Fallback to static Hostinger-compatible /runtime/pages.json
      }

      try {
        const staticRes = await fetch('/runtime/pages.json');
        if (staticRes.ok) {
          const staticData = (await staticRes.json()) as {
            revision?: number;
            releaseId?: string;
            publishedAt?: string;
            operations?: PublishedRuntimeBundle['operations'];
          };
          bundleRef.current = {
            schemaVersion: 1,
            revision: staticData.revision || 0,
            releaseId: staticData.releaseId || 'static',
            publishedAt: staticData.publishedAt || '',
            publishedBy: 'system',
            operations: Array.isArray(staticData.operations) ? staticData.operations : [],
            seoOverrides: [],
            etag: '',
          };
          applyCurrentBundle();
          return;
        }
      } catch {
        // Fallback to Firestore mirror
      }

      const firestoreBundle = await fetchPublishedRuntimeFromFirestore();
      if (firestoreBundle && !cancelled) {
        bundleRef.current = firestoreBundle;
        applyCurrentBundle();
      }
    };

    void loadPublished();

    // Re-apply cleanly after Framer Motion AnimatePresence route transition settles
    const rafId = window.requestAnimationFrame(() => applyCurrentBundle());
    const settleTimer = window.setTimeout(() => applyCurrentBundle(), 360);

    const onFocus = () => {
      void loadPublished();
    };
    window.addEventListener('focus', onFocus);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      window.removeEventListener('focus', onFocus);
    };
  }, [routePath, isAdminRoute, isStudioPreview]);

  return null;
}
