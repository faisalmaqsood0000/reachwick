import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_SITE_SETTINGS_PUBLIC,
  fetchPublishedBlogs,
  fetchPublishedProjects,
  fetchSiteSettingsPublic,
} from '../lib/cmsService';
import { INITIAL_SEED_BLOGS, INITIAL_SEED_PROJECTS } from '../data/agencyData';
import type { BlogPostRecord, ProjectRecord, SiteSettingsPublic } from '../types/cms';

interface PublicContentContextValue {
  projects: ProjectRecord[];
  blogs: BlogPostRecord[];
  siteSettings: SiteSettingsPublic;
  loading: boolean;
  isUsingFallbackShowcase: boolean;
  refreshPublicContent: () => Promise<void>;
}

const PublicContentContext = createContext<PublicContentContextValue | null>(null);

const FALLBACK_PROJECTS: ProjectRecord[] = INITIAL_SEED_PROJECTS.map((item, idx) => ({
  ...item,
  id: `showcase_proj_${idx + 1}`,
  authorUid: 'reachwick',
  authorEmail: 'studio@reachwick.co.uk',
  createdAt: '2026-03-10T10:00:00Z',
  updatedAt: '2026-03-10T10:00:00Z',
}));

const FALLBACK_BLOGS: BlogPostRecord[] = INITIAL_SEED_BLOGS.map((item, idx) => ({
  ...item,
  id: `showcase_post_${idx + 1}`,
  authorUid: 'reachwick',
  authorEmail: 'studio@reachwick.co.uk',
  createdAt: '2026-03-12T09:00:00Z',
  updatedAt: '2026-03-12T09:00:00Z',
}));

export function PublicContentProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<ProjectRecord[]>(FALLBACK_PROJECTS);
  const [blogs, setBlogs] = useState<BlogPostRecord[]>(FALLBACK_BLOGS);
  const [siteSettings, setSiteSettings] = useState<SiteSettingsPublic>(
    DEFAULT_SITE_SETTINGS_PUBLIC
  );
  const [loading, setLoading] = useState(true);
  const [isUsingFallbackShowcase, setIsUsingFallbackShowcase] = useState(true);

  const refreshPublicContent = useCallback(async () => {
    setLoading(true);
    try {
      const [liveProjects, liveBlogs, publicSettings] = await Promise.all([
        fetchPublishedProjects(),
        fetchPublishedBlogs(),
        fetchSiteSettingsPublic(),
      ]);

      const hasLiveProjects = liveProjects.length > 0;
      const hasLiveBlogs = liveBlogs.length > 0;

      setProjects(hasLiveProjects ? liveProjects : FALLBACK_PROJECTS);
      setBlogs(hasLiveBlogs ? liveBlogs : FALLBACK_BLOGS);
      setSiteSettings(publicSettings);
      setIsUsingFallbackShowcase(!hasLiveProjects && !hasLiveBlogs);
    } catch (err) {
      console.error('Could not load live public content, displaying showcase defaults:', err);
      setProjects(FALLBACK_PROJECTS);
      setBlogs(FALLBACK_BLOGS);
      setIsUsingFallbackShowcase(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPublicContent();
  }, [refreshPublicContent]);

  return (
    <PublicContentContext.Provider
      value={{
        projects,
        blogs,
        siteSettings,
        loading,
        isUsingFallbackShowcase,
        refreshPublicContent,
      }}
    >
      {children}
    </PublicContentContext.Provider>
  );
}

export function usePublicContent(): PublicContentContextValue {
  const ctx = useContext(PublicContentContext);
  if (!ctx) {
    throw new Error('usePublicContent must be used inside PublicContentProvider');
  }
  return ctx;
}
