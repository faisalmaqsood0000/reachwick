import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ExternalLink,
  Eye,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { BlogPostInput, BlogPostRecord, ContentStatus } from '../../types/cms';
import {
  createBlogPost,
  deleteBlogPost,
  formatRecordDate,
  slugify,
  updateBlogPost,
} from '../../lib/cmsService';
import { BRAND_ASSETS } from '../../data/agencyData';
import { MediaImage } from '../../components/MediaImage';
import { EditorialRenderer } from '../../components/EditorialRenderer';
import { ImageStudioModal } from '../../components/admin/MediaStudioPanel';
import { Link } from '../../hooks/useRouter';
import { auth } from '../../lib/firebase';
import { ThemeSelect } from '../../components/ThemeSelect';

interface AdminBlogsProps {
  blogs: BlogPostRecord[];
  onChanged: () => Promise<void>;
}

const EMPTY_BLOG: BlogPostInput = {
  title: '',
  slug: '',
  category: 'Web & Conversion',
  excerpt: '',
  content: '## Key Takeaway\n\nWrite your editorial insights here using ## headings and - bullet points.',
  coverImage: BRAND_ASSETS.blogGrowth,
  authorName: 'Faisal Maqsood',
  authorRole: 'Creative Director, ReachWick',
  readTime: '5 min read',
  tags: ['UK Growth', 'Digital Strategy'],
  status: 'published',
  featured: false,
};

