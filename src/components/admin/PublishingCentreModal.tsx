import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FileCode2,
  Globe,
  History,
  Layers,
  Loader2,
  Rocket,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { auth } from '../../lib/firebase';
import {
  recordPublishingHistoryToFirestore,
  syncPublishedRuntimeToFirestore,
} from '../../lib/cmsService';
import type {
  PublishedRuntimeBundle,
  PublishingCenterOverview,
  PublishingEventLog,
  RuntimeEditOperation,
  SeoOverrideConfig,
  StudioDraftWorkspace,
} from '../../types/runtimeEditing';

interface PublishingCentreModalProps {
  open: boolean;
  onClose: () => void;
  activePagePath: string;
  draftOperations: RuntimeEditOperation[];
  seoOverrides: SeoOverrideConfig[];
  onSaveDraft: (nextSeoOverrides?: SeoOverrideConfig[]) => Promise<boolean>;
  onDiscardDraft: () => Promise<void>;
  onPublishedOrRolledBack: (payload: {
    published: PublishedRuntimeBundle;
    workspace: StudioDraftWorkspace;
  }) => void;
  onOpenVersionHistory?: () => void;
}

type ModalTab = 'overview' | 'review' | 'seo' | 'history';

export function PublishingCentreModal({
  open,
  onClose,
  activePagePath,
  draftOperations,
  seoOverrides,
  onSaveDraft,
  onDiscardDraft,
  onPublishedOrRolledBack,
  onOpenVersionHistory,
}: PublishingCentreModalProps) {
  const [tab, setTab] = useState<ModalTab>('overview');
  const [overview, setOverview] = useState<PublishingCenterOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [liveEvents, setLiveEvents] = useState<PublishingEventLog[]>([]);
  const [selectedOpIds, setSelectedOpIds] = useState<string[]>([]);
  const [explicitApproved, setExplicitApproved] = useState(false);

  // SEO override editor state for current page
  const currentSeo = useMemo(
    () =>
      seoOverrides.find(
        (s) => (s.pagePath.replace(/\/+$/, '') || '/') === (activePagePath.replace(/\/+$/, '') || '/')
      ) || { pagePath: activePagePath, title: '', description: '', ogTitle: '', ogDescription: '' },
    [seoOverrides, activePagePath]
  );
  const [seoTitle, setSeoTitle] = useState(currentSeo.title || '');
  const [seoDesc, setSeoDesc] = useState(currentSeo.description || '');
  const [seoOgTitle, setSeoOgTitle] = useState(currentSeo.ogTitle || '');
  const [seoOgDesc, setSeoOgDesc] = useState(currentSeo.ogDescription || '');

  useEffect(() => {
    setSeoTitle(currentSeo.title || '');
    setSeoDesc(currentSeo.description || '');
    setSeoOgTitle(currentSeo.ogTitle || '');
    setSeoOgDesc(currentSeo.ogDescription || '');
  }, [currentSeo]);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin sign-in required.');
      const res = await fetch('/api/studio/publishing/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as PublishingCenterOverview & { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Failed to load Publishing Centre (HTTP ${res.status})`);
      }
      setOverview(data);
      setSelectedOpIds(data.workspace.operations.map((o) => o.id));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load Publishing Centre.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setSuccessMsg('');
      setErrorMsg('');
      setExplicitApproved(false);
      void fetchOverview();
    }
  }, [open, fetchOverview]);

  if (!open) return null;

  const handleSaveDraftClick = async () => {
    setBusyAction('save');
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const saved = await onSaveDraft();
      if (saved) {
        await fetchOverview();
        setSuccessMsg('Draft workspace saved persistently to the backend.');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveSeoDraft = async () => {
    setBusyAction('seo');
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const norm = activePagePath.replace(/\/+$/, '') || '/';
      const others = seoOverrides.filter((s) => (s.pagePath.replace(/\/+$/, '') || '/') !== norm);
      const nextEntry: SeoOverrideConfig = {
        pagePath: norm,
        title: seoTitle.trim() || undefined,
        description: seoDesc.trim() || undefined,
        ogTitle: seoOgTitle.trim() || undefined,
        ogDescription: seoOgDesc.trim() || undefined,
      };
      const hasAny = Boolean(nextEntry.title || nextEntry.description || nextEntry.ogTitle || nextEntry.ogDescription);
      const nextList = hasAny ? [...others, nextEntry] : others;
      const saved = await onSaveDraft(nextList);
      if (saved) {
        await fetchOverview();
        setSuccessMsg(`SEO metadata draft saved for ${norm}. Ready to publish with zero builds.`);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const executePublish = async (scope: 'all' | 'page' | 'selected') => {
    if (!explicitApproved) {
      setErrorMsg('Please check the explicit administrator approval box before publishing to the live website.');
      setTab('review');
      return;
    }
    setBusyAction(`publish_${scope}`);
    setErrorMsg('');
    setSuccessMsg('');
    setLiveEvents([]);
    try {
      // Ensure latest in-memory draft edits are persisted before atomic publish
      await onSaveDraft();
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin sign-in required.');

      const res = await fetch('/api/studio/publish', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          scope,
          pagePath: scope === 'page' ? activePagePath : undefined,
          selectedOperationIds: scope === 'selected' ? selectedOpIds : undefined,
          explicitApproval: true,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        published?: PublishedRuntimeBundle;
        workspace?: StudioDraftWorkspace;
        record?: {
          releaseId: string;
          revision: number;
          previousRevision: number;
          workspaceId: string;
          modificationSummary: string;
          modifiedPages: string[];
          status: 'published' | 'rolled_back' | 'failed';
          buildCount: number;
        };
        events?: PublishingEventLog[];
      };
      if (Array.isArray(data.events)) setLiveEvents(data.events);
      if (!res.ok || !data.ok || !data.published || !data.workspace) {
        throw new Error(data.error || `Publishing failed (HTTP ${res.status})`);
      }

      // Non-blocking Firestore mirror for published runtime & immutable release record
      void syncPublishedRuntimeToFirestore(data.published);
      if (data.record) {
        void recordPublishingHistoryToFirestore(data.record);
      }

      onPublishedOrRolledBack({ published: data.published, workspace: data.workspace });
      setExplicitApproved(false);
      setSuccessMsg(
        `Published live revision v${data.published.revision} (${data.published.releaseId}) directly with 0 production builds.`
      );
      await fetchOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Publishing failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRollback = async (targetRevision?: number) => {
    setBusyAction('rollback');
    setErrorMsg('');
    setSuccessMsg('');
    setLiveEvents([]);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin sign-in required.');
      const res = await fetch('/api/studio/publish/rollback', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ targetRevision }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        published?: PublishedRuntimeBundle;
        workspace?: StudioDraftWorkspace;
        record?: {
          releaseId: string;
          revision: number;
          previousRevision: number;
          workspaceId: string;
          modificationSummary: string;
          modifiedPages: string[];
          status: 'published' | 'rolled_back' | 'failed';
          buildCount: number;
        };
        events?: PublishingEventLog[];
      };
      if (Array.isArray(data.events)) setLiveEvents(data.events);
      if (!res.ok || !data.ok || !data.published || !data.workspace) {
        throw new Error(data.error || 'Emergency rollback failed.');
      }
      void syncPublishedRuntimeToFirestore(data.published);
      if (data.record) void recordPublishingHistoryToFirestore(data.record);
      onPublishedOrRolledBack({ published: data.published, workspace: data.workspace });
      setSuccessMsg(
        `Emergency rollback activated v${data.published.revision} with 0 production builds. Customer data untouched.`
      );
      await fetchOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Rollback failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDiscard = async () => {
    setBusyAction('discard');
    setErrorMsg('');
    try {
      await onDiscardDraft();
      await fetchOverview();
      setSuccessMsg('Active draft workspace discarded cleanly. Live website remains unchanged.');
    } finally {
      setBusyAction(null);
    }
  };

  const validation = overview?.validation;
  const published = overview?.published;
  const pendingCount = draftOperations.length + seoOverrides.length;
  const pageOpsCount = draftOperations.filter(
    (o) => (o.targetPageId.replace(/\/+$/, '') || '/') === (activePagePath.replace(/\/+$/, '') || '/')
  ).length;

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[90vh] bg-white rounded-2xl border border-[#E5E7EB] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#101114] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Rocket className="w-4 h-4 text-[#FF1935]" />
              <h2 className="text-base font-extrabold tracking-tight">
                No-Build Runtime Publishing Centre
              </h2>
              {published && (
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-white/10 text-white">
                  Live v{published.revision}
                </span>
              )}
            </div>
            <p className="text-xs text-white/65 mt-0.5">
              Publish validated runtime edits directly to the live website with zero production builds and automatic pre-publish backups.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onOpenVersionHistory && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenVersionHistory();
                }}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                Version History
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Close Publishing Centre"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 border-b border-[#E5E7EB] bg-[#F8F9FB] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'overview', label: 'Overview & Status' },
                { id: 'review', label: `Pre-Publishing Review (${pendingCount})` },
                { id: 'seo', label: `SEO Metadata (${activePagePath})` },
                { id: 'history', label: `History & Rollback (${overview?.history.length || 0})` },
              ] as Array<{ id: ModalTab; label: string }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'border-[#FF1935] text-[#101114]'
                    : 'border-transparent text-[#555B66] hover:text-[#101114]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-[#555B66] hover:text-[#101114] inline-flex items-center gap-1 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            Preview Changes
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2.5">
              <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}
          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {loading && !overview ? (
            <div className="py-16 flex items-center justify-center gap-2.5 text-sm text-[#555B66]">
              <Loader2 className="w-4 h-4 animate-spin text-[#FF1935]" />
              Loading live publishing state...
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {tab === 'overview' && overview && validation && (
                <div className="space-y-5">
                  {/* Build Requirement Status Banner */}
                  <div
                    className={`p-4 rounded-xl border flex items-start justify-between gap-4 ${
                      validation.buildRequired
                        ? 'bg-amber-50 border-amber-200 text-amber-950'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {validation.buildRequired ? (
                        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      ) : (
                        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-sm font-extrabold">{validation.buildStatusLabel}</p>
                        <p className="text-xs opacity-80 mt-0.5">
                          Runtime changes: {validation.summary.runtimeChangesCount} · Source-code changes:{' '}
                          {validation.summary.sourceCodeChangesCount} · Validation checks passed:{' '}
                          {validation.checks.filter((c) => c.passed).length}/{validation.checks.length}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded bg-white/80 border border-black/10 shrink-0">
                      Build Count: 0
                    </span>
                  </div>

                  {/* Key Metrics Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB]">
                      <p className="text-[11px] font-semibold text-[#555B66]">Current Published</p>
                      <p className="text-lg font-extrabold text-[#101114] tabular-nums mt-0.5">
                        v{overview.published.revision}
                      </p>
                      <p className="text-[11px] text-[#555B66] truncate">{overview.published.releaseId}</p>
                    </div>
                    <div className="p-3.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB]">
                      <p className="text-[11px] font-semibold text-[#555B66]">Pending Draft Edits</p>
                      <p className="text-lg font-extrabold text-[#FF1935] tabular-nums mt-0.5">
                        {pendingCount}
                      </p>
                      <p className="text-[11px] text-[#555B66] truncate">{overview.workspace.name}</p>
                    </div>
                    <div className="p-3.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB]">
                      <p className="text-[11px] font-semibold text-[#555B66]">Modified Pages</p>
                      <p className="text-lg font-extrabold text-[#101114] tabular-nums mt-0.5">
                        {validation.summary.modifiedPages.length}
                      </p>
                      <p className="text-[11px] text-[#555B66] truncate">
                        {validation.summary.modifiedPages.join(', ') || 'None'}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB]">
                      <p className="text-[11px] font-semibold text-[#555B66]">Last Published</p>
                      <p className="text-xs font-bold text-[#101114] mt-1">
                        {overview.published.revision > 0
                          ? new Date(overview.published.publishedAt).toLocaleString()
                          : 'Baseline (v0)'}
                      </p>
                      <p className="text-[11px] text-[#555B66] truncate">
                        Global mods: {validation.summary.globalModifications}
                      </p>
                    </div>
                  </div>

                  {/* Validation Checklist + Runtime Artifacts */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="border border-[#E5E7EB] rounded-xl p-4 space-y-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#555B66]">
                        Pre-Publish Safety Checks
                      </h3>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {validation.checks.map((chk) => (
                          <div key={chk.name} className="flex items-start gap-2 text-xs">
                            {chk.passed ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                            )}
                            <div>
                              <span className="font-semibold text-[#101114]">{chk.name}:</span>{' '}
                              <span className="text-[#555B66]">{chk.detail}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="border border-[#E5E7EB] rounded-xl p-4 space-y-2.5">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#555B66]">
                        Atomic Runtime Files (Hostinger-Ready)
                      </h3>
                      <div className="space-y-1.5">
                        {overview.runtimeFiles.map((f) => (
                          <div
                            key={f}
                            className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-[#F8F9FB] border border-[#E5E7EB]"
                          >
                            <span className="font-mono text-[#101114] flex items-center gap-1.5">
                              <FileCode2 className="w-3.5 h-3.5 text-[#555B66]" />/{f}
                            </span>
                            <span className="text-[10px] font-bold text-emerald-700">VALIDATED</span>
                          </div>
                        ))}
                      </div>
                      <p className="text-[11px] text-[#555B66]">
                        Modified components:{' '}
                        <span className="font-mono">
                          {validation.summary.modifiedComponents.slice(0, 5).join(', ') || 'None'}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* PRE-PUBLISHING REVIEW TAB */}
              {tab === 'review' && overview && validation && (
                <div className="space-y-4">
                  {validation.classifiedChanges.length === 0 && seoOverrides.length === 0 ? (
                    <div className="py-10 text-center border border-dashed border-[#D4D8E0] rounded-xl text-xs text-[#555B66]">
                      No pending draft changes yet. Make visual edits in AI Website Studio or add SEO metadata first.
                    </div>
                  ) : (
                    <>
                      <div className="border border-[#E5E7EB] rounded-xl overflow-hidden">
                        <div className="px-4 py-2.5 bg-[#F8F9FB] border-b border-[#E5E7EB] flex items-center justify-between text-xs font-bold text-[#101114]">
                          <span>Pending Runtime Modifications ({validation.classifiedChanges.length})</span>
                          <span className="text-[#555B66] font-normal">
                            Select items for &ldquo;Publish Selected Changes&rdquo;
                          </span>
                        </div>
                        <div className="divide-y divide-[#E5E7EB] max-h-64 overflow-y-auto">
                          {validation.classifiedChanges.map((ch) => {
                            const checked = selectedOpIds.includes(ch.operationId);
                            return (
                              <label
                                key={ch.operationId}
                                className="flex items-start gap-3 px-4 py-2.5 hover:bg-[#F8F9FB] cursor-pointer text-xs"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setSelectedOpIds((prev) =>
                                      prev.includes(ch.operationId)
                                        ? prev.filter((id) => id !== ch.operationId)
                                        : [...prev, ch.operationId]
                                    )
                                  }
                                  className="mt-1 accent-[#FF1935]"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center flex-wrap gap-2">
                                    <span className="font-mono font-bold text-[#101114]">
                                      {ch.targetElementId}
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded bg-[#EEF1F5] text-[#101114] text-[10px] font-semibold">
                                      {ch.targetPageId}
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold">
                                      {ch.categoryLabel} · {ch.responsiveScope}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[#555B66] mt-0.5 truncate">
                                    <span className="font-semibold">{ch.propertyName}:</span>{' '}
                                    <span className="line-through opacity-65">
                                      {ch.existingValue || '(default)'}
                                    </span>{' '}
                                    → <span className="font-semibold text-[#101114]">{ch.proposedValue}</span>
                                  </p>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#FFF6F7] border border-[#FF1935]/30 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={explicitApproved}
                          onChange={(e) => setExplicitApproved(e.target.checked)}
                          className="mt-0.5 accent-[#FF1935]"
                        />
                        <span className="text-xs text-[#101114] font-semibold leading-relaxed">
                          I have reviewed the pending changes above and explicitly approve direct live publication (automatic backup will be created first; zero production builds will run).
                        </span>
                      </label>
                    </>
                  )}
                </div>
              )}

              {/* SEO METADATA TAB */}
              {tab === 'seo' && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-[#F8F9FB] border border-[#E5E7EB] flex items-center gap-2 text-xs text-[#555B66]">
                    <Globe className="w-4 h-4 text-[#FF1935] shrink-0" />
                    Configure runtime SEO metadata overrides for <span className="font-mono font-bold text-[#101114]">{activePagePath}</span>. Publishes directly to <code className="font-mono">/runtime/seo.json</code> without a build.
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#101114] mb-1">Page Title</label>
                      <input
                        type="text"
                        value={seoTitle}
                        onChange={(e) => setSeoTitle(e.target.value)}
                        placeholder="ReachWick | Commercial Vehicle Wrap & Digital Studio"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#D4D8E0] focus:border-[#101114] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#101114] mb-1">OpenGraph Title</label>
                      <input
                        type="text"
                        value={seoOgTitle}
                        onChange={(e) => setSeoOgTitle(e.target.value)}
                        placeholder="Optional social share title"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#D4D8E0] focus:border-[#101114] outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-[#101114] mb-1">Meta Description</label>
                      <textarea
                        rows={2}
                        value={seoDesc}
                        onChange={(e) => setSeoDesc(e.target.value)}
                        placeholder="Concise search engine summary..."
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#D4D8E0] focus:border-[#101114] outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-[#101114] mb-1">OpenGraph Description</label>
                      <textarea
                        rows={2}
                        value={seoOgDesc}
                        onChange={(e) => setSeoOgDesc(e.target.value)}
                        placeholder="Optional social share description..."
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#D4D8E0] focus:border-[#101114] outline-none"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleSaveSeoDraft()}
                    className="px-4 py-2 rounded-lg bg-[#101114] text-white text-xs font-bold hover:bg-[#FF1935] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save SEO Override to Draft
                  </button>
                </div>
              )}

              {/* HISTORY & EMERGENCY ROLLBACK TAB */}
              {tab === 'history' && overview && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-[#555B66]">
                      Immutable publishing ledger. Every runtime publish &amp; rollback maintains <strong className="text-[#101114]">buildCount: 0</strong>.
                    </p>
                    {overview.published.revision > 0 && (
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => void handleRollback()}
                        className="px-3.5 py-2 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Emergency Rollback to v{overview.published.revision - 1}
                      </button>
                    )}
                  </div>

                  {overview.history.length === 0 ? (
                    <div className="py-10 text-center border border-dashed border-[#D4D8E0] rounded-xl text-xs text-[#555B66]">
                      No publishing releases recorded yet. Live website is on baseline v0.
                    </div>
                  ) : (
                    <div className="border border-[#E5E7EB] rounded-xl divide-y divide-[#E5E7EB]">
                      {overview.history.map((rec) => (
                        <div key={rec.releaseId} className="p-3.5 flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xs font-extrabold text-[#101114]">
                                v{rec.revision}
                              </span>
                              <span className="font-mono text-[11px] text-[#555B66]">{rec.releaseId}</span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                                  rec.status === 'published'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : rec.status === 'rolled_back'
                                    ? 'bg-blue-50 text-blue-700'
                                    : 'bg-red-50 text-red-700'
                                }`}
                              >
                                {rec.status}
                              </span>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#F1F3F6] text-[#101114]">
                                Builds: {rec.buildCount}
                              </span>
                            </div>
                            <p className="text-xs text-[#101114] mt-1">{rec.modificationSummary}</p>
                            <p className="text-[11px] text-[#555B66] mt-0.5 flex items-center gap-2">
                              <Clock className="w-3 h-3" />
                              {new Date(rec.publishedAt).toLocaleString()} · {rec.publishedBy}
                            </p>
                          </div>
                          {rec.revision !== overview.published.revision && (
                            <button
                              type="button"
                              disabled={busyAction !== null}
                              onClick={() => void handleRollback(rec.revision)}
                              className="px-3 py-1.5 rounded-lg border border-[#D4D8E0] text-xs font-bold text-[#101114] hover:border-[#101114] shrink-0 cursor-pointer"
                            >
                              Restore v{rec.revision}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Live Backend Publishing Event Logs */}
              {liveEvents.length > 0 && (
                <div className="border border-[#E5E7EB] rounded-xl p-3.5 bg-[#0F1117] text-white space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-white/60">
                    Live Backend Publishing Event Log
                  </p>
                  {liveEvents.map((ev, idx) => (
                    <div key={`${ev.step}-${idx}`} className="text-[11px] font-mono flex items-center gap-2">
                      <span
                        className={
                          ev.status === 'completed'
                            ? 'text-emerald-400'
                            : ev.status === 'rolled_back'
                            ? 'text-amber-400'
                            : 'text-red-400'
                        }
                      >
                        [{ev.status.toUpperCase()}]
                      </span>
                      <span className="text-white">{ev.label}</span>
                      {ev.detail && <span className="text-white/55 truncate">— {ev.detail}</span>}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Action Footer */}
        <div className="px-6 py-4 bg-[#F8F9FB] border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleSaveDraftClick()}
              className="px-3.5 py-2 rounded-lg border border-[#D4D8E0] bg-white text-xs font-bold text-[#101114] hover:border-[#101114] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Draft
            </button>
            <button
              type="button"
              disabled={busyAction !== null || pendingCount === 0}
              onClick={() => void handleDiscard()}
              className="px-3.5 py-2 rounded-lg border border-red-200 bg-white text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-45 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Discard Draft
            </button>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <button
              type="button"
              disabled={busyAction !== null || pageOpsCount === 0}
              onClick={() => void executePublish('page')}
              className="px-3.5 py-2 rounded-lg border border-[#101114] bg-white text-xs font-bold text-[#101114] hover:bg-[#101114] hover:text-white disabled:opacity-45 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              Publish Page ({activePagePath})
            </button>
            <button
              type="button"
              disabled={busyAction !== null || selectedOpIds.length === 0}
              onClick={() => void executePublish('selected')}
              className="px-3.5 py-2 rounded-lg border border-[#101114] bg-white text-xs font-bold text-[#101114] hover:bg-[#101114] hover:text-white disabled:opacity-45 inline-flex items-center gap-1.5 cursor-pointer"
            >
              Publish Selected ({selectedOpIds.length})
            </button>
            <button
              type="button"
              disabled={busyAction !== null || pendingCount === 0}
              onClick={() => void executePublish('all')}
              className="px-4 py-2 rounded-lg bg-[#FF1935] text-white text-xs font-extrabold hover:bg-[#101114] disabled:opacity-45 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {busyAction?.startsWith('publish') ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Rocket className="w-3.5 h-3.5" />
              )}
              Publish All Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
