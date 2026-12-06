import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Columns2,
  ExternalLink,
  Images,
  Loader2,
  Pencil,
  Plus,
  Receipt,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { ContentStatus, ProjectInput, ProjectRecord } from '../../types/cms';
import { createProject, deleteProject, slugify, updateProject } from '../../lib/cmsService';
import { BRAND_ASSETS } from '../../data/agencyData';
import { MediaImage } from '../../components/MediaImage';
import { ImageStudioModal } from '../../components/admin/MediaStudioPanel';
import { Link } from '../../hooks/useRouter';
import { auth } from '../../lib/firebase';
import { ThemeSelect } from '../../components/ThemeSelect';

interface AdminProjectsProps {
  projects: ProjectRecord[];
  onChanged: () => Promise<void>;
}

const EMPTY_PROJECT: ProjectInput = {
  title: '',
  slug: '',
  category: 'Vehicle Wrap',
  client: '',
  industry: 'Trades & Fleet Services',
  year: String(new Date().getFullYear()),
  estimatedCost: '£1,800 – £3,400',
  enableBeforeAfter: true,
  summary: '',
  overview: '',
  challenge: '',
  approach: '',
  solution: '',
  results: [],
  deliverables: [],
  services: ['Vehicle Wrap Design'],
  coverImage: BRAND_ASSETS.wrapAfter,
  beforeImage: '',
  afterImage: '',
  galleryImages: [],
  status: 'published',
  featured: false,
};

