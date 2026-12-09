import { useEffect } from 'react';
import { usePublicContent } from '../context/PublicContentContext';
import {
  APP_ICON_PATH,
  INDEX_ROBOTS_CONTENT,
  NOINDEX_ROBOTS_CONTENT,
  SITE_BASE_URL,
  SOCIAL_PROFILE_URLS,
  buildAgenticJsonLdGraph,
  buildHomeJsonLdGraph,
  getIndexableSeoProfile,
  normalizeSeoRoutePath,
} from '../data/seoConfig';

function upsertMetaTag(
  attr: 'name' | 'property',
  key: string,
  content: string
): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLinkTag(
  rel: string,
  href: string,
  extraAttrs?: Record<string, string>
): void {
  const selector = extraAttrs?.hreflang
    ? `link[rel="${rel}"][hreflang="${extraAttrs.hreflang}"]`
    : `link[rel="${rel}"]`;
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    if (extraAttrs) {
      Object.entries(extraAttrs).forEach(([k, v]) => el?.setAttribute(k, v));
    }
    document.head.appendChild(el);
  }
  el.href = href;
}

function removeHeadElement(selector: string): void {
  const el = document.head.querySelector(selector);
  if (el?.parentNode) {
    el.parentNode.removeChild(el);
  }
}

export function RouteSeoHead({ routePath }: { routePath: string }) {
  const { siteSettings } = usePublicContent();

  useEffect(() => {
    if (typeof document === 'undefined' || !document.head) return;

    const isStudioDraftPreview =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('rw_studio_draft') === '1';

    const normPath = normalizeSeoRoutePath(routePath);
    const profile = !isStudioDraftPreview ? getIndexableSeoProfile(normPath) : null;

    if (!profile) {
      // Unfinalized or private route: block indexing strictly
      upsertMetaTag('name', 'robots', NOINDEX_ROBOTS_CONTENT);
      upsertMetaTag('name', 'googlebot', NOINDEX_ROBOTS_CONTENT);
      removeHeadElement('link[rel="canonical"]');
      removeHeadElement('link[rel="alternate"][hreflang="en-gb"]');
      removeHeadElement('link[rel="alternate"][hreflang="x-default"]');
      removeHeadElement('#rw-page-schema');

      if (normPath !== '/lp/wrap-design-concept') {
        const cleanSegment = normPath
          .replace(/^\//, '')
          .split('/')
          .filter(Boolean)
          .map((s) => s.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()))
          .join(' — ');
        document.title = cleanSegment ? `${cleanSegment} | ReachWick` : 'ReachWick';
      }
      return;
    }

    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : SITE_BASE_URL;
    const ogImageUrl = `${origin}${profile.ogImagePath}`;
    const canonicalOgUrl = `${SITE_BASE_URL}${profile.path === '/' ? '/' : profile.path}`;

    document.title = profile.title;

    // Indexing & crawler directives
    upsertMetaTag('name', 'robots', INDEX_ROBOTS_CONTENT);
    upsertMetaTag('name', 'googlebot', INDEX_ROBOTS_CONTENT);
    upsertMetaTag('name', 'description', profile.description);
    upsertMetaTag('name', 'keywords', profile.keywords);
    upsertMetaTag('name', 'author', 'ReachWick');
    upsertMetaTag('name', 'geo.region', 'GB');
    upsertMetaTag('name', 'geo.placename', 'London, United Kingdom');

    // Canonical & UK hreflang links
    upsertLinkTag('canonical', profile.canonicalUrl);
    upsertLinkTag('alternate', profile.canonicalUrl, { hreflang: 'en-gb' });
    upsertLinkTag('alternate', profile.canonicalUrl, { hreflang: 'x-default' });

    // OpenGraph tags
    upsertMetaTag('property', 'og:type', profile.ogType);
    upsertMetaTag('property', 'og:site_name', 'ReachWick');
    upsertMetaTag('property', 'og:locale', 'en_GB');
    upsertMetaTag('property', 'og:url', canonicalOgUrl);
    upsertMetaTag('property', 'og:title', profile.ogTitle);
    upsertMetaTag('property', 'og:description', profile.ogDescription);
    upsertMetaTag('property', 'og:image', ogImageUrl);
    upsertMetaTag('property', 'og:image:secure_url', ogImageUrl);
    upsertMetaTag('property', 'og:image:type', 'image/png');
    upsertMetaTag('property', 'og:image:width', String(profile.ogImageWidth));
    upsertMetaTag('property', 'og:image:height', String(profile.ogImageHeight));
    upsertMetaTag('property', 'og:image:alt', profile.ogImageAlt);
    upsertMetaTag('property', 'og:logo', `${origin}${APP_ICON_PATH}`);

    // Twitter / X Card tags
    upsertMetaTag('name', 'twitter:card', 'summary_large_image');
    upsertMetaTag('name', 'twitter:title', profile.twitterTitle);
    upsertMetaTag('name', 'twitter:description', profile.twitterDescription);
    upsertMetaTag('name', 'twitter:image', ogImageUrl);
    upsertMetaTag('name', 'twitter:image:alt', profile.ogImageAlt);

    // Build rich JSON-LD @graph and enrich Organization.sameAs with live configured social links
    const graph =
      profile.path === '/'
        ? buildHomeJsonLdGraph(origin)
        : buildAgenticJsonLdGraph(origin);

    const liveSocials = [
      siteSettings.socialFacebook,
      siteSettings.socialInstagram,
      siteSettings.socialLinkedin,
      siteSettings.socialYoutube,
      siteSettings.socialTiktok,
      siteSettings.socialX,
    ]
      .map((u) => (typeof u === 'string' ? u.trim() : ''))
      .filter((u) => /^https:\/\//i.test(u));

    const mergedSocials = Array.from(new Set([...SOCIAL_PROFILE_URLS, ...liveSocials]));
    const graphNodes = Array.isArray((graph as { '@graph'?: unknown[] })['@graph'])
      ? ((graph as { '@graph': Array<Record<string, unknown>> })['@graph'])
      : [];
    const orgNode = graphNodes.find(
      (node) => node['@id'] === `${SITE_BASE_URL}/#organization`
    );
    if (orgNode) {
      orgNode.sameAs = mergedSocials;
    }

    let schemaScript = document.head.querySelector<HTMLScriptElement>('#rw-page-schema');
    if (!schemaScript) {
      schemaScript = document.createElement('script');
      schemaScript.id = 'rw-page-schema';
      schemaScript.type = 'application/ld+json';
      document.head.appendChild(schemaScript);
    }
    schemaScript.textContent = JSON.stringify(graph);
  }, [
    routePath,
    siteSettings.socialFacebook,
    siteSettings.socialInstagram,
    siteSettings.socialLinkedin,
    siteSettings.socialYoutube,
    siteSettings.socialTiktok,
    siteSettings.socialX,
  ]);

  return null;
}