export function AdminBlogs({ blogs, onChanged }: AdminBlogsProps) {
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState<BlogPostInput>(EMPTY_BLOG);
  const [tagsText, setTagsText] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ContentStatus>('all');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [aiNotes, setAiNotes] = useState('');
  const [aiWriting, setAiWriting] = useState(false);
  const [aiSuccess, setAiSuccess] = useState<string | null>(null);

  const openNew = () => {
    setError(null);
    setForm(EMPTY_BLOG);
    setTagsText(EMPTY_BLOG.tags.join(', '));
    setPreviewMode(false);
    setEditingId('new');
  };

  const openEdit = (post: BlogPostRecord) => {
    setError(null);
    setForm({
      title: post.title,
      slug: post.slug,
      category: post.category,
      excerpt: post.excerpt,
      content: post.content,
      coverImage: post.coverImage,
      authorName: post.authorName,
      authorRole: post.authorRole,
      readTime: post.readTime,
      tags: post.tags,
      status: post.status,
      featured: post.featured,
    });
    setTagsText(post.tags.join(', '));
    setPreviewMode(false);
    setEditingId(post.id);
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return blogs.filter((b) => {
      const statusOk = statusFilter === 'all' || b.status === statusFilter;
      const textOk =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.authorName.toLowerCase().includes(q);
      return statusOk && textOk;
    });
  }, [blogs, searchQuery, statusFilter]);

  const handleSave = async (e: React.FormEvent, overrideStatus?: ContentStatus) => {
    e.preventDefault();
    setError(null);

    const payload: BlogPostInput = {
      ...form,
      slug: slugify(form.slug || form.title),
      status: overrideStatus || form.status,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 8),
    };

    if (payload.title.trim().length < 3) {
      setError('Article title must be at least 3 characters.');
      return;
    }
    if (payload.excerpt.trim().length < 10) {
      setError('Excerpt must be at least 10 characters.');
      return;
    }
    if (payload.content.trim().length < 20) {
      setError('Article body must be at least 20 characters.');
      return;
    }

    setSaving(true);
    try {
      if (editingId === 'new') {
        await createBlogPost(payload);
      } else if (editingId) {
        await updateBlogPost(editingId, payload);
      }
      await onChanged();
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save blog post.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteBlogPost(id);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete article.');
    } finally {
      setDeletingId(null);
    }
  };

  const insertSnippet = (snippet: string) => {
    setForm((prev) => ({
      ...prev,
      content: `${prev.content.trimEnd()}\n\n${snippet}`,
    }));
  };

  const handleAiWriteBlog = async () => {
    setError(null);
    setAiSuccess(null);
    setAiWriting(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin sign-in required.');
      const res = await fetch('/api/ai/write-content', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mode: 'blog',
          topic: aiTopic.trim() || form.title.trim() || `${form.category} growth guide for UK businesses`,
          category: form.category,
          details: aiNotes.trim(),
        }),
      });
      const payload = (await res.json()) as {
        data?: {
          title?: string;
          excerpt?: string;
          content?: string;
          readTime?: string;
          tags?: string[];
        };
        error?: string;
      };
      if (!res.ok || !payload.data) {
        throw new Error(payload.error || 'Gemini AI could not generate this article.');
      }
      const d = payload.data;
      setForm((prev) => ({
        ...prev,
        title: d.title || prev.title,
        slug: slugify(d.title || prev.slug || prev.title),
        excerpt: d.excerpt || prev.excerpt,
        content: d.content || prev.content,
        readTime: d.readTime || prev.readTime,
        tags: Array.isArray(d.tags) && d.tags.length > 0 ? d.tags : prev.tags,
      }));
      if (Array.isArray(d.tags) && d.tags.length > 0) {
        setTagsText(d.tags.join(', '));
      }
      setAiSuccess('Gemini AI drafted your headline, SEO excerpt, structured article, and tags!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI blog writing failed.');
    } finally {
      setAiWriting(false);
    }
  };

  if (editingId !== null) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setEditingId(null)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#555B66] hover:text-[#101114] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Blog Posts
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPreviewMode((p) => !p)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E5E7EB] bg-white text-xs font-bold text-[#101114] hover:border-[#101114] cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              {previewMode ? 'Edit Mode' : 'Preview Article'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={(e) => void handleSave(e, 'draft')}
              className="px-4 py-2 rounded-full border border-[#E5E7EB] bg-white text-xs font-bold text-[#101114] hover:border-[#101114] disabled:opacity-50 cursor-pointer"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={(e) => void handleSave(e, 'published')}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#101114] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {editingId === 'new' ? 'Publish Article' : 'Update & Publish'}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}

        {/* ReachWick Gemini AI Blog Writing Assistant */}
        <div className="bg-[#0B0D14] text-white rounded-2xl p-5 border border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FF1935] flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-xs font-extrabold">Write Article with ReachWick Gemini AI</p>
                <p className="text-[11px] text-white/60">
                  Powered by the same Gemini AI engine as your Voice Concierge — enter a topic to generate a full SEO-ready blog post.
                </p>
              </div>
            </div>
            {aiSuccess && (
              <span className="text-[11px] font-bold text-emerald-400">{aiSuccess}</span>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="Topic e.g. Why UK Tradesmen Get 3x More Calls With Full Van Wraps"
              className="md:col-span-5 px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#FF1935]"
            />
            <input
              type="text"
              value={aiNotes}
              onChange={(e) => setAiNotes(e.target.value)}
              placeholder="Optional brief, keywords, or target audience..."
              className="md:col-span-4 px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#FF1935]"
            />
            <button
              type="button"
              disabled={aiWriting}
              onClick={() => void handleAiWriteBlog()}
              className="md:col-span-3 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF1935] text-white text-xs font-bold hover:bg-white hover:text-[#101114] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {aiWriting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {aiWriting ? 'Writing Article...' : 'Generate Blog with AI'}
            </button>
          </div>
        </div>

        <form onSubmit={(e) => void handleSave(e)} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Editor */}
          <div className="lg:col-span-8 space-y-5 bg-white border border-[#E5E7EB] rounded-2xl p-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                Article Headline *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => {
                  const next = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    title: next,
                    slug:
                      editingId === 'new' && !prev.slug
                        ? slugify(next)
                        : prev.slug || slugify(next),
                  }));
                }}
                placeholder="e.g. How UK Fleet Wraps Generate Local Enquiries Year-Round"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm font-semibold focus:outline-none focus:border-[#101114]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                  URL Slug *
                </label>
                <input
                  type="text"
                  required
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                  Category *
                </label>
                <ThemeSelect
                  variant="light"
                  ariaLabel="Article Category"
                  value={form.category}
                  onChange={(val) => setForm({ ...form, category: val })}
                  options={[
                    { value: 'Vehicle Wrap Design', label: 'Vehicle Wrap Design' },
                    { value: 'Web & Conversion', label: 'Web & Conversion' },
                    { value: 'SEO & Growth', label: 'SEO & Growth' },
                    { value: 'Branding', label: 'Branding' },
                    { value: 'Paid Acquisition', label: 'Paid Acquisition' },
                  ]}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                Editorial Excerpt *
              </label>
              <textarea
                rows={2}
                required
                value={form.excerpt}
                onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                placeholder="Short summary displayed on the Insights archive and social share cards..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#101114]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114]">
                  Article Body *
                </label>
                {!previewMode && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => insertSnippet('## Section Heading')}
                      className="px-2.5 py-1 rounded bg-[#F6F7F8] border border-[#E5E7EB] text-[11px] font-semibold text-[#101114] hover:border-[#101114] cursor-pointer"
                    >
                      + H2
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet('### Subheading')}
                      className="px-2.5 py-1 rounded bg-[#F6F7F8] border border-[#E5E7EB] text-[11px] font-semibold text-[#101114] hover:border-[#101114] cursor-pointer"
                    >
                      + H3
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet('- First bullet point\n- Second bullet point')}
                      className="px-2.5 py-1 rounded bg-[#F6F7F8] border border-[#E5E7EB] text-[11px] font-semibold text-[#101114] hover:border-[#101114] cursor-pointer"
                    >
                      + List
                    </button>
                  </div>
                )}
              </div>

              {previewMode ? (
                <div className="border border-[#E5E7EB] rounded-xl p-6 bg-[#F6F7F8]/50 min-h-[320px]">
                  <EditorialRenderer content={form.content} />
                </div>
              ) : (
                <textarea
                  rows={14}
                  required
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-[#E5E7EB] text-sm font-mono leading-relaxed focus:outline-none focus:border-[#101114]"
                />
              )}
            </div>
          </div>

          {/* Right Meta & Media */}
          <div className="lg:col-span-4 space-y-5">
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#101114]">
                  Featured Cover Image
                </h3>
                <button
                  type="button"
                  onClick={() => setMediaOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF1935] hover:underline cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  AI Studio / Library
                </button>
              </div>
              {form.coverImage && (
                <div className="aspect-[16/10] rounded-xl overflow-hidden bg-[#101114] border border-[#E5E7EB]">
                  <MediaImage src={form.coverImage} alt="Blog cover preview" />
                </div>
              )}
              <input
                type="text"
                value={form.coverImage}
                onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] text-xs font-mono"
              />
            </div>

            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#101114]">
                Author & Metadata
              </h3>
              <div>
                <label className="block text-[11px] font-semibold text-[#555B66] mb-1">
                  Author Name
                </label>
                <input
                  type="text"
                  required
                  value={form.authorName}
                  onChange={(e) => setForm({ ...form, authorName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#555B66] mb-1">
                  Author Role
                </label>
                <input
                  type="text"
                  required
                  value={form.authorRole}
                  onChange={(e) => setForm({ ...form, authorRole: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#555B66] mb-1">
                  Read Time
                </label>
                <input
                  type="text"
                  value={form.readTime}
                  onChange={(e) => setForm({ ...form, readTime: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#555B66] mb-1">
                  Topic Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] text-sm"
                />
              </div>
              <label className="flex items-center gap-2.5 pt-2 border-t border-[#E5E7EB] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="w-4 h-4 accent-[#FF1935]"
                />
                <span className="text-xs font-semibold text-[#101114]">
                  Highlight as Featured Insight
                </span>
              </label>
            </div>
          </div>
        </form>

        <ImageStudioModal
          open={mediaOpen}
          initialSourceUrl={form.coverImage}
          onClose={() => setMediaOpen(false)}
          onSelect={(url) => setForm((prev) => ({ ...prev, coverImage: url }))}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-[#555B66] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-[#E5E7EB] bg-white focus:outline-none focus:border-[#101114]"
            />
          </div>
          <div className="inline-flex bg-white border border-[#E5E7EB] rounded-xl p-1">
            {(['all', 'published', 'draft'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#101114] text-white'
                    : 'text-[#555B66] hover:text-[#101114]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#101114] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Blog Post
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-base font-bold text-[#101114]">No blog posts in database yet</p>
            <p className="text-sm text-[#555B66]">
              Click “New Blog Post” to publish your first article or seed starter insights from
              Overview.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F6F7F8] text-[11px] font-bold uppercase tracking-[0.1em] text-[#555B66]">
                  <th className="py-3.5 px-5">Article</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Author</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-sm">
                {filtered.map((post) => (
                  <tr key={post.id} className="hover:bg-[#F6F7F8]/60">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-10 rounded-lg overflow-hidden bg-[#101114] shrink-0">
                          <MediaImage src={post.coverImage} alt={post.title} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-[#101114] truncate max-w-xs">{post.title}</p>
                          <p className="text-xs text-[#555B66]">
                            {post.readTime} · {formatRecordDate(post.createdAt)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-[#555B66]">
                      {post.category}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#101114]">{post.authorName}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-bold uppercase ${
                          post.status === 'published' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {post.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {post.status === 'published' && (
                          <Link
                            to={`/insights/${post.slug}`}
                            title="View Live"
                            className="p-2 rounded-lg border border-[#E5E7EB] text-[#555B66] hover:text-[#101114] hover:border-[#101114]"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(post)}
                          title="Edit Article"
                          className="p-2 rounded-lg border border-[#E5E7EB] text-[#101114] hover:border-[#101114] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === post.id}
                          onClick={() => void handleDelete(post.id)}
                          title="Delete Article"
                          className="p-2 rounded-lg border border-[#E5E7EB] text-red-600 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                        >
                          {deletingId === post.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
