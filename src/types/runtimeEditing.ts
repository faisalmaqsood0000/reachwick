export type RuntimeOpType =
  | 'updateContent'
  | 'updateStyle'
  | 'updateResponsiveStyle'
  | 'updateComponentProps'
  | 'reorderSection'
  | 'duplicateSection'
  | 'addRegisteredSection'
  | 'toggleVisibility'
  | 'updateDesignToken';

export type ResponsiveScope = 'all' | 'desktop' | 'tablet' | 'mobile';

export type BuildRequirement = 'none' | 'source_code_required';

export type EditPlanClassification =
  | 'runtime_supported'
  | 'source_code_required'
  | 'conversation_only';

export type RegisteredSectionTemplateId =
  | 'cta-banner'
  | 'feature-grid'
  | 'stats-strip'
  | 'testimonial-highlight'
  | 'split-showcase'
  | 'faq-banner';

export type RuntimeModificationCategory =
  | 'runtime_content'
  | 'runtime_styling'
  | 'runtime_layout'
  | 'runtime_component_configuration'
  | 'runtime_responsive_styling'
  | 'runtime_global_design'
  | 'runtime_page_configuration'
  | 'source_code_modification'
  | 'backend_modification'
  | 'dependency_modification'
  | 'database_schema_modification';

export interface RuntimeEditOperation {
  id: string;
  targetElementId: string;
  targetPageId: string;
  modificationType: RuntimeOpType;
  propertyName: string;
  existingValue: string;
  proposedValue: string;
  responsiveScope: ResponsiveScope;
  affectedComponents: string[];
  buildRequirement: BuildRequirement;
  description?: string;
}

export interface RejectedRuntimeOperation {
  operation: Partial<RuntimeEditOperation>;
  reason: string;
}

export interface RuntimeEditPlan {
  classification: EditPlanClassification;
  buildStatusLabel: 'No production build required.' | 'Source-code development required.';
  summary: string;
  explanation: string;
  operations: RuntimeEditOperation[];
  rejectedOperations: RejectedRuntimeOperation[];
  unsupportedReasons?: string[];
}

export interface RuntimeSectionSnapshot {
  rwId: string;
  tag: string;
  label: string;
  orderIndex: number;
  visible: boolean;
  childTargets: Array<{
    rwId: string;
    tag: string;
    role: string;
    textSnippet: string;
    hasImage?: boolean;
    hasGrid?: boolean;
  }>;
}

export interface RuntimeSelectedElementSnapshot {
  rwId: string;
  name: string;
  id: string;
  selector: string;
  type: string;
  tag: string;
  pageLabel: string;
  pagePath: string;
  dimensions: string;
  textContent: string;
  href?: string;
  src?: string;
  alt?: string;
  parentSectionId?: string;
  computedStyles: Record<string, string>;
  childElements: Array<{
    rwId: string;
    tag: string;
    role: string;
    textSnippet: string;
  }>;
}

export interface PageRuntimeSnapshot {
  pagePath: string;
  pageLabel: string;
  viewport: 'desktop' | 'tablet' | 'mobile';
  sections: RuntimeSectionSnapshot[];
  selectedElement: RuntimeSelectedElementSnapshot | null;
}

export interface DraftChangeBatch {
  batchId: string;
  instruction: string;
  pagePath: string;
  createdAt: string;
  providerLabel: string;
  model: string;
  classification: EditPlanClassification;
  buildStatusLabel: 'No production build required.' | 'Source-code development required.';
  summary: string;
  operations: RuntimeEditOperation[];
}

export interface SeoOverrideConfig {
  pagePath: string;
  title?: string;
  description?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
}