export function AdminProjects({ projects, onChanged }: AdminProjectsProps) {
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState<ProjectInput>(EMPTY_PROJECT);
  const [resultsText, setResultsText] = useState('');
  const [deliverablesText, setDeliverablesText] = useState('');
  const [servicesText, setServicesText] = useState('');
  const [galleryList, setGalleryList] = useState<string[]>([]);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ContentStatus>('all');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [imagePickerField, setImagePickerField] = useState<
    'coverImage' | 'beforeImage' | 'afterImage' | 'galleryAppend' | null
  >(null);
  const [aiBrief, setAiBrief] = useState('');
  const [aiDetails, setAiDetails] = useState('');
  const [aiWriting, setAiWriting] = useState(false);
  const [aiSuccess, setAiSuccess] = useState<string | null>(null);

  const openNew = () => {
    setError(null);
    setForm(EMPTY_PROJECT);
    setResultsText('');
    setDeliverablesText('');
    setServicesText('Vehicle Wrap Design');
    setGalleryList([]);
    setNewGalleryUrl('');
    setEditingId('new');
  };

  const openEdit = (p: ProjectRecord) => {
    setError(null);
    setForm({
      title: p.title,
      slug: p.slug,
      category: p.category,
      client: p.client,
      industry: p.industry,
      year: p.year,
      estimatedCost: p.estimatedCost || '',
      enableBeforeAfter:
        typeof p.enableBeforeAfter === 'boolean'
          ? p.enableBeforeAfter
          : Boolean(p.beforeImage && p.afterImage),
      summary: p.summary,
      overview: p.overview,
      challenge: p.challenge,
      approach: p.approach,
      solution: p.solution,
      results: p.results,
      deliverables: p.deliverables,
      services: p.services,
      coverImage: p.coverImage,
      beforeImage: p.beforeImage,
      afterImage: p.afterImage,
      galleryImages: p.galleryImages,
      status: p.status,
      featured: p.featured,
    });
    setResultsText(p.results.join('\n'));
    setDeliverablesText(p.deliverables.join('\n'));
    setServicesText(p.services.join(', '));
    setGalleryList(p.galleryImages.filter(Boolean));
    setNewGalleryUrl('');
    setEditingId(p.id);
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const statusOk = statusFilter === 'all' || p.status === statusFilter;
      const textOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.client.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return statusOk && textOk;
    });
  }, [projects, searchQuery, statusFilter]);

  const addGalleryUrlManual = () => {
    const trimmed = newGalleryUrl.trim();
    if (!trimmed) return;
    if (galleryList.length >= 10) {
      setError('Maximum of 10 gallery images per project.');
      return;
    }
    setGalleryList((prev) => [...prev, trimmed]);
    setNewGalleryUrl('');
  };

  const removeGalleryIndex = (idx: number) => {
    setGalleryList((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent, overrideStatus?: ContentStatus) => {
    e.preventDefault();
    setError(null);

    const payload: ProjectInput = {
      ...form,
      slug: slugify(form.slug || form.title),
      status: overrideStatus || form.status,
      estimatedCost: form.estimatedCost.trim(),
      enableBeforeAfter: Boolean(form.enableBeforeAfter),
      results: resultsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 6),
      deliverables: deliverablesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 12),
      services: servicesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 8),
      galleryImages: galleryList
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10),
    };

    if (payload.title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }
    if (payload.summary.trim().length < 10) {
      setError('Summary must be at least 10 characters.');
      return;
    }
    if (payload.overview.trim().length < 10) {
      setError('Overview must be at least 10 characters.');
      return;
    }
    if (payload.enableBeforeAfter && (!payload.beforeImage.trim() || !payload.afterImage.trim())) {
      setError(
        'Before & After Drag View is enabled — please provide both a Before Image and an After Image (or toggle it off).'
      );
      return;
    }

    setSaving(true);
    try {
      if (editingId === 'new') {
        await createProject(payload);
      } else if (editingId) {
        await updateProject(editingId, payload);
      }
      await onChanged();
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteProject(id);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete project.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleAiWriteProject = async () => {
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
          mode: 'project',
          topic: aiBrief.trim() || form.title.trim() || `${form.category} transformation case study`,
          category: form.category,
          details: aiDetails.trim(),
        }),
      });
      const payload = (await res.json()) as {
        data?: {
          title?: string;
          client?: string;
          industry?: string;
          estimatedCost?: string;
          summary?: string;
          overview?: string;
          challenge?: string;
          approach?: string;
          solution?: string;
          results?: string[];
          deliverables?: string[];
          services?: string[];
        };
        error?: string;
      };
      if (!res.ok || !payload.data) {
        throw new Error(payload.error || 'Gemini AI could not generate this case study.');
      }
      const d = payload.data;
      setForm((prev) => ({
        ...prev,
        title: d.title || prev.title,
        slug: slugify(d.title || prev.slug || prev.title),
        client: d.client || prev.client,
        industry: d.industry || prev.industry,
        estimatedCost: d.estimatedCost || prev.estimatedCost,
        summary: d.summary || prev.summary,
        overview: d.overview || prev.overview,
        challenge: d.challenge || prev.challenge,
        approach: d.approach || prev.approach,
        solution: d.solution || prev.solution,
      }));
      if (Array.isArray(d.results)) setResultsText(d.results.join('\n'));
      if (Array.isArray(d.deliverables)) setDeliverablesText(d.deliverables.join('\n'));
      if (Array.isArray(d.services)) setServicesText(d.services.join(', '));
      setAiSuccess('Gemini AI populated title, cost estimate, full case study narrative, results & deliverables!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI project writing failed.');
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
            Back to Projects
          </button>
          <div className="flex items-center gap-2.5">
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
              {editingId === 'new' ? 'Publish Project' : 'Update & Publish'}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}

        {/* ReachWick Gemini AI Project Case Study Writer */}
        <div className="bg-[#0B0D14] text-white rounded-2xl p-5 border border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FF1935] flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-xs font-extrabold">Auto-Write Case Study with ReachWick Gemini AI</p>
                <p className="text-[11px] text-white/60">
                  Describe the client project and Gemini fills in estimated cost, overview, challenge, approach, solution, results &amp; deliverables.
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
              value={aiBrief}
              onChange={(e) => setAiBrief(e.target.value)}
              placeholder="Project idea e.g. 6-van Ford Transit full wrap + conversion site for London HVAC brand"
              className="md:col-span-5 px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#FF1935]"
            />
            <input
              type="text"
              value={aiDetails}
              onChange={(e) => setAiDetails(e.target.value)}
              placeholder="Optional client name, goals, or key metrics..."
              className="md:col-span-4 px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#FF1935]"
            />
            <button
              type="button"
              disabled={aiWriting}
              onClick={() => void handleAiWriteProject()}
              className="md:col-span-3 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF1935] text-white text-xs font-bold hover:bg-white hover:text-[#101114] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {aiWriting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {aiWriting ? 'Writing Case Study...' : 'Fill Project with AI'}
            </button>
          </div>
        </div>

        <form onSubmit={(e) => void handleSave(e)} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Content Column */}
          <div className="lg:col-span-8 space-y-5 bg-white border border-[#E5E7EB] rounded-2xl p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                  Project Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      title: nextTitle,
                      slug:
                        editingId === 'new' && !prev.slug
                          ? slugify(nextTitle)
                          : prev.slug || slugify(nextTitle),
                    }));
                  }}
                  placeholder="e.g. Apex Fleet Ford Transit Commercial Wrap"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#101114]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                  URL Slug *
                </label>
                <input
                  type="text"
                  required
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
                  placeholder="apex-fleet-transit-wrap"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] font-mono text-xs focus:outline-none focus:border-[#101114]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                  Category *
                </label>
                <ThemeSelect
                  variant="light"
                  ariaLabel="Project Category"
                  value={form.category}
                  onChange={(val) => setForm({ ...form, category: val })}
                  options={[
                    { value: 'Vehicle Wrap', label: 'Vehicle Wrap' },
                    { value: 'Web & Software', label: 'Web & Software' },
                    { value: 'Brand Identity', label: 'Brand Identity' },
                    { value: 'Graphic Design', label: 'Graphic Design' },
                    { value: 'SEO & Growth', label: 'SEO & Growth' },
                    { value: 'Marketing & Ads', label: 'Marketing & Ads' },
                    { value: 'Growth Retainer', label: 'Growth Retainer' },
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                  Client Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.client}
                  onChange={(e) => setForm({ ...form, client: e.target.value })}
                  placeholder="Rapid Flow Plumbing"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#101114]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5 flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5 text-[#FF1935]" />
                  Estimated Cost Idea *
                </label>
                <input
                  type="text"
                  value={form.estimatedCost}
                  onChange={(e) => setForm({ ...form, estimatedCost: e.target.value })}
                  placeholder="e.g. £1,800 – £3,400"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] font-mono text-sm font-semibold focus:outline-none focus:border-[#FF1935]"
                />
              </div>

              <div className="sm:col-span-2 grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                    Industry *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.industry}
                    onChange={(e) => setForm({ ...form, industry: e.target.value })}
                    placeholder="Trades & Fleet"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#101114]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                    Year
                  </label>
                  <input
                    type="text"
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: e.target.value })}
                    placeholder="2026"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] font-mono text-sm"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                Card Summary (1–2 sentences) *
              </label>
              <textarea
                rows={2}
                required
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                placeholder="Concise summary displayed on the portfolio card and hero..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#101114]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                Project Overview *
              </label>
              <textarea
                rows={4}
                required
                value={form.overview}
                onChange={(e) => setForm({ ...form, overview: e.target.value })}
                placeholder="Full commercial context and goals of the engagement..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#101114]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                  Challenge
                </label>
                <textarea
                  rows={4}
                  value={form.challenge}
                  onChange={(e) => setForm({ ...form, challenge: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs focus:outline-none focus:border-[#101114]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                  Approach
                </label>
                <textarea
                  rows={4}
                  value={form.approach}
                  onChange={(e) => setForm({ ...form, approach: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs focus:outline-none focus:border-[#101114]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                  Solution
                </label>
                <textarea
                  rows={4}
                  value={form.solution}
                  onChange={(e) => setForm({ ...form, solution: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs focus:outline-none focus:border-[#101114]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                  Measured Results (one per line, max 6)
                </label>
                <textarea
                  rows={4}
                  value={resultsText}
                  onChange={(e) => setResultsText(e.target.value)}
                  placeholder="+184% inbound enquiries&#10;14 vans wrapped"
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs focus:outline-none focus:border-[#101114]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                  Deliverables (one per line, max 12)
                </label>
                <textarea
                  rows={4}
                  value={deliverablesText}
                  onChange={(e) => setDeliverablesText(e.target.value)}
                  placeholder="Fleet Livery Concept&#10;RIP-Ready Print Files"
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs focus:outline-none focus:border-[#101114]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                Services Tags (comma-separated)
              </label>
              <input
                type="text"
                value={servicesText}
                onChange={(e) => setServicesText(e.target.value)}
                placeholder="Vehicle Wrap Design, Design & Branding"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
              />
            </div>
          </div>

          {/* Right Media & Publishing Column */}
          <div className="lg:col-span-4 space-y-5">
            {/* Cover Image */}
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#101114]">
                  Cover Image
                </h3>
                <button
                  type="button"
                  onClick={() => setImagePickerField('coverImage')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF1935] hover:underline cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  AI Studio / Library
                </button>
              </div>
              {form.coverImage && (
                <div className="aspect-[16/10] rounded-xl overflow-hidden bg-[#101114] border border-[#E5E7EB]">
                  <MediaImage src={form.coverImage} alt="Project cover preview" />
                </div>
              )}
              <input
                type="text"
                value={form.coverImage}
                onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
                placeholder="/uploads/... or image URL"
                className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] text-xs font-mono"
              />
            </div>

            {/* Interactive Before & After Drag View Toggle + Pickers */}
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#101114] flex items-center gap-1.5">
                    <Columns2 className="w-3.5 h-3.5 text-[#FF1935]" />
                    Before &amp; After Drag View
                  </h3>
                  <p className="text-[11px] text-[#555B66] mt-0.5">
                    Toggle ON for Vehicle Wrap, Web Design, or Graphic Design drag comparison.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.enableBeforeAfter}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      enableBeforeAfter: !prev.enableBeforeAfter,
                    }))
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
                    form.enableBeforeAfter ? 'bg-[#FF1935]' : 'bg-[#D1D5DB]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform mt-0.5 ${
                      form.enableBeforeAfter ? 'translate-x-5.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              {form.enableBeforeAfter && (
                <div className="space-y-4 pt-3 border-t border-[#E5E7EB]">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#101114]">Before Image *</span>
                      <button
                        type="button"
                        onClick={() => setImagePickerField('beforeImage')}
                        className="text-xs font-semibold text-[#FF1935] hover:underline cursor-pointer"
                      >
                        AI / Upload / Pick
                      </button>
                    </div>
                    {form.beforeImage && (
                      <div className="aspect-[16/9] rounded-lg overflow-hidden bg-[#101114] border border-[#E5E7EB]">
                        <MediaImage src={form.beforeImage} alt="Before preview" />
                      </div>
                    )}
                    <input
                      type="text"
                      value={form.beforeImage}
                      onChange={(e) => setForm({ ...form, beforeImage: e.target.value })}
                      placeholder="Before image URL..."
                      className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] text-xs font-mono"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#101114]">After Image *</span>
                      <button
                        type="button"
                        onClick={() => setImagePickerField('afterImage')}
                        className="text-xs font-semibold text-[#FF1935] hover:underline cursor-pointer"
                      >
                        AI / Upload / Pick
                      </button>
                    </div>
                    {form.afterImage && (
                      <div className="aspect-[16/9] rounded-lg overflow-hidden bg-[#101114] border border-[#E5E7EB]">
                        <MediaImage src={form.afterImage} alt="After preview" />
                      </div>
                    )}
                    <input
                      type="text"
                      value={form.afterImage}
                      onChange={(e) => setForm({ ...form, afterImage: e.target.value })}
                      placeholder="After image URL..."
                      className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] text-xs font-mono"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Visual Multi-Image Gallery Manager */}
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#101114] flex items-center gap-1.5">
                  <Images className="w-3.5 h-3.5 text-[#FF1935]" />
                  Project Gallery ({galleryList.length}/10)
                </h3>
                <button
                  type="button"
                  disabled={galleryList.length >= 10}
                  onClick={() => setImagePickerField('galleryAppend')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF1935] hover:underline disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Visual
                </button>
              </div>

              {galleryList.length > 0 ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {galleryList.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="group relative aspect-[16/10] rounded-xl overflow-hidden bg-[#101114] border border-[#E5E7EB]"
                    >
                      <MediaImage src={url} alt={`Gallery item ${idx + 1}`} />
                      <button
                        type="button"
                        onClick={() => removeGalleryIndex(idx)}
                        title="Remove image"
                        className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/80 text-white hover:bg-[#FF1935] transition-colors cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-[#555B66] bg-[#F6F7F8] rounded-xl p-3 border border-dashed border-[#D5DAE2]">
                  Add multiple project angles, mockups, or screenshots for the single-project
                  lightbox gallery.
                </p>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newGalleryUrl}
                  onChange={(e) => setNewGalleryUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addGalleryUrlManual();
                    }
                  }}
                  placeholder="Paste image URL & click Add"
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[#E5E7EB] text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={addGalleryUrlManual}
                  className="px-3 py-2 rounded-lg bg-[#101114] text-white text-xs font-bold hover:bg-[#FF1935] transition-colors cursor-pointer shrink-0"
                >
                  Add
                </button>
              </div>

              <label className="flex items-center gap-2.5 pt-3 border-t border-[#E5E7EB] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="w-4 h-4 accent-[#FF1935]"
                />
                <span className="text-xs font-semibold text-[#101114]">
                  Feature on ReachWick Homepage
                </span>
              </label>
            </div>
          </div>
        </form>

        <ImageStudioModal
          open={imagePickerField !== null}
          initialSourceUrl={
            imagePickerField === 'coverImage'
              ? form.coverImage
              : imagePickerField === 'beforeImage'
                ? form.beforeImage
                : imagePickerField === 'afterImage'
                  ? form.afterImage
                  : ''
          }
          onClose={() => setImagePickerField(null)}
          onSelect={(url) => {
            if (imagePickerField === 'galleryAppend') {
              setGalleryList((prev) => (prev.length < 10 ? [...prev, url] : prev));
            } else if (imagePickerField) {
              setForm((prev) => ({ ...prev, [imagePickerField]: url }));
            }
          }}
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
              placeholder="Search projects..."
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
          New Project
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
            <p className="text-base font-bold text-[#101114]">No projects in database yet</p>
            <p className="text-sm text-[#555B66]">
              Click “New Project” to publish your first case study or seed starter projects from
              Overview.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F6F7F8] text-[11px] font-bold uppercase tracking-[0.1em] text-[#555B66]">
                  <th className="py-3.5 px-5">Project</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Est. Cost</th>
                  <th className="py-3.5 px-4">Features</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-sm">
                {filtered.map((p) => {
                  const hasBA =
                    (p.enableBeforeAfter ?? Boolean(p.beforeImage && p.afterImage)) &&
                    Boolean(p.beforeImage && p.afterImage);

                  return (
                    <tr key={p.id} className="hover:bg-[#F6F7F8]/60">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-10 rounded-lg overflow-hidden bg-[#101114] shrink-0">
                            <MediaImage src={p.coverImage} alt={p.title} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-[#101114] truncate max-w-xs">{p.title}</p>
                            <p className="text-xs font-mono text-[#555B66] truncate max-w-xs">
                              /work/{p.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-[#555B66]">
                        {p.category}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono font-bold text-[#101114]">
                        {p.estimatedCost || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          {hasBA && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FF1935]/10 text-[#FF1935] text-[10px] font-bold">
                              <Columns2 className="w-3 h-3" />
                              B/A
                            </span>
                          )}
                          {p.galleryImages.length > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F1F3F7] text-[#353A44] text-[10px] font-bold">
                              <Images className="w-3 h-3" />
                              {p.galleryImages.length}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs font-bold uppercase ${
                            p.status === 'published' ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {p.status === 'published' && (
                            <Link
                              to={`/work/${p.slug}`}
                              title="View Live"
                              className="p-2 rounded-lg border border-[#E5E7EB] text-[#555B66] hover:text-[#101114] hover:border-[#101114]"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            title="Edit Project"
                            className="p-2 rounded-lg border border-[#E5E7EB] text-[#101114] hover:border-[#101114] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === p.id}
                            onClick={() => void handleDelete(p.id)}
                            title="Delete Project"
                            className="p-2 rounded-lg border border-[#E5E7EB] text-red-600 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                          >
                            {deletingId === p.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
