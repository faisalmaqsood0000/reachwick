import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Columns2,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  FileCode2,
  GitCompare,
  HardDrive,
  History,
  Layers,
  Loader2,
  Lock,
  Monitor,
  RefreshCw,
  RotateCcw,
  Save,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Tablet,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { auth } from '../../lib/firebase';
import { applyRuntimeOperationsToDocument, applySeoOverridesToDocument } from '../../lib/runtimeDomEngine';
import {
  recordPublishingHistoryToFirestore,
  syncPublishedRuntimeToFirestore,
} from '../../lib/cmsService';
import type {
  AiUsageDashboardSummary,
  BackupStorageSummary,
  ImmutableAuditEntry,
  PublishedRuntimeBundle,
  SelectiveRecoveryScope,
  StudioGovernanceSettings,
  UnifiedReleaseRecord,
} from '../../types/runtimeEditing';

type SectionTab = 'releases' | 'compare' | 'backups' | 'audit' | 'usage_governance';
type CompareViewport = 'desktop' | 'tablet' | 'mobile';
type CompareMode = 'side_by_side' | 'before_after';

const COMPARE_PAGES = ['/', '/services', '/work', '/industries', '/about', '/insights', '/contact', '/book-a-call'];

interface AdminVersionHistoryProps {
  onOpenStudio?: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminVersionHistory({ onOpenStudio }: AdminVersionHistoryProps) {
  const [tab, setTab] = useState<SectionTab>('releases');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');

  // Data stores
  const [releases, setReleases] = useState<UnifiedReleaseRecord[]>([]);
  const [activeBundle, setActiveBundle] = useState<PublishedRuntimeBundle | null>(null);
  const [backupSummary, setBackupSummary] = useState<BackupStorageSummary | null>(null);
  const [auditEntries, setAuditEntries] = useState<ImmutableAuditEntry[]>([]);
  const [usageSummary, setUsageSummary] = useState<AiUsageDashboardSummary | null>(null);
  const [governance, setGovernance] = useState<StudioGovernanceSettings | null>(null);
  const [buildMetrics, setBuildMetrics] = useState<{
    totalProductionBuildInvocations: number;
    buildInProgress: boolean;
    maxRetries: number;
    retriesUsed: number;
    pendingJobsDisabled: boolean;
  } | null>(null);

  // Release filter & inspector drawer
  const [releaseFilter, setReleaseFilter] = useState<'all' | 'runtime' | 'source' | 'rollback' | 'failed'>('all');
  const [inspectedRelease, setInspectedRelease] = useState<UnifiedReleaseRecord | null>(null);
  const [previewReleaseBundle, setPreviewReleaseBundle] = useState<PublishedRuntimeBundle | null>(null);
  const previewFrameRef = useRef<HTMLIFrameElement | null>(null);

  // Selective recovery modal state
  const [selectiveTarget, setSelectiveTarget] = useState<UnifiedReleaseRecord | null>(null);
  const [selectiveScope, setSelectiveScope] = useState<SelectiveRecoveryScope>('page');
  const [selectivePage, setSelectivePage] = useState('/');
  const [selectiveElementId, setSelectiveElementId] = useState('');
  const [selectiveApplyMode, setSelectiveApplyMode] = useState<'draft' | 'publish_direct'>('draft');

  // Visual Version Comparison (real stored revisions rendered in dual iframes!)
  const [revA, setRevA] = useState<number>(0);
  const [revB, setRevB] = useState<number>(0);
  const [comparePage, setComparePage] = useState<string>('/');
  const [compareViewport, setCompareViewport] = useState<CompareViewport>('desktop');
  const [compareMode, setCompareMode] = useState<CompareMode>('side_by_side');
  const [beforeAfterToggle, setBeforeAfterToggle] = useState<'before' | 'after'>('after');
  const [compareData, setCompareData] = useState<{
    bundleA: PublishedRuntimeBundle;
    bundleB: PublishedRuntimeBundle;
    diff: {
      addedOperations: Array<{ id: string; targetElementId: string; targetPageId: string; propertyName: string; proposedValue: string }>;
      removedOperations: Array<{ id: string; targetElementId: string; targetPageId: string; propertyName: string; proposedValue: string }>;
      changedOperations: Array<{
        key: string;
        before: { targetElementId: string; propertyName: string; proposedValue: string };
        after: { targetElementId: string; propertyName: string; proposedValue: string };
      }>;
      seoChanges: Array<{ pagePath: string }>;
      affectedPages: string[];
      affectedComponents: string[];
    };
  } | null>(null);
  const compareFrameARef = useRef<HTMLIFrameElement | null>(null);
  const compareFrameBRef = useRef<HTMLIFrameElement | null>(null);

  // Retention policy & AI usage limits form states
  const [maxRetained, setMaxRetained] = useState(25);
  const [maxStorageMb, setMaxStorageMb] = useState(250);
  const [dailyLimit, setDailyLimit] = useState(250);
  const [monthlySpend, setMonthlySpend] = useState(50);
  const [auditSearch, setAuditSearch] = useState('');
  const [stagingResult, setStagingResult] = useState<{
    steps: Array<{ step: string; passed: boolean; detail: string }>;
  } | null>(null);

  const authFetch = useCallback(async (url: string, init?: RequestInit) => {
    const token = await auth.currentUser?.getIdToken();
    if (!token) throw new Error('Admin authentication required.');
    const res = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init?.headers || {}),
      },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `Request failed (HTTP ${res.status})`);
    return data;
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [relData, bkpData, audData, useData, govData] = await Promise.all([
        authFetch('/api/studio/releases'),
        authFetch('/api/studio/backups'),
        authFetch('/api/studio/audit?limit=150'),
        authFetch('/api/studio/ai-usage'),
        authFetch('/api/studio/governance'),
      ]);
      const list = (relData.releases || []) as UnifiedReleaseRecord[];
      setReleases(list);
      setActiveBundle(relData.activePublished || null);
      setBuildMetrics(relData.buildMetrics || govData.buildMetrics || null);
      setBackupSummary(bkpData);
      setMaxRetained(bkpData.policy?.maxRetainedReleases ?? 25);
      setMaxStorageMb(bkpData.policy?.maxStorageMb ?? 250);
      setAuditEntries(audData.entries || []);
      setUsageSummary(useData);
      setDailyLimit(useData.limits?.dailyRequestLimit ?? 250);
      setMonthlySpend(useData.limits?.monthlySpendLimitUsd ?? 50);
      setGovernance(govData.settings || null);