export interface StudioDraftWorkspace {
  id: string;
  name: string;
  baseRevision: number;
  status: 'active' | 'published' | 'discarded';
  operations: RuntimeEditOperation[];
  seoOverrides: SeoOverrideConfig[];
  updatedByEmail: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClassifiedModification {
  operationId: string;
  targetElementId: string;
  targetPageId: string;
  modificationType: string;
  propertyName: string;
  existingValue: string;
  proposedValue: string;
  responsiveScope: ResponsiveScope;
  category: RuntimeModificationCategory;
  categoryLabel: string;
  runtimeCompatible: boolean;
  reason?: string;
}

export interface ValidationCheckItem {
  name: string;
  passed: boolean;
  detail: string;
}

export interface PrePublishReviewSummary {
  totalPendingOperations: number;
  modifiedPages: string[];
  modifiedComponents: string[];
  globalModifications: number;
  responsiveModifications: number;
  addedOrRemovedSections: number;
  changedMedia: number;
  seoModifications: number;
  runtimeChangesCount: number;
  sourceCodeChangesCount: number;
}

export interface PrePublishValidationReport {
  valid: boolean;
  buildRequired: boolean;
  buildStatusLabel:
    | 'No production build required. Ready for direct publishing.'
    | 'Source-code development and production build required.';
  versionConflict: boolean;
  workspaceBaseRevision: number;
  activePublishedRevision: number;
  checks: ValidationCheckItem[];
  errors: string[];
  warnings: string[];
  classifiedChanges: ClassifiedModification[];
  summary: PrePublishReviewSummary;
}

export interface PublishingEventLog {
  step: string;
  label: string;
  status: 'completed' | 'failed' | 'rolled_back';
  timestamp: string;
  detail?: string;
}

export interface PublishingHistoryRecord {
  releaseId: string;
  revision: number;
  previousRevision: number;
  workspaceId: string;
  publishedBy: string;
  publishedAt: string;
  modifiedPages: string[];
  modificationSummary: string;
  validationPassed: boolean;
  status: 'published' | 'rolled_back' | 'failed';
  buildCount: number;
  isRollback?: boolean;
  events: PublishingEventLog[];
}

export interface PublishedRuntimeBundle {
  schemaVersion: 1;
  revision: number;
  releaseId: string;
  publishedAt: string;
  publishedBy: string;
  operations: RuntimeEditOperation[];
  seoOverrides: SeoOverrideConfig[];
  etag: string;
}

export interface PublishingCenterOverview {
  published: PublishedRuntimeBundle;
  workspace: StudioDraftWorkspace;
  validation: PrePublishValidationReport;
  history: PublishingHistoryRecord[];
  runtimeFiles: string[];
}

// ------------------------------------------------------------------
// Unified Release Management, Backups, Disaster Recovery & Audit
// ------------------------------------------------------------------

export type ReleaseKind = 'runtime' | 'source' | 'rollback' | 'recovery';
export type ReleaseDeploymentStatus = 'live' | 'superseded' | 'failed' | 'rolled_back';

export interface UnifiedReleaseRecord {
  releaseId: string;
  versionNumber: string;
  revision: number;
  projectId: string;
  workspaceId: string;
  sourceRevision: string;
  runtimeRevision: number;
  componentRegistryVersion: string;
  artifactReference: string;
  artifactChecksum: string;
  changedFiles: string[];
  changedPages: string[];
  changedComponents: string[];
  modificationSummary: string;
  publishedBy: string;
  publishedAt: string;
  previousReleaseId: string | null;
  buildJobReference: string | null;
  releaseType: ReleaseKind;
  buildRequired: boolean;
  buildCount: number;
  deploymentStatus: ReleaseDeploymentStatus;
  validationResults: {
    passed: boolean;
    checksCount: number;
    errors: string[];
    warnings: string[];
  };
  databaseCompatibility: {
    schemaVersion: number;
    backwardCompatible: boolean;
    businessDataUntouched: true;
    note: string;
  };
  protectedSnapshot: boolean;
  mediaReferences: string[];
  events: PublishingEventLog[];
}

export interface BackupSnapshotRecord {
  backupId: string;
  releaseId: string;
  revision: number;
  kind: 'pre_publish' | 'pre_rollback' | 'manual' | 'source_artifact';
  createdAt: string;
  createdBy: string;
  filePath: string;
  sizeBytes: number;
  checksumSha256: string;
  integrityVerified: boolean;
  protectedSnapshot: boolean;
  includesSourceArtifact: boolean;
  mediaReferences: string[];
  note: string;
}

export interface BackupRetentionPolicy {
  maxRetainedReleases: number;
  maxStorageMb: number;
  scheduledCleanupEnabled: boolean;
  externalBackupNote: string;
  lastCleanupAt: string | null;
}

export interface BackupStorageSummary {
  totalBytes: number;
  maxStorageBytes: number;
  backupCount: number;
  verifiedCount: number;
  protectedCount: number;
  activeReleaseId: string;
  lastVerifiedWorkingReleaseId: string;
  policy: BackupRetentionPolicy;
  backups: BackupSnapshotRecord[];
}

export type SelectiveRecoveryScope =
  | 'page'
  | 'section'
  | 'component'
  | 'global_design'
  | 'header'
  | 'footer'
  | 'navigation'
  | 'property'
  | 'source_file';

export type AuditActionType =
  | 'ai_modification_generated'
  | 'admin_approval'
  | 'source_patch_staged'
  | 'production_publish_runtime'
  | 'production_publish_source'
  | 'build_started'
  | 'build_failed'
  | 'deployment_failed'
  | 'backup_created'
  | 'backup_downloaded'
  | 'backup_cleanup'
  | 'rollback_runtime'
  | 'rollback_source'
  | 'selective_recovery'
  | 'emergency_recovery'
  | 'draft_created_from_release'
  | 'security_setting_changed'
  | 'staging_failure_simulation';

export interface ImmutableAuditEntry {
  auditId: string;
  timestamp: string;
  action: AuditActionType;
  actor: string;
  status: 'success' | 'denied' | 'failed' | 'rolled_back';
  releaseId?: string;
  workspaceId?: string;
  summary: string;
  metadata?: Record<string, string | number | boolean>;
  entryHash: string;
}

export interface StudioGovernanceSettings {
  editingMode: 'hybrid' | 'runtime_only' | 'source_only';
  preferRuntimeEditing: boolean;
  autoSaveDrafts: boolean;
  productionBuildOnEveryMessage: boolean;
  productionBuildOnEveryChange: boolean;
  incrementalDevelopmentPreview: 'enabledWhereSupported' | 'disabled';
  batchSourceChanges: boolean;
  buildOnPublishWhenRequired: boolean;
  directRuntimePublishing: boolean;
  requireProductionApproval: boolean;
  automaticBackup: boolean;
  rollbackEnabled: boolean;
  secureSourceWorkspace: boolean;
  multiProviderAI: boolean;
  dynamicModelSelection: boolean;
  intelligenceLevelsEnabled: boolean;
  aiUsageTracking: boolean;
  protectExistingWebsite: boolean;
  isolatedBuildExecution: boolean;
}

export interface AiUsageLimitsConfig {
  dailyRequestLimit: number;
  monthlySpendLimitUsd: number;
  maxContextChars: number;
  maxOutputTokens: number;
  maxToolInvocations: number;
  maxRepairAttempts: number;
  requireApprovalOverUsd: number;
}

export interface AiUsageRecord {
  id: string;
  timestamp: string;
  provider: string;
  model: string;
  operation: 'studio_chat' | 'studio_edit' | 'source_patch' | 'build_repair' | 'image_generation';
  inputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  estimatedCostUsd: number;
  usageSource: 'provider_reported' | 'estimated';
  durationMs: number;
  ok: boolean;
  errorCategory?: string;
}

export interface AiUsageDashboardSummary {
  limits: AiUsageLimitsConfig;
  totals: {
    requestsToday: number;
    requestsThisMonth: number;
    failedRequests: number;
    avgDurationMs: number;
    inputTokens: number;
    outputTokens: number;
    reasoningTokens: number;
    estimatedCostThisMonthUsd: number;
    buildRepairRequests: number;
    imageGenerationRequests: number;
  };
  byProvider: Array<{
    provider: string;
    requests: number;
    failed: number;
    inputTokens: number;
    outputTokens: number;
    estimatedCostUsd: number;
  }>;
  byModel: Array<{
    provider: string;
    model: string;
    requests: number;
    inputTokens: number;
    outputTokens: number;
    estimatedCostUsd: number;
  }>;
  recent: AiUsageRecord[];
}

export interface SourceWorkspacePatch {
  patchId: string;
  filePath: string;
  changeType: 'modify' | 'create';
  summary: string;
  previousContent: string;
  proposedContent: string;
  createdAt: string;
  createdBy: string;
  undone?: boolean;
}

export interface SourceWorkspaceState {
  workspaceId: string;
  name: string;
  status: 'active' | 'building' | 'published' | 'discarded';
  baseSourceRevision: string;
  patches: SourceWorkspacePatch[];
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
  lastTypecheck?: {
    ok: boolean;
    checkedAt: string;
    output: string;
  };
  lastBuildJob?: {
    jobId: string;
    status: 'succeeded' | 'failed';
    startedAt: string;
    finishedAt: string;
    buildCount: number;
    artifactReference?: string;
    artifactChecksum?: string;
    logSnippet: string;
  };
}

