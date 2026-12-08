import { useEffect, useRef, useState } from 'react';
import type {
  PublishedRuntimeBundle,
  RuntimeCreatedPageConfig,
  SeoOverrideConfig,
} from '../types/runtimeEditing';
import {
  applyRuntimeOperationsToDocument,
  applySeoOverridesToDocument,
  assignStableRuntimeIds,
} from '../lib/runtimeDomEngine';
import { fetchPublishedRuntimeFromFirestore } from '../lib/cmsService';

const RUNTIME_POLL_INTERVAL_MS = 45000;

let latestPublishedRuntimePages: RuntimeCreatedPageConfig[] = [];
const runtimePagesListeners = new Set<(pages: RuntimeCreatedPageConfig[]) => void>();

export function getPublishedRuntimePages(): RuntimeCreatedPageConfig[] {
  return latestPublishedRuntimePages;
}

export function subscribePublishedRuntimePages(
  listener: (pages: RuntimeCreatedPageConfig[]) => void
): () => void {
  runtimePagesListeners.add(listener);
  listener(latestPublishedRuntimePages);
  return () => {
    runtimePagesListeners.delete(listener);
  };
}

function broadcastRuntimePages(pages: RuntimeCreatedPageConfig[]): void {
  latestPublishedRuntimePages = Array.isArray(pages) ? pages : [];
  for (const listener of runtimePagesListeners) {
    listener(latestPublishedRuntimePages);
  }
}

/**
 * Loads the active validated no-build runtime configuration from the backend
 * (with ETag/304 + static /runtime/pages.json & /runtime/seo.json + Firestore fallbacks)
 * and renders it live on the public website.
 *
 * Inside the Admin AI Website Studio draft preview iframe (?rw_studio_draft=1),
 * this renderer strictly enforces draft isolation:
 *  - Skips public auto-apply so Studio's draft workspace owns preview rendering.
 *  - Injects noindex, nofollow metadata.
 *  - Blocks accidental live form submissions and live email/booking API mutations.
 */