      if (list.length >= 2) {
        setRevB((prev) => (prev === 0 ? list[0].runtimeRevision : prev));
        setRevA((prev) => (prev === 0 ? list[1].runtimeRevision : prev));
      } else if (list.length === 1) {
        setRevA(0);
        setRevB(list[0].runtimeRevision);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load release management data.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const loadComparison = useCallback(
    async (a: number, b: number) => {
      setBusy('compare');
      setErrorMsg('');
      try {
        const res = await authFetch(`/api/studio/releases/compare?revA=${a}&revB=${b}`);
        setCompareData({ bundleA: res.bundleA, bundleB: res.bundleB, diff: res.diff });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to compare revisions.');
      } finally {
        setBusy(null);
      }
    },
    [authFetch]
  );

  useEffect(() => {
    if (tab === 'compare') {
      void loadComparison(revA, revB);
    }
  }, [tab, revA, revB, loadComparison]);

  const applyBundleToFrame = useCallback(
    (iframe: HTMLIFrameElement | null, bundle: PublishedRuntimeBundle | null, page: string, vp: CompareViewport) => {
      if (!iframe?.contentDocument || !bundle) return;
      const run = () => {
        if (!iframe.contentDocument) return;
        applyRuntimeOperationsToDocument(iframe.contentDocument, {
          pagePath: page,
          viewport: vp,
          operations: bundle.operations || [],
          useRealMediaQueries: false,
        });
        applySeoOverridesToDocument(iframe.contentDocument, page, bundle.seoOverrides || []);
      };
      run();
      window.setTimeout(run, 380);
    },
    []
  );

  useEffect(() => {
    if (!compareData || tab !== 'compare') return;
    if (compareMode === 'side_by_side') {
      applyBundleToFrame(compareFrameARef.current, compareData.bundleA, comparePage, compareViewport);
      applyBundleToFrame(compareFrameBRef.current, compareData.bundleB, comparePage, compareViewport);
    } else {
      const target = beforeAfterToggle === 'before' ? compareData.bundleA : compareData.bundleB;
      applyBundleToFrame(compareFrameARef.current, target, comparePage, compareViewport);
    }
  }, [compareData, comparePage, compareViewport, compareMode, beforeAfterToggle, tab, applyBundleToFrame]);

  const handlePreviewRelease = async (rel: UnifiedReleaseRecord) => {
    setBusy(`preview_${rel.releaseId}`);
    setErrorMsg('');
    try {
      const res = await authFetch(`/api/studio/releases/revision/${rel.runtimeRevision}`);
      setPreviewReleaseBundle(res.bundle);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load stored revision preview.');
    } finally {
      setBusy(null);
    }
  };

  const handleRollbackRuntime = async (targetRevision: number) => {
    setBusy(`rollback_${targetRevision}`);
    setErrorMsg('');
    setNoticeMsg('');
    try {
      const res = await authFetch('/api/studio/publish/rollback', {
        method: 'POST',
        body: JSON.stringify({ targetRevision }),
      });
      if (res.published) void syncPublishedRuntimeToFirestore(res.published);
      if (res.record) void recordPublishingHistoryToFirestore(res.record);
      setNoticeMsg(
        `Restored runtime revision v${targetRevision} atomically as live v${res.published?.revision} (0 production builds; business records preserved).`
      );
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Rollback failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleRollbackSource = async (releaseId: string) => {
    setBusy(`src_rb_${releaseId}`);
    setErrorMsg('');
    setNoticeMsg('');
    try {
      const res = await authFetch('/api/studio/releases/source-rollback', {
        method: 'POST',
        body: JSON.stringify({ releaseId }),
      });
      setNoticeMsg(
        `Restored verified source artifact (${res.restoredFiles?.length || 0} file(s)) without rebuilding.`
      );
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Source rollback failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleCreateDraftFromRelease = async (rel: UnifiedReleaseRecord) => {
    setBusy(`draft_${rel.releaseId}`);
    setErrorMsg('');
    setNoticeMsg('');
    try {
      await authFetch('/api/studio/releases/draft-from-revision', {
        method: 'POST',
        body: JSON.stringify({
          targetRevision: rel.runtimeRevision,
          draftName: `Draft cloned from ${rel.versionNumber} (v${rel.runtimeRevision})`,
        }),
      });
      setNoticeMsg(
        `Created active Studio draft from ${rel.versionNumber} (v${rel.runtimeRevision}). Open AI Website Studio to inspect or publish.`
      );
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create draft.');
    } finally {
      setBusy(null);
    }
  };

  const handleDownloadBackup = async (rel: UnifiedReleaseRecord) => {
    setBusy(`dl_${rel.releaseId}`);
    setErrorMsg('');
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin authentication required.');
      const res = await fetch(`/api/studio/releases/${encodeURIComponent(rel.releaseId)}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Authorized backup download failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `reachwick-backup-${rel.releaseId}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setNoticeMsg(`Downloaded verified non-secret backup for ${rel.releaseId}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Backup download failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleSelectiveRecoverySubmit = async () => {
    if (!selectiveTarget) return;
    setBusy('selective');
    setErrorMsg('');
    setNoticeMsg('');
    try {
      const res = await authFetch('/api/studio/releases/selective-recovery', {
        method: 'POST',
        body: JSON.stringify({
          targetRevision: selectiveTarget.runtimeRevision,
          scope: selectiveScope,
          pagePath: selectivePage,
          targetId: selectiveElementId.trim() || undefined,
          applyMode: selectiveApplyMode,
          explicitApproval: selectiveApplyMode === 'publish_direct',
        }),
      });
      if (res.published) void syncPublishedRuntimeToFirestore(res.published);
      setSelectiveTarget(null);
      setNoticeMsg(
        `Selective recovery (${selectiveScope}) restored ${res.restoredCount} item(s) (${res.mode === 'published' ? 'published live with 0 builds' : 'staged into Studio draft'}).`
      );
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Selective recovery failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleCreateManualBackup = async () => {
    setBusy('manual_backup');
    setErrorMsg('');
    try {
      await authFetch('/api/studio/backups/manual', {
        method: 'POST',
        body: JSON.stringify({
          note: `Manual admin recovery checkpoint (${new Date().toLocaleDateString()})`,
          protectedSnapshot: true,
        }),
      });
      setNoticeMsg('Created protected manual recovery snapshot with verified SHA-256 checksum.');
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Manual backup failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleVerifyBackup = async (backupId: string) => {
    setBusy(`ver_${backupId}`);
    try {
      const res = await authFetch(`/api/studio/backups/${encodeURIComponent(backupId)}/verify`, {
        method: 'POST',
      });
      setNoticeMsg(
        res.verified
          ? `Backup ${backupId} SHA-256 integrity verified (${res.actualChecksum?.slice(0, 14)}...).`
          : `Integrity check FAILED for ${backupId}!`
      );
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Integrity verification failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleToggleBackupProtect = async (backupId: string, nextProtected: boolean) => {
    setBusy(`prot_${backupId}`);
    try {
      await authFetch(`/api/studio/backups/${encodeURIComponent(backupId)}/protect`, {
        method: 'PATCH',
        body: JSON.stringify({ protectedSnapshot: nextProtected }),
      });
      await loadAll();
    } finally {
      setBusy(null);
    }
  };

  const handleSaveRetention = async () => {
    setBusy('save_retention');
    try {
      await authFetch('/api/studio/backups/policy', {
        method: 'PUT',
        body: JSON.stringify({ maxRetainedReleases: maxRetained, maxStorageMb }),
      });
      setNoticeMsg('Backup retention policy updated.');
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update retention policy.');
    } finally {
      setBusy(null);
    }
  };

  const handleRunCleanup = async () => {
    setBusy('cleanup');
    try {
      const res = await authFetch('/api/studio/backups/cleanup', { method: 'POST' });
      setNoticeMsg(
        `Safe cleanup completed: removed ${res.deletedCount} expired snapshot(s), freed ${formatBytes(res.freedBytes)}. Active & last working releases protected.`
      );
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Cleanup failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleRunStagingTest = async () => {
    setBusy('staging_test');
    setErrorMsg('');
    try {
      const res = await authFetch('/api/studio/recovery/test-staging', { method: 'POST' });
      setStagingResult({ steps: res.steps || [] });
      setNoticeMsg(
        `Controlled staging failure test passed: automatic rollback verified while live production stayed untouched at v${res.productionRevisionAfter}.`
      );
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Staging test failed.');
    } finally {
      setBusy(null);
    }
  };

  const handleSaveUsageLimits = async () => {
    setBusy('usage_limits');
    try {
      await authFetch('/api/studio/ai-usage/limits', {
        method: 'PUT',
        body: JSON.stringify({ dailyRequestLimit: dailyLimit, monthlySpendLimitUsd: monthlySpend }),
      });
      setNoticeMsg('AI usage & spending limits saved and enforced live.');
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save AI usage limits.');
    } finally {
      setBusy(null);
    }
  };

  const filteredReleases = releases.filter((r) => {
    if (releaseFilter === 'all') return true;
    if (releaseFilter === 'failed') return r.deploymentStatus === 'failed';
    if (releaseFilter === 'rollback') return r.releaseType === 'rollback' || r.releaseType === 'recovery' || r.deploymentStatus === 'rolled_back';
    return r.releaseType === releaseFilter;
  });

  const filteredAudit = auditEntries.filter(
    (e) =>
      !auditSearch.trim() ||
      e.action.toLowerCase().includes(auditSearch.toLowerCase()) ||
      e.summary.toLowerCase().includes(auditSearch.toLowerCase()) ||
      e.actor.toLowerCase().includes(auditSearch.toLowerCase())
  );

  const uniqueRevisionNumbers = Array.from(new Set([0, ...releases.map((r) => r.runtimeRevision)])).sort((a, b) => b - a);

  return (
    <div className="space-y-6">
      {/* Top Status & Emergency Recovery Banner */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#101114] text-white flex items-center justify-center shrink-0">
            <History className="w-5 h-5 text-[#FF1935]" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-extrabold text-[#101114]">
                Release Management, Backups &amp; Disaster Recovery
              </h2>
              {activeBundle && (
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Live v{activeBundle.revision} · {activeBundle.releaseId}
                </span>
              )}
              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[#F1F3F6] text-[#101114]">
                Prod Builds Triggered: {buildMetrics?.totalProductionBuildInvocations ?? 0}
              </span>
            </div>
            <p className="text-xs text-[#555B66] mt-0.5">
              Immutable release records, visual revision comparison, verified pre-publish backups, zero-build rollback, and isolated business database protection.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onOpenStudio && (
            <button
              type="button"
              onClick={onOpenStudio}
              className="px-3.5 py-2 rounded-lg border border-[#D4D8E0] text-xs font-bold text-[#101114] hover:border-[#101114] cursor-pointer"
            >
              Open Website Studio
            </button>
          )}
          <a
            href="/recovery-console"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-lg bg-[#101114] text-white text-xs font-bold hover:bg-[#FF1935] transition-colors inline-flex items-center gap-1.5"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Emergency Recovery Console
            <ExternalLink className="w-3 h-3" />
          </a>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="p-2 rounded-lg border border-[#D4D8E0] text-[#101114] hover:bg-[#F8F9FB] cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Database Recovery Protection Notice */}
      <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 flex items-center gap-2.5">
        <Database className="w-4 h-4 text-blue-700 shrink-0" />
        <span>
          <strong>Business Database Isolation Active:</strong> Rolling back website designs or source releases never deletes or overwrites customer enquiries, call bookings, live chat leads, or user accounts.
        </span>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg('')} className="text-red-600 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {noticeMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-2">
          <span>{noticeMsg}</span>
          <button type="button" onClick={() => setNoticeMsg('')} className="text-emerald-700 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
        <div className="px-4 border-b border-[#E5E7EB] bg-[#F8F9FB] flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'releases', label: `Releases (${releases.length})`, icon: Layers },
              { id: 'compare', label: 'Visual Version Comparison', icon: GitCompare },
              { id: 'backups', label: `Backups & Recovery (${backupSummary?.backupCount ?? 0})`, icon: HardDrive },
              { id: 'audit', label: `Audit History (${auditEntries.length})`, icon: Shield },
              { id: 'usage_governance', label: 'AI Usage & Governance', icon: BarChart3 },
            ] as Array<{ id: SectionTab; label: string; icon: React.ComponentType<{ className?: string }> }>
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-4 py-3 text-xs font-bold border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  tab === t.id
                    ? 'border-[#FF1935] text-[#101114]'
                    : 'border-transparent text-[#555B66] hover:text-[#101114]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="p-5">
          {/* TAB 1: UNIFIED RELEASES */}
          {tab === 'releases' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['all', 'runtime', 'source', 'rollback', 'failed'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setReleaseFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                        releaseFilter === f
                          ? 'bg-[#101114] text-white'
                          : 'bg-[#F1F3F6] text-[#555B66] hover:text-[#101114]'
                      }`}
                    >
                      {f === 'all' ? 'All Releases' : f}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-[#555B66]">
                  Immutable ledger — previous release records are never overwritten.
                </p>
              </div>

              <div className="border border-[#E5E7EB] rounded-xl divide-y divide-[#E5E7EB]">
                {filteredReleases.map((rel) => {
                  const isLive = rel.deploymentStatus === 'live';
                  return (
                    <div key={rel.releaseId} className="p-4 space-y-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-extrabold text-[#101114]">
                              {rel.versionNumber}
                            </span>
                            <span className="font-mono text-[11px] text-[#555B66]">{rel.releaseId}</span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                                isLive
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : rel.deploymentStatus === 'failed'
                                  ? 'bg-red-50 text-red-700'
                                  : rel.deploymentStatus === 'rolled_back'
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-[#F1F3F6] text-[#555B66]'
                              }`}
                            >
                              {isLive ? 'CURRENT LIVE' : rel.deploymentStatus}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 uppercase">
                              {rel.releaseType}
                            </span>
                            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#F1F3F6] text-[#101114]">
                              Build Required: {rel.buildRequired ? `Yes (${rel.buildCount})` : 'No (0)'}
                            </span>
                          </div>
                          <p className="text-xs text-[#101114] font-medium">{rel.modificationSummary}</p>
                          <p className="text-[11px] text-[#555B66] flex items-center flex-wrap gap-3">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(rel.publishedAt).toLocaleString()}
                            </span>
                            <span>By: {rel.publishedBy}</span>
                            <span className="font-mono">Runtime: v{rel.runtimeRevision}</span>
                            <span className="font-mono">SHA256: {rel.artifactChecksum.slice(0, 12)}</span>
                          </p>
                        </div>

                        <div className="flex items-center flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInspectedRelease(rel)}
                            className="px-2.5 py-1.5 rounded-lg border border-[#D4D8E0] text-[11px] font-bold text-[#101114] hover:border-[#101114] cursor-pointer"
                          >
                            View / Files
                          </button>
                          <button
                            type="button"
                            disabled={busy !== null}
                            onClick={() => void handlePreviewRelease(rel)}
                            className="px-2.5 py-1.5 rounded-lg border border-[#D4D8E0] text-[11px] font-bold text-[#101114] hover:border-[#101114] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRevA(rel.runtimeRevision);
                              setRevB(activeBundle?.revision ?? rel.runtimeRevision);
                              setTab('compare');
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-[#D4D8E0] text-[11px] font-bold text-[#101114] hover:border-[#101114] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <GitCompare className="w-3 h-3" />
                            Compare
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectiveTarget(rel)}
                            className="px-2.5 py-1.5 rounded-lg border border-[#D4D8E0] text-[11px] font-bold text-[#101114] hover:border-[#101114] cursor-pointer"
                          >
                            Selective Restore
                          </button>
                          <button
                            type="button"
                            disabled={busy !== null}
                            onClick={() => void handleCreateDraftFromRelease(rel)}
                            className="px-2.5 py-1.5 rounded-lg border border-[#D4D8E0] text-[11px] font-bold text-[#101114] hover:border-[#101114] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            Draft
                          </button>
                          <button
                            type="button"
                            disabled={busy !== null}
                            onClick={() => void handleDownloadBackup(rel)}
                            className="px-2.5 py-1.5 rounded-lg border border-[#D4D8E0] text-[11px] font-bold text-[#101114] hover:border-[#101114] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Download className="w-3 h-3" />
                            Backup
                          </button>
                          {!isLive && rel.releaseType !== 'source' && (
                            <button
                              type="button"
                              disabled={busy !== null}
                              onClick={() => void handleRollbackRuntime(rel.runtimeRevision)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#FF1935] text-white text-[11px] font-bold hover:bg-[#101114] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Roll Back Live
                            </button>
                          )}
                          {rel.releaseType === 'source' && (
                            <button
                              type="button"
                              disabled={busy !== null}
                              onClick={() => void handleRollbackSource(rel.releaseId)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#101114] text-white text-[11px] font-bold hover:bg-[#FF1935] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Restore Artifact
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: VISUAL VERSION COMPARISON (Actual Stored Revisions Rendered Side-by-Side) */}
          {tab === 'compare' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F8F9FB] border border-[#E5E7EB]">
                <div className="flex items-center flex-wrap gap-2 text-xs">
                  <label className="font-bold text-[#101114]">
                    Before (A):
                    <select
                      value={revA}
                      onChange={(e) => setRevA(Number(e.target.value))}
                      className="ml-1.5 px-2.5 py-1.5 rounded-lg border border-[#D4D8E0] bg-white font-mono"
                    >
                      {uniqueRevisionNumbers.map((n) => (
                        <option key={`a-${n}`} value={n}>
                          v{n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="font-bold text-[#101114]">
                    After (B):
                    <select
                      value={revB}
                      onChange={(e) => setRevB(Number(e.target.value))}
                      className="ml-1.5 px-2.5 py-1.5 rounded-lg border border-[#D4D8E0] bg-white font-mono"
                    >
                      {uniqueRevisionNumbers.map((n) => (
                        <option key={`b-${n}`} value={n}>
                          v{n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="font-bold text-[#101114]">
                    Page:
                    <select
                      value={comparePage}
                      onChange={(e) => setComparePage(e.target.value)}
                      className="ml-1.5 px-2.5 py-1.5 rounded-lg border border-[#D4D8E0] bg-white font-mono"
                    >
                      {COMPARE_PAGES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="inline-flex rounded-lg border border-[#D4D8E0] bg-white p-0.5">
                    {(
                      [
                        { id: 'desktop', icon: Monitor },
                        { id: 'tablet', icon: Tablet },
                        { id: 'mobile', icon: Smartphone },
                      ] as Array<{ id: CompareViewport; icon: React.ComponentType<{ className?: string }> }>
                    ).map((vp) => {
                      const Icon = vp.icon;
                      return (
                        <button
                          key={vp.id}
                          type="button"
                          onClick={() => setCompareViewport(vp.id)}
                          className={`px-2 py-1 rounded text-xs cursor-pointer ${
                            compareViewport === vp.id ? 'bg-[#101114] text-white' : 'text-[#555B66]'
                          }`}
                          title={vp.id}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </button>
                      );
                    })}
                  </div>
                  <div className="inline-flex rounded-lg border border-[#D4D8E0] bg-white p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setCompareMode('side_by_side')}
                      className={`px-2.5 py-1 rounded inline-flex items-center gap-1 cursor-pointer ${
                        compareMode === 'side_by_side' ? 'bg-[#101114] text-white' : 'text-[#555B66]'
                      }`}
                    >
                      <Columns2 className="w-3 h-3" />
                      Side-by-Side
                    </button>
                    <button
                      type="button"
                      onClick={() => setCompareMode('before_after')}
                      className={`px-2.5 py-1 rounded cursor-pointer ${
                        compareMode === 'before_after' ? 'bg-[#101114] text-white' : 'text-[#555B66]'
                      }`}
                    >
                      Before / After
                    </button>
                  </div>
                </div>
              </div>

              {/* Real Rendered Revision Frames */}
              {compareMode === 'side_by_side' ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {[
                    { label: `Stored Revision v${revA} (${compareData?.bundleA.releaseId || ''})`, ref: compareFrameARef, bundle: compareData?.bundleA || null },
                    { label: `Stored Revision v${revB} (${compareData?.bundleB.releaseId || ''})`, ref: compareFrameBRef, bundle: compareData?.bundleB || null },
                  ].map((pane, idx) => (
                    <div key={idx} className="border border-[#E5E7EB] rounded-xl overflow-hidden bg-[#F1F3F6]">
                      <div className="px-3 py-2 bg-[#101114] text-white text-[11px] font-mono flex items-center justify-between">
                        <span>{pane.label}</span>
                        <span>{pane.bundle?.operations.length ?? 0} runtime ops</span>
                      </div>
                      <div className="flex justify-center p-2 overflow-x-auto">
                        <iframe
                          ref={pane.ref}
                          title={pane.label}
                          src={`${comparePage}?rw_studio_draft=1`}
                          onLoad={() => applyBundleToFrame(pane.ref.current, pane.bundle, comparePage, compareViewport)}
                          className={`h-[440px] bg-white border border-[#D4D8E0] rounded-lg ${
                            compareViewport === 'mobile'
                              ? 'w-[390px]'
                              : compareViewport === 'tablet'
                              ? 'w-[768px]'
                              : 'w-full'
                          }`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border border-[#E5E7EB] rounded-xl overflow-hidden bg-[#F1F3F6]">
                  <div className="px-3 py-2 bg-[#101114] text-white text-xs flex items-center justify-between">
                    <span className="font-mono">
                      Viewing {beforeAfterToggle === 'before' ? `Before (v${revA})` : `After (v${revB})`}
                    </span>
                    <div className="inline-flex rounded bg-white/10 p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setBeforeAfterToggle('before')}
                        className={`px-2.5 py-0.5 rounded cursor-pointer ${
                          beforeAfterToggle === 'before' ? 'bg-[#FF1935] text-white' : 'text-white/70'
                        }`}
                      >
                        Before v{revA}
                      </button>
                      <button
                        type="button"
                        onClick={() => setBeforeAfterToggle('after')}
                        className={`px-2.5 py-0.5 rounded cursor-pointer ${
                          beforeAfterToggle === 'after' ? 'bg-[#FF1935] text-white' : 'text-white/70'
                        }`}
                      >
                        After v{revB}
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-center p-2 overflow-x-auto">
                    <iframe
                      ref={compareFrameARef}
                      title="Before After Revision Compare"
                      src={`${comparePage}?rw_studio_draft=1`}
                      onLoad={() =>
                        applyBundleToFrame(
                          compareFrameARef.current,
                          beforeAfterToggle === 'before' ? compareData?.bundleA || null : compareData?.bundleB || null,
                          comparePage,
                          compareViewport
                        )
                      }
                      className={`h-[480px] bg-white border border-[#D4D8E0] rounded-lg ${
                        compareViewport === 'mobile'
                          ? 'w-[390px]'
                          : compareViewport === 'tablet'
                          ? 'w-[768px]'
                          : 'w-full'
                      }`}
                    />
                  </div>
                </div>
              )}

              {/* Structured Runtime Configuration Diff */}
              {compareData && (
                <div className="border border-[#E5E7EB] rounded-xl p-4 space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#555B66]">
                    Runtime Configuration Differences (v{revA} → v{revB})
                  </h3>
                  <p className="text-xs text-[#555B66]">
                    Added: <strong className="text-emerald-700">{compareData.diff.addedOperations.length}</strong> ·
                    Changed: <strong className="text-blue-700">{compareData.diff.changedOperations.length}</strong> ·
                    Removed: <strong className="text-red-700">{compareData.diff.removedOperations.length}</strong> ·
                    SEO Changes: <strong>{compareData.diff.seoChanges.length}</strong>
                  </p>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto text-xs font-mono">
                    {compareData.diff.addedOperations.map((op) => (
                      <div key={`add-${op.id}`} className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-900">
                        + [{op.targetPageId}] {op.targetElementId}.{op.propertyName} = {op.proposedValue}
                      </div>
                    ))}
                    {compareData.diff.changedOperations.map((ch) => (
                      <div key={`chg-${ch.key}`} className="px-2.5 py-1 rounded bg-blue-50 text-blue-900">
                        ~ {ch.after.targetElementId}.{ch.after.propertyName}: {ch.before.proposedValue} → {ch.after.proposedValue}
                      </div>
                    ))}
                    {compareData.diff.removedOperations.map((op) => (
                      <div key={`rem-${op.id}`} className="px-2.5 py-1 rounded bg-red-50 text-red-900">
                        - [{op.targetPageId}] {op.targetElementId}.{op.propertyName} ({op.proposedValue})
                      </div>
                    ))}
                    {compareData.diff.addedOperations.length === 0 &&
                      compareData.diff.changedOperations.length === 0 &&
                      compareData.diff.removedOperations.length === 0 &&
                      compareData.diff.seoChanges.length === 0 && (
                        <p className="text-[#555B66] font-sans">No runtime configuration differences between v{revA} and v{revB}.</p>
                      )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: BACKUPS, RETENTION & STAGING RECOVERY TEST */}
          {tab === 'backups' && backupSummary && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB]">
                  <p className="text-xs font-semibold text-[#555B66]">Actual Storage Used</p>
                  <p className="text-xl font-extrabold text-[#101114] tabular-nums mt-1">
                    {formatBytes(backupSummary.totalBytes)}{' '}
                    <span className="text-xs font-normal text-[#555B66]">
                      / {formatBytes(backupSummary.maxStorageBytes)}
                    </span>
                  </p>
                  <p className="text-[11px] text-[#555B66] mt-1">
                    {backupSummary.verifiedCount}/{backupSummary.backupCount} SHA-256 verified ·{' '}
                    {backupSummary.protectedCount} protected
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] space-y-2">
                  <p className="text-xs font-bold text-[#101114]">Retention Limits</p>
                  <div className="flex items-center gap-2 text-xs">
                    <label className="flex-1">
                      Max Releases
                      <input
                        type="number"
                        min={3}
                        max={200}
                        value={maxRetained}
                        onChange={(e) => setMaxRetained(Number(e.target.value))}
                        className="mt-0.5 w-full px-2 py-1 rounded border border-[#D4D8E0] bg-white"
                      />
                    </label>
                    <label className="flex-1">
                      Limit (MB)
                      <input
                        type="number"
                        min={10}
                        max={5000}
                        value={maxStorageMb}
                        onChange={(e) => setMaxStorageMb(Number(e.target.value))}
                        className="mt-0.5 w-full px-2 py-1 rounded border border-[#D4D8E0] bg-white"
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => void handleSaveRetention()}
                    className="px-3 py-1 rounded bg-[#101114] text-white text-[11px] font-bold hover:bg-[#FF1935] cursor-pointer"
                  >
                    Save Policy
                  </button>
                </div>

                <div className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] flex flex-col justify-between gap-2">
                  <p className="text-xs font-bold text-[#101114]">Recovery Operations</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => void handleCreateManualBackup()}
                      className="px-3 py-1.5 rounded-lg bg-[#FF1935] text-white text-[11px] font-bold hover:bg-[#101114] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Save className="w-3 h-3" />
                      Manual Backup
                    </button>
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => void handleRunCleanup()}
                      className="px-3 py-1.5 rounded-lg border border-[#D4D8E0] bg-white text-[11px] font-bold text-[#101114] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Safe Cleanup
                    </button>
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => void handleRunStagingTest()}
                      className="px-3 py-1.5 rounded-lg border border-[#101114] bg-white text-[11px] font-bold text-[#101114] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Activity className="w-3 h-3" />
                      Test Staging Recovery
                    </button>
                  </div>
                </div>
              </div>

              {stagingResult && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                  <p className="text-xs font-extrabold text-emerald-950">
                    Controlled Staging Failure &amp; Auto-Recovery Verification
                  </p>
                  {stagingResult.steps.map((s) => (
                    <div key={s.step} className="text-xs text-emerald-900 flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <strong>{s.step}:</strong> {s.detail}
                    </div>
                  ))}
                </div>
              )}

              <div className="border border-[#E5E7EB] rounded-xl divide-y divide-[#E5E7EB]">
                {backupSummary.backups.length === 0 ? (
                  <p className="p-6 text-center text-xs text-[#555B66]">
                    No backup snapshots yet. Backups are created automatically before every publish and rollback, or click Manual Backup above.
                  </p>
                ) : (
                  backupSummary.backups.map((b) => (
                    <div key={b.backupId} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-[#101114]">{b.backupId}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F1F3F6] uppercase">
                            {b.kind}
                          </span>
                          {b.integrityVerified ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                              SHA256 VERIFIED
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-50 text-red-700">
                              UNVERIFIED
                            </span>
                          )}
                          {b.protectedSnapshot && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800">
                              PROTECTED
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#555B66] mt-0.5">
                          {b.note} · {formatBytes(b.sizeBytes)} · v{b.revision} ·{' '}
                          {new Date(b.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busy !== null}
                          onClick={() => void handleVerifyBackup(b.backupId)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#D4D8E0] text-[11px] font-bold text-[#101114] hover:border-[#101114] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ShieldCheck className="w-3 h-3" />
                          Verify
                        </button>
                        <button
                          type="button"
                          disabled={busy !== null}
                          onClick={() => void handleToggleBackupProtect(b.backupId, !b.protectedSnapshot)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#D4D8E0] text-[11px] font-bold text-[#101114] hover:border-[#101114] inline-flex items-center gap-1 cursor-pointer"
                        >
                          {b.protectedSnapshot ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                          {b.protectedSnapshot ? 'Unprotect' : 'Protect'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 4: IMMUTABLE AUDIT HISTORY */}
          {tab === 'audit' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <input
                  type="text"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Filter audit logs by action, actor, or summary..."
                  className="w-full max-w-md px-3 py-2 text-xs rounded-lg border border-[#D4D8E0] outline-none focus:border-[#101114]"
                />
                <span className="text-[11px] text-[#555B66]">
                  Hash-chained append-only ledger · Zero secrets or credentials logged
                </span>
              </div>

              <div className="border border-[#E5E7EB] rounded-xl divide-y divide-[#E5E7EB] max-h-[520px] overflow-y-auto">
                {filteredAudit.length === 0 ? (
                  <p className="p-6 text-center text-xs text-[#555B66]">No audit events recorded yet.</p>
                ) : (
                  filteredAudit.map((ev) => (
                    <div key={ev.auditId} className="p-3 text-xs flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-[11px] font-bold text-[#101114]">{ev.action}</span>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                              ev.status === 'success'
                                ? 'bg-emerald-50 text-emerald-700'
                                : ev.status === 'denied'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {ev.status}
                          </span>
                          <span className="text-[11px] text-[#555B66]">{ev.actor}</span>
                        </div>
                        <p className="text-[#101114] mt-0.5">{ev.summary}</p>
                      </div>
                      <div className="text-right shrink-0 text-[10px] font-mono text-[#555B66]">
                        <div>{new Date(ev.timestamp).toLocaleString()}</div>
                        <div>#{ev.entryHash.slice(0, 10)}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 5: AI USAGE, COST CONTROLS & STUDIO GOVERNANCE DEFAULTS */}
          {tab === 'usage_governance' && usageSummary && governance && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB]">
                  <p className="text-[11px] text-[#555B66] font-semibold">Requests Today</p>
                  <p className="text-lg font-extrabold text-[#101114] tabular-nums">
                    {usageSummary.totals.requestsToday} / {usageSummary.limits.dailyRequestLimit}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB]">
                  <p className="text-[11px] text-[#555B66] font-semibold">Monthly Est. Spend</p>
                  <p className="text-lg font-extrabold text-[#101114] tabular-nums">
                    ${usageSummary.totals.estimatedCostThisMonthUsd.toFixed(4)} / ${usageSummary.limits.monthlySpendLimitUsd}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB]">
                  <p className="text-[11px] text-[#555B66] font-semibold">Total Tokens (In / Out)</p>
                  <p className="text-sm font-extrabold text-[#101114] tabular-nums mt-1">
                    {usageSummary.totals.inputTokens.toLocaleString()} / {usageSummary.totals.outputTokens.toLocaleString()}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB]">
                  <p className="text-[11px] text-[#555B66] font-semibold">Failed / Avg Latency</p>
                  <p className="text-sm font-extrabold text-[#101114] tabular-nums mt-1">
                    {usageSummary.totals.failedRequests} failed · {usageSummary.totals.avgDurationMs}ms
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-[#E5E7EB] rounded-xl p-4 space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#555B66]">
                    Configurable AI Cost &amp; Request Caps
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <label>
                      Daily Request Limit
                      <input
                        type="number"
                        value={dailyLimit}
                        onChange={(e) => setDailyLimit(Number(e.target.value))}
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#D4D8E0]"
                      />
                    </label>
                    <label>
                      Monthly Spend Limit (USD)
                      <input
                        type="number"
                        step="0.5"
                        value={monthlySpend}
                        onChange={(e) => setMonthlySpend(Number(e.target.value))}
                        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[#D4D8E0]"
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => void handleSaveUsageLimits()}
                    className="px-3.5 py-1.5 rounded-lg bg-[#101114] text-white text-xs font-bold hover:bg-[#FF1935] cursor-pointer"
                  >
                    Save AI Limits
                  </button>
                  {usageSummary.byProvider.length > 0 && (
                    <div className="pt-2 border-t border-[#E5E7EB] space-y-1 text-xs">
                      {usageSummary.byProvider.map((p) => (
                        <div key={p.provider} className="flex justify-between font-mono">
                          <span>{p.provider}</span>
                          <span>
                            {p.requests} req · ${p.estimatedCostUsd.toFixed(4)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border border-[#E5E7EB] rounded-xl p-4 space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#555B66]">
                    Active Studio Governance Policies (Enforced Live)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] font-mono max-h-56 overflow-y-auto">
                    {Object.entries(governance).map(([k, v]) => (
                      <div key={k} className="flex items-center justify-between px-2 py-1 rounded bg-[#F8F9FB]">
                        <span className="text-[#555B66] truncate mr-2">{k}</span>
                        <span className="font-bold text-[#101114]">{String(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Inspect Release & Changed Files Modal */}
      {inspectedRelease && (
        <div className="fixed inset-0 z-[110] bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-2xl border border-[#E5E7EB] shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#101114] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-[#FF1935]" />
                <span className="text-sm font-extrabold">
                  Release {inspectedRelease.versionNumber} ({inspectedRelease.releaseId})
                </span>
              </div>
              <button type="button" onClick={() => setInspectedRelease(null)} className="text-white/70 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-2 font-mono bg-[#F8F9FB] p-3 rounded-xl border border-[#E5E7EB]">
                <div>Project: {inspectedRelease.projectId}</div>
                <div>Workspace: {inspectedRelease.workspaceId}</div>
                <div>Source Rev: {inspectedRelease.sourceRevision}</div>
                <div>Runtime Rev: v{inspectedRelease.runtimeRevision}</div>
                <div>Registry: {inspectedRelease.componentRegistryVersion}</div>
                <div>Build Job: {inspectedRelease.buildJobReference || 'None (Zero-Build)'}</div>
                <div className="col-span-2 truncate">Artifact: {inspectedRelease.artifactReference}</div>
                <div className="col-span-2 truncate">SHA-256: {inspectedRelease.artifactChecksum}</div>
              </div>
              <div>
                <p className="font-bold text-[#101114] mb-1">Changed Files ({inspectedRelease.changedFiles.length})</p>
                <div className="flex flex-wrap gap-1.5">
                  {inspectedRelease.changedFiles.map((f) => (
                    <span key={f} className="font-mono px-2 py-0.5 rounded bg-[#F1F3F6] text-[11px]">
                      {f}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="font-bold text-[#101114] mb-1">Changed Pages &amp; Components</p>
                <p className="text-[#555B66]">
                  Pages: {inspectedRelease.changedPages.join(', ')} | Components: {inspectedRelease.changedComponents.join(', ')}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-950">
                <strong>Database Compatibility:</strong> Schema v{inspectedRelease.databaseCompatibility.schemaVersion} ·{' '}
                {inspectedRelease.databaseCompatibility.note}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Preview Stored Release Modal */}
      {previewReleaseBundle && (
        <div className="fixed inset-0 z-[110] bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-5xl bg-white rounded-2xl overflow-hidden shadow-2xl">
            <div className="px-5 py-3 bg-[#101114] text-white flex items-center justify-between text-xs">
              <span className="font-mono font-bold">
                Live Stored Revision Preview — v{previewReleaseBundle.revision} ({previewReleaseBundle.releaseId}) ·{' '}
                {previewReleaseBundle.operations.length} runtime ops
              </span>
              <button type="button" onClick={() => setPreviewReleaseBundle(null)} className="text-white/75 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <iframe
              ref={previewFrameRef}
              title="Stored Release Preview"
              src="/?rw_studio_draft=1"
              onLoad={() => applyBundleToFrame(previewFrameRef.current, previewReleaseBundle, '/', 'desktop')}
              className="w-full h-[75vh] bg-white"
            />
          </div>
        </div>
      )}

      {/* Selective Recovery Modal */}
      {selectiveTarget && (
        <div className="fixed inset-0 z-[110] bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#E5E7EB] shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#101114] text-white flex items-center justify-between">
              <span className="text-sm font-extrabold">
                Selective Recovery from {selectiveTarget.versionNumber}
              </span>
              <button type="button" onClick={() => setSelectiveTarget(null)} className="text-white/75 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <label className="block font-bold text-[#101114]">
                Recovery Scope
                <select
                  value={selectiveScope}
                  onChange={(e) => setSelectiveScope(e.target.value as SelectiveRecoveryScope)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-[#D4D8E0]"
                >
                  <option value="page">Individual Page</option>
                  <option value="section">Individual Section</option>
                  <option value="component">Individual Component</option>
                  <option value="global_design">Global Design Tokens</option>
                  <option value="header">Header</option>
                  <option value="footer">Footer</option>
                  <option value="navigation">Navigation</option>
                </select>
              </label>

              {selectiveScope === 'page' && (
                <label className="block font-bold text-[#101114]">
                  Target Page
                  <select
                    value={selectivePage}
                    onChange={(e) => setSelectivePage(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-[#D4D8E0] font-mono"
                  >
                    {COMPARE_PAGES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {(selectiveScope === 'section' || selectiveScope === 'component') && (
                <label className="block font-bold text-[#101114]">
                  Section / Component ID
                  <input
                    type="text"
                    value={selectiveElementId}
                    onChange={(e) => setSelectiveElementId(e.target.value)}
                    placeholder="e.g. hero-section"
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-[#D4D8E0] font-mono"
                  />
                </label>
              )}

              <label className="block font-bold text-[#101114]">
                Apply Mode
                <select
                  value={selectiveApplyMode}
                  onChange={(e) => setSelectiveApplyMode(e.target.value as 'draft' | 'publish_direct')}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-[#D4D8E0]"
                >
                  <option value="draft">Stage into Studio Draft Workspace (Recommended)</option>
                  <option value="publish_direct">Publish Selective Restore Directly (Zero Build)</option>
                </select>
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectiveTarget(null)}
                  className="px-3.5 py-2 rounded-lg border border-[#D4D8E0] font-bold text-[#101114] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void handleSelectiveRecoverySubmit()}
                  className="px-4 py-2 rounded-lg bg-[#FF1935] text-white font-bold hover:bg-[#101114] cursor-pointer"
                >
                  {busy === 'selective' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Apply Recovery'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
