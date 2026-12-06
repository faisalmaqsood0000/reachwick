import React, { useState } from 'react';
import {
  ArrowUpRight,
  Database,
  FileText,
  FolderKanban,
  Inbox,
  Loader2,
  Plus,
  Sparkles,
} from 'lucide-react';
import type { BlogPostRecord, EnquiryRecord, ProjectRecord } from '../../types/cms';
import { formatRecordDate, seedStarterAgencyContent } from '../../lib/cmsService';

interface AdminOverviewProps {
  projects: ProjectRecord[];
  blogs: BlogPostRecord[];
  enquiries: EnquiryRecord[];
  isSeeded: boolean;
  onRefreshAll: () => Promise<void>;
  onNavigateTab: (tab: 'projects' | 'blogs' | 'enquiries' | 'media') => void;
}

export function AdminOverview({
  projects,
  blogs,
  enquiries,
  isSeeded,
  onRefreshAll,
  onNavigateTab,
}: AdminOverviewProps) {
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  const publishedProjects = projects.filter((p) => p.status === 'published').length;
  const draftProjects = projects.filter((p) => p.status === 'draft').length;
  const publishedBlogs = blogs.filter((b) => b.status === 'published').length;
  const newEnquiries = enquiries.filter((e) => e.status === 'new').length;

  const handleSeed = async () => {
    setSeeding(true);
    setSeedMessage(null);
    try {
      const res = await seedStarterAgencyContent();
      await onRefreshAll();
      setSeedMessage(
        `Seeded ${res.projectsCreated} ReachWick case studies and ${res.blogsCreated} editorial insights into Firestore.`
      );
    } catch (err) {
      setSeedMessage(err instanceof Error ? err.message : 'Seeding failed.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
          <div className="flex items-center justify-between text-[#555B66]">
            <span className="text-xs font-semibold uppercase tracking-[0.1em]">
              Published Projects
            </span>
            <FolderKanban className="w-4 h-4 text-[#FF1935]" />
          </div>
          <p className="font-mono text-3xl font-bold text-[#101114] mt-3 tabular-nums">
            {publishedProjects}
          </p>
          <p className="text-xs text-[#555B66] mt-1">{draftProjects} in draft</p>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
          <div className="flex items-center justify-between text-[#555B66]">
            <span className="text-xs font-semibold uppercase tracking-[0.1em]">
              Published Blogs
            </span>
            <FileText className="w-4 h-4 text-[#FF1935]" />
          </div>
          <p className="font-mono text-3xl font-bold text-[#101114] mt-3 tabular-nums">
            {publishedBlogs}
          </p>
          <p className="text-xs text-[#555B66] mt-1">
            {blogs.length - publishedBlogs} in draft
          </p>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
          <div className="flex items-center justify-between text-[#555B66]">
            <span className="text-xs font-semibold uppercase tracking-[0.1em]">
              New Enquiries
            </span>
            <Inbox className="w-4 h-4 text-[#FF1935]" />
          </div>
          <p className="font-mono text-3xl font-bold text-[#FF1935] mt-3 tabular-nums">
            {newEnquiries}
          </p>
          <p className="text-xs text-[#555B66] mt-1">{enquiries.length} total leads</p>
        </div>

        <div className="bg-[#101114] text-white rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between text-white/70">
            <span className="text-xs font-semibold uppercase tracking-[0.1em]">
              AI Media Studio
            </span>
            <Sparkles className="w-4 h-4 text-[#FF1935]" />
          </div>
          <div className="mt-3">
            <p className="text-sm font-bold">Nano Banana 2.1 Ready</p>
            <button
              type="button"
              onClick={() => onNavigateTab('media')}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#FF1935] hover:text-white transition-colors cursor-pointer"
            >
              Open Media Studio →
            </button>
          </div>
        </div>
      </div>

      {/* One-time Seed Starter Content Card */}
      {!isSeeded && projects.length === 0 && blogs.length === 0 && (
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-[#FF1935]/10 text-[#FF1935] flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#101114]">
                Populate Firestore with Starter ReachWick Case Studies & Insights
              </h2>
              <p className="text-sm text-[#555B66] mt-1">
                Load 4 flagship UK case studies (including the Rapid Flow before/after fleet wrap)
                and 3 editorial blog articles into your live database so you can edit or publish
                immediately.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#101114] text-white text-xs font-bold hover:bg-[#FF1935] transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
          >
            {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            {seeding ? 'Seeding Database...' : 'Seed Starter Content'}
          </button>
        </div>
      )}

      {seedMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
          {seedMessage}
        </div>
      )}

      {/* Quick Actions & Recent Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Enquiries */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#101114]">Recent Client Enquiries</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('enquiries')}
              className="text-xs font-semibold text-[#FF1935] hover:underline cursor-pointer"
            >
              Manage all →
            </button>
          </div>
          {enquiries.length === 0 ? (
            <p className="text-sm text-[#555B66] py-6 text-center">
              No enquiries submitted yet. Submissions from the public Contact page appear here
              instantly.
            </p>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {enquiries.slice(0, 5).map((enq) => (
                <div key={enq.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#101114] truncate">{enq.name}</p>
                    <p className="text-xs text-[#555B66] truncate">
                      {enq.serviceInterest} · {enq.company || enq.email}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FF1935]">
                      {enq.status}
                    </span>
                    <p className="text-[11px] text-[#555B66]">{formatRecordDate(enq.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Projects & Articles */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#101114]">Recent Content Activity</h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigateTab('projects')}
                className="text-xs font-semibold text-[#101114] hover:text-[#FF1935] cursor-pointer"
              >
                Projects
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('blogs')}
                className="text-xs font-semibold text-[#101114] hover:text-[#FF1935] cursor-pointer"
              >
                Blogs
              </button>
            </div>
          </div>

          {projects.length === 0 && blogs.length === 0 ? (
            <p className="text-sm text-[#555B66] py-6 text-center">
              Publish your first project or blog post to see live activity here.
            </p>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {projects.slice(0, 3).map((p) => (
                <div key={p.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#555B66]">
                      Project · {p.category}
                    </p>
                    <p className="text-sm font-bold text-[#101114] truncate">{p.title}</p>
                  </div>
                  <span
                    className={`text-xs font-semibold uppercase shrink-0 ${
                      p.status === 'published' ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
              ))}
              {blogs.slice(0, 2).map((b) => (
                <div key={b.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#555B66]">
                      Blog · {b.category}
                    </p>
                    <p className="text-sm font-bold text-[#101114] truncate">{b.title}</p>
                  </div>
                  <span
                    className={`text-xs font-semibold uppercase shrink-0 ${
                      b.status === 'published' ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {b.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigateTab('projects')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#101114] text-white text-xs font-semibold hover:bg-[#FF1935] transition-colors cursor-pointer"
            >
              Post New Project
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('blogs')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E5E7EB] text-[#101114] text-xs font-semibold hover:border-[#101114] transition-colors cursor-pointer"
            >
              Write Blog Article
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