export function PublishedRuntimeRenderer({ routePath }: { routePath: string }) {
  const isStudioDraftPreview =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('rw_studio_draft') === '1';

  const [bundle, setBundle] = useState<PublishedRuntimeBundle | null>(null);
  const etagRef = useRef<string>('');

  // Preview isolation safety: block live form submits, external email/booking mutations, and prevent search indexing
  useEffect(() => {
    if (!isStudioDraftPreview) return;

    const showPreviewNotice = (message: string) => {
      const existing = document.getElementById('rw-preview-isolation-toast');
      if (existing) existing.remove();
      const toast = document.createElement('div');
      toast.id = 'rw-preview-isolation-toast';
      toast.setAttribute('data-rw-inspector-ui', 'true');
      toast.style.cssText =
        'position:fixed;bottom:16px;left:16px;z-index:2147483645;background:#101114;color:#fff;padding:10px 14px;border-radius:10px;font-size:12px;font-weight:600;box-shadow:0 10px 30px rgba(0,0,0,0.28);border:1px solid rgba(255,255,255,0.16);';
      toast.textContent = message;
      document.body.appendChild(toast);
      window.setTimeout(() => toast.remove(), 3200);
    };

    const blockFormSubmit = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      showPreviewNotice('Studio Draft Preview: live form submissions & notifications are safely disabled.');
    };
    document.addEventListener('submit', blockFormSubmit, true);

    // Guard against accidental live email/booking POST mutations inside draft preview iframe
    const originalFetch = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      const method = (init?.method || 'GET').toUpperCase();
      const isLiveSideEffect =
        method !== 'GET' &&
        (url.includes('/api/emails/') ||
          url.includes('/api/bookings/confirm') ||
          url.includes('/api/bookings/send-reminders') ||
          url.includes('/api/enquiries'));
      if (isLiveSideEffect) {
        showPreviewNotice('Studio Draft Preview: live external notifications & lead writes are blocked.');
        return Promise.resolve(
          new Response(
            JSON.stringify({ ok: true, previewIsolated: true, message: 'Blocked in Studio Draft Preview' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        );
      }
      return originalFetch(input, init);
    };

    let robots = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!robots) {
      robots = document.createElement('meta');
      robots.setAttribute('name', 'robots');
      document.head.appendChild(robots);
    }
    robots.setAttribute('content', 'noindex, nofollow');

    return () => {
      document.removeEventListener('submit', blockFormSubmit, true);
      window.fetch = originalFetch;
    };
  }, [isStudioDraftPreview]);

  useEffect(() => {
    if (isStudioDraftPreview) return;
    let cancelled = false;

    const fetchPublished = async () => {
      try {
        const headers: Record<string, string> = {};
        if (etagRef.current) headers['If-None-Match'] = etagRef.current;

        const res = await fetch('/api/runtime/published', { headers });
        if (res.status === 304) return;
        if (res.ok) {
          const data = (await res.json()) as PublishedRuntimeBundle;
          if (!cancelled && data && Array.isArray(data.operations)) {
            etagRef.current = res.headers.get('etag') || data.etag || '';
            setBundle(data);
            broadcastRuntimePages(data.runtimePages || []);
          }
          return;
        }
      } catch {
        // Fallback to static Hostinger /runtime/pages.json + /runtime/seo.json, then Firestore mirror
      }

      try {
        const [staticRes, seoRes] = await Promise.all([
          fetch('/runtime/pages.json'),
          fetch('/runtime/seo.json').catch(() => null),
        ]);
        if (staticRes.ok) {
          const data = (await staticRes.json()) as {
            revision?: number;
            releaseId?: string;
            publishedAt?: string;
            operations?: PublishedRuntimeBundle['operations'];
            runtimePages?: RuntimeCreatedPageConfig[];
            etag?: string;
          };
          let seoOverrides: SeoOverrideConfig[] = [];
          if (seoRes && seoRes.ok) {
            const seoData = (await seoRes.json()) as { pages?: SeoOverrideConfig[] };
            if (Array.isArray(seoData.pages)) seoOverrides = seoData.pages;
          }
          if (!cancelled && Array.isArray(data.operations)) {
            setBundle({
              schemaVersion: 1,
              revision: data.revision ?? 0,
              releaseId: data.releaseId ?? 'rel-static',
              publishedAt: data.publishedAt ?? '',
              publishedBy: 'system',
              operations: data.operations,
              seoOverrides,
              runtimePages: Array.isArray(data.runtimePages) ? data.runtimePages : [],
              etag: data.etag ?? '',
            });
            broadcastRuntimePages(Array.isArray(data.runtimePages) ? data.runtimePages : []);
          }
          return;
        }
      } catch {
        // Fallback to Firestore mirror
      }

      try {
        const mirror = await fetchPublishedRuntimeFromFirestore();
        if (!cancelled && mirror) {
          setBundle(mirror);
          broadcastRuntimePages(mirror.runtimePages || []);
        }
      } catch {
        // Silent fallback: baseline React website continues rendering cleanly
      }
    };

    void fetchPublished();
    const timer = window.setInterval(() => {
      void fetchPublished();
    }, RUNTIME_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isStudioDraftPreview]);

  useEffect(() => {
    if (isStudioDraftPreview || !bundle) return;

    const applyNow = () => {
      assignStableRuntimeIds(document);
      applyRuntimeOperationsToDocument(document, {
        pagePath: routePath,
        viewport: 'desktop',
        operations: bundle.operations,
        showOriginal: false,
        useRealMediaQueries: true,
      });
      applySeoOverridesToDocument(document, routePath, bundle.seoOverrides);
    };

    // Apply immediately & once more after AnimatePresence route transition settles
    applyNow();
    const t1 = window.setTimeout(applyNow, 180);
    const t2 = window.setTimeout(applyNow, 420);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isStudioDraftPreview, bundle, routePath]);

  return null;
}
