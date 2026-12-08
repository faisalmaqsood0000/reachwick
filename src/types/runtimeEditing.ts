export type RuntimeOpType =
  | 'updateContent'
  | 'updateStyle'
  | 'updateResponsiveStyle'
  | 'updateComponentProps'
  | 'reorderSection'
  | 'duplicateSection'
  | 'removeSection'
  | 'addRegisteredSection'
  | 'toggleVisibility'
  | 'updateDesignToken'
  | 'updateSeo'
  | 'createRuntimePage';

export type ModificationScope =
  | 'element'
  | 'multiple'
  | 'component'
  | 'section'
  | 'page'
  | 'global'
  | 'website';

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

export interface RuntimeCreatedPageSection {
  instanceId: string;
  templateId: RegisteredSectionTemplateId;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface RuntimeCreatedPageConfig {
  slug: string;
  title: string;
  subtitle: string;
  seoTitle?: string;
  seoDescription?: string;
  sections: RuntimeCreatedPageSection[];
}

export interface RuntimeEditPlan {
  classification: EditPlanClassification;
  buildStatusLabel: 'No production build required.' | 'Source-code development required.';
  summary: string;
  explanation: string;
  operations: RuntimeEditOperation[];
  rejectedOperations: RejectedRuntimeOperation[];
  unsupportedReasons?: string[];
  seoOverrides?: SeoOverrideConfig[];
  runtimePages?: RuntimeCreatedPageConfig[];
  requiresBroaderApproval?: boolean;
  broaderApprovalReason?: string;
  outOfScopeOperations?: RuntimeEditOperation[];
  contextSummary?: {
    estimatedChars: number;
    estimatedTokens: number;
    scope: ModificationScope;
    targetCount: number;
  };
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
  componentName?: string;
  pageLabel: string;
  pagePath: string;
  currentUrl?: string;
  dimensions: string;
  textContent: string;
  href?: string;
  src?: string;
  poster?: string;
  alt?: string;
  parentSectionId?: string;
  parentComponent?: string;
  sectionHierarchy?: string[];
  htmlStructure?: string;
  currentProps?: Record<string, string>;
  alignment?: string;
  margins?: string;
  padding?: string;
  responsiveProperties?: Record<string, Record<string, string>>;
  pendingModifications?: Array<{
    id: string;
    modificationType: string;
    propertyName: string;
    proposedValue: string;
    responsiveScope: ResponsiveScope;
  }>;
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
  currentUrl?: string;
  viewport: 'desktop' | 'tablet' | 'mobile';
  sections: RuntimeSectionSnapshot[];
  selectedElement: RuntimeSelectedElementSnapshot | null;
  selectedElements?: RuntimeSelectedElementSnapshot[];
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

export interface PersistedConversationMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  pagePath: string;
  viewport: string;
  providerLabel?: string;
  model?: string;
  intelligenceLevel?: string;
  selectedTargetLabel?: string;
  attachments?: Array<{
    name: string;
    kind: 'image' | 'document' | 'screenshot';
    mimeType: string;
    sizeBytes: number;
  }>;
  batchSummary?: string;
  appliedStatus?: 'pending' | 'applied' | 'rejected';
}

export interface StudioDraftWorkspace {
  id: string;
  name: string;
  projectId: string;
  ownerUid: string;
  ownerEmail: string;
  baseRevision: number;
  version: number;
  status: 'active' | 'published' | 'archived' | 'discarded';
  operations: RuntimeEditOperation[];
  seoOverrides: SeoOverrideConfig[];
  runtimePages: RuntimeCreatedPageConfig[];
  modifiedPages: string[];
  buildRequired: boolean;
  undoStack: RuntimeEditOperation[][];
  redoStack: RuntimeEditOperation[][];
  conversationHistory: PersistedConversationMessage[];
  updatedByEmail: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudioWorkspaceSummary {
  id: string;
  name: string;
  projectId: string;
  ownerUid: string;
  ownerEmail: string;
  baseRevision: number;
  version: number;
  status: 'active' | 'published' | 'archived' | 'discarded';
  isActive: boolean;
  operationsCount: number;
  seoOverridesCount: number;
  runtimePagesCount: number;
  modifiedPages: string[];
  buildRequired: boolean;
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
  runtimePages?: RuntimeCreatedPageConfig[];
  etag: string;
}

export interface PublishingCenterOverview {
  published: PublishedRuntimeBundle;
  workspace: StudioDraftWorkspace;
  workspaces?: StudioWorkspaceSummary[];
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

export type StudioRole =
  | 'super_admin'
  | 'admin'
  | 'developer'
  | 'designer'
  | 'content_editor'
  | 'reviewer'
  | 'editor';

export type StudioDevelopmentMode = 'auto' | 'visual' | 'developer';

export type SelectiveRecoveryScope =
  | 'page'
  | 'section'
  | 'component'
  | 'global_design'
  | 'header'
  | 'footer'
  | 'navigation'
  | 'property'
  | 'operation'
  | 'source_file';

export type AuditActionType =
  | 'ai_modification_generated'
  | 'admin_approval'
  | 'source_patch_staged'
  | 'source_patch_reviewed'
  | 'production_publish_runtime'
  | 'production_publish_source'
  | 'build_started'
  | 'build_failed'
  | 'build_cancelled'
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
  developmentMode: StudioDevelopmentMode;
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
  contextAwareEditing: boolean;
  persistentWorkspaces: boolean;
  aiUsageTracking: boolean;
  protectExistingWebsite: boolean;
  isolatedBuildExecution: boolean;
  silentPaidApiFallback: boolean;
  unrestrictedCommandExecution: boolean;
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
  changeType: 'modify' | 'create' | 'rename' | 'delete';
  renamedFrom?: string;
  summary: string;
  previousContent: string;
  proposedContent: string;
  baseFileChecksum?: string;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  requiresSensitiveApproval?: boolean;
  sensitiveReason?: string;
  sensitiveApprovedBy?: string;
  createdAt: string;
  createdBy: string;
  undone?: boolean;
}

export interface PersistentBuildJob {
  jobId: string;
  workspaceId: string;
  sourceRevision: string;
  runtimeRevision: number;
  status: 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled';
  exitCode: number | null;
  startedAt: string;
  finishedAt: string | null;
  durationMs: number;
  retryCount: number;
  warningCount: number;
  errorCount: number;
  buildCount: number;
  artifactReference?: string;
  artifactChecksum?: string;
  failingFiles: string[];
  logs: string;
  triggeredBy: string;
  cancelledBy?: string;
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
    durationMs?: number;
    errorCount?: number;
    output: string;
  };
  lastBuildJob?: {
    jobId: string;
    status: 'succeeded' | 'failed' | 'cancelled';
    startedAt: string;
    finishedAt: string;
    durationMs?: number;
    exitCode?: number | null;
    buildCount: number;
    artifactReference?: string;
    artifactChecksum?: string;
    logSnippet: string;
  };
}

