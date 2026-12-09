import 'dotenv/config';
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { WebSocketServer, type WebSocket } from 'ws';
import nodemailer, { type Transporter } from 'nodemailer';
import sharp from 'sharp';
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';
import { fileURLToPath } from 'node:url';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
  apiKey?: string;
  authDomain?: string;
}

function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(moduleDir, 'firebase-applet-config.json'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return JSON.parse(fs.readFileSync(candidate, 'utf-8')) as FirebaseAppletConfig;
    }
  }
  throw new Error('firebase-applet-config.json not found at project root.');
}

const firebaseConfig = loadFirebaseAppletConfig();
import {
  INTELLIGENCE_LEVEL_SPECS,
  PROVIDER_CATALOG,
  clampTimeoutMs,
  deleteAiIntegration,
  disconnectAiIntegration,
  discoverAndSaveIntegrationModels,
  executeStudioAdvisoryChat,
  getAiIntegrationById,
  getIntegrationModelsWithCapabilities,
  getStudioPreferences,
  isValidIntelligenceLevel,
  isValidProviderId,
  listAiIntegrations,
  refreshIntegrationOAuthToken,
  saveOAuthConnectionFromExchange,
  saveStudioPreferences,
  setDefaultAiIntegration,
  streamStudioAdvisoryChat,
  testStoredIntegrationConnection,
  upsertAiIntegration,
  validateStudioAttachments,
  type AiAuthMethod,
  type ErrorCategory,
  type StudioChatRequest,
  type StudioSelectedTargetRef,
} from './server/aiIntegrationsStore.ts';
import {
  consumePendingOAuthSession,
  createOAuthAuthorizationUrl,
  exchangeOAuthCode,
  getOAuthReadinessMap,
  isOAuthSupportedProvider,
  renderOAuthCallbackHtml,
  type OAuthFlowMode,
} from './server/aiOAuthManager.ts';
import {
  executeStudioRuntimeEdit,
  validateRuntimeEditPlan,
} from './server/studioRuntimeEngine.ts';
import {
  activateDraftWorkspace,
  archiveDraftWorkspace,
  createDraftWorkspace,
  deleteDraftWorkspace,
  discardDraftWorkspace,
  duplicateDraftWorkspace,
  getActiveDraftWorkspace,
  getActivePublishedBundle,
  getPublishingCenterOverview,
  listDraftWorkspaces,
  readSafeRuntimeArtifact,
  renameDraftWorkspace,
  saveDraftWorkspace,
  validateOperationsForPublishing,
} from './server/runtimePublishingEngine.ts';
import {
  appendAuditLog,
  approveRejectSourcePatch,
  buildAuthorizedBackupDownload,
  cancelBuildJob,
  checkAiUsageQuotaBeforeRequest,
  compareStoredRevisions,
  createDraftFromRevision,
  createVerifiedBackupSnapshot,
  executeSelectiveRecovery,
  executeUnifiedRuntimePublish,
  executeUnifiedRuntimeRollback,
  exportBuildJobLogs,
  getAiUsageDashboardSummary,
  getAuditHistory,
  getBackupStorageSummary,
  getBuildJobById,
  getEmergencyRecoveryStatus,
  getProductionBuildMetrics,
  getSourceWorkspaceDiffs,
  getSourceWorkspaceState,
  getStoredRevisionBundle,
  getStudioGovernanceSettings,
  listBuildJobs,
  listEditableSourceFiles,
  listUnifiedReleases,
  publishSourceWorkspaceWithCombinedBuild,
  recordAiUsageEvent,
  renderIndependentEmergencyRecoveryHtml,
  rollbackSourceCodeFromVerifiedArtifact,
  runControlledStagingFailureRecoveryTest,
  runSafeBackupCleanup,
  runSourceWorkspaceValidation,
  setEmergencyDeploymentJobsDisabled,
  stageSourceWorkspacePatch,
  toggleBackupProtection,
  undoRedoSourcePatch,
  updateAiUsageLimits,
  updateBackupRetentionPolicy,
  updateStudioGovernanceSettings,
  verifyBackupIntegrity,
} from './server/studioReleaseAndRecoveryEngine.ts';
import {
  getActualBuildConfiguration,
  getExternalBuildWorkerStatus,
  getHostingerAdapterStatus,
  inspectApiContracts,
  inspectComponentFile,
  inspectProjectDependencies,
  inspectWebsiteRoutes,
  listProjectFilesSafe,
  readAuthorizedSourceFile,
  resolveVisualElementToSource,
  searchSourceCodeSafe,
  testHostingerAdapterConnection,
  verifyLiveRelease,
} from './server/studioSourceDevEngine.ts';
import type {
  PageRuntimeSnapshot,
  RuntimeEditOperation,
  SelectiveRecoveryScope,
  SeoOverrideConfig,
  StudioDevelopmentMode,
  StudioRole,
} from './src/types/runtimeEditing.ts';
import {
  APP_ICON_PATH,
  INDEX_ROBOTS_CONTENT,
  NOINDEX_ROBOTS_CONTENT,
  SITE_BASE_URL,
  buildJsonLdForRoute,
  getIndexableSeoProfile,
  normalizeSeoRoutePath,
} from './src/data/seoConfig.ts';

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'uploads');
const DATA_DIR = path.resolve(ROOT_DIR, '.reachwick-data');
const SRC_ASSETS_DIR = path.resolve(ROOT_DIR, 'src', 'assets', 'images');
const RUNTIME_CONFIG_FILE = path.resolve(DATA_DIR, 'runtime-integrations.json');
const REMINDER_QUEUE_FILE = path.resolve(DATA_DIR, 'reminder-queue.json');
const EMAIL_TEMPLATES_FILE = path.resolve(DATA_DIR, 'email-templates.json');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

const adminApp = getApps().length
  ? getApps()[0]
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
};

const ALLOWED_ASPECT_RATIOS = new Set(['1:1', '3:4', '4:3', '9:16', '16:9']);
const ALLOWED_IMAGE_SIZES = new Set(['1K', '2K', '4K']);

const ALLOWED_PUBLIC_ROUTES = new Set([
  '/',
  '/work',
  '/services',
  '/services/vehicle-wrap-design',
  '/services/custom-web-development',
  '/services/brand-identity',
  '/services/ecommerce-solutions',
  '/services/seo-growth',
  '/services/digital-campaigns',
  '/industries',
  '/about',
  '/insights',
  '/faq',
  '/contact',
  '/book-a-call',
  '/privacy',
  '/privacy-policy',
]);

// Simple in-memory rate limiter for public AI/booking endpoints
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimit(maxPerMinute: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const entry = rateLimitBuckets.get(key);
    if (!entry || now > entry.resetAt) {
      rateLimitBuckets.set(key, { count: 1, resetAt: now + 60_000 });
      next();
      return;
    }
    if (entry.count >= maxPerMinute) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    entry.count += 1;
    next();
  };
}

interface AuthenticatedRequest extends Request {
  user?: DecodedIdToken;
  adminRole?: StudioRole;
}

type StudioCapability =
  | 'read_studio'
  | 'runtime_edit'
  | 'publish_runtime'
  | 'source_dev'
  | 'build_deploy'
  | 'manage_ai_keys'
  | 'manage_backups_recovery'
  | 'manage_governance';

const ROLE_CAPABILITIES: Record<StudioRole, ReadonlySet<StudioCapability>> = {
  super_admin: new Set<StudioCapability>([
    'read_studio',
    'runtime_edit',
    'publish_runtime',
    'source_dev',
    'build_deploy',
    'manage_ai_keys',
    'manage_backups_recovery',
    'manage_governance',
  ]),
  admin: new Set<StudioCapability>([
    'read_studio',
    'runtime_edit',
    'publish_runtime',
    'source_dev',
    'build_deploy',
    'manage_ai_keys',
    'manage_backups_recovery',
    'manage_governance',
  ]),
  developer: new Set<StudioCapability>([
    'read_studio',
    'runtime_edit',
    'publish_runtime',
    'source_dev',
    'build_deploy',
  ]),
  designer: new Set<StudioCapability>(['read_studio', 'runtime_edit']),
  content_editor: new Set<StudioCapability>(['read_studio', 'runtime_edit']),
  editor: new Set<StudioCapability>(['read_studio', 'runtime_edit']),
  reviewer: new Set<StudioCapability>(['read_studio']),
};

function getCapabilitiesForRole(role: StudioRole): StudioCapability[] {
  return Array.from(ROLE_CAPABILITIES[role] || ROLE_CAPABILITIES.reviewer);
}

const BOOTSTRAPPED_ADMIN_EMAIL = 'faisalmaqsood0000@gmail.com';
const verifiedAdminCache = new Map<string, { role: StudioRole; expiresAt: number }>();

function normalizeAdminEmailKey(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
}

function normalizeStudioRole(raw: unknown): StudioRole {
  if (
    raw === 'super_admin' ||
    raw === 'admin' ||
    raw === 'developer' ||
    raw === 'designer' ||
    raw === 'content_editor' ||
    raw === 'reviewer' ||
    raw === 'editor'
  ) {
    return raw;
  }
  return 'content_editor';
}

async function resolveApprovedAdminAccount(
  email: string,
  idToken: string
): Promise<{ approved: boolean; role: StudioRole }> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return { approved: false, role: 'reviewer' };
  if (normalized === BOOTSTRAPPED_ADMIN_EMAIL) return { approved: true, role: 'super_admin' };

  const envAdmins = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (envAdmins.includes(normalized)) return { approved: true, role: 'admin' };

  const cached = verifiedAdminCache.get(normalized);
  if (cached && cached.expiresAt > Date.now()) {
    return { approved: true, role: cached.role };
  }

  // Verify against Firestore /allowedAdmins/{emailKey} using the user's own verified ID token
  try {
    const emailKey = normalizeAdminEmailKey(normalized);
    const dbId = encodeURIComponent(firebaseConfig.firestoreDatabaseId || '(default)');
    const projectId = encodeURIComponent(firebaseConfig.projectId);
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents/allowedAdmins/${encodeURIComponent(emailKey)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const resp = await fetch(url, {
        method: 'GET',
        headers: { Authorization: `Bearer ${idToken}` },
        signal: controller.signal,
      });
      if (resp.ok) {
        const docJson = (await resp.json()) as {
          fields?: { role?: { stringValue?: string } };
        };
        const role = normalizeStudioRole(docJson?.fields?.role?.stringValue);
        verifiedAdminCache.set(normalized, { role, expiresAt: Date.now() + 60_000 });
        return { approved: true, role };
      }
      return { approved: false, role: 'reviewer' };
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return { approved: false, role: 'reviewer' };
  }
}

async function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required. Please sign in to the ReachWick Admin panel.' });
      return;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      res.status(401).json({ error: 'Missing authentication token.' });
      return;
    }
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email || decoded.email_verified !== true) {
      res.status(403).json({ error: 'A verified Google account email is required.' });
      return;
    }
    const check = await resolveApprovedAdminAccount(decoded.email, token);
    if (!check.approved) {
      res.status(403).json({ error: 'Approved ReachWick admin privileges are required for this endpoint.' });
      return;
    }
    req.user = decoded;
    req.adminRole = check.role;
    next();
  } catch (err) {
    console.error('Admin token verification failed:', err);
    res.status(401).json({ error: 'Invalid or expired session token. Please sign in again.' });
  }
}

function requireStudioPermission(capability: StudioCapability) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const role: StudioRole = req.adminRole || 'reviewer';
    const allowed = ROLE_CAPABILITIES[role]?.has(capability) ?? false;
    if (!allowed) {
      appendAuditLog({
        action: 'security_setting_changed',
        actor: req.user?.email || 'unknown',
        status: 'denied',
        summary: `RBAC denied capability '${capability}' for role '${role}' on ${req.method} ${req.path}`,
      });
      res.status(403).json({
        ok: false,
        error: `Insufficient role permissions: '${role}' cannot perform '${capability}'.`,
        requiredCapability: capability,
        currentRole: role,
      });
      return;
    }
    next();
  };
}

function errorCategoryToHttpStatus(category?: ErrorCategory): number {
  switch (category) {
    case 'invalid_api_key':
    case 'token_expired':
      return 401;
    case 'insufficient_permissions':
    case 'subscription_ineligible':
    case 'billing_approval_required':
      return 403;
    case 'quota_exceeded':
      return 429;
    case 'model_unavailable':
      return 404;
    case 'invalid_endpoint':
      return 400;
    case 'network_error':
      return 502;
    default:
      return 502;
  }
}

// ------------------------------------------------------------------
// Runtime Integrations Config (Meet / Zoom / Hours / Email Reminders)
// ------------------------------------------------------------------
interface RuntimeIntegrationsConfig {
  meetingProvider: 'google_meet' | 'zoom' | 'phone';
  meetingHostName: string;
  googleMeetUrl: string;
  zoomMeetingUrl: string;
  meetingInstructions: string;
  slotDurationMinutes: number;
  workStartHour: number;
  workEndHour: number;
  timezone: string;
  senderName: string;
  senderEmail: string;
  sendConfirmationEmail: boolean;
  sendDayStartedReminder: boolean;
  sendBefore30MinReminder: boolean;
  aiProvider: 'gemini' | 'openai';
  aiChatModel: string;
  aiVoiceModel: string;
  openaiModel: string;
  aiThinkingLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  aiTone: string;
  aiLanguages: string;
  enableAiEmailWriter: boolean;
  enableAiContentWriter: boolean;
  enableAiImageStudio: boolean;
}

const DEFAULT_RUNTIME_CONFIG: RuntimeIntegrationsConfig = {
  meetingProvider: 'google_meet',
  meetingHostName: 'ReachWick Strategy Directors',
  googleMeetUrl: 'https://meet.google.com/new',
  zoomMeetingUrl: '',
  meetingInstructions:
    'Join 2 minutes early via the link above. Have your vehicle details, website URL, or project goals handy.',
  slotDurationMinutes: 30,
  workStartHour: 9,
  workEndHour: 18,
  timezone: 'Europe/London',
  senderName: 'WICK',
  senderEmail: 'hello@reachwick.co.uk',
  sendConfirmationEmail: true,
  sendDayStartedReminder: true,
  sendBefore30MinReminder: true,
  aiProvider: 'gemini',
  aiChatModel: 'gemini-4-hydrogen',
  aiVoiceModel: 'gemini-4-live',
  openaiModel: 'gpt-4o-mini',
  aiThinkingLevel: 'LOW',
  aiTone: 'Executive & Commercial (UK Agency)',
  aiLanguages: 'Auto-Match Visitor (English UK + Urdu / Roman Urdu)',
  enableAiEmailWriter: true,
  enableAiContentWriter: true,
  enableAiImageStudio: true,
};

function resolveThinkingLevel(level: string | undefined): ThinkingLevel {
  if (level === 'HIGH') return ThinkingLevel.HIGH;
  if (level === 'MEDIUM') return ThinkingLevel.MEDIUM;
  return ThinkingLevel.LOW;
}

function sanitizeMeetingUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return '';
    const host = parsed.hostname.toLowerCase();
    const isAllowed =
      host === 'meet.google.com' ||
      host === 'zoom.us' ||
      host.endsWith('.zoom.us') ||
      host === 'teams.microsoft.com';
    return isAllowed ? parsed.toString().slice(0, 500) : '';
  } catch {
    return '';
  }
}

function loadRuntimeConfig(): RuntimeIntegrationsConfig {
  try {
    if (fs.existsSync(RUNTIME_CONFIG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(RUNTIME_CONFIG_FILE, 'utf8')) as Partial<RuntimeIntegrationsConfig>;
      const merged = { ...DEFAULT_RUNTIME_CONFIG, ...parsed };
      if (!['gemini', 'openai'].includes(merged.aiProvider)) {
        merged.aiProvider = 'gemini';
      }
      if (!['gemini-4-hydrogen', 'gemini-3.1-flash-lite'].includes(merged.aiChatModel)) {
        merged.aiChatModel = 'gemini-4-hydrogen';
      }
      if (!['gemini-4-live', 'gemini-4-live-translate'].includes(merged.aiVoiceModel)) {
        merged.aiVoiceModel = 'gemini-4-live';
      }
      if (!['gpt-4o-mini', 'gpt-4o'].includes(merged.openaiModel)) {
        merged.openaiModel = 'gpt-4o-mini';
      }
      if (!['LOW', 'MEDIUM', 'HIGH'].includes(merged.aiThinkingLevel)) {
        merged.aiThinkingLevel = 'LOW';
      }
      return merged;
    }
  } catch {
    // Fallback to defaults
  }
  return { ...DEFAULT_RUNTIME_CONFIG };
}

function saveRuntimeConfig(cfg: RuntimeIntegrationsConfig): void {
  fs.writeFileSync(RUNTIME_CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf8');
}

let runtimeConfig: RuntimeIntegrationsConfig = loadRuntimeConfig();

// ------------------------------------------------------------------
// Scheduled Email Reminder Queue (Day-Started & 30-Min Before)
// ------------------------------------------------------------------
interface ScheduledReminderItem {
  bookingRef: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  timezone: string;
  meetingProvider: 'google_meet' | 'zoom' | 'phone';
  meetingLink: string;
  reminderDaySent: boolean;
  reminder30MinSent: boolean;
  createdAt: string;
}

function loadReminderQueue(): ScheduledReminderItem[] {
  try {
    if (fs.existsSync(REMINDER_QUEUE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(REMINDER_QUEUE_FILE, 'utf8')) as unknown;
      if (Array.isArray(parsed)) return parsed as ScheduledReminderItem[];
    }
  } catch {
    // Ignore corrupt file
  }
  return [];
}

function persistReminderQueue(items: ScheduledReminderItem[]): void {
  fs.writeFileSync(REMINDER_QUEUE_FILE, JSON.stringify(items.slice(-200), null, 2), 'utf8');
}

let reminderQueue: ScheduledReminderItem[] = loadReminderQueue();

// ------------------------------------------------------------------
// Hostinger Mail Defaults (hello@reachwick.co.uk) & Branded HTML Templates
// ------------------------------------------------------------------
const HOSTINGER_MAIL_DEFAULTS = {
  smtpHost: 'smtp.hostinger.com',
  smtpPort: 465,
  smtpSecure: true,
  imapHost: 'imap.hostinger.com',
  imapPort: 993,
  pop3Host: 'pop.hostinger.com',
  pop3Port: 995,
  defaultEmail: 'hello@reachwick.co.uk',
};

type EmailTemplateId =
  | 'enquiry_received_client'
  | 'enquiry_received_admin'
  | 'chat_lead_received'
  | 'booking_confirmed'
  | 'booking_day_started'
  | 'booking_before_30m';

interface BrandedEmailTemplate {
  id: EmailTemplateId;
  name: string;
  label: string;
  triggerLabel: string;
  triggerDescription: string;
  subject: string;
  kicker: string;
  heading: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  enabled: boolean;
  variables: string[];
}

const DEFAULT_EMAIL_TEMPLATES: BrandedEmailTemplate[] = [
  {
    id: 'enquiry_received_client',
    name: 'Client Enquiry & Quote Confirmation',
    label: 'Client Enquiry & Quote Confirmation',
    triggerLabel: 'Sent automatically when a visitor submits the Contact or Project Quote form',
    triggerDescription: 'Sent automatically when a visitor submits the Contact or Project Quote form',
    subject: 'We received your ReachWick project brief — {{service}}',
    kicker: 'WICK · REACHWICK BRIEF RECEIVED',
    heading: 'Thank you, {{name}} — your brief is with our directors.',
    body: 'We have received your enquiry for {{service}}{{projectLine}}. Our London (Dagenham) and Lahore studio team is reviewing your goals now and will send a clear written proposal and estimate within 24 working hours.\n\nIf you prefer to jump straight onto a live 1-on-1 call, you can reserve a slot immediately using the button below or call us directly on +44 7723 122581.',
    ctaLabel: 'Book a Strategy Call',
    ctaUrl: '{{appUrl}}/book-a-call',
    enabled: true,
    variables: ['name', 'service', 'projectLine', 'appUrl'],
  },
  {
    id: 'enquiry_received_admin',
    name: 'Internal New Lead Alert (Studio Desk)',
    label: 'Internal New Lead Alert (Studio Desk)',
    triggerLabel: 'Sent immediately to hello@reachwick.co.uk on every new website lead',
    triggerDescription: 'Sent immediately to hello@reachwick.co.uk on every new website lead',
    subject: 'New ReachWick Lead: {{name}} — {{service}}',
    kicker: 'NEW INBOUND LEAD ALERT',
    heading: 'New {{sourceLabel}} received from {{name}}',
    body: 'Name: {{name}}\nEmail: {{email}}\nPhone: {{phone}}\nService Interest: {{service}}\nBudget / Estimate: {{budget}}\n\nClient Brief:\n{{message}}',
    ctaLabel: 'Open WickHome Portal',
    ctaUrl: '{{appUrl}}/wickhome',
    enabled: true,
    variables: ['sourceLabel', 'name', 'email', 'phone', 'service', 'budget', 'message', 'appUrl'],
  },
  {
    id: 'chat_lead_received',
    name: 'Live AI Concierge Lead Confirmation',
    label: 'Live AI Concierge Lead Confirmation',
    triggerLabel: 'Sent when a visitor confirms their details in the Live Voice / Chat AI widget',
    triggerDescription: 'Sent when a visitor confirms their details in the Live Voice / Chat AI widget',
    subject: 'Thanks for chatting with WICK AI — {{service}}',
    kicker: 'WICK LIVE CONCIERGE',
    heading: 'Great speaking with you, {{name}}!',
    body: 'Our ReachWick studio team has received your conversation summary regarding {{service}} along with your contact number ({{phone}}).\n\nA senior specialist from our Dagenham, London & Lahore team will follow up shortly with tailored options and pricing.',
    ctaLabel: 'Explore Recent Case Studies',
    ctaUrl: '{{appUrl}}/work',
    enabled: true,
    variables: ['name', 'service', 'phone', 'appUrl'],
  },
  {
    id: 'booking_confirmed',
    name: 'Strategy Call Confirmed + Calendar Invite',
    label: 'Strategy Call Confirmed + Calendar Invite',
    triggerLabel: 'Sent immediately when a call is booked (includes .ics calendar attachment)',
    triggerDescription: 'Sent immediately when a call is booked (includes .ics calendar attachment)',
    subject: 'Confirmed: Your ReachWick Call ({{date}} at {{time}}) — Ref {{bookingRef}}',
    kicker: 'CALL CONFIRMED · REF {{bookingRef}}',
    heading: 'Your {{meetingProvider}} strategy call is locked in, {{name}}.',
    body: 'Your {{durationMinutes}}-minute strategy call with {{hostName}} for {{service}} is confirmed.\n\nDate: {{date}}\nTime: {{time}} ({{timezone}})\nPlatform: {{meetingProvider}}\n\n{{instructions}}\n\nWe have also attached an .ics calendar invite and scheduled automatic morning-of-day and 30-minute pre-call reminders.',
    ctaLabel: 'Open {{meetingProvider}} Room',
    ctaUrl: '{{meetingLink}}',
    enabled: true,
    variables: [
      'bookingRef',
      'name',
      'service',
      'date',
      'time',
      'timezone',
      'meetingProvider',
      'meetingLink',
      'durationMinutes',
      'hostName',
      'instructions',
    ],
  },
  {
    id: 'booking_day_started',
    name: 'Day-Started Call Follow-Up Reminder',
    label: 'Day-Started Call Follow-Up Reminder',
    triggerLabel: 'Sent automatically on the morning of the scheduled call',
    triggerDescription: 'Sent automatically on the morning of the scheduled call',
    subject: "Today's Call Reminder: ReachWick {{service}} at {{time}}",
    kicker: 'TODAY IS THE DAY · REF {{bookingRef}}',
    heading: 'Looking forward to speaking today, {{name}}.',
    body: 'This is a friendly morning follow-up confirming your ReachWick {{meetingProvider}} session today at {{time}} ({{timezone}}) for {{service}}.\n\n{{instructions}}\n\nNeed to reschedule? Simply reply to this email or call +44 7723 122581.',
    ctaLabel: 'Join {{meetingProvider}}',
    ctaUrl: '{{meetingLink}}',
    enabled: true,
    variables: [
      'bookingRef',
      'name',
      'service',
      'time',
      'timezone',
      'meetingProvider',
      'meetingLink',
      'instructions',
    ],
  },
  {
    id: 'booking_before_30m',
    name: '30-Minute Pre-Call Alert',
    label: '30-Minute Pre-Call Alert',
    triggerLabel: 'Sent automatically 30 minutes before the call begins',
    triggerDescription: 'Sent automatically 30 minutes before the call begins',
    subject: 'Starting in 30 Minutes: Your ReachWick {{meetingProvider}} Call',
    kicker: 'STARTING IN 30 MINUTES · REF {{bookingRef}}',
    heading: 'Your ReachWick call starts at {{time}}, {{name}}.',
    body: 'We are getting ready for our {{service}} strategy session starting in 30 minutes ({{time}} {{timezone}}).\n\nClick the button below when you are ready to enter the {{meetingProvider}} room.',
    ctaLabel: 'Join Call Room Now',
    ctaUrl: '{{meetingLink}}',
    enabled: true,
    variables: ['bookingRef', 'name', 'service', 'time', 'timezone', 'meetingProvider', 'meetingLink'],
  },
];

function loadEmailTemplates(): BrandedEmailTemplate[] {
  try {
    if (fs.existsSync(EMAIL_TEMPLATES_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(EMAIL_TEMPLATES_FILE, 'utf8')) as unknown;
      if (Array.isArray(parsed)) {
        const byId = new Map(
          (parsed as Partial<BrandedEmailTemplate>[]).filter((t) => t && t.id).map((t) => [t.id, t])
        );
        return DEFAULT_EMAIL_TEMPLATES.map((def) => {
          const saved = byId.get(def.id);
          return {
            ...def,
            ...(saved || {}),
            id: def.id,
            label: def.label,
            triggerDescription: def.triggerDescription,
            variables: Array.isArray(saved?.variables) && saved.variables.length > 0 ? saved.variables : def.variables,
          };
        });
      }
    }
  } catch {
    // Fallback to defaults
  }
  return DEFAULT_EMAIL_TEMPLATES.map((t) => ({ ...t }));
}

function saveEmailTemplates(list: BrandedEmailTemplate[]): void {
  fs.writeFileSync(EMAIL_TEMPLATES_FILE, JSON.stringify(list, null, 2), 'utf8');
}

let emailTemplates: BrandedEmailTemplate[] = loadEmailTemplates();

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function interpolateTemplateText(tpl: string, vars: Record<string, string>): string {
  return tpl.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => vars[key] ?? '');
}

function buildBrandedHtmlEmail(params: {
  kicker: string;
  heading: string;
  body: string;
  ctaLabel?: string;
  ctaUrl?: string;
  metaRows?: Array<{ label: string; value: string }>;
}): string {
  const safeKicker = escapeHtml(params.kicker);
  const safeHeading = escapeHtml(params.heading);
  const bodyHtml = escapeHtml(params.body)
    .split(/\n{2,}/)
    .map(
      (para) =>
        `<p style="margin:0 0 14px 0;color:#272B33;font-size:15px;line-height:1.68;">${para.replace(
          /\n/g,
          '<br/>'
        )}</p>`
    )
    .join('');

  const metaHtml =
    params.metaRows && params.metaRows.length > 0
      ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0;background:#F4F6FA;border:1px solid #E3E6EC;border-radius:14px;">
          ${params.metaRows
            .filter((r) => r.value.trim())
            .map(
              (r) => `<tr>
                <td style="padding:10px 16px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#586070;width:36%;border-bottom:1px solid #E3E6EC;">${escapeHtml(
                  r.label
                )}</td>
                <td style="padding:10px 16px;font-size:13px;font-weight:700;color:#0E1015;border-bottom:1px solid #E3E6EC;">${escapeHtml(
                  r.value
                )}</td>
              </tr>`
            )
            .join('')}
        </table>`
      : '';

  const safeCtaUrl =
    params.ctaUrl && /^https?:\/\//i.test(params.ctaUrl.trim()) ? params.ctaUrl.trim() : '';
  const ctaHtml =
    params.ctaLabel && safeCtaUrl
      ? `<div style="margin:26px 0 6px 0;">
          <a href="${escapeHtml(
            safeCtaUrl
          )}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#FF1935;color:#FFFFFF;font-size:13px;font-weight:800;text-decoration:none;padding:13px 28px;border-radius:999px;letter-spacing:0.02em;">${escapeHtml(
          params.ctaLabel
        )} &rarr;</a>
        </div>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background:#F4F5F8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F4F5F8;padding:32px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#FFFFFF;border-radius:22px;overflow:hidden;border:1px solid #E3E6EC;">
          <tr>
            <td style="background:#0B0D14;padding:24px 32px;border-bottom:3px solid #FF1935;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="font-size:20px;font-weight:900;color:#FFFFFF;letter-spacing:-0.03em;">REACH<span style="color:#FF1935;">WICK</span></td>
                  <td align="right" style="font-size:11px;font-weight:700;color:rgba(255,255,255,0.65);text-transform:uppercase;letter-spacing:0.12em;">London &middot; Lahore</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 8px 0;font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#FF1935;">${safeKicker}</p>
              <h1 style="margin:0 0 18px 0;font-size:24px;line-height:1.25;font-weight:800;color:#0E1015;">${safeHeading}</h1>
              ${bodyHtml}
              ${metaHtml}
              ${ctaHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#0B0D14;padding:22px 32px;color:rgba(255,255,255,0.65);font-size:12px;line-height:1.6;">
              <strong style="color:#FFFFFF;">ReachWick Digital &amp; Vehicle Wrap Studio</strong><br/>
              Dagenham, London, UK &amp; Lahore, Pakistan<br/>
              Direct Desk: <a href="tel:+447723122581" style="color:#FFFFFF;text-decoration:none;font-weight:700;">+44 7723 122581</a> &nbsp;|&nbsp;
              <a href="mailto:hello@reachwick.co.uk" style="color:#FF1935;text-decoration:none;font-weight:700;">hello@reachwick.co.uk</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function getSmtpTransporter(): Transporter | null {
  const pass = process.env.SMTP_PASS?.trim();
  if (!pass) return null;
  const host = process.env.SMTP_HOST?.trim() || HOSTINGER_MAIL_DEFAULTS.smtpHost;
  const user = process.env.SMTP_USER?.trim() || HOSTINGER_MAIL_DEFAULTS.defaultEmail;
  const port = Number(process.env.SMTP_PORT || HOSTINGER_MAIL_DEFAULTS.smtpPort);
  const safePort = Number.isFinite(port) ? port : 465;
  return nodemailer.createTransport({
    host,
    port: safePort,
    secure: safePort === 465,
    auth: { user, pass },
  });
}

function buildIcsCalendarInvite(params: {
  bookingRef: string;
  name: string;
  email: string;
  service: string;
  date: string;
  time: string;
  durationMinutes: number;
  meetingLink: string;
  hostName: string;
}): string {
  const [y, m, d] = params.date.split('-').map(Number);
  const [hh, mm] = params.time.split(':').map(Number);
  const start = new Date(Date.UTC(y, m - 1, d, hh, mm, 0));
  const end = new Date(start.getTime() + params.durationMinutes * 60_000);
  const fmt = (dt: Date) =>
    dt
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');
  const safeDesc = `ReachWick Discovery Call (${params.service})\\nBooking Ref: ${params.bookingRef}${
    params.meetingLink ? `\\nJoin Link: ${params.meetingLink}` : ''
  }\\nPhone: +44 7723 122581`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ReachWick Studio//Booking Engine//EN',
    'METHOD:REQUEST',
    'BEGIN:VEVENT',
    `UID:${params.bookingRef}@reachwick.co.uk`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:ReachWick Strategy Call — ${params.service}`,
    `DESCRIPTION:${safeDesc}`,
    `LOCATION:${params.meetingLink || 'Phone (+44 7723 122581)'}`,
    `ORGANIZER;CN=${params.hostName}:mailto:${runtimeConfig.senderEmail}`,
    `ATTENDEE;CN=${params.name}:mailto:${params.email}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

function providerLabel(provider: 'google_meet' | 'zoom' | 'phone'): string {
  if (provider === 'google_meet') return 'Google Meet';
  if (provider === 'zoom') return 'Zoom Meeting';
  return 'Direct Phone / WhatsApp Call';
}

function getTemplateById(id: EmailTemplateId): BrandedEmailTemplate {
  return emailTemplates.find((t) => t.id === id) || DEFAULT_EMAIL_TEMPLATES[0];
}

function getPublicAppUrl(): string {
  const raw = process.env.APP_URL?.trim();
  if (raw && /^https?:\/\//i.test(raw)) return raw.replace(/\/+$/, '');
  return 'https://reachwick.co.uk';
}

async function sendBookingEmail(params: {
  kind: 'confirmation' | 'day_started' | 'before_30_min';
  bookingRef: string;
  name: string;
  email: string;
  service: string;
  date: string;
  time: string;
  timezone: string;
  meetingProvider: 'google_meet' | 'zoom' | 'phone';
  meetingLink: string;
  icsContent?: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const transporter = getSmtpTransporter();
  if (!transporter) {
    return {
      sent: false,
      reason:
        'Add your Hostinger mailbox password as SMTP_PASS in Settings > Secrets (smtp.hostinger.com:465 SSL is pre-configured for hello@reachwick.co.uk).',
    };
  }

  const fromAddress = `${(runtimeConfig.senderName || 'WICK').trim()} <${(runtimeConfig.senderEmail || HOSTINGER_MAIL_DEFAULTS.defaultEmail).trim()}>`;
  const provName = providerLabel(params.meetingProvider);
  const tplId: EmailTemplateId =
    params.kind === 'confirmation'
      ? 'booking_confirmed'
      : params.kind === 'day_started'
      ? 'booking_day_started'
      : 'booking_before_30m';
  const tpl = getTemplateById(tplId);
  if (!tpl.enabled) {
    return { sent: false, reason: 'Template is disabled in Admin Email Studio.' };
  }

  const vars: Record<string, string> = {
    bookingRef: params.bookingRef,
    name: params.name,
    email: params.email,
    service: params.service,
    date: params.date,
    time: params.time,
    timezone: params.timezone,
    meetingProvider: provName,
    meetingLink: params.meetingLink || `${getPublicAppUrl()}/book-a-call`,
    durationMinutes: String(runtimeConfig.slotDurationMinutes),
    hostName: runtimeConfig.meetingHostName,
    instructions: runtimeConfig.meetingInstructions,
    appUrl: getPublicAppUrl(),
  };

  const subject = interpolateTemplateText(tpl.subject, vars);
  const kicker = interpolateTemplateText(tpl.kicker, vars);
  const heading = interpolateTemplateText(tpl.heading, vars);
  const body = interpolateTemplateText(tpl.body, vars);
  const ctaLabel = interpolateTemplateText(tpl.ctaLabel, vars);
  const ctaUrl = interpolateTemplateText(tpl.ctaUrl, vars);

  const html = buildBrandedHtmlEmail({
    kicker,
    heading,
    body,
    ctaLabel,
    ctaUrl,
    metaRows: [
      { label: 'Booking Ref', value: params.bookingRef },
      { label: 'Topic', value: params.service },
      { label: 'Date & Time', value: `${params.date} at ${params.time} (${params.timezone})` },
      { label: 'Platform', value: provName },
    ],
  });

  try {
    await transporter.sendMail({
      from: fromAddress,
      to: params.email,
      replyTo: runtimeConfig.senderEmail,
      subject,
      text: `${heading}\n\n${body}\n\nJoin: ${params.meetingLink || '+44 7723 122581'}`,
      html,
      attachments: params.icsContent
        ? [
            {
              filename: `reachwick-${params.bookingRef}.ics`,
              content: params.icsContent,
              contentType: 'text/calendar; charset=utf-8; method=REQUEST',
            },
          ]
        : undefined,
    });
    return { sent: true };
  } catch (err) {
    console.error(`Failed to send ${params.kind} email:`, err);
    return { sent: false, reason: err instanceof Error ? err.message : 'SMTP delivery failed.' };
  }
}

async function processDueBookingReminders(): Promise<void> {
  if (reminderQueue.length === 0) return;
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  let mutated = false;

  for (const item of reminderQueue) {
    const [y, m, d] = item.date.split('-').map(Number);
    const [hh, mm] = item.time.split(':').map(Number);
    const meetingUtc = new Date(Date.UTC(y, m - 1, d, hh, mm, 0));
    const diffMs = meetingUtc.getTime() - now.getTime();

    // 1. Morning-of-meeting follow-up (same day, before meeting starts)
    if (
      runtimeConfig.sendDayStartedReminder &&
      !item.reminderDaySent &&
      item.date === todayIso &&
      diffMs > 0
    ) {
      const res = await sendBookingEmail({
        kind: 'day_started',
        bookingRef: item.bookingRef,
        name: item.name,
        email: item.email,
        service: item.service,
        date: item.date,
        time: item.time,
        timezone: item.timezone,
        meetingProvider: item.meetingProvider,
        meetingLink: item.meetingLink,
      });
      if (res.sent) {
        item.reminderDaySent = true;
        mutated = true;
      }
    }

    // 2. 30-Minute Pre-Call Reminder (between 1 and 35 minutes prior)
    if (
      runtimeConfig.sendBefore30MinReminder &&
      !item.reminder30MinSent &&
      diffMs > 0 &&
      diffMs <= 35 * 60_000
    ) {
      const res = await sendBookingEmail({
        kind: 'before_30_min',
        bookingRef: item.bookingRef,
        name: item.name,
        email: item.email,
        service: item.service,
        date: item.date,
        time: item.time,
        timezone: item.timezone,
        meetingProvider: item.meetingProvider,
        meetingLink: item.meetingLink,
      });
      if (res.sent) {
        item.reminder30MinSent = true;
        mutated = true;
      }
    }
  }

  // Prune meetings older than 48 hours
  const cutoff = now.getTime() - 48 * 3600_000;
  const remaining = reminderQueue.filter((item) => {
    const [y, m, d] = item.date.split('-').map(Number);
    return Date.UTC(y, m - 1, d, 23, 59, 0) > cutoff;
  });
  if (mutated || remaining.length !== reminderQueue.length) {
    reminderQueue = remaining;
    persistReminderQueue(reminderQueue);
  }
}

// Check scheduled email reminders every 60 seconds
const reminderInterval = setInterval(() => {
  void processDueBookingReminders();
}, 60_000);
reminderInterval.unref();

// ------------------------------------------------------------------
// Shared Module-Scope Gemini Clients
// ------------------------------------------------------------------
function readGeminiApiKey(): string | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return apiKey;
}

function readOpenAiApiKey(): string | null {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_OPENAI_API_KEY') {
    return null;
  }
  return apiKey;
}

async function callOpenAiChat(params: {
  model?: string;
  systemInstruction: string;
  userPrompt: string;
  jsonMode?: boolean;
}): Promise<string> {
  const apiKey = readOpenAiApiKey();
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not configured in Settings > Secrets.');
  }
  const activeModel =
    params.model === 'gpt-4o' || params.model === 'gpt-4o-mini'
      ? params.model
      : runtimeConfig.openaiModel === 'gpt-4o'
      ? 'gpt-4o'
      : 'gpt-4o-mini';

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: activeModel,
      ...(params.jsonMode ? { response_format: { type: 'json_object' } } : {}),
      messages: [
        { role: 'system', content: params.systemInstruction },
        { role: 'user', content: params.userPrompt },
      ],
    }),
  });

  const payload = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string };
  };
  if (!res.ok) {
    throw new Error(payload.error?.message || `OpenAI API returned HTTP ${res.status}`);
  }
  return (payload.choices?.[0]?.message?.content || '').trim();
}

let cachedGenAiClient: GoogleGenAI | null = null;
let cachedGenAiKey: string | null = null;

let cachedLiveGenAiClient: GoogleGenAI | null = null;
let cachedLiveGenAiKey: string | null = null;

function getGenAIClient(): GoogleGenAI | null {
  const key = readGeminiApiKey();
  if (!key) {
    cachedGenAiClient = null;
    cachedGenAiKey = null;
    return null;
  }
  if (cachedGenAiClient && cachedGenAiKey === key) {
    return cachedGenAiClient;
  }
  const client = new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  cachedGenAiClient = client;
  cachedGenAiKey = key;
  return client;
}

function getLiveGenAIClient(): GoogleGenAI | null {
  const key = readGeminiApiKey();
  if (!key) {
    cachedLiveGenAiClient = null;
    cachedLiveGenAiKey = null;
    return null;
  }
  if (cachedLiveGenAiClient && cachedLiveGenAiKey === key) {
    return cachedLiveGenAiClient;
  }
  const client = new GoogleGenAI({
    apiKey: key,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  cachedLiveGenAiClient = client;
  cachedLiveGenAiKey = key;
  return client;
}

// ------------------------------------------------------------------
// Dynamic Studio Booking Slots Generator (Respects Admin Hours)
// ------------------------------------------------------------------
function generateStudioSlotsForDate(dateStr: string): Array<{
  time: string;
  label: string;
  startIso: string;
  available: boolean;
}> {
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const dayOfWeek = dt.getUTCDay(); // 0=Sun, 6=Sat

  if (dayOfWeek === 0) return []; // Sunday closed

  const startHour = dayOfWeek === 6 ? Math.max(10, runtimeConfig.workStartHour) : runtimeConfig.workStartHour;
  const endHour = dayOfWeek === 6 ? Math.min(15, runtimeConfig.workEndHour) : runtimeConfig.workEndHour;
  const stepMins = Math.max(15, Math.min(60, runtimeConfig.slotDurationMinutes || 30));

  const slots: Array<{ time: string; label: string; startIso: string; available: boolean }> = [];
  const now = Date.now();

  for (let mins = startHour * 60; mins + stepMins <= endHour * 60; mins += stepMins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    const slotUtc = new Date(Date.UTC(year, month - 1, day, h, m, 0));
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const label = `${hour12}:${String(m).padStart(2, '0')} ${ampm}`;
    slots.push({
      time,
      label,
      startIso: slotUtc.toISOString(),
      available: slotUtc.getTime() > now + 20 * 60_000,
    });
  }

  return slots;
}

function resolveActiveMeetingLink(provider: 'google_meet' | 'zoom' | 'phone'): string {
  if (provider === 'google_meet') {
    return sanitizeMeetingUrl(runtimeConfig.googleMeetUrl) || 'https://meet.google.com/new';
  }
  if (provider === 'zoom') {
    return sanitizeMeetingUrl(runtimeConfig.zoomMeetingUrl) || '';
  }
  return '';
}

// ------------------------------------------------------------------
// Media Helpers (100% WebP Output Pipeline via Sharp)
// ------------------------------------------------------------------
async function saveImageBuffer(buffer: Buffer, mimeType: string): Promise<{ url: string; mimeType: string }> {
  const normalizedMime = mimeType.toLowerCase();
  if (
    !ALLOWED_MIME_TO_EXT[normalizedMime] &&
    !['image/gif', 'image/avif', 'image/tiff', 'image/bmp'].includes(normalizedMime)
  ) {
    throw new Error('Unsupported image format. Please upload a valid PNG, JPEG, or WebP image.');
  }
  if (buffer.length > 14 * 1024 * 1024) {
    throw new Error('Image exceeds the 14MB size limit.');
  }

  // Always convert and optimize every uploaded or AI-created image into crisp WebP format
  const webpBuffer = await sharp(buffer)
    .rotate()
    .webp({ quality: 86, effort: 4 })
    .toBuffer();

  const safeFilename = `rw_${Date.now()}_${crypto.randomUUID().slice(0, 8)}.webp`;
  const destination = path.resolve(UPLOADS_DIR, safeFilename);
  if (!destination.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid destination path.');
  }
  fs.writeFileSync(destination, webpBuffer);
  return {
    url: `/uploads/${safeFilename}`,
    mimeType: 'image/webp',
  };
}

function parseDataUrl(dataUrl: string): { buffer: Buffer; mimeType: string } {
  const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif|avif|bmp|tiff));base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl.trim()
  );
  if (!match) {
    throw new Error('Invalid image payload. Expected a base64 PNG, JPEG, or WebP data URL.');
  }
  const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0) {
    throw new Error('Uploaded image is empty.');
  }
  return { buffer, mimeType };
}

function readConfinedLocalImage(localUrl: string): { base64: string; mimeType: string } {
  let baseDir: string;
  let relName: string;

  if (localUrl.startsWith('/uploads/')) {
    baseDir = UPLOADS_DIR;
    relName = localUrl.slice('/uploads/'.length);
  } else if (localUrl.startsWith('/src/assets/images/')) {
    baseDir = SRC_ASSETS_DIR;
    relName = localUrl.slice('/src/assets/images/'.length);
  } else {
    throw new Error('Source image URL must be an uploaded or studio library asset.');
  }

  if (!/^[a-zA-Z0-9._-]+$/.test(relName)) {
    throw new Error('Invalid source image filename.');
  }

  const resolved = path.resolve(baseDir, relName);
  if (!resolved.startsWith(baseDir + path.sep) || !fs.existsSync(resolved)) {
    throw new Error('Source image file could not be found.');
  }

  const ext = path.extname(resolved).toLowerCase();
  const mimeType =
    ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  const buffer = fs.readFileSync(resolved);
  return { base64: buffer.toString('base64'), mimeType };
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusMatch = /\b(400|401|403|404|429|500|503)\b/.exec(raw);
  const status = statusMatch ? Number(statusMatch[1]) : 500;
  if (status === 403 || status === 400 || status === 429) {
    return {
      status,
      message:
        'Image generation requires a billing-enabled Gemini API key with active quota for gemini-nano-banana-2.1. Configure GEMINI_API_KEY in Settings > Secrets, or upload a local visual directly.',
    };
  }
  return {
    status: 500,
    message: raw || 'Image processing failed. Please try again.',
  };
}

// ------------------------------------------------------------------
// Live Voice WebSocket Session Bridge (gemini-4-live + Smart Tools)
// ------------------------------------------------------------------
const LIVE_VOICE_TOOLS: FunctionDeclaration[] = [
  {
    name: 'navigate_website_page',
    description:
      'Navigates the visitor browser screen to a specific ReachWick page matching their interest (e.g., vehicle wraps, web development, branding, case studies, booking).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        path: {
          type: Type.STRING,
          description:
            'Exact route path: /, /work, /services, /services/vehicle-wrap-design, /services/custom-web-development, /services/brand-identity, /services/ecommerce-solutions, /services/seo-growth, /services/digital-campaigns, /industries, /about, /insights, /contact, /book-a-call',
        },
        reason: {
          type: Type.STRING,
          description: 'Short label explaining why the screen switched to this page.',
        },
      },
      required: ['path'],
    },
  },
  {
    name: 'check_available_call_slots',
    description: 'Fetches real available call slots for a requested date (YYYY-MM-DD) so the assistant can offer valid open booking times.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        date: {
          type: Type.STRING,
          description: 'Date in YYYY-MM-DD format.',
        },
      },
      required: ['date'],
    },
  },
  {
    name: 'propose_visitor_confirmation',
    description:
      'Displays a visual confirmation card inside the visitor chat with their captured Name, Phone, Optional Email, interested service, and either a query submission or a call booking slot so the visitor can click Confirm & Send.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        actionType: {
          type: Type.STRING,
          description: 'Either "submit_query" or "book_call".',
        },
        visitorName: { type: Type.STRING },
        visitorPhone: { type: Type.STRING },
        visitorEmail: { type: Type.STRING },
        interestedService: { type: Type.STRING },
        summary: { type: Type.STRING },
        preferredDate: { type: Type.STRING, description: 'YYYY-MM-DD when actionType is book_call' },
        preferredTime: { type: Type.STRING, description: 'HH:MM 24h when actionType is book_call' },
      },
      required: ['actionType', 'visitorName', 'interestedService'],
    },
  },
];

function sendWsJson(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function attachLiveVoiceBridge(wss: WebSocketServer): void {
  wss.on('connection', (clientWs: WebSocket) => {
    type LiveSession = Awaited<ReturnType<GoogleGenAI['live']['connect']>>;
    let session: LiveSession | null = null;
    let isClosing = false;

    const cleanupSession = () => {
      if (isClosing) return;
      isClosing = true;
      if (session) {
        try {
          session.close();
        } catch {
          // Ignore teardown error
        }
        session = null;
      }
    };

    clientWs.on('close', cleanupSession);
    clientWs.on('error', cleanupSession);

    clientWs.on('message', async (rawData) => {
      try {
        const parsed = JSON.parse(rawData.toString()) as {
          type?: string;
          voiceName?: string;
          systemInstruction?: string;
          greeting?: string;
          autoGreet?: boolean;
          enableAutoNavigate?: boolean;
          enableAssistantBooking?: boolean;
          data?: string;
          text?: string;
        };

        if (parsed.type === 'setup') {
          if (session) return;

          const liveClient = getLiveGenAIClient();
          if (!liveClient) {
            sendWsJson(clientWs, {
              type: 'error',
              message:
                'Live Voice Assistant requires GEMINI_API_KEY in Settings > Secrets.',
            });
            return;
          }

          const safeVoice =
            typeof parsed.voiceName === 'string' && /^[a-zA-Z0-9_-]{2,40}$/.test(parsed.voiceName.trim())
              ? parsed.voiceName.trim()
              : 'Zephyr';

          const todayIso = new Date().toISOString().slice(0, 10);
          const extraToolGuidance = [
            `Today's date is ${todayIso}.`,
            'Ask naturally for the visitor\'s Name, Phone Number, and Email (mention email is optional) during conversation so we can follow up or confirm bookings.',
            parsed.enableAutoNavigate !== false
              ? 'When the visitor mentions interest in a specific service (like Vehicle Wraps, Web Development, Branding, E-Commerce, SEO, Case Studies, or Booking), call navigate_website_page to switch their screen immediately to that page.'
              : '',
            parsed.enableAssistantBooking !== false
              ? 'When the visitor wants to book a call, call check_available_call_slots first, then once they choose a time and share their Name & Phone (and optional email), call propose_visitor_confirmation with actionType "book_call" so a Confirm & Book button appears in their chat.'
              : '',
            'When the visitor wants to send an enquiry/quote request and shares their Name & Phone (email optional), call propose_visitor_confirmation with actionType "submit_query" so a Confirm & Send card appears in their chat.',
          ]
            .filter(Boolean)
            .join(' ');

          const safeInstruction = `${
            typeof parsed.systemInstruction === 'string' && parsed.systemInstruction.trim().length > 0
              ? parsed.systemInstruction.trim().slice(0, 14000)
              : 'You are Wick, the executive voice concierge for ReachWick.'
          }\n\nBrand Tone: ${runtimeConfig.aiTone}. Language Handling: ${runtimeConfig.aiLanguages}.\n${extraToolGuidance}`;

          const safeGreeting =
            typeof parsed.greeting === 'string' ? parsed.greeting.trim().slice(0, 600) : '';

          session = await liveClient.live.connect({
            model:
              runtimeConfig.aiVoiceModel === 'gemini-4-live-translate'
                ? 'gemini-4-live-translate'
                : 'gemini-4-live',
            config: {
              responseModalities: [Modality.AUDIO],
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              tools: [{ functionDeclarations: LIVE_VOICE_TOOLS }],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: safeVoice },
                },
              },
              systemInstruction: safeInstruction,
            },
            callbacks: {
              onopen: () => {
                sendWsJson(clientWs, { type: 'ready' });
              },
              onmessage: (message: LiveServerMessage) => {
                // Handle Live Function Calling Tools
                const calls = message.toolCall?.functionCalls ?? [];
                for (const call of calls) {
                  const args = (call.args || {}) as Record<string, unknown>;
                  if (call.name === 'navigate_website_page') {
                    const targetPath = typeof args.path === 'string' ? args.path.trim() : '';
                    const valid = ALLOWED_PUBLIC_ROUTES.has(targetPath);
                    if (valid) {
                      sendWsJson(clientWs, {
                        type: 'uiAction',
                        action: 'navigate',
                        payload: {
                          path: targetPath,
                          reason: typeof args.reason === 'string' ? args.reason.slice(0, 120) : '',
                        },
                      });
                    }
                    session?.sendToolResponse({
                      functionResponses: [
                        {
                          id: call.id,
                          name: call.name,
                          response: {
                            ok: valid,
                            navigatedTo: valid ? targetPath : null,
                          },
                        },
                      ],
                    });
                  } else if (call.name === 'check_available_call_slots') {
                    const rawDate = typeof args.date === 'string' ? args.date.trim() : todayIso;
                    const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : todayIso;
                    const available = generateStudioSlotsForDate(safeDate)
                      .filter((s) => s.available)
                      .slice(0, 8)
                      .map((s) => `${s.time} (${s.label})`);
                    session?.sendToolResponse({
                      functionResponses: [
                        {
                          id: call.id,
                          name: call.name,
                          response: {
                            date: safeDate,
                            timezone: runtimeConfig.timezone,
                            meetingProvider: providerLabel(runtimeConfig.meetingProvider),
                            openSlots: available,
                          },
                        },
                      ],
                    });
                  } else if (call.name === 'propose_visitor_confirmation') {
                    const actionType =
                      args.actionType === 'book_call' ? 'book_call' : 'submit_query';
                    sendWsJson(clientWs, {
                      type: 'uiAction',
                      action: 'propose_confirmation',
                      payload: {
                        actionType,
                        visitorName: String(args.visitorName || '').slice(0, 120),
                        visitorPhone: String(args.visitorPhone || '').slice(0, 40),
                        visitorEmail: String(args.visitorEmail || '').slice(0, 200),
                        interestedService: String(args.interestedService || 'Commercial Vehicle Wrap Design').slice(0, 100),
                        summary: String(args.summary || '').slice(0, 1000),
                        preferredDate: String(args.preferredDate || '').slice(0, 10),
                        preferredTime: String(args.preferredTime || '').slice(0, 20),
                      },
                    });
                    session?.sendToolResponse({
                      functionResponses: [
                        {
                          id: call.id,
                          name: call.name,
                          response: {
                            displayedCardInChat: true,
                            instruction:
                              'Tell the visitor you have placed their details card in the chat so they can review and click Confirm & Send.',
                          },
                        },
                      ],
                    });
                  }
                }

                const content = message.serverContent;
                if (!content) return;

                if (content.interrupted) {
                  sendWsJson(clientWs, { type: 'interrupted' });
                }

                if (content.inputTranscription?.text) {
                  sendWsJson(clientWs, {
                    type: 'inputTranscript',
                    text: content.inputTranscription.text,
                  });
                }

                if (content.outputTranscription?.text) {
                  sendWsJson(clientWs, {
                    type: 'outputTranscript',
                    text: content.outputTranscription.text,
                  });
                }

                for (const part of content.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    sendWsJson(clientWs, {
                      type: 'audio',
                      data: part.inlineData.data,
                    });
                  }
                }

                if (content.turnComplete) {
                  sendWsJson(clientWs, { type: 'turnComplete' });
                }
              },
              onerror: (errEvent) => {
                const msg =
                  errEvent && typeof errEvent === 'object' && 'message' in errEvent
                    ? String((errEvent as { message?: unknown }).message || 'Voice stream interrupted.')
                    : 'Live voice session encountered a connection error.';
                console.error('Gemini Live error:', errEvent);
                sendWsJson(clientWs, { type: 'error', message: msg });
              },
              onclose: () => {
                sendWsJson(clientWs, { type: 'closed' });
              },
            },
          });

          if (parsed.autoGreet && safeGreeting && session) {
            session.sendClientContent({
              turns: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: `A visitor has just landed on the ReachWick website. Immediately speak a warm, brief opening greeting following this script: "${safeGreeting}"`,
                    },
                  ],
                },
              ],
              turnComplete: true,
            });
          }
          return;
        }

        if (parsed.type === 'audio' && typeof parsed.data === 'string' && session) {
          session.sendRealtimeInput({
            audio: {
              data: parsed.data,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
          return;
        }

        if (parsed.type === 'text' && typeof parsed.text === 'string' && session) {
          const cleanText = parsed.text.trim().slice(0, 1000);
          if (cleanText) {
            session.sendClientContent({
              turns: [{ role: 'user', parts: [{ text: cleanText }] }],
              turnComplete: true,
            });
          }
          return;
        }

        if (parsed.type === 'close') {
          cleanupSession();
        }
      } catch (err) {
        console.error('Live voice WebSocket handler error:', err);
        const msg = err instanceof Error ? err.message : 'Live voice session failed to connect.';
        sendWsJson(clientWs, { type: 'error', message: msg });
      }
    });
  });
}

async function startServer(): Promise<void> {
  const app = express();
  const httpServer = http.createServer(app);
  const liveVoiceWss = new WebSocketServer({ noServer: true });
  attachLiveVoiceBridge(liveVoiceWss);

  httpServer.on('upgrade', (request, socket, head) => {
    try {
      const parsedUrl = new URL(request.url || '/', 'http://localhost');
      if (parsedUrl.pathname === '/api/live-voice') {
        liveVoiceWss.handleUpgrade(request, socket, head, (ws) => {
          liveVoiceWss.emit('connection', ws, request);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  app.use(express.json({ limit: '16mb' }));

  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      maxAge: '7d',
      dotfiles: 'ignore',
      fallthrough: false,
    })
  );

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'reachwick-cms',
      liveVoiceReady: Boolean(readGeminiApiKey()),
      smtpConfigured: Boolean(getSmtpTransporter()),
      meetingProvider: runtimeConfig.meetingProvider,
    });
  });

  // ------------------------------------------------------------------
  // Custom ReachWick Booking & Meeting Automation Routes (Zero Calendly)
  // ------------------------------------------------------------------
  app.get('/api/bookings/availability', (req: Request, res: Response) => {
    const rawDate =
      typeof req.query.date === 'string' && req.query.date.trim().length > 0
        ? req.query.date.trim()
        : new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
      res.status(400).json({ error: 'Invalid date parameter. Expected YYYY-MM-DD.' });
      return;
    }

    res.json({
      date: rawDate,
      timezone: runtimeConfig.timezone,
      durationMinutes: runtimeConfig.slotDurationMinutes,
      meetingProvider: runtimeConfig.meetingProvider,
      hostName: runtimeConfig.meetingHostName,
      slots: generateStudioSlotsForDate(rawDate),
    });
  });

  app.post('/api/bookings/confirm', rateLimit(15), async (req: Request, res: Response) => {
    try {
      const {
        name,
        email = '',
        phone = '',
        company = '',
        service,
        date,
        time,
        timezone = runtimeConfig.timezone,
        notes = '',
        source = 'booking_page',
      } = req.body as Record<string, unknown>;

      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120) {
        res.status(400).json({ error: 'Please provide your full name (2–120 characters).' });
        return;
      }

      const cleanEmail = typeof email === 'string' ? email.trim().slice(0, 200) : '';
      const cleanPhone = typeof phone === 'string' ? phone.trim().slice(0, 40) : '';
      if ((!cleanEmail || !cleanEmail.includes('@')) && cleanPhone.length < 6) {
        res.status(400).json({ error: 'Please provide a valid email address or phone number.' });
        return;
      }

      if (typeof service !== 'string' || service.trim().length < 2 || service.trim().length > 100) {
        res.status(400).json({ error: 'Please choose a service topic.' });
        return;
      }
      if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
        res.status(400).json({ error: 'Please select a valid date (YYYY-MM-DD).' });
        return;
      }
      if (typeof time !== 'string' || time.trim().length < 4 || time.trim().length > 20) {
        res.status(400).json({ error: 'Please select an available time slot.' });
        return;
      }

      const bookingRef = `RW-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const activeProvider = runtimeConfig.meetingProvider;
      const meetingLink = resolveActiveMeetingLink(activeProvider);
      const safeTz = typeof timezone === 'string' && timezone.trim() ? timezone.trim().slice(0, 80) : runtimeConfig.timezone;

      const icsContent = buildIcsCalendarInvite({
        bookingRef,
        name: name.trim(),
        email: cleanEmail || 'client@reachwick.co.uk',
        service: service.trim(),
        date: date.trim(),
        time: time.trim(),
        durationMinutes: runtimeConfig.slotDurationMinutes,
        meetingLink,
        hostName: runtimeConfig.meetingHostName,
      });

      let confirmationEmailSent = false;
      if (runtimeConfig.sendConfirmationEmail && cleanEmail && cleanEmail.includes('@')) {
        const mailRes = await sendBookingEmail({
          kind: 'confirmation',
          bookingRef,
          name: name.trim(),
          email: cleanEmail,
          service: service.trim(),
          date: date.trim(),
          time: time.trim(),
          timezone: safeTz,
          meetingProvider: activeProvider,
          meetingLink,
          icsContent,
        });
        confirmationEmailSent = mailRes.sent;

        // Register in background scheduler for Morning-of-Day + 30-Min Before follow-ups
        reminderQueue.push({
          bookingRef,
          name: name.trim(),
          email: cleanEmail,
          phone: cleanPhone,
          service: service.trim(),
          date: date.trim(),
          time: time.trim(),
          timezone: safeTz,
          meetingProvider: activeProvider,
          meetingLink,
          reminderDaySent: false,
          reminder30MinSent: false,
          createdAt: new Date().toISOString(),
        });
        persistReminderQueue(reminderQueue);
      }

      res.json({
        ok: true,
        bookingRef,
        meetingProvider: activeProvider,
        meetingLink,
        confirmationEmailSent,
        icsContent,
        date: date.trim(),
        time: time.trim(),
        timezone: safeTz,
        company: typeof company === 'string' ? company.trim().slice(0, 120) : '',
        phone: cleanPhone,
        notes: typeof notes === 'string' ? notes.trim().slice(0, 2000) : '',
        source: source === 'voice_assistant' ? 'voice_assistant' : 'booking_page',
      });
    } catch (err) {
      console.error('Booking confirm error:', err);
      res.status(500).json({ error: 'Unable to confirm booking right now. Please try again.' });
    }
  });

  app.post('/api/bookings/send-reminder', requireAdminAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const {
        kind = 'day_started',
        bookingRef,
        name,
        email,
        service,
        date,
        time,
        timezone = runtimeConfig.timezone,
        meetingProvider = runtimeConfig.meetingProvider,
        meetingLink = '',
      } = req.body as Record<string, unknown>;

      if (
        (kind !== 'confirmation' && kind !== 'day_started' && kind !== 'before_30_min') ||
        typeof email !== 'string' ||
        !email.includes('@') ||
        typeof name !== 'string' ||
        typeof date !== 'string' ||
        typeof time !== 'string'
      ) {
        res.status(400).json({ error: 'Invalid reminder request payload.' });
        return;
      }

      const safeProvider: 'google_meet' | 'zoom' | 'phone' =
        meetingProvider === 'zoom' || meetingProvider === 'phone' ? meetingProvider : 'google_meet';
      const safeLink =
        typeof meetingLink === 'string' && meetingLink.trim()
          ? sanitizeMeetingUrl(meetingLink)
          : resolveActiveMeetingLink(safeProvider);

      const mailRes = await sendBookingEmail({
        kind,
        bookingRef: typeof bookingRef === 'string' ? bookingRef.slice(0, 40) : 'RW-CALL',
        name: name.slice(0, 120),
        email: email.trim().slice(0, 200),
        service: typeof service === 'string' ? service.slice(0, 100) : 'Discovery Call',
        date: date.slice(0, 10),
        time: time.slice(0, 20),
        timezone: typeof timezone === 'string' ? timezone.slice(0, 80) : runtimeConfig.timezone,
        meetingProvider: safeProvider,
        meetingLink: safeLink,
      });

      if (!mailRes.sent) {
        res.status(503).json({
          sent: false,
          error: mailRes.reason || 'SMTP is not configured in Settings > Secrets.',
        });
        return;
      }

      res.json({ sent: true, kind });
    } catch (err) {
      console.error('Manual reminder trigger failed:', err);
      res.status(500).json({ error: 'Failed to send reminder email.' });
    }
  });

  // ------------------------------------------------------------------
  // Admin Integrations Runtime Sync & Diagnostics
  // ------------------------------------------------------------------
  app.get('/api/integrations/status', requireAdminAuth, (_req: AuthenticatedRequest, res: Response) => {
    res.json({
      geminiConfigured: Boolean(readGeminiApiKey()),
      openaiConfigured: Boolean(readOpenAiApiKey()),
      aiProvider: runtimeConfig.aiProvider,
      aiChatModel: runtimeConfig.aiChatModel,
      aiVoiceModel: runtimeConfig.aiVoiceModel,
      openaiModel: runtimeConfig.openaiModel,
      aiThinkingLevel: runtimeConfig.aiThinkingLevel,
      aiTone: runtimeConfig.aiTone,
      aiLanguages: runtimeConfig.aiLanguages,
      enableAiEmailWriter: runtimeConfig.enableAiEmailWriter,
      enableAiContentWriter: runtimeConfig.enableAiContentWriter,
      enableAiImageStudio: runtimeConfig.enableAiImageStudio,
      smtpConfigured: Boolean(getSmtpTransporter()),
      smtpHost: process.env.SMTP_HOST?.trim() || HOSTINGER_MAIL_DEFAULTS.smtpHost,
      smtpPort: Number(process.env.SMTP_PORT || HOSTINGER_MAIL_DEFAULTS.smtpPort),
      smtpUser: process.env.SMTP_USER?.trim() || HOSTINGER_MAIL_DEFAULTS.defaultEmail,
      imapHost: process.env.IMAP_HOST?.trim() || HOSTINGER_MAIL_DEFAULTS.imapHost,
      imapPort: Number(process.env.IMAP_PORT || HOSTINGER_MAIL_DEFAULTS.imapPort),
      pop3Host: HOSTINGER_MAIL_DEFAULTS.pop3Host,
      pop3Port: HOSTINGER_MAIL_DEFAULTS.pop3Port,
      smtpFrom: `${(runtimeConfig.senderName || 'WICK').trim()} <${(runtimeConfig.senderEmail || HOSTINGER_MAIL_DEFAULTS.defaultEmail).trim()}>`,
      meetingProvider: runtimeConfig.meetingProvider,
      pendingRemindersCount: reminderQueue.filter((r) => !r.reminderDaySent || !r.reminder30MinSent).length,
    });
  });

  app.post('/api/integrations/sync-runtime', requireAdminAuth, requireStudioPermission('manage_ai_keys'), (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = req.body as Partial<RuntimeIntegrationsConfig>;
      const provider =
        body.meetingProvider === 'zoom' || body.meetingProvider === 'phone'
          ? body.meetingProvider
          : 'google_meet';

      const updated: RuntimeIntegrationsConfig = {
        meetingProvider: provider,
        meetingHostName:
          typeof body.meetingHostName === 'string' && body.meetingHostName.trim()
            ? body.meetingHostName.trim().slice(0, 100)
            : runtimeConfig.meetingHostName,
        googleMeetUrl:
          typeof body.googleMeetUrl === 'string' ? sanitizeMeetingUrl(body.googleMeetUrl) : runtimeConfig.googleMeetUrl,
        zoomMeetingUrl:
          typeof body.zoomMeetingUrl === 'string' ? sanitizeMeetingUrl(body.zoomMeetingUrl) : runtimeConfig.zoomMeetingUrl,
        meetingInstructions:
          typeof body.meetingInstructions === 'string'
            ? body.meetingInstructions.trim().slice(0, 1200)
            : runtimeConfig.meetingInstructions,
        slotDurationMinutes: Math.max(15, Math.min(90, Number(body.slotDurationMinutes) || 30)),
        workStartHour: Math.max(6, Math.min(14, Number(body.workStartHour) || 9)),
        workEndHour: Math.max(13, Math.min(22, Number(body.workEndHour) || 18)),
        timezone:
          typeof body.timezone === 'string' && body.timezone.trim()
            ? body.timezone.trim().slice(0, 80)
            : 'Europe/London',
        senderName:
          typeof body.senderName === 'string' && body.senderName.trim()
            ? body.senderName.trim().slice(0, 120)
            : 'WICK',
        senderEmail:
          typeof body.senderEmail === 'string' && body.senderEmail.includes('@')
            ? body.senderEmail.trim().slice(0, 200)
            : 'hello@reachwick.co.uk',
        sendConfirmationEmail:
          typeof body.sendConfirmationEmail === 'boolean'
            ? body.sendConfirmationEmail
            : runtimeConfig.sendConfirmationEmail,
        sendDayStartedReminder:
          typeof body.sendDayStartedReminder === 'boolean'
            ? body.sendDayStartedReminder
            : runtimeConfig.sendDayStartedReminder,
        sendBefore30MinReminder:
          typeof body.sendBefore30MinReminder === 'boolean'
            ? body.sendBefore30MinReminder
            : runtimeConfig.sendBefore30MinReminder,
        aiProvider: body.aiProvider === 'openai' ? 'openai' : 'gemini',
        aiChatModel:
          typeof body.aiChatModel === 'string' &&
          ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'].includes(body.aiChatModel)
            ? body.aiChatModel
            : 'gemini-4-hydrogen',
        aiVoiceModel:
          body.aiVoiceModel === 'gemini-4-live-translate'
            ? 'gemini-4-live-translate'
            : 'gemini-4-live',
        openaiModel: body.openaiModel === 'gpt-4o' ? 'gpt-4o' : 'gpt-4o-mini',
        aiThinkingLevel:
          body.aiThinkingLevel === 'HIGH' || body.aiThinkingLevel === 'MEDIUM'
            ? body.aiThinkingLevel
            : 'LOW',
        aiTone:
          typeof body.aiTone === 'string' && body.aiTone.trim()
            ? body.aiTone.trim().slice(0, 120)
            : runtimeConfig.aiTone,
        aiLanguages:
          typeof body.aiLanguages === 'string' && body.aiLanguages.trim()
            ? body.aiLanguages.trim().slice(0, 120)
            : runtimeConfig.aiLanguages,
        enableAiEmailWriter:
          typeof body.enableAiEmailWriter === 'boolean'
            ? body.enableAiEmailWriter
            : runtimeConfig.enableAiEmailWriter,
        enableAiContentWriter:
          typeof body.enableAiContentWriter === 'boolean'
            ? body.enableAiContentWriter
            : runtimeConfig.enableAiContentWriter,
        enableAiImageStudio:
          typeof body.enableAiImageStudio === 'boolean'
            ? body.enableAiImageStudio
            : runtimeConfig.enableAiImageStudio,
      };

      runtimeConfig = updated;
      saveRuntimeConfig(updated);
      res.json({ ok: true, meetingProvider: updated.meetingProvider, aiProvider: updated.aiProvider });
    } catch (err) {
      console.error('Failed to sync runtime integrations:', err);
      res.status(400).json({ error: 'Invalid integration settings payload.' });
    }
  });

  app.post('/api/ai/test-connection', requireAdminAuth, requireStudioPermission('manage_ai_keys'), async (req: AuthenticatedRequest, res: Response) => {
    const startedAt = Date.now();
    try {
      const {
        provider,
        model,
        openaiModel,
        thinkingLevel,
        tone,
        languages,
        testPrompt,
      } = (req.body || {}) as Record<string, unknown>;

      const activeProvider: 'gemini' | 'openai' =
        provider === 'openai' || (provider !== 'gemini' && runtimeConfig.aiProvider === 'openai')
          ? 'openai'
          : 'gemini';
      const activeTone =
        typeof tone === 'string' && tone.trim() ? tone.trim().slice(0, 120) : runtimeConfig.aiTone;
      const activeLang =
        typeof languages === 'string' && languages.trim()
          ? languages.trim().slice(0, 120)
          : runtimeConfig.aiLanguages;
      const userPrompt =
        typeof testPrompt === 'string' && testPrompt.trim()
          ? testPrompt.trim().slice(0, 400)
          : 'Briefly introduce ReachWick UK & Pakistan services (commercial vehicle wraps, web development, branding) in 2 crisp sentences.';
      const systemInstruction = `You are WICK, the executive AI assistant for ReachWick (Dagenham, London UK & Lahore, Pakistan). Tone: ${activeTone}. Language mode: ${activeLang}. Keep your diagnostic response concise (2–3 sentences).`;

      if (activeProvider === 'openai') {
        const chosenOpenAi =
          openaiModel === 'gpt-4o' || openaiModel === 'gpt-4o-mini'
            ? openaiModel
            : runtimeConfig.openaiModel || 'gpt-4o-mini';
        const reply = await callOpenAiChat({
          model: chosenOpenAi,
          systemInstruction,
          userPrompt,
          jsonMode: false,
        });
        const latencyMs = Date.now() - startedAt;
        res.json({
          ok: true,
          provider: 'openai',
          model: chosenOpenAi,
          voiceModel: runtimeConfig.aiVoiceModel,
          thinkingLevel: 'STANDARD',
          latencyMs,
          reply,
        });
        return;
      }

      const ai = getGenAIClient();
      if (!ai) {
        res.status(503).json({
          ok: false,
          error:
            'No server Gemini key is active yet. Please check your key in Settings > Secrets.',
        });
        return;
      }

      const activeModel =
        typeof model === 'string' && ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'].includes(model)
          ? model
          : runtimeConfig.aiChatModel || 'gemini-4-hydrogen';
      const activeLevel =
        thinkingLevel === 'HIGH' || thinkingLevel === 'MEDIUM' || thinkingLevel === 'LOW'
          ? thinkingLevel
          : runtimeConfig.aiThinkingLevel;

      const response = await ai.models.generateContent({
        model: activeModel,
        contents: userPrompt,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: resolveThinkingLevel(activeLevel),
          },
        },
      });

      const latencyMs = Date.now() - startedAt;
      const reply = (response.text || '').trim();
      if (!reply) {
        res.status(502).json({
          ok: false,
          error: 'Gemini responded without text output. Please retry.',
        });
        return;
      }

      res.json({
        ok: true,
        provider: 'gemini',
        model: activeModel,
        voiceModel: runtimeConfig.aiVoiceModel,
        thinkingLevel: activeLevel,
        latencyMs,
        reply,
      });
    } catch (err) {
      console.error('AI diagnostic test failed:', err);
      const rawMsg = err instanceof Error ? err.message : 'AI connection test failed.';
      res.status(500).json({
        ok: false,
        error: rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')
          ? 'Rate limit or quota reached on the active key. Switch models or check quota in Settings > Secrets.'
          : rawMsg.includes('403') || rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('401')
          ? 'API key was rejected. Please verify your key in Settings > Secrets.'
          : rawMsg,
      });
    }
  });

  app.post('/api/integrations/test-email', requireAdminAuth, async (req: AuthenticatedRequest, res: Response) => {
    const adminEmail = req.user?.email;
    if (!adminEmail) {
      res.status(400).json({ error: 'Verified admin email not found.' });
      return;
    }
    const result = await sendBookingEmail({
      kind: 'confirmation',
      bookingRef: 'RW-TEST01',
      name: req.user?.name || 'ReachWick Admin',
      email: adminEmail,
      service: 'SMTP & Reminder Test',
      date: new Date().toISOString().slice(0, 10),
      time: '14:00',
      timezone: runtimeConfig.timezone,
      meetingProvider: runtimeConfig.meetingProvider,
      meetingLink: resolveActiveMeetingLink(runtimeConfig.meetingProvider),
    });
    if (!result.sent) {
      res.status(503).json({ sent: false, error: result.reason });
      return;
    }
    res.json({ sent: true, to: adminEmail });
  });

  // ------------------------------------------------------------------
  // Branded Email Templates, Automated Lead Notifications & Custom Dispatch
  // ------------------------------------------------------------------
  app.get('/api/emails/templates', requireAdminAuth, (_req: AuthenticatedRequest, res: Response) => {
    res.json({ templates: emailTemplates });
  });

  app.post('/api/emails/templates', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, subject, kicker, heading, body, ctaLabel, ctaUrl, enabled } = req.body as Partial<BrandedEmailTemplate>;
      const targetIdx = emailTemplates.findIndex((t) => t.id === id);
      if (targetIdx === -1) {
        res.status(400).json({ error: 'Unknown email template ID.' });
        return;
      }
      const existing = emailTemplates[targetIdx];
      const updated: BrandedEmailTemplate = {
        ...existing,
        subject: typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 240) : existing.subject,
        kicker: typeof kicker === 'string' && kicker.trim() ? kicker.trim().slice(0, 100) : existing.kicker,
        heading: typeof heading === 'string' && heading.trim() ? heading.trim().slice(0, 240) : existing.heading,
        body: typeof body === 'string' && body.trim() ? body.trim().slice(0, 4000) : existing.body,
        ctaLabel: typeof ctaLabel === 'string' ? ctaLabel.trim().slice(0, 80) : existing.ctaLabel,
        ctaUrl: typeof ctaUrl === 'string' ? ctaUrl.trim().slice(0, 300) : existing.ctaUrl,
        enabled: typeof enabled === 'boolean' ? enabled : existing.enabled,
      };
      emailTemplates[targetIdx] = updated;
      saveEmailTemplates(emailTemplates);
      res.json({ ok: true, template: updated });
    } catch {
      res.status(400).json({ error: 'Invalid email template update.' });
    }
  });

  app.post('/api/emails/lead-notify', rateLimit(20), async (req: Request, res: Response) => {
    try {
      const {
        kind = 'enquiry',
        name = '',
        email = '',
        phone = '',
        service = 'Digital & Vehicle Wrap Services',
        budget = '',
        message = '',
        linkedProjectTitle = '',
      } = req.body as Record<string, unknown>;

      const cleanName = typeof name === 'string' ? name.trim().slice(0, 120) : '';
      const cleanEmail = typeof email === 'string' ? email.trim().slice(0, 200) : '';
      const cleanPhone = typeof phone === 'string' ? phone.trim().slice(0, 40) : '';
      const cleanService = typeof service === 'string' ? service.trim().slice(0, 120) : 'Agency Enquiry';
      const cleanBudget = typeof budget === 'string' ? budget.trim().slice(0, 80) : 'To be confirmed';
      const cleanMsg = typeof message === 'string' ? message.trim().slice(0, 2000) : '';
      const cleanProject = typeof linkedProjectTitle === 'string' ? linkedProjectTitle.trim().slice(0, 180) : '';

      if (!cleanName) {
        res.status(400).json({ error: 'Name is required.' });
        return;
      }

      const transporter = getSmtpTransporter();
      if (!transporter) {
        res.json({ sentClient: false, sentAdmin: false, reason: 'SMTP_PASS not set yet' });
        return;
      }

      const fromAddress = `${(runtimeConfig.senderName || 'WICK').trim()} <${(runtimeConfig.senderEmail || HOSTINGER_MAIL_DEFAULTS.defaultEmail).trim()}>`;
      const adminInbox = runtimeConfig.senderEmail || HOSTINGER_MAIL_DEFAULTS.defaultEmail;
      const sourceLabel =
        kind === 'chat_lead'
          ? 'Live AI Assistant Lead'
          : kind === 'quote'
          ? 'Project Quotation Request'
          : 'Website Contact Enquiry';

      const vars: Record<string, string> = {
        name: cleanName,
        email: cleanEmail || 'Not provided',
        phone: cleanPhone || 'Not provided',
        service: cleanService,
        budget: cleanBudget || 'Not specified',
        message: cleanMsg || 'Visitor requested a follow-up.',
        projectLine: cleanProject ? ` (Reference Project: ${cleanProject})` : '',
        sourceLabel,
        appUrl: getPublicAppUrl(),
      };

      let sentClient = false;
      let sentAdmin = false;

      // 1. Branded confirmation to visitor (if real email provided)
      const isRealVisitorEmail =
        cleanEmail.includes('@') && !cleanEmail.endsWith('@lead.reachwick.co.uk');
      const clientTpl = getTemplateById(
        kind === 'chat_lead' ? 'chat_lead_received' : 'enquiry_received_client'
      );
      if (isRealVisitorEmail && clientTpl.enabled) {
        const subject = interpolateTemplateText(clientTpl.subject, vars);
        const kicker = interpolateTemplateText(clientTpl.kicker, vars);
        const heading = interpolateTemplateText(clientTpl.heading, vars);
        const body = interpolateTemplateText(clientTpl.body, vars);
        const html = buildBrandedHtmlEmail({
          kicker,
          heading,
          body,
          ctaLabel: interpolateTemplateText(clientTpl.ctaLabel, vars),
          ctaUrl: interpolateTemplateText(clientTpl.ctaUrl, vars),
          metaRows: [
            { label: 'Service Focus', value: cleanService },
            ...(cleanProject ? [{ label: 'Reference Project', value: cleanProject }] : []),
            ...(cleanPhone ? [{ label: 'Your Contact Line', value: cleanPhone }] : []),
          ],
        });
        await transporter.sendMail({
          from: fromAddress,
          to: cleanEmail,
          replyTo: adminInbox,
          subject,
          text: `${heading}\n\n${body}`,
          html,
        });
        sentClient = true;
      }

      // 2. Instant studio alert to hello@reachwick.co.uk
      const adminTpl = getTemplateById('enquiry_received_admin');
      if (adminTpl.enabled) {
        const subject = interpolateTemplateText(adminTpl.subject, vars);
        const kicker = interpolateTemplateText(adminTpl.kicker, vars);
        const heading = interpolateTemplateText(adminTpl.heading, vars);
        const body = interpolateTemplateText(adminTpl.body, vars);
        const html = buildBrandedHtmlEmail({
          kicker,
          heading,
          body,
          ctaLabel: interpolateTemplateText(adminTpl.ctaLabel, vars),
          ctaUrl: interpolateTemplateText(adminTpl.ctaUrl, vars),
          metaRows: [
            { label: 'Lead Source', value: sourceLabel },
            { label: 'Client Name', value: cleanName },
            { label: 'Email', value: cleanEmail || 'Not provided' },
            { label: 'Phone', value: cleanPhone || 'Not provided' },
            { label: 'Service', value: cleanService },
            ...(cleanProject ? [{ label: 'Bound Project', value: cleanProject }] : []),
          ],
        });
        await transporter.sendMail({
          from: fromAddress,
          to: adminInbox,
          replyTo: isRealVisitorEmail ? cleanEmail : adminInbox,
          subject,
          text: `${heading}\n\n${body}`,
          html,
        });
        sentAdmin = true;
      }

      res.json({ sentClient, sentAdmin });
    } catch (err) {
      console.error('Lead email notification error:', err);
      res.json({ sentClient: false, sentAdmin: false });
    }
  });

  app.post('/api/emails/send-custom', requireAdminAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { to, subject, body, ctaLabel = '', ctaUrl = '' } = req.body as Record<string, unknown>;
      if (typeof to !== 'string' || !to.includes('@') || to.trim().length > 200) {
        res.status(400).json({ error: 'Valid recipient email address is required.' });
        return;
      }
      if (typeof subject !== 'string' || subject.trim().length < 2) {
        res.status(400).json({ error: 'Email subject is required.' });
        return;
      }
      if (typeof body !== 'string' || body.trim().length < 5) {
        res.status(400).json({ error: 'Email message body is required.' });
        return;
      }

      const transporter = getSmtpTransporter();
      if (!transporter) {
        res.status(503).json({
          sent: false,
          error:
            'Add your Hostinger password as SMTP_PASS in Settings > Secrets (smtp.hostinger.com:465 SSL is already configured for hello@reachwick.co.uk).',
        });
        return;
      }

      const fromAddress = `${(runtimeConfig.senderName || 'WICK').trim()} <${(runtimeConfig.senderEmail || HOSTINGER_MAIL_DEFAULTS.defaultEmail).trim()}>`;
      const html = buildBrandedHtmlEmail({
        kicker: 'REACHWICK STUDIO DESK',
        heading: subject.trim().slice(0, 200),
        body: body.trim().slice(0, 6000),
        ctaLabel: typeof ctaLabel === 'string' ? ctaLabel.trim().slice(0, 60) : '',
        ctaUrl: typeof ctaUrl === 'string' ? ctaUrl.trim().slice(0, 300) : '',
      });

      await transporter.sendMail({
        from: fromAddress,
        to: to.trim(),
        replyTo: runtimeConfig.senderEmail,
        subject: subject.trim().slice(0, 220),
        text: body.trim().slice(0, 6000),
        html,
      });

      res.json({ sent: true, to: to.trim() });
    } catch (err) {
      console.error('Custom email send failed:', err);
      res.status(500).json({
        sent: false,
        error: err instanceof Error ? err.message : 'Failed to deliver email via Hostinger SMTP.',
      });
    }
  });

  // ------------------------------------------------------------------
  // Unified Gemini AI Writing Agent (Emails, Blogs, Projects, Voice Training)
  // Uses the SAME Gemini configuration as Voice & Chat Assistant
  // ------------------------------------------------------------------
  app.post('/api/ai/write-email', requireAdminAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const {
        recipientName = '',
        recipientEmail = '',
        service = '',
        context = '',
        instruction = '',
        tone = 'Executive & Warm',
      } = req.body as Record<string, unknown>;

      if (!runtimeConfig.enableAiEmailWriter) {
        res.status(403).json({
          error: 'AI Email Writing Agent is currently paused in Admin > Integrations.',
        });
        return;
      }

      const prompt = [
        'You are the Executive Email Writing Agent for WICK / ReachWick (Dagenham, London UK & Lahore, Pakistan).',
        'ReachWick specializes in Commercial Vehicle Wrap Design, Custom Web Development, Brand Identity, E-Commerce, and Technical SEO.',
        'Direct Phone: +44 7723 122581 | Email: hello@reachwick.co.uk.',
        `Brand Tone: ${String(tone || runtimeConfig.aiTone).slice(0, 120)}`,
        `Recipient Name: ${String(recipientName || 'Client').slice(0, 120)}`,
        `Recipient Email: ${String(recipientEmail || '').slice(0, 200)}`,
        `Service Focus: ${String(service || 'Agency Services').slice(0, 120)}`,
        `Lead / Conversation Context:\n${String(context || '').slice(0, 3000)}`,
        `Admin Writing Goal / Instruction:\n${String(instruction || 'Write a thoughtful, high-converting follow-up email inviting them to take the next step.').slice(0, 1200)}`,
        'Write a crisp, natural, persuasive email (no placeholders like [Your Name] — sign off as WICK · ReachWick Team). Return strict JSON with keys "subject" and "body".',
      ].join('\n\n');

      let rawJson = '{}';
      if (runtimeConfig.aiProvider === 'openai') {
        rawJson = await callOpenAiChat({
          systemInstruction: 'Return only a valid JSON object with string keys "subject" and "body".',
          userPrompt: prompt,
          jsonMode: true,
        });
      } else {
        const ai = getGenAIClient();
        if (!ai) {
          res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
          return;
        }
        const response = await ai.models.generateContent({
          model: runtimeConfig.aiChatModel || 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: resolveThinkingLevel(runtimeConfig.aiThinkingLevel) },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                subject: { type: Type.STRING },
                body: { type: Type.STRING },
              },
              required: ['subject', 'body'],
            },
          },
        });
        rawJson = response.text || '{}';
      }

      const parsed = JSON.parse(rawJson || '{}') as { subject?: string; body?: string };
      res.json({
        subject: parsed.subject?.trim() || `Following up on your ${service || 'ReachWick'} enquiry`,
        body: parsed.body?.trim() || '',
      });
    } catch (err) {
      console.error('AI email writing error:', err);
      res.status(500).json({
        error:
          err instanceof Error && err.message.includes('OPENAI_API_KEY')
            ? err.message
            : 'AI Email Agent could not generate this draft. Please try again.',
      });
    }
  });

  app.post('/api/ai/write-content', requireAdminAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { mode, topic = '', details = '', category = '' } = req.body as Record<string, unknown>;
      if (mode !== 'blog' && mode !== 'project' && mode !== 'voice_training' && mode !== 'email_template') {
        res.status(400).json({ error: 'Invalid AI writing mode.' });
        return;
      }

      if (!runtimeConfig.enableAiContentWriter) {
        res.status(403).json({
          error: 'AI Blog & Project Writer is currently paused in Admin > Integrations.',
        });
        return;
      }

      const cleanTopic = String(topic || '').trim().slice(0, 400);
      const cleanDetails = String(details || '').trim().slice(0, 2500);
      const cleanCategory = String(category || '').trim().slice(0, 100);

      if (runtimeConfig.aiProvider === 'openai') {
        const openaiPrompts: Record<string, { sys: string; user: string }> = {
          blog: {
            sys: 'Return ONLY a JSON object with keys: title (string), excerpt (string), content (markdown string with ## headings and - bullets, 650-900 words), readTime (string e.g. "5 min read"), tags (string array).',
            user: `Write an authoritative SEO-ready agency insight article for ReachWick (Dagenham, London UK & Lahore, Pakistan) on: "${cleanTopic || 'Commercial Vehicle Wrap ROI for UK Trades & Fleets'}". Category: ${cleanCategory}. Brief: ${cleanDetails}`,
          },
          project: {
            sys: 'Return ONLY a JSON object with keys: title, client, industry, estimatedCost (UK GBP range), summary, overview, challenge, approach, solution (all strings), results (3 strings array), deliverables (4-6 strings array), services (2-4 strings array).',
            user: `Write a complete ReachWick portfolio case study for: "${cleanTopic || 'Commercial Fleet Vehicle Wrap & Web Conversion Redesign'}". Category: ${cleanCategory}. Notes: ${cleanDetails}`,
          },
          voice_training: {
            sys: 'Return ONLY a JSON object with keys: greeting (string), systemPrompt (string), knowledgeBase (string), faqItems (array of 4 objects with { question, answer }).',
            user: `Configure the ReachWick Live Voice & Chat AI Concierge (Dagenham London UK, Lahore Pakistan, +44 7723 122581, hello@reachwick.co.uk). Focus: "${cleanTopic}". Notes: ${cleanDetails}`,
          },
          email_template: {
            sys: 'Return ONLY a JSON object with keys: subject, kicker, heading, body, ctaLabel (all strings). Preserve all {{variable}} placeholders verbatim.',
            user: `Write a high-converting branded email template for WICK / ReachWick. Purpose: "${cleanTopic}". Existing template & variables:\n${cleanDetails}`,
          },
        };
        const selectedPrompt = openaiPrompts[mode];
        const raw = await callOpenAiChat({
          systemInstruction: selectedPrompt.sys,
          userPrompt: selectedPrompt.user,
          jsonMode: true,
        });
        res.json({ mode, data: JSON.parse(raw || '{}') });
        return;
      }

      const ai = getGenAIClient();
      if (!ai) {
        res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
        return;
      }

      if (mode === 'blog') {
        const response = await ai.models.generateContent({
          model: runtimeConfig.aiChatModel || 'gemini-4-hydrogen',
          contents: [
            'You are the Senior Editorial Writer for ReachWick (Dagenham, London UK & Lahore, Pakistan).',
            `Write an authoritative, SEO-ready agency insight article on: "${cleanTopic || 'Commercial Vehicle Wrap ROI for UK Trades & Fleets'}".`,
            cleanCategory ? `Category: ${cleanCategory}` : '',
            cleanDetails ? `Additional Brief:\n${cleanDetails}` : '',
            'Use clean Markdown formatting inside `content` with `## ` section headings and `- ` bullet points (no H1, ~650–900 words).',
          ]
            .filter(Boolean)
            .join('\n\n'),
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                excerpt: { type: Type.STRING },
                content: { type: Type.STRING },
                readTime: { type: Type.STRING },
                tags: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['title', 'excerpt', 'content', 'readTime', 'tags'],
            },
          },
        });
        res.json({ mode, data: JSON.parse(response.text || '{}') });
        return;
      }

      if (mode === 'project') {
        const response = await ai.models.generateContent({
          model: runtimeConfig.aiChatModel || 'gemini-4-hydrogen',
          contents: [
            'You are the Creative Case Study Copywriter for ReachWick (Dagenham, London UK & Lahore, Pakistan).',
            `Write a complete agency portfolio case study for: "${cleanTopic || 'Commercial Fleet Vehicle Wrap & Web Conversion Redesign'}".`,
            cleanCategory ? `Category: ${cleanCategory}` : '',
            cleanDetails ? `Client / Project Notes:\n${cleanDetails}` : '',
            'Return realistic UK GBP estimatedCost (e.g. "£2,200 – £3,800"), 3 concise measurable results, 4–6 deliverables, and 2–4 services.',
          ]
            .filter(Boolean)
            .join('\n\n'),
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                client: { type: Type.STRING },
                industry: { type: Type.STRING },
                estimatedCost: { type: Type.STRING },
                summary: { type: Type.STRING },
                overview: { type: Type.STRING },
                challenge: { type: Type.STRING },
                approach: { type: Type.STRING },
                solution: { type: Type.STRING },
                results: { type: Type.ARRAY, items: { type: Type.STRING } },
                deliverables: { type: Type.ARRAY, items: { type: Type.STRING } },
                services: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'title',
                'client',
                'industry',
                'estimatedCost',
                'summary',
                'overview',
                'challenge',
                'approach',
                'solution',
                'results',
                'deliverables',
                'services',
              ],
            },
          },
        });
        res.json({ mode, data: JSON.parse(response.text || '{}') });
        return;
      }

      if (mode === 'voice_training') {
        const response = await ai.models.generateContent({
          model: runtimeConfig.aiChatModel || 'gemini-4-hydrogen',
          contents: [
            'You are configuring the ReachWick Live Voice & Chat AI Concierge.',
            `Goal / Focus: "${cleanTopic || 'Optimize concierge for UK commercial vehicle wrap leads, web design quotes, and strategy call bookings'}".`,
            cleanDetails ? `Existing Notes:\n${cleanDetails}` : '',
            'Return a warm 2-sentence greeting, concise systemPrompt, structured knowledgeBase (including Dagenham London UK, Lahore Pakistan, +44 7723 122581, hello@reachwick.co.uk), and 4 high-converting faqItems ({ question, answer }).',
          ]
            .filter(Boolean)
            .join('\n\n'),
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                greeting: { type: Type.STRING },
                systemPrompt: { type: Type.STRING },
                knowledgeBase: { type: Type.STRING },
                faqItems: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      question: { type: Type.STRING },
                      answer: { type: Type.STRING },
                    },
                    required: ['question', 'answer'],
                  },
                },
              },
              required: ['greeting', 'systemPrompt', 'knowledgeBase', 'faqItems'],
            },
          },
        });
        res.json({ mode, data: JSON.parse(response.text || '{}') });
        return;
      }

      // mode === 'email_template'
      const response = await ai.models.generateContent({
        model: runtimeConfig.aiChatModel || 'gemini-4-hydrogen',
        contents: [
          'You are writing a high-converting branded email template for WICK / ReachWick (London UK & Lahore Pakistan).',
          `Template Purpose: "${cleanTopic}".`,
          `Important: Preserve any {{variable}} placeholders found in the existing template below:\n${cleanDetails}`,
          'Return JSON with subject, kicker, heading, body, and ctaLabel.',
        ].join('\n\n'),
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subject: { type: Type.STRING },
              kicker: { type: Type.STRING },
              heading: { type: Type.STRING },
              body: { type: Type.STRING },
              ctaLabel: { type: Type.STRING },
            },
            required: ['subject', 'kicker', 'heading', 'body', 'ctaLabel'],
          },
        },
      });
      res.json({ mode, data: JSON.parse(response.text || '{}') });
    } catch (err) {
      console.error('AI content writing error:', err);
      res.status(500).json({
        error:
          err instanceof Error && err.message.includes('OPENAI_API_KEY')
            ? err.message
            : 'AI Content Writer could not generate content right now.',
      });
    }
  });

  // ------------------------------------------------------------------
  // Gemini Free-Tier Smart Assistant Chat (Service Suggestions, Page Nav, Lead & Call Proposals)
  // ------------------------------------------------------------------
  app.post('/api/ai/assistant-chat', rateLimit(30), async (req: Request, res: Response) => {
    try {
      const {
        history = [],
        userMessage,
        systemInstruction = '',
        currentPath = '/',
        visitorInfo = {},
        enableAutoNavigate = true,
        enableAssistantBooking = true,
      } = req.body as {
        history?: Array<{ role: string; text: string }>;
        userMessage?: unknown;
        systemInstruction?: unknown;
        currentPath?: unknown;
        visitorInfo?: { name?: string; phone?: string; email?: string };
        enableAutoNavigate?: boolean;
        enableAssistantBooking?: boolean;
      };

      if (typeof userMessage !== 'string' || userMessage.trim().length < 1 || userMessage.trim().length > 1200) {
        res.status(400).json({ error: 'Message must be between 1 and 1200 characters.' });
        return;
      }

      const todayIso = new Date().toISOString().slice(0, 10);
      const tomorrowDate = new Date(Date.now() + 86_400_000);
      if (tomorrowDate.getUTCDay() === 0) {
        tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
      }
      const tomorrowIso = tomorrowDate.toISOString().slice(0, 10);
      const todaySlots = generateStudioSlotsForDate(todayIso)
        .filter((s) => s.available)
        .slice(0, 5)
        .map((s) => s.time);
      const tomorrowSlots = generateStudioSlotsForDate(tomorrowIso)
        .filter((s) => s.available)
        .slice(0, 6)
        .map((s) => s.time);

      const safeHistory = Array.isArray(history)
        ? history
            .slice(-10)
            .map((m) => `${m.role === 'user' ? 'Visitor' : 'Assistant'}: ${String(m.text || '').slice(0, 500)}`)
            .join('\n')
        : '';

      const prompt = [
        typeof systemInstruction === 'string' ? systemInstruction.slice(0, 12000) : '',
        '',
        '--- LIVE SITE CONTEXT ---',
        `Current Visitor Page: ${typeof currentPath === 'string' ? currentPath.slice(0, 100) : '/'}`,
        `Today (${todayIso}) open slots: ${todaySlots.join(', ') || 'None left today'}`,
        `Next Open Day (${tomorrowIso}) open slots: ${tomorrowSlots.join(', ')}`,
        `Active Meeting Provider: ${providerLabel(runtimeConfig.meetingProvider)}`,
        `Known Visitor Details so far: Name="${visitorInfo.name || ''}", Phone="${visitorInfo.phone || ''}", Email="${visitorInfo.email || ''}"`,
        '',
        '--- SMART ASSISTANT RULES ---',
        '1. Recommend the most relevant ReachWick services based on what the visitor describes.',
        '2. Ask warmly for the visitor\'s Name and Phone Number (and mention Email is optional) if not yet collected.',
        enableAutoNavigate
          ? '3. If the visitor mentions interest in a specific service or section, set navigateTo to the best matching route from: /, /work, /services, /services/vehicle-wrap-design, /services/custom-web-development, /services/brand-identity, /services/ecommerce-solutions, /services/seo-growth, /services/digital-campaigns, /industries, /about, /insights, /contact, /book-a-call. Otherwise leave navigateTo empty.'
          : '3. Leave navigateTo empty.',
        enableAssistantBooking
          ? '4. If the visitor wants to book a call or submit an enquiry AND you have at least their Name and Phone (or Email), populate actionProposal (type "book_call" with real date & time from the open slots above, OR type "submit_query" with summary) so the chat shows a Confirm & Send card for them to approve.'
          : '4. If the visitor wants to submit an enquiry and has provided Name + Phone/Email, populate actionProposal with type "submit_query".',
        '5. Always extract any newly mentioned name, phone, email, or interestedService into extractedVisitor.',
        '',
        `Brand Tone: ${runtimeConfig.aiTone}`,
        `Language Mode: ${runtimeConfig.aiLanguages}`,
        '--- CONVERSATION HISTORY ---',
        safeHistory || '(Start of conversation)',
        `Visitor: ${userMessage.trim()}`,
      ].join('\n');

      let rawText = '{}';
      if (runtimeConfig.aiProvider === 'openai') {
        rawText = await callOpenAiChat({
          systemInstruction:
            'Return ONLY valid JSON with keys: reply (string, required), navigateTo (string), navigateReason (string), extractedVisitor ({ name, phone, email, interestedService }), actionProposal ({ actionType, visitorName, visitorPhone, visitorEmail, interestedService, summary, preferredDate, preferredTime }). Omit actionProposal if not ready to confirm.',
          userPrompt: prompt,
          jsonMode: true,
        });
      } else {
        const ai = getGenAIClient();
        if (!ai) {
          res.status(503).json({
            error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
          });
          return;
        }
        const response = await ai.models.generateContent({
          model: runtimeConfig.aiChatModel || 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: resolveThinkingLevel(runtimeConfig.aiThinkingLevel) },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: { type: Type.STRING },
                navigateTo: { type: Type.STRING },
                navigateReason: { type: Type.STRING },
                extractedVisitor: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    phone: { type: Type.STRING },
                    email: { type: Type.STRING },
                    interestedService: { type: Type.STRING },
                  },
                },
                actionProposal: {
                  type: Type.OBJECT,
                  properties: {
                    actionType: { type: Type.STRING },
                    visitorName: { type: Type.STRING },
                    visitorPhone: { type: Type.STRING },
                    visitorEmail: { type: Type.STRING },
                    interestedService: { type: Type.STRING },
                    summary: { type: Type.STRING },
                    preferredDate: { type: Type.STRING },
                    preferredTime: { type: Type.STRING },
                  },
                },
              },
              required: ['reply'],
            },
          },
        });
        rawText = response.text || '{}';
      }
      const parsedOut = JSON.parse(rawText) as {
        reply?: string;
        navigateTo?: string;
        navigateReason?: string;
        extractedVisitor?: {
          name?: string;
          phone?: string;
          email?: string;
          interestedService?: string;
        };
        actionProposal?: {
          actionType?: string;
          visitorName?: string;
          visitorPhone?: string;
          visitorEmail?: string;
          interestedService?: string;
          summary?: string;
          preferredDate?: string;
          preferredTime?: string;
        };
      };

      const safeNav =
        enableAutoNavigate &&
        typeof parsedOut.navigateTo === 'string' &&
        ALLOWED_PUBLIC_ROUTES.has(parsedOut.navigateTo.trim())
          ? parsedOut.navigateTo.trim()
          : '';

      const rawProposal = parsedOut.actionProposal;
      const validProposal =
        rawProposal &&
        (rawProposal.actionType === 'book_call' || rawProposal.actionType === 'submit_query') &&
        (rawProposal.visitorName || visitorInfo.name)
          ? {
              actionType: rawProposal.actionType as 'book_call' | 'submit_query',
              visitorName: String(rawProposal.visitorName || visitorInfo.name || '').slice(0, 120),
              visitorPhone: String(rawProposal.visitorPhone || visitorInfo.phone || '').slice(0, 40),
              visitorEmail: String(rawProposal.visitorEmail || visitorInfo.email || '').slice(0, 200),
              interestedService: String(
                rawProposal.interestedService || 'Commercial Vehicle Wrap Design'
              ).slice(0, 100),
              summary: String(rawProposal.summary || userMessage.trim()).slice(0, 1000),
              preferredDate: String(rawProposal.preferredDate || tomorrowIso).slice(0, 10),
              preferredTime: String(rawProposal.preferredTime || tomorrowSlots[0] || '11:00').slice(0, 20),
            }
          : null;

      res.json({
        reply:
          typeof parsedOut.reply === 'string' && parsedOut.reply.trim()
            ? parsedOut.reply.trim()
            : 'Thanks for reaching out to ReachWick! Could you share your name and phone number so we can assist you faster?',
        navigateTo: safeNav,
        navigateReason: typeof parsedOut.navigateReason === 'string' ? parsedOut.navigateReason.slice(0, 120) : '',
        extractedVisitor: parsedOut.extractedVisitor || {},
        actionProposal: validProposal,
      });
    } catch (err) {
      console.error('Assistant chat error:', err);
      res.status(500).json({
        error: 'Assistant could not process your message right now. Please try again.',
      });
    }
  });

  // ------------------------------------------------------------------
  // Media Upload & Gemini Nano Banana 2.1 Routes
  // ------------------------------------------------------------------
  app.post('/api/media/upload', requireAdminAuth, requireStudioPermission('runtime_edit'), async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { dataUrl } = req.body as { dataUrl?: unknown };
      if (typeof dataUrl !== 'string' || dataUrl.length < 30) {
        res.status(400).json({ error: 'Please provide a valid image file.' });
        return;
      }
      const { buffer, mimeType } = parseDataUrl(dataUrl);
      const saved = await saveImageBuffer(buffer, mimeType);
      res.json(saved);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed.';
      res.status(400).json({ error: msg });
    }
  });

  app.post(
    '/api/ai/generate-image',
    requireAdminAuth,
    requireStudioPermission('runtime_edit'),
    async (req: AuthenticatedRequest, res: Response) => {
      const started = Date.now();
      try {
        const { prompt, aspectRatio = '16:9', imageSize = '1K' } = req.body as {
          prompt?: unknown;
          aspectRatio?: unknown;
          imageSize?: unknown;
        };

        if (typeof prompt !== 'string' || prompt.trim().length < 5 || prompt.trim().length > 1500) {
          res.status(400).json({ error: 'Prompt must be between 5 and 1500 characters.' });
          return;
        }

        const quota = checkAiUsageQuotaBeforeRequest();
        if (!quota.ok) {
          res.status(quota.status).json({ error: quota.error });
          return;
        }

        const safeAspect =
          typeof aspectRatio === 'string' && ALLOWED_ASPECT_RATIOS.has(aspectRatio)
            ? aspectRatio
            : '16:9';
        const safeSize =
          typeof imageSize === 'string' && ALLOWED_IMAGE_SIZES.has(imageSize) ? imageSize : '1K';

        if (!runtimeConfig.enableAiImageStudio) {
          res.status(403).json({
            error: 'AI Media & Image Studio is currently paused in Admin > Integrations.',
          });
          return;
        }

        const ai = getGenAIClient();
        if (!ai) {
          res.status(503).json({
            error:
              'GEMINI_API_KEY is not configured. Add a billing-enabled key in Settings > Secrets to generate images with Nano Banana 2.1, or upload an image file directly.',
          });
          return;
        }

        const response = await ai.models.generateContent({
          model: 'gemini-nano-banana-2.1',
          contents: prompt.trim(),
          config: {
            imageConfig: {
              aspectRatio: safeAspect,
              imageSize: safeSize,
            },
          },
        });

        const parts = response.candidates?.[0]?.content?.parts ?? [];
        let imageData: string | undefined;
        let imageMime = 'image/png';
        let captionText = '';

        for (const part of parts) {
          if (part.inlineData?.data) {
            imageData = part.inlineData.data;
            imageMime = part.inlineData.mimeType || 'image/png';
          } else if (part.text) {
            captionText += part.text;
          }
        }

        if (!imageData) {
          recordAiUsageEvent({
            provider: 'gemini',
            model: 'gemini-nano-banana-2.1',
            operation: 'image_generation',
            inputTokens: Math.ceil(prompt.trim().length / 4),
            outputTokens: 0,
            usageSource: 'estimated',
            durationMs: Date.now() - started,
            ok: false,
            errorCategory: 'no_image_returned',
          });
          res.status(502).json({
            error: 'The model did not return an image for this prompt. Try refining your description.',
          });
          return;
        }

        const buffer = Buffer.from(imageData, 'base64');
        const saved = await saveImageBuffer(buffer, imageMime);

        recordAiUsageEvent({
          provider: 'gemini',
          model: 'gemini-nano-banana-2.1',
          operation: 'image_generation',
          inputTokens: Math.ceil(prompt.trim().length / 4),
          outputTokens: 1024,
          usageSource: 'estimated',
          durationMs: Date.now() - started,
          ok: true,
        });

        res.json({
          url: saved.url,
          mimeType: saved.mimeType,
          text: captionText.trim(),
        });
      } catch (err) {
        console.error('AI image generation failed:', err);
        const mapped = extractGeminiError(err);
        recordAiUsageEvent({
          provider: 'gemini',
          model: 'gemini-nano-banana-2.1',
          operation: 'image_generation',
          inputTokens: 0,
          outputTokens: 0,
          usageSource: 'estimated',
          durationMs: Date.now() - started,
          ok: false,
          errorCategory: `http_${mapped.status}`,
        });
        res.status(mapped.status).json({ error: mapped.message });
      }
    }
  );

  app.post(
    '/api/ai/edit-image',
    requireAdminAuth,
    requireStudioPermission('runtime_edit'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const {
          prompt,
          imageDataUrl,
          sourceImageUrl,
          aspectRatio = '16:9',
          imageSize = '1K',
        } = req.body as {
          prompt?: unknown;
          imageDataUrl?: unknown;
          sourceImageUrl?: unknown;
          aspectRatio?: unknown;
          imageSize?: unknown;
        };

        if (typeof prompt !== 'string' || prompt.trim().length < 4 || prompt.trim().length > 1500) {
          res.status(400).json({ error: 'Edit instructions must be between 4 and 1500 characters.' });
          return;
        }

        let base64Input = '';
        let inputMime = 'image/jpeg';

        if (typeof imageDataUrl === 'string' && imageDataUrl.startsWith('data:image/')) {
          const parsed = parseDataUrl(imageDataUrl);
          base64Input = parsed.buffer.toString('base64');
          inputMime = parsed.mimeType;
        } else if (typeof sourceImageUrl === 'string' && sourceImageUrl.startsWith('/')) {
          const local = readConfinedLocalImage(sourceImageUrl);
          base64Input = local.base64;
          inputMime = local.mimeType;
        } else {
          res.status(400).json({ error: 'Please upload or select a source image to edit.' });
          return;
        }

        const safeAspect =
          typeof aspectRatio === 'string' && ALLOWED_ASPECT_RATIOS.has(aspectRatio)
            ? aspectRatio
            : '16:9';
        const safeSize =
          typeof imageSize === 'string' && ALLOWED_IMAGE_SIZES.has(imageSize) ? imageSize : '1K';

        const ai = getGenAIClient();
        if (!ai) {
          res.status(503).json({
            error:
              'GEMINI_API_KEY is not configured. Add a billing-enabled key in Settings > Secrets to edit images with Nano Banana 2.1.',
          });
          return;
        }

        const response = await ai.models.generateContent({
          model: 'gemini-nano-banana-2.1',
          contents: [
            {
              inlineData: {
                data: base64Input,
                mimeType: inputMime,
              },
            },
            { text: prompt.trim() },
          ],
          config: {
            imageConfig: {
              aspectRatio: safeAspect,
              imageSize: safeSize,
            },
          },
        });

        const parts = response.candidates?.[0]?.content?.parts ?? [];
        let imageData: string | undefined;
        let imageMime = 'image/png';
        let captionText = '';

        for (const part of parts) {
          if (part.inlineData?.data) {
            imageData = part.inlineData.data;
            imageMime = part.inlineData.mimeType || 'image/png';
          } else if (part.text) {
            captionText += part.text;
          }
        }

        if (!imageData) {
          res.status(502).json({
            error: 'The model did not return an edited image. Try clearer editing instructions.',
          });
          return;
        }

        const buffer = Buffer.from(imageData, 'base64');
        const saved = await saveImageBuffer(buffer, imageMime);

        res.json({
          url: saved.url,
          mimeType: saved.mimeType,
          text: captionText.trim(),
        });
      } catch (err) {
        console.error('AI image edit failed:', err);
        const mapped = extractGeminiError(err);
        res.status(mapped.status).json({ error: mapped.message });
      }
    }
  );

  // ------------------------------------------------------------------
  // AI Integrations Management & AI Website Studio Advisory Chat APIs
  // ------------------------------------------------------------------
  const INTEGRATION_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

  app.get(
    '/api/ai-integrations',
    requireAdminAuth,
    rateLimit(60),
    (_req: AuthenticatedRequest, res: Response) => {
      res.json({
        catalog: Object.values(PROVIDER_CATALOG),
        oauthReadiness: getOAuthReadinessMap(),
        items: listAiIntegrations(),
      });
    }
  );

  // Official OAuth 2.0 + PKCE Initiation (returns provider authorization URL directly for popup)
  app.post(
    '/api/ai-integrations/oauth/start',
    requireAdminAuth,
    rateLimit(25),
    async (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as {
        provider?: unknown;
        mode?: unknown;
        integrationId?: unknown;
        name?: unknown;
        gcpProjectId?: unknown;
        gcpLocation?: unknown;
        anthropicUserProfileId?: unknown;
      };

      if (typeof body.provider !== 'string' || !isOAuthSupportedProvider(body.provider)) {
        res.status(400).json({
          ok: false,
          error:
            'Official account-based OAuth is only supported for OpenAI (Sign in with ChatGPT), Google Gemini (Google Cloud OAuth), Anthropic Claude (Claude Platform OAuth), and OpenRouter (PKCE).',
        });
        return;
      }

      if (body.integrationId !== undefined) {
        if (typeof body.integrationId !== 'string' || !INTEGRATION_ID_REGEX.test(body.integrationId)) {
          res.status(400).json({ ok: false, error: 'Invalid integration ID.' });
          return;
        }
      }

      const validModes: OAuthFlowMode[] = [
        'identity',
        'plan_usage',
        'generative_language',
        'vertex_ai',
        'linked_billing',
        'pkce_key',
      ];
      const mode =
        typeof body.mode === 'string' && validModes.includes(body.mode as OAuthFlowMode)
          ? (body.mode as OAuthFlowMode)
          : undefined;

      const result = await createOAuthAuthorizationUrl({
        provider: body.provider,
        adminEmail: req.user?.email || '',
        mode,
        integrationId: typeof body.integrationId === 'string' ? body.integrationId : undefined,
        name: typeof body.name === 'string' ? body.name.slice(0, 80) : undefined,
        gcpProjectId:
          typeof body.gcpProjectId === 'string' ? body.gcpProjectId.slice(0, 120) : undefined,
        gcpLocation:
          typeof body.gcpLocation === 'string' ? body.gcpLocation.slice(0, 64) : undefined,
        anthropicUserProfileId:
          typeof body.anthropicUserProfileId === 'string'
            ? body.anthropicUserProfileId.slice(0, 120)
            : undefined,
      });

      if (!result.ok) {
        res.status(400).json(result);
        return;
      }

      res.json(result);
    }
  );

  // Official OAuth Callback Handler (supports both with and without trailing slash)
  const handleOAuthCallback = async (req: Request, res: Response) => {
    const providerParam = String(req.params.provider || '').toLowerCase();
    if (!isOAuthSupportedProvider(providerParam)) {
      res.status(400).send('Unsupported OAuth provider.');
      return;
    }

    const errorParam = typeof req.query.error === 'string' ? req.query.error : '';
    const errorDesc =
      typeof req.query.error_description === 'string' ? req.query.error_description : '';
    if (errorParam) {
      res
        .status(400)
        .setHeader('Content-Type', 'text/html; charset=utf-8')
        .send(
          renderOAuthCallbackHtml({
            ok: false,
            provider: providerParam,
            error: errorDesc ? `${errorParam}: ${errorDesc}` : `Provider rejected authorisation (${errorParam}).`,
          })
        );
      return;
    }

    const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';
    const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';

    if (!code || !state) {
      res
        .status(400)
        .setHeader('Content-Type', 'text/html; charset=utf-8')
        .send(
          renderOAuthCallbackHtml({
            ok: false,
            provider: providerParam,
            error: 'Missing OAuth authorization code or state parameter.',
          })
        );
      return;
    }

    const session = consumePendingOAuthSession(providerParam, state);
    if (!session) {
      res
        .status(400)
        .setHeader('Content-Type', 'text/html; charset=utf-8')
        .send(
          renderOAuthCallbackHtml({
            ok: false,
            provider: providerParam,
            error:
              'Invalid or expired OAuth state token. Please close this window and start Connect Account again.',
          })
        );
      return;
    }

    const exchange = await exchangeOAuthCode(session, code);
    if (!exchange.ok) {
      res
        .status(400)
        .setHeader('Content-Type', 'text/html; charset=utf-8')
        .send(
          renderOAuthCallbackHtml({
            ok: false,
            provider: providerParam,
            error: exchange.error,
          })
        );
      return;
    }

    const saved = await saveOAuthConnectionFromExchange(session, exchange);
    res
      .status(200)
      .setHeader('Content-Type', 'text/html; charset=utf-8')
      .send(
        renderOAuthCallbackHtml({
          ok: true,
          provider: providerParam,
          integrationId: saved.id,
          accountLabel: saved.connectedAccount?.label || saved.name,
        })
      );
  };

  app.get(
    [
      '/api/ai-integrations/oauth/callback/:provider',
      '/api/ai-integrations/oauth/callback/:provider/',
    ],
    rateLimit(30),
    handleOAuthCallback
  );

  app.post(
    '/api/ai-integrations',
    requireAdminAuth,
    requireStudioPermission('manage_ai_keys'),
    rateLimit(30),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as {
        id?: unknown;
        provider?: unknown;
        authMethod?: unknown;
        name?: unknown;
        enabled?: unknown;
        isDefault?: unknown;
        baseUrl?: unknown;
        timeoutMs?: unknown;
        apiKey?: unknown;
        clearApiKey?: unknown;
        defaultModel?: unknown;
        availableModels?: unknown;
        gcpProjectId?: unknown;
        gcpLocation?: unknown;
        anthropicUserProfileId?: unknown;
      };

      if (!isValidProviderId(body.provider)) {
        res.status(400).json({ ok: false, error: 'A valid AI provider must be selected.' });
        return;
      }

      if (body.id !== undefined) {
        if (typeof body.id !== 'string' || !INTEGRATION_ID_REGEX.test(body.id)) {
          res.status(400).json({ ok: false, error: 'Invalid integration ID.' });
          return;
        }
      }

      const authMethod: AiAuthMethod | undefined =
        body.authMethod === 'api_key' ||
        body.authMethod === 'oauth_account' ||
        body.authMethod === 'server_endpoint'
          ? body.authMethod
          : undefined;

      const result = upsertAiIntegration({
        id: typeof body.id === 'string' ? body.id : undefined,
        provider: body.provider,
        authMethod,
        name: typeof body.name === 'string' ? body.name : undefined,
        enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined,
        isDefault: typeof body.isDefault === 'boolean' ? body.isDefault : undefined,
        baseUrl: typeof body.baseUrl === 'string' ? body.baseUrl : undefined,
        timeoutMs: body.timeoutMs !== undefined ? clampTimeoutMs(body.timeoutMs) : undefined,
        apiKey: typeof body.apiKey === 'string' ? body.apiKey : undefined,
        clearApiKey: body.clearApiKey === true,
        defaultModel: typeof body.defaultModel === 'string' ? body.defaultModel : undefined,
        availableModels: Array.isArray(body.availableModels)
          ? body.availableModels.map((m) => String(m))
          : undefined,
        gcpProjectId: typeof body.gcpProjectId === 'string' ? body.gcpProjectId : undefined,
        gcpLocation: typeof body.gcpLocation === 'string' ? body.gcpLocation : undefined,
        anthropicUserProfileId:
          typeof body.anthropicUserProfileId === 'string'
            ? body.anthropicUserProfileId
            : undefined,
      });

      if (!result.ok) {
        res.status(400).json({ ok: false, error: result.error });
        return;
      }

      res.status(201).json({ ok: true, item: result.item });
    }
  );

  // Studio Preferences (registered before /:id to avoid PUT route shadowing)
  app.get(
    '/api/ai-integrations/studio-preferences',
    requireAdminAuth,
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const email = req.user?.email || '';
      res.json({
        ok: true,
        preferences: getStudioPreferences(email),
        levels: Object.values(INTELLIGENCE_LEVEL_SPECS).map((spec) => ({
          id: spec.id,
          label: spec.label,
          summary: spec.summary,
          historyLimit: spec.historyLimit,
          maxOutputTokens: spec.maxOutputTokens,
          maxContextChars: spec.maxContextChars,
          maxToolSteps: spec.maxToolSteps,
          validationDepth: spec.validationDepth,
        })),
      });
    }
  );

  app.put(
    '/api/ai-integrations/studio-preferences',
    requireAdminAuth,
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const email = req.user?.email || '';
      const body = (req.body || {}) as {
        integrationId?: unknown;
        model?: unknown;
        intelligenceLevel?: unknown;
      };

      if (
        body.integrationId !== undefined &&
        (typeof body.integrationId !== 'string' ||
          (body.integrationId.length > 0 && !INTEGRATION_ID_REGEX.test(body.integrationId)))
      ) {
        res.status(400).json({ ok: false, error: 'Invalid integration ID.' });
        return;
      }

      if (
        body.intelligenceLevel !== undefined &&
        !isValidIntelligenceLevel(body.intelligenceLevel)
      ) {
        res.status(400).json({ ok: false, error: 'Invalid intelligence level.' });
        return;
      }

      const saved = saveStudioPreferences(email, {
        integrationId: typeof body.integrationId === 'string' ? body.integrationId : undefined,
        model: typeof body.model === 'string' ? body.model : undefined,
        intelligenceLevel: isValidIntelligenceLevel(body.intelligenceLevel)
          ? body.intelligenceLevel
          : undefined,
      });

      res.json({ ok: true, preferences: saved });
    }
  );

  app.get(
    '/api/ai-integrations/:id/models',
    requireAdminAuth,
    rateLimit(30),
    async (req: AuthenticatedRequest, res: Response) => {
      const id = String(req.params.id || '');
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: 'Invalid integration ID.' });
        return;
      }
      const refresh = req.query.refresh === 'true' || req.query.refresh === '1';
      const result = await getIntegrationModelsWithCapabilities(id, refresh);
      if (!result.ok) {
        const status = errorCategoryToHttpStatus(result.errorCategory);
        res.status(status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.put(
    '/api/ai-integrations/:id',
    requireAdminAuth,
    requireStudioPermission('manage_ai_keys'),
    rateLimit(30),
    (req: AuthenticatedRequest, res: Response) => {
      const id = String(req.params.id || '');
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: 'Invalid integration ID.' });
        return;
      }

      const existing = getAiIntegrationById(id);
      if (!existing) {
        res.status(404).json({ ok: false, error: 'AI integration not found.' });
        return;
      }

      const body = (req.body || {}) as {
        provider?: unknown;
        name?: unknown;
        enabled?: unknown;
        isDefault?: unknown;
        baseUrl?: unknown;
        timeoutMs?: unknown;
        apiKey?: unknown;
        clearApiKey?: unknown;
        defaultModel?: unknown;
        availableModels?: unknown;
        gcpProjectId?: unknown;
        gcpLocation?: unknown;
        anthropicUserProfileId?: unknown;
      };

      const provider = isValidProviderId(body.provider) ? body.provider : existing.provider;
      const result = upsertAiIntegration({
        id,
        provider,
        name: typeof body.name === 'string' ? body.name : undefined,
        enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined,
        isDefault: typeof body.isDefault === 'boolean' ? body.isDefault : undefined,
        baseUrl: typeof body.baseUrl === 'string' ? body.baseUrl : undefined,
        timeoutMs: body.timeoutMs !== undefined ? clampTimeoutMs(body.timeoutMs) : undefined,
        apiKey: typeof body.apiKey === 'string' ? body.apiKey : undefined,
        clearApiKey: body.clearApiKey === true,
        defaultModel: typeof body.defaultModel === 'string' ? body.defaultModel : undefined,
        availableModels: Array.isArray(body.availableModels)
          ? body.availableModels.map((m) => String(m))
          : undefined,
        gcpProjectId: typeof body.gcpProjectId === 'string' ? body.gcpProjectId : undefined,
        gcpLocation: typeof body.gcpLocation === 'string' ? body.gcpLocation : undefined,
        anthropicUserProfileId:
          typeof body.anthropicUserProfileId === 'string'
            ? body.anthropicUserProfileId
            : undefined,
      });

      if (!result.ok) {
        res.status(400).json({ ok: false, error: result.error });
        return;
      }

      res.json({ ok: true, item: result.item });
    }
  );

  app.post(
    '/api/ai-integrations/:id/disconnect',
    requireAdminAuth,
    requireStudioPermission('manage_ai_keys'),
    rateLimit(30),
    async (req: AuthenticatedRequest, res: Response) => {
      const id = String(req.params.id || '');
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: 'Invalid integration ID.' });
        return;
      }
      const result = await disconnectAiIntegration(id);
      if (!result.ok) {
        res.status(404).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.post(
    '/api/ai-integrations/:id/set-default',
    requireAdminAuth,
    requireStudioPermission('manage_ai_keys'),
    rateLimit(30),
    (req: AuthenticatedRequest, res: Response) => {
      const id = String(req.params.id || '');
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: 'Invalid integration ID.' });
        return;
      }
      const result = setDefaultAiIntegration(id);
      if (!result.ok) {
        res.status(404).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.post(
    '/api/ai-integrations/:id/refresh-token',
    requireAdminAuth,
    requireStudioPermission('manage_ai_keys'),
    rateLimit(20),
    async (req: AuthenticatedRequest, res: Response) => {
      const id = String(req.params.id || '');
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: 'Invalid integration ID.' });
        return;
      }
      const result = await refreshIntegrationOAuthToken(id);
      if (!result.ok) {
        res.status(result.item ? 401 : 404).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.patch(
    '/api/ai-integrations/:id/toggle',
    requireAdminAuth,
    requireStudioPermission('manage_ai_keys'),
    rateLimit(40),
    (req: AuthenticatedRequest, res: Response) => {
      const id = String(req.params.id || '');
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: 'Invalid integration ID.' });
        return;
      }
      const existing = getAiIntegrationById(id);
      if (!existing) {
        res.status(404).json({ ok: false, error: 'AI integration not found.' });
        return;
      }
      const { enabled } = (req.body || {}) as { enabled?: unknown };
      if (typeof enabled !== 'boolean') {
        res.status(400).json({ ok: false, error: 'Expected boolean "enabled" field.' });
        return;
      }
      const result = upsertAiIntegration({
        id,
        provider: existing.provider,
        enabled,
      });
      if (!result.ok) {
        res.status(400).json({ ok: false, error: result.error });
        return;
      }
      res.json({ ok: true, item: result.item });
    }
  );

  app.delete(
    '/api/ai-integrations/:id',
    requireAdminAuth,
    requireStudioPermission('manage_ai_keys'),
    rateLimit(30),
    (req: AuthenticatedRequest, res: Response) => {
      const id = String(req.params.id || '');
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: 'Invalid integration ID.' });
        return;
      }
      const removed = deleteAiIntegration(id);
      if (!removed) {
        res.status(404).json({ ok: false, error: 'AI integration not found.' });
        return;
      }
      res.json({ ok: true });
    }
  );

  app.post(
    '/api/ai-integrations/:id/discover-models',
    requireAdminAuth,
    rateLimit(20),
    async (req: AuthenticatedRequest, res: Response) => {
      const id = String(req.params.id || '');
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: 'Invalid integration ID.' });
        return;
      }
      const body = (req.body || {}) as { apiKey?: unknown; baseUrl?: unknown };
      const result = await discoverAndSaveIntegrationModels(id, {
        apiKey: typeof body.apiKey === 'string' && body.apiKey.trim() ? body.apiKey.trim() : undefined,
        baseUrl: typeof body.baseUrl === 'string' ? body.baseUrl : undefined,
      });

      if (!result.ok) {
        const status = result.item ? errorCategoryToHttpStatus(result.errorCategory) : 404;
        res.status(status).json(result);
        return;
      }

      res.json(result);
    }
  );

  app.post(
    '/api/ai-integrations/:id/test',
    requireAdminAuth,
    rateLimit(20),
    async (req: AuthenticatedRequest, res: Response) => {
      const id = String(req.params.id || '');
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: 'Invalid integration ID.' });
        return;
      }
      const body = (req.body || {}) as {
        apiKey?: unknown;
        baseUrl?: unknown;
        defaultModel?: unknown;
      };
      const result = await testStoredIntegrationConnection(id, {
        apiKey: typeof body.apiKey === 'string' && body.apiKey.trim() ? body.apiKey.trim() : undefined,
        baseUrl: typeof body.baseUrl === 'string' ? body.baseUrl : undefined,
        defaultModel: typeof body.defaultModel === 'string' ? body.defaultModel : undefined,
      });

      if (!result.ok) {
        const status = result.item ? errorCategoryToHttpStatus(result.errorCategory) : 404;
        res.status(status).json(result);
        return;
      }

      res.json(result);
    }
  );

  function parseTargetRef(raw: unknown): StudioSelectedTargetRef | null {
    if (!raw || typeof raw !== 'object') return null;
    const sel = raw as Record<string, unknown>;
    if (typeof sel.name !== 'string' || typeof sel.id !== 'string') return null;
    return {
      name: sel.name.slice(0, 140),
      id: sel.id.slice(0, 180),
      type: typeof sel.type === 'string' ? sel.type.slice(0, 80) : 'Element',
      tag: typeof sel.tag === 'string' ? sel.tag.slice(0, 30) : '',
      pagePath: typeof sel.pagePath === 'string' ? sel.pagePath.slice(0, 160) : '/',
      parentComponent:
        typeof sel.parentComponent === 'string' ? sel.parentComponent.slice(0, 140) : undefined,
      isSharedGlobal: sel.isSharedGlobal === true,
    };
  }

  function parseStudioChatBody(
    rawBody: unknown
  ): { ok: true; data: StudioChatRequest } | { ok: false; error: string } {
    const body = (rawBody || {}) as {
      integrationId?: unknown;
      model?: unknown;
      intelligenceLevel?: unknown;
      message?: unknown;
      history?: unknown;
      pageLabel?: unknown;
      pagePath?: unknown;
      viewport?: unknown;
      selectedElement?: unknown;
      selectedElements?: unknown;
      attachments?: unknown;
    };

    if (typeof body.integrationId !== 'string' || !INTEGRATION_ID_REGEX.test(body.integrationId)) {
      return { ok: false, error: 'Select an enabled and connected AI provider first.' };
    }
    if (
      typeof body.message !== 'string' ||
      body.message.trim().length < 1 ||
      body.message.trim().length > 4000
    ) {
      return { ok: false, error: 'Message must be between 1 and 4000 characters.' };
    }

    const attachmentsCheck = validateStudioAttachments(body.attachments);
    if (!attachmentsCheck.ok) {
      return { ok: false, error: attachmentsCheck.error };
    }

    const history = Array.isArray(body.history)
      ? body.history
          .filter(
            (item): item is { role: 'user' | 'assistant'; text: string } =>
              Boolean(item) &&
              typeof item === 'object' &&
              ((item as { role?: unknown }).role === 'user' ||
                (item as { role?: unknown }).role === 'assistant') &&
              typeof (item as { text?: unknown }).text === 'string'
          )
          .slice(-24)
      : [];

    const selectedElement = parseTargetRef(body.selectedElement);
    const selectedElements = Array.isArray(body.selectedElements)
      ? body.selectedElements
          .slice(0, 10)
          .map((item) => parseTargetRef(item))
          .filter((item): item is StudioSelectedTargetRef => Boolean(item))
      : undefined;

    return {
      ok: true,
      data: {
        integrationId: body.integrationId,
        model: typeof body.model === 'string' ? body.model.slice(0, 140) : undefined,
        intelligenceLevel: isValidIntelligenceLevel(body.intelligenceLevel)
          ? body.intelligenceLevel
          : 'medium',
        message: body.message,
        history,
        pageLabel: typeof body.pageLabel === 'string' ? body.pageLabel.slice(0, 120) : undefined,
        pagePath: typeof body.pagePath === 'string' ? body.pagePath.slice(0, 160) : undefined,
        viewport: typeof body.viewport === 'string' ? body.viewport.slice(0, 40) : undefined,
        selectedElement,
        selectedElements,
        attachments: attachmentsCheck.attachments,
      },
    };
  }

  app.post(
    '/api/ai-integrations/studio-chat',
    requireAdminAuth,
    rateLimit(30),
    async (req: AuthenticatedRequest, res: Response) => {
      const parsed = parseStudioChatBody(req.body);
      if (!parsed.ok) {
        res.status(400).json({ ok: false, error: parsed.error });
        return;
      }

      const quota = checkAiUsageQuotaBeforeRequest();
      if (!quota.ok) {
        res.status(quota.status).json({ ok: false, error: quota.error });
        return;
      }

      const started = Date.now();
      const result = await executeStudioAdvisoryChat(parsed.data);
      const integrationRec = getAiIntegrationById(parsed.data.integrationId);
      recordAiUsageEvent({
        provider: integrationRec?.provider || 'unknown',
        model: parsed.data.model || integrationRec?.defaultModel || 'unknown',
        operation: 'studio_chat',
        inputTokens: Math.ceil(parsed.data.message.length / 4),
        outputTokens: result.ok ? Math.ceil(result.reply.length / 4) : 0,
        usageSource: 'estimated',
        durationMs: Date.now() - started,
        ok: result.ok,
        errorCategory: result.ok ? undefined : result.errorCategory,
      });

      if (!result.ok) {
        res.status(result.status).json({
          ok: false,
          error: result.error,
          errorCategory: result.errorCategory,
          billingSwitchRequired: result.billingSwitchRequired,
          currentBillingMethod: result.currentBillingMethod,
          alternativeConnections: result.alternativeConnections,
        });
        return;
      }

      res.json(result);
    }
  );

  app.post(
    '/api/ai-integrations/studio-chat/stream',
    requireAdminAuth,
    rateLimit(30),
    async (req: AuthenticatedRequest, res: Response) => {
      const parsed = parseStudioChatBody(req.body);
      if (!parsed.ok) {
        res.status(400).json({ ok: false, error: parsed.error });
        return;
      }

      const quota = checkAiUsageQuotaBeforeRequest();
      if (!quota.ok) {
        res.status(quota.status).json({ ok: false, error: quota.error });
        return;
      }

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders();

      const abortController = new AbortController();
      const sendEvent = (event: string, data: Record<string, unknown>) => {
        if (res.writableEnded || abortController.signal.aborted) return;
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      res.on('close', () => {
        if (!res.writableEnded) {
          abortController.abort();
        }
      });

      const started = Date.now();
      let streamedChars = 0;
      let streamErrorCategory: string | undefined;
      let streamSucceeded = true;

      try {
        await streamStudioAdvisoryChat(
          parsed.data,
          {
            onMeta: (meta) => sendEvent('meta', meta),
            onDelta: (text) => {
              streamedChars += text.length;
              sendEvent('delta', { text });
            },
            onDone: (info) => sendEvent('done', info),
            onError: (err) => {
              streamSucceeded = false;
              streamErrorCategory = err.errorCategory;
              sendEvent('error', err);
            },
          },
          abortController.signal
        );
      } finally {
        const integrationRec = getAiIntegrationById(parsed.data.integrationId);
        recordAiUsageEvent({
          provider: integrationRec?.provider || 'unknown',
          model: parsed.data.model || integrationRec?.defaultModel || 'unknown',
          operation: 'studio_chat',
          inputTokens: Math.ceil(parsed.data.message.length / 4),
          outputTokens: Math.ceil(streamedChars / 4),
          usageSource: 'estimated',
          durationMs: Date.now() - started,
          ok: streamSucceeded,
          errorCategory: streamErrorCategory,
        });
        if (!res.writableEnded) {
          res.end();
        }
      }
    }
  );

  app.post(
    '/api/ai-integrations/studio-edit',
    requireAdminAuth,
    rateLimit(30),
    async (req: AuthenticatedRequest, res: Response) => {
      const body = req.body as Record<string, unknown> | null;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ ok: false, error: 'Invalid request body.' });
        return;
      }
      const integrationId = typeof body.integrationId === 'string' ? body.integrationId.trim() : '';
      const instruction = typeof body.instruction === 'string' ? body.instruction.trim() : '';
      if (!integrationId) {
        res.status(400).json({ ok: false, error: 'Please select a connected AI provider first.' });
        return;
      }
      if (!instruction) {
        res.status(400).json({ ok: false, error: 'Please enter an editing instruction.' });
        return;
      }

      const history: Array<{ role: 'user' | 'assistant'; text: string }> = [];
      if (Array.isArray(body.history)) {
        for (const item of body.history.slice(-8)) {
          if (item && typeof item === 'object') {
            const rec = item as Record<string, unknown>;
            if (
              (rec.role === 'user' || rec.role === 'assistant') &&
              typeof rec.text === 'string' &&
              rec.text.trim()
            ) {
              history.push({ role: rec.role, text: rec.text.slice(0, 2000) });
            }
          }
        }
      }

      const rawSnap = (body.snapshot && typeof body.snapshot === 'object'
        ? body.snapshot
        : {}) as Partial<PageRuntimeSnapshot>;
      const snapshot: PageRuntimeSnapshot = {
        pagePath: typeof rawSnap.pagePath === 'string' ? rawSnap.pagePath.slice(0, 160) : '/',
        pageLabel: typeof rawSnap.pageLabel === 'string' ? rawSnap.pageLabel.slice(0, 120) : 'Home',
        currentUrl: typeof rawSnap.currentUrl === 'string' ? rawSnap.currentUrl.slice(0, 300) : undefined,
        viewport:
          rawSnap.viewport === 'tablet' || rawSnap.viewport === 'mobile'
            ? rawSnap.viewport
            : 'desktop',
        sections: Array.isArray(rawSnap.sections) ? rawSnap.sections.slice(0, 28) : [],
        selectedElement: rawSnap.selectedElement || null,
        selectedElements: Array.isArray(rawSnap.selectedElements)
          ? rawSnap.selectedElements.slice(0, 12)
          : undefined,
      };

      const attachmentsCheck = validateStudioAttachments(body.attachments);
      if (!attachmentsCheck.ok) {
        res.status(400).json({ ok: false, error: attachmentsCheck.error });
        return;
      }

      const docAppendix = attachmentsCheck.attachments
        .filter((a) => a.kind === 'document' && a.textContent)
        .map((a) => `\n[Attached ${a.name}]:\n${(a.textContent || '').slice(0, 4000)}`)
        .join('');

      const allowedScopes = new Set([
        'element',
        'multiple',
        'component',
        'section',
        'page',
        'global',
        'website',
      ]);
      const modificationScope =
        typeof body.modificationScope === 'string' && allowedScopes.has(body.modificationScope)
          ? (body.modificationScope as 'element' | 'multiple' | 'component' | 'section' | 'page' | 'global' | 'website')
          : undefined;

      const gov = getStudioGovernanceSettings();
      const requestedMode =
        body.developmentMode === 'auto' || body.developmentMode === 'visual' || body.developmentMode === 'developer'
          ? (body.developmentMode as StudioDevelopmentMode)
          : gov.developmentMode || 'auto';

      // Enforce Phase 9.1 Development Modes on the backend!
      if (requestedMode === 'developer') {
        const mapped = resolveVisualElementToSource({
          pagePath: snapshot.pagePath,
          elementId: snapshot.selectedElement?.id,
          componentName: snapshot.selectedElement?.componentName,
          textSnippet: snapshot.selectedElement?.textContent,
        });
        res.json({
          ok: true,
          routedEngine: 'source_code_development',
          developmentMode: 'developer',
          buildCount: 0,
          sourceMapping: mapped,
          plan: {
            planId: `src-plan-${Date.now()}`,
            classification: 'source_code_required',
            summary:
              'Developer Mode active: request routed directly to the Isolated Source Development Engine (0 production builds executed).',
            rationale:
              'In Developer Mode, modifications are prepared as reviewable source patches in the isolated workspace rather than runtime overlays.',
            operations: [],
            rejectedOperations: [],
            affectedPages: [snapshot.pagePath],
            affectedComponents: mapped.componentName ? [mapped.componentName] : [],
            buildRequired: true,
            sourceDevelopmentReason:
              'Developer Mode explicitly routes requests to the Source-Code Development Engine.',
          },
        });
        return;
      }

      const quota = checkAiUsageQuotaBeforeRequest();
      if (!quota.ok) {
        res.status(quota.status).json({ ok: false, error: quota.error });
        return;
      }

      const started = Date.now();
      const activeWs = getActiveDraftWorkspace(
        req.user?.email || 'admin',
        req.user?.uid || '',
        req.adminRole || 'reviewer'
      );
      const result = await executeStudioRuntimeEdit({
        integrationId,
        model: typeof body.model === 'string' ? body.model.slice(0, 140) : undefined,
        intelligenceLevel: isValidIntelligenceLevel(body.intelligenceLevel)
          ? body.intelligenceLevel
          : 'medium',
        instruction: `${instruction.slice(0, 3000)}${docAppendix}`,
        history,
        snapshot,
        modificationScope,
        broaderScopeApproved: body.broaderScopeApproved === true,
        attachments: attachmentsCheck.attachments,
        pendingOperations: Array.isArray(body.pendingOperations)
          ? (body.pendingOperations as RuntimeEditOperation[]).slice(0, 60)
          : activeWs.operations,
      });

      const integrationRec = getAiIntegrationById(integrationId);
      recordAiUsageEvent({
        provider: integrationRec?.provider || 'unknown',
        model: (typeof body.model === 'string' && body.model) || integrationRec?.defaultModel || 'unknown',
        operation: 'studio_edit',
        inputTokens: Math.ceil((instruction.length + JSON.stringify(snapshot).length) / 4),
        outputTokens: result.ok ? Math.ceil(JSON.stringify(result.plan).length / 4) : 0,
        usageSource: 'estimated',
        durationMs: Date.now() - started,
        ok: result.ok,
        errorCategory: result.ok ? undefined : result.errorCategory,
      });

      if (result.ok) {
        // Visual Mode blocks source-code escalations; Auto Mode prefers runtime and classifies unsupported ops as source development
        if (requestedMode === 'visual' && result.plan.classification === 'source_code_required') {
          res.status(422).json({
            ok: false,
            developmentMode: 'visual',
            error:
              'Visual Mode only allows zero-build runtime visual edits. Switch to Auto or Developer Mode to stage source-code modifications.',
            plan: result.plan,
          });
          return;
        }
        appendAuditLog({
          action: 'ai_modification_generated',
          actor: req.user?.email || 'admin',
          status: 'success',
          summary: `AI generated ${result.plan.operations.length} runtime edit(s) on ${snapshot.pagePath} (${result.plan.classification}, mode=${requestedMode})`,
          metadata: {
            operationsCount: result.plan.operations.length,
            buildRequired: result.plan.classification === 'source_code_required',
          },
        });
      }

      if (!result.ok) {
        res.status(result.status).json({
          ok: false,
          error: result.error,
          errorCategory: result.errorCategory,
          billingSwitchRequired: result.billingSwitchRequired,
          currentBillingMethod: result.currentBillingMethod,
          alternativeConnections: result.alternativeConnections,
        });
        return;
      }

      res.json({
        ...result,
        developmentMode: requestedMode,
        routedEngine:
          result.plan.classification === 'source_code_required'
            ? 'source_code_development'
            : 'runtime_visual',
      });
    }
  );

  app.post(
    '/api/ai-integrations/studio-edit/validate',
    requireAdminAuth,
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const body = req.body as Record<string, unknown> | null;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ ok: false, error: 'Invalid request body.' });
        return;
      }
      const pagePath = typeof body.pagePath === 'string' ? body.pagePath.slice(0, 160) : '/';
      const instruction =
        typeof body.instruction === 'string' ? body.instruction.slice(0, 2000) : '';
      const plan = validateRuntimeEditPlan(body.plan, {
        pagePath,
        instruction,
        snapshot: (body.snapshot as PageRuntimeSnapshot | null | undefined) || null,
      });
      res.json({ ok: true, plan });
    }
  );

  // =========================================================================
  // PUBLIC NO-BUILD RUNTIME CONFIGURATION DELIVERY (ETag + 304, Zero Secrets)
  // =========================================================================
  app.get('/api/runtime/published', rateLimit(120), (req: Request, res: Response) => {
    const bundle = getActivePublishedBundle();
    res.setHeader('ETag', bundle.etag);
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
    if (req.headers['if-none-match'] === bundle.etag) {
      res.status(304).end();
      return;
    }
    res.json({
      schemaVersion: bundle.schemaVersion,
      revision: bundle.revision,
      releaseId: bundle.releaseId,
      publishedAt: bundle.publishedAt,
      operations: bundle.operations,
      seoOverrides: bundle.seoOverrides,
      runtimePages: bundle.runtimePages || [],
      etag: bundle.etag,
    });
  });

  app.get('/runtime/:fileName', rateLimit(120), (req: Request, res: Response) => {
    const fileName = String(req.params.fileName || '');
    const artifact = readSafeRuntimeArtifact(fileName);
    if (!artifact.ok) {
      res.status(artifact.status).json({ error: artifact.error });
      return;
    }
    res.setHeader('Content-Type', artifact.contentType);
    res.setHeader('ETag', artifact.etag);
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
    if (req.headers['if-none-match'] === artifact.etag) {
      res.status(304).end();
      return;
    }
    res.send(artifact.content);
  });

  // =========================================================================
  // INDEPENDENT EMERGENCY RECOVERY CONSOLE (Outside React SPA & AI Edit Scope)
  // =========================================================================
  app.get('/recovery-console', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cache-Control', 'no-store');
    res.send(renderIndependentEmergencyRecoveryHtml());
  });

  app.get(
    '/api/recovery/status',
    requireAdminAuth,
    rateLimit(60),
    (_req: AuthenticatedRequest, res: Response) => {
      res.json({ ok: true, ...getEmergencyRecoveryStatus() });
    }
  );

  app.post(
    '/api/recovery/restore',
    requireAdminAuth,
    requireStudioPermission('manage_backups_recovery'),
    rateLimit(20),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      if (body.explicitApproval !== true) {
        res.status(400).json({ ok: false, error: 'Explicit admin approval is required for emergency restore.' });
        return;
      }
      const targetRevision =
        typeof body.targetRevision === 'number' ? body.targetRevision : undefined;
      const result = executeUnifiedRuntimeRollback({
        adminEmail: req.user?.email || 'admin',
        targetRevision,
        isEmergency: true,
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.post(
    '/api/recovery/deployment-jobs',
    requireAdminAuth,
    requireStudioPermission('manage_backups_recovery'),
    rateLimit(20),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const disabled = Boolean(body.disabled);
      const reason = typeof body.reason === 'string' ? body.reason : '';
      const state = setEmergencyDeploymentJobsDisabled(
        disabled,
        reason,
        req.user?.email || 'admin'
      );
      res.json({ ok: true, emergencyControl: state });
    }
  );

  // =========================================================================
  // ADMIN-ONLY NO-BUILD PUBLISHING & PERSISTENT WORKSPACE ROUTES
  // =========================================================================
  app.get(
    '/api/studio/publishing/overview',
    requireAdminAuth,
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const overview = getPublishingCenterOverview(req.user?.email || 'admin');
      res.json({
        ok: true,
        ...overview,
        buildMetrics: getProductionBuildMetrics(),
        governance: getStudioGovernanceSettings(),
      });
    }
  );

  app.get(
    '/api/studio/workspace',
    requireAdminAuth,
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const email = req.user?.email || 'admin';
      const role = req.adminRole || 'reviewer';
      const workspace = getActiveDraftWorkspace(email, req.user?.uid || '', role);
      const list = listDraftWorkspaces(email, role);
      res.json({ ok: true, workspace, workspaces: list.workspaces });
    }
  );

  app.put(
    '/api/studio/workspace',
    requireAdminAuth,
    requireStudioPermission('runtime_edit'),
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const operations = Array.isArray(body.operations)
        ? (body.operations as RuntimeEditOperation[])
        : [];
      const seoOverrides = Array.isArray(body.seoOverrides)
        ? (body.seoOverrides as SeoOverrideConfig[])
        : [];
      const runtimePages = Array.isArray(body.runtimePages) ? body.runtimePages : undefined;
      const undoStack = Array.isArray(body.undoStack)
        ? (body.undoStack as RuntimeEditOperation[][])
        : undefined;
      const redoStack = Array.isArray(body.redoStack)
        ? (body.redoStack as RuntimeEditOperation[][])
        : undefined;
      const conversationHistory = Array.isArray(body.conversationHistory)
        ? body.conversationHistory
        : undefined;
      const workspaceId =
        typeof body.workspaceId === 'string' && body.workspaceId.trim()
          ? body.workspaceId.trim().slice(0, 100)
          : undefined;
      const name = typeof body.name === 'string' ? body.name.slice(0, 120) : undefined;
      const baseRevision =
        typeof body.baseRevision === 'number' ? body.baseRevision : undefined;
      const expectedVersion =
        typeof body.expectedVersion === 'number' ? body.expectedVersion : undefined;
      const email = req.user?.email || 'admin';
      const role = req.adminRole || 'reviewer';

      try {
        const saved = saveDraftWorkspace({
          workspaceId,
          adminEmail: email,
          ownerUid: req.user?.uid || '',
          actorRole: role,
          name,
          operations,
          seoOverrides,
          runtimePages: runtimePages as never,
          undoStack,
          redoStack,
          conversationHistory: conversationHistory as never,
          baseRevision,
          expectedVersion,
        });
        const list = listDraftWorkspaces(email, role);
        res.json({ ok: true, workspace: saved, workspaces: list.workspaces });
      } catch (err) {
        const conflictErr = err as Error & { statusCode?: number; latestWorkspace?: unknown };
        if (conflictErr.statusCode === 403) {
          res.status(403).json({ ok: false, error: conflictErr.message });
          return;
        }
        if (conflictErr.statusCode === 409) {
          res.status(409).json({
            ok: false,
            conflict: true,
            error: conflictErr.message,
            latestWorkspace: conflictErr.latestWorkspace,
          });
          return;
        }
        res.status(500).json({
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to save draft workspace.',
        });
      }
    }
  );

  app.delete(
    '/api/studio/workspace',
    requireAdminAuth,
    requireStudioPermission('runtime_edit'),
    rateLimit(30),
    (req: AuthenticatedRequest, res: Response) => {
      const email = req.user?.email || 'admin';
      const role = req.adminRole || 'reviewer';
      const workspace = discardDraftWorkspace(email, role);
      const list = listDraftWorkspaces(email, role);
      res.json({ ok: true, workspace, workspaces: list.workspaces });
    }
  );

  // Multi-workspace CRUD endpoints (Phase 7.1)
  app.get(
    '/api/studio/workspaces',
    requireAdminAuth,
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const list = listDraftWorkspaces(req.user?.email || 'admin', req.adminRole || 'reviewer');
      res.json({ ok: true, ...list });
    }
  );

  app.post(
    '/api/studio/workspaces',
    requireAdminAuth,
    requireStudioPermission('runtime_edit'),
    rateLimit(30),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
      const created = createDraftWorkspace({
        name: name || `Draft Workspace ${new Date().toLocaleDateString('en-US')}`,
        adminEmail: req.user?.email || 'admin',
        ownerUid: req.user?.uid || '',
        actorRole: req.adminRole || 'reviewer',
        activate: body.activate !== false,
      });
      res.status(201).json({ ok: true, ...created });
    }
  );

  app.patch(
    '/api/studio/workspaces/:id',
    requireAdminAuth,
    requireStudioPermission('runtime_edit'),
    rateLimit(30),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const name = typeof body.name === 'string' ? body.name : '';
      const result = renameDraftWorkspace(
        String(req.params.id || ''),
        name,
        req.user?.email || 'admin',
        req.adminRole || 'reviewer'
      );
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.post(
    '/api/studio/workspaces/:id/activate',
    requireAdminAuth,
    requireStudioPermission('runtime_edit'),
    rateLimit(30),
    (req: AuthenticatedRequest, res: Response) => {
      const result = activateDraftWorkspace(
        String(req.params.id || ''),
        req.user?.email || 'admin',
        req.adminRole || 'reviewer'
      );
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.post(
    '/api/studio/workspaces/:id/duplicate',
    requireAdminAuth,
    requireStudioPermission('runtime_edit'),
    rateLimit(30),
    (req: AuthenticatedRequest, res: Response) => {
      const result = duplicateDraftWorkspace(
        String(req.params.id || ''),
        req.user?.email || 'admin',
        req.user?.uid || '',
        req.adminRole || 'reviewer'
      );
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.post(
    '/api/studio/workspaces/:id/archive',
    requireAdminAuth,
    requireStudioPermission('runtime_edit'),
    rateLimit(30),
    (req: AuthenticatedRequest, res: Response) => {
      const result = archiveDraftWorkspace(
        String(req.params.id || ''),
        req.user?.email || 'admin',
        req.adminRole || 'reviewer'
      );
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.delete(
    '/api/studio/workspaces/:id',
    requireAdminAuth,
    requireStudioPermission('runtime_edit'),
    rateLimit(30),
    (req: AuthenticatedRequest, res: Response) => {
      const result = deleteDraftWorkspace(
        String(req.params.id || ''),
        req.user?.email || 'admin',
        req.adminRole || 'reviewer'
      );
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.post(
    '/api/studio/publish/validate',
    requireAdminAuth,
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const published = getActivePublishedBundle();
      const ws = getActiveDraftWorkspace(
        req.user?.email || 'admin',
        req.user?.uid || '',
        req.adminRole || 'reviewer'
      );
      const ops = Array.isArray(body.operations)
        ? (body.operations as RuntimeEditOperation[])
        : ws.operations;
      const seo = Array.isArray(body.seoOverrides)
        ? (body.seoOverrides as SeoOverrideConfig[])
        : ws.seoOverrides;
      const validation = validateOperationsForPublishing({
        operations: ops,
        seoOverrides: seo,
        workspaceBaseRevision:
          typeof body.baseRevision === 'number' ? body.baseRevision : ws.baseRevision,
        activePublishedRevision: published.revision,
        adminVerified: true,
      });
      res.json({ ok: true, validation });
    }
  );

  app.post(
    '/api/studio/publish',
    requireAdminAuth,
    requireStudioPermission('publish_runtime'),
    rateLimit(20),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const scope =
        body.scope === 'page' || body.scope === 'selected' ? body.scope : 'all';
      const result = executeUnifiedRuntimePublish({
        adminEmail: req.user?.email || 'admin',
        scope,
        pagePath: typeof body.pagePath === 'string' ? body.pagePath : undefined,
        selectedOperationIds: Array.isArray(body.selectedOperationIds)
          ? body.selectedOperationIds.map(String)
          : undefined,
        explicitApproval: body.explicitApproval === true,
        confirmVersionConflict: body.confirmVersionConflict === true,
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.post(
    '/api/studio/publish/rollback',
    requireAdminAuth,
    requireStudioPermission('manage_backups_recovery'),
    rateLimit(20),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const targetRevision =
        typeof body.targetRevision === 'number' ? body.targetRevision : undefined;
      const result = executeUnifiedRuntimeRollback({
        adminEmail: req.user?.email || 'admin',
        targetRevision,
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  // =========================================================================
  // ADMIN-ONLY VERSION HISTORY, COMPARISON, BACKUPS, RECOVERY & AUDIT ROUTES
  // =========================================================================
  app.get(
    '/api/studio/releases',
    requireAdminAuth,
    rateLimit(60),
    (_req: AuthenticatedRequest, res: Response) => {
      res.json({
        ok: true,
        releases: listUnifiedReleases(),
        activePublished: getActivePublishedBundle(),
        buildMetrics: getProductionBuildMetrics(),
      });
    }
  );

  app.get(
    '/api/studio/releases/revision/:rev',
    requireAdminAuth,
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const rev = Number(req.params.rev);
      const bundle = getStoredRevisionBundle(rev);
      if (!bundle) {
        res.status(404).json({ ok: false, error: `Stored revision v${req.params.rev} not found.` });
        return;
      }
      res.json({ ok: true, bundle });
    }
  );

  app.get(
    '/api/studio/releases/compare',
    requireAdminAuth,
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const revA = Number(req.query.revA);
      const revB = Number(req.query.revB);
      if (!Number.isInteger(revA) || !Number.isInteger(revB)) {
        res.status(400).json({ ok: false, error: 'Both revA and revB integer revisions are required.' });
        return;
      }
      const comparison = compareStoredRevisions(revA, revB);
      if (!comparison.ok) {
        res.status(comparison.status).json(comparison);
        return;
      }
      res.json(comparison);
    }
  );

  app.get(
    '/api/studio/releases/:releaseId/download',
    requireAdminAuth,
    rateLimit(20),
    (req: AuthenticatedRequest, res: Response) => {
      const result = buildAuthorizedBackupDownload(
        String(req.params.releaseId || ''),
        req.user?.email || 'admin'
      );
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${result.fileName}"`);
      res.setHeader('X-Backup-Checksum-Sha256', result.checksumSha256);
      res.send(result.content);
    }
  );

  app.post(
    '/api/studio/releases/draft-from-revision',
    requireAdminAuth,
    requireStudioPermission('runtime_edit'),
    rateLimit(20),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const targetRevision = Number(body.targetRevision);
      if (!Number.isInteger(targetRevision) || targetRevision < 0) {
        res.status(400).json({ ok: false, error: 'Valid targetRevision integer is required.' });
        return;
      }
      const result = createDraftFromRevision({
        targetRevision,
        adminEmail: req.user?.email || 'admin',
        draftName: typeof body.draftName === 'string' ? body.draftName : undefined,
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.post(
    '/api/studio/releases/selective-recovery',
    requireAdminAuth,
    requireStudioPermission('manage_backups_recovery'),
    rateLimit(20),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const targetRevision = Number.isFinite(Number(body.targetRevision)) ? Number(body.targetRevision) : 0;
      const allowedScopes: SelectiveRecoveryScope[] = [
        'page',
        'section',
        'component',
        'global_design',
        'header',
        'footer',
        'navigation',
        'property',
        'operation',
        'source_file',
      ];
      if (
        !Number.isInteger(targetRevision) ||
        targetRevision < 0 ||
        !allowedScopes.includes(body.scope as SelectiveRecoveryScope)
      ) {
        res.status(400).json({ ok: false, error: 'Valid targetRevision and recovery scope are required.' });
        return;
      }
      const result = executeSelectiveRecovery({
        targetRevision,
        scope: body.scope as SelectiveRecoveryScope,
        pagePath: typeof body.pagePath === 'string' ? body.pagePath : undefined,
        targetId: typeof body.targetId === 'string' ? body.targetId : undefined,
        propertyName: typeof body.propertyName === 'string' ? body.propertyName : undefined,
        sourceReleaseId: typeof body.sourceReleaseId === 'string' ? body.sourceReleaseId : undefined,
        filePath: typeof body.filePath === 'string' ? body.filePath : undefined,
        applyMode: body.applyMode === 'publish_direct' ? 'publish_direct' : 'draft',
        explicitApproval: body.explicitApproval === true,
        adminEmail: req.user?.email || 'admin',
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.post(
    '/api/studio/releases/source-rollback',
    requireAdminAuth,
    requireStudioPermission('manage_backups_recovery'),
    rateLimit(10),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const releaseId = typeof body.releaseId === 'string' ? body.releaseId.trim() : '';
      if (!releaseId) {
        res.status(400).json({ ok: false, error: 'releaseId is required for source-code rollback.' });
        return;
      }
      const result = rollbackSourceCodeFromVerifiedArtifact({
        releaseId,
        adminEmail: req.user?.email || 'admin',
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.get(
    '/api/studio/backups',
    requireAdminAuth,
    rateLimit(60),
    (_req: AuthenticatedRequest, res: Response) => {
      res.json({ ok: true, ...getBackupStorageSummary() });
    }
  );

  app.post(
    '/api/studio/backups/manual',
    requireAdminAuth,
    requireStudioPermission('manage_backups_recovery'),
    rateLimit(15),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const active = getActivePublishedBundle();
      const backup = createVerifiedBackupSnapshot({
        bundle: active,
        kind: 'manual',
        createdBy: req.user?.email || 'admin',
        note: typeof body.note === 'string' && body.note.trim() ? body.note : 'Manual administrator snapshot',
        protectedSnapshot: body.protectedSnapshot !== false,
      });
      res.json({ ok: true, backup });
    }
  );

  app.post(
    '/api/studio/backups/:backupId/verify',
    requireAdminAuth,
    rateLimit(30),
    (req: AuthenticatedRequest, res: Response) => {
      const resCheck = verifyBackupIntegrity(String(req.params.backupId || ''));
      res.status(resCheck.ok ? 200 : 404).json(resCheck);
    }
  );

  app.patch(
    '/api/studio/backups/:backupId/protect',
    requireAdminAuth,
    requireStudioPermission('manage_backups_recovery'),
    rateLimit(30),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const updated = toggleBackupProtection(
        String(req.params.backupId || ''),
        Boolean(body.protectedSnapshot),
        req.user?.email || 'admin'
      );
      if (!updated) {
        res.status(404).json({ ok: false, error: 'Backup not found.' });
        return;
      }
      res.json({ ok: true, backup: updated });
    }
  );

  app.put(
    '/api/studio/backups/policy',
    requireAdminAuth,
    requireStudioPermission('manage_backups_recovery'),
    rateLimit(20),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const policy = updateBackupRetentionPolicy(
        {
          maxRetainedReleases:
            typeof body.maxRetainedReleases === 'number' ? body.maxRetainedReleases : undefined,
          maxStorageMb: typeof body.maxStorageMb === 'number' ? body.maxStorageMb : undefined,
          scheduledCleanupEnabled:
            typeof body.scheduledCleanupEnabled === 'boolean'
              ? body.scheduledCleanupEnabled
              : undefined,
          externalBackupNote:
            typeof body.externalBackupNote === 'string' ? body.externalBackupNote : undefined,
        },
        req.user?.email || 'admin'
      );
      res.json({ ok: true, policy });
    }
  );

  app.post(
    '/api/studio/backups/cleanup',
    requireAdminAuth,
    requireStudioPermission('manage_backups_recovery'),
    rateLimit(10),
    (req: AuthenticatedRequest, res: Response) => {
      const result = runSafeBackupCleanup(req.user?.email || 'admin');
      res.json({ ok: true, ...result });
    }
  );

  app.post(
    '/api/studio/recovery/test-staging',
    requireAdminAuth,
    requireStudioPermission('manage_backups_recovery'),
    rateLimit(10),
    (req: AuthenticatedRequest, res: Response) => {
      const result = runControlledStagingFailureRecoveryTest(req.user?.email || 'admin');
      res.json(result);
    }
  );

  app.get(
    '/api/studio/audit',
    requireAdminAuth,
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const limit = Number(req.query.limit) || 100;
      res.json({ ok: true, entries: getAuditHistory(limit) });
    }
  );

  // =========================================================================
  // ADMIN-ONLY STUDIO GOVERNANCE, AI USAGE CONTROLS & SOURCE WORKSPACE ROUTES
  // =========================================================================
  app.get(
    '/api/studio/governance',
    requireAdminAuth,
    rateLimit(60),
    (_req: AuthenticatedRequest, res: Response) => {
      res.json({
        ok: true,
        settings: getStudioGovernanceSettings(),
        buildMetrics: getProductionBuildMetrics(),
      });
    }
  );

  app.put(
    '/api/studio/governance',
    requireAdminAuth,
    requireStudioPermission('manage_governance'),
    rateLimit(20),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const updated = updateStudioGovernanceSettings(body, req.user?.email || 'admin');
      res.json({ ok: true, settings: updated });
    }
  );

  app.get(
    '/api/studio/ai-usage',
    requireAdminAuth,
    rateLimit(60),
    (_req: AuthenticatedRequest, res: Response) => {
      res.json({ ok: true, ...getAiUsageDashboardSummary() });
    }
  );

  app.put(
    '/api/studio/ai-usage/limits',
    requireAdminAuth,
    requireStudioPermission('manage_governance'),
    rateLimit(20),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const limits = updateAiUsageLimits(body, req.user?.email || 'admin');
      res.json({ ok: true, limits });
    }
  );

  app.get(
    '/api/studio/rbac/me',
    requireAdminAuth,
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const role: StudioRole = req.adminRole || 'reviewer';
      res.json({
        ok: true,
        email: req.user?.email || '',
        role,
        capabilities: getCapabilitiesForRole(role),
      });
    }
  );

  app.get(
    '/api/studio/source-workspace',
    requireAdminAuth,
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      res.json({
        ok: true,
        workspace: getSourceWorkspaceState(req.user?.email || 'admin'),
        buildMetrics: getProductionBuildMetrics(),
      });
    }
  );

  app.get(
    '/api/studio/source-workspace/files',
    requireAdminAuth,
    rateLimit(60),
    (_req: AuthenticatedRequest, res: Response) => {
      res.json({ ok: true, files: listEditableSourceFiles() });
    }
  );

  // Phase 9.4 — Real AI Source Development Tools
  app.get(
    '/api/studio/source-workspace/tools/files',
    requireAdminAuth,
    requireStudioPermission('source_dev'),
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const subdir = typeof req.query.subdir === 'string' ? req.query.subdir : undefined;
      res.json(listProjectFilesSafe(subdir));
    }
  );

  app.post(
    '/api/studio/source-workspace/tools/search',
    requireAdminAuth,
    requireStudioPermission('source_dev'),
    rateLimit(40),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const result = searchSourceCodeSafe(typeof body.query === 'string' ? body.query : '', {
        caseSensitive: body.caseSensitive === true,
        maxMatches: typeof body.maxMatches === 'number' ? body.maxMatches : 50,
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.post(
    '/api/studio/source-workspace/tools/read',
    requireAdminAuth,
    requireStudioPermission('source_dev'),
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const result = readAuthorizedSourceFile(
        typeof body.filePath === 'string' ? body.filePath : '',
        typeof body.startLine === 'number' ? body.startLine : undefined,
        typeof body.endLine === 'number' ? body.endLine : undefined
      );
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.post(
    '/api/studio/source-workspace/tools/inspect-component',
    requireAdminAuth,
    requireStudioPermission('source_dev'),
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const result = inspectComponentFile(typeof body.filePath === 'string' ? body.filePath : '');
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.get(
    '/api/studio/source-workspace/tools/dependencies',
    requireAdminAuth,
    requireStudioPermission('source_dev'),
    rateLimit(60),
    (_req: AuthenticatedRequest, res: Response) => {
      res.json(inspectProjectDependencies());
    }
  );

  app.get(
    '/api/studio/source-workspace/tools/routes',
    requireAdminAuth,
    requireStudioPermission('source_dev'),
    rateLimit(60),
    (_req: AuthenticatedRequest, res: Response) => {
      res.json(inspectWebsiteRoutes());
    }
  );

  app.get(
    '/api/studio/source-workspace/tools/api-contracts',
    requireAdminAuth,
    requireStudioPermission('source_dev'),
    rateLimit(60),
    (_req: AuthenticatedRequest, res: Response) => {
      res.json(inspectApiContracts());
    }
  );

  // Phase 9.5 — Visual-to-Source Mapping
  app.post(
    '/api/studio/source-workspace/map-element',
    requireAdminAuth,
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const result = resolveVisualElementToSource({
        pagePath: typeof body.pagePath === 'string' ? body.pagePath : '/',
        elementId: typeof body.elementId === 'string' ? body.elementId : undefined,
        componentName: typeof body.componentName === 'string' ? body.componentName : undefined,
        textSnippet: typeof body.textSnippet === 'string' ? body.textSnippet : undefined,
      });
      res.json({ ok: true, mapping: result });
    }
  );

  app.post(
    '/api/studio/source-workspace/patch',
    requireAdminAuth,
    requireStudioPermission('source_dev'),
    rateLimit(30),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const filePath = typeof body.filePath === 'string' ? body.filePath : '';
      const proposedContent = typeof body.proposedContent === 'string' ? body.proposedContent : '';
      const summary = typeof body.summary === 'string' ? body.summary : '';
      const changeType =
        body.changeType === 'create' ||
        body.changeType === 'modify' ||
        body.changeType === 'rename' ||
        body.changeType === 'delete'
          ? body.changeType
          : undefined;
      const result = stageSourceWorkspacePatch({
        filePath,
        proposedContent,
        summary,
        changeType,
        renamedFrom: typeof body.renamedFrom === 'string' ? body.renamedFrom : undefined,
        expectedBaseFileChecksum:
          typeof body.expectedBaseFileChecksum === 'string' ? body.expectedBaseFileChecksum : undefined,
        adminEmail: req.user?.email || 'admin',
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.get(
    '/api/studio/source-workspace/diff',
    requireAdminAuth,
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      res.json({ ok: true, ...getSourceWorkspaceDiffs(req.user?.email || 'admin') });
    }
  );

  app.post(
    '/api/studio/source-workspace/validate',
    requireAdminAuth,
    requireStudioPermission('source_dev'),
    rateLimit(15),
    async (req: AuthenticatedRequest, res: Response) => {
      const result = await runSourceWorkspaceValidation(req.user?.email || 'admin');
      res.json(result);
    }
  );

  app.post(
    '/api/studio/source-workspace/patches/:patchId/decision',
    requireAdminAuth,
    requireStudioPermission('source_dev'),
    rateLimit(30),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const decision =
        body.decision === 'approved' || body.decision === 'rejected' || body.decision === 'pending'
          ? body.decision
          : 'pending';
      const result = approveRejectSourcePatch({
        patchId: String(req.params.patchId || ''),
        decision,
        approveSensitive: body.approveSensitive === true,
        adminEmail: req.user?.email || 'admin',
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.post(
    '/api/studio/source-workspace/history',
    requireAdminAuth,
    requireStudioPermission('source_dev'),
    rateLimit(30),
    (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const action = body.action === 'redo' ? 'redo' : 'undo';
      const result = undoRedoSourcePatch({ action, adminEmail: req.user?.email || 'admin' });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.post(
    '/api/studio/source-workspace/publish',
    requireAdminAuth,
    requireStudioPermission('build_deploy'),
    rateLimit(5),
    async (req: AuthenticatedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const result = await publishSourceWorkspaceWithCombinedBuild({
        adminEmail: req.user?.email || 'admin',
        explicitApproval: body.explicitApproval === true,
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  // Phase 10 — Real Build Configuration, Persistent Jobs, Hostinger Adapter & Live Verification
  app.get(
    '/api/studio/build/config',
    requireAdminAuth,
    rateLimit(60),
    (_req: AuthenticatedRequest, res: Response) => {
      res.json({ ok: true, config: getActualBuildConfiguration() });
    }
  );

  app.get(
    '/api/studio/build/jobs',
    requireAdminAuth,
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const limit = Number(req.query.limit) || 30;
      res.json({
        ok: true,
        jobs: listBuildJobs(limit),
        buildMetrics: getProductionBuildMetrics(),
      });
    }
  );

  app.get(
    '/api/studio/build/jobs/:jobId',
    requireAdminAuth,
    rateLimit(60),
    (req: AuthenticatedRequest, res: Response) => {
      const job = getBuildJobById(String(req.params.jobId || ''));
      if (!job) {
        res.status(404).json({ ok: false, error: 'Build job not found.' });
        return;
      }
      res.json({ ok: true, job });
    }
  );

  app.post(
    '/api/studio/build/jobs/:jobId/cancel',
    requireAdminAuth,
    requireStudioPermission('build_deploy'),
    rateLimit(20),
    (req: AuthenticatedRequest, res: Response) => {
      const result = cancelBuildJob(String(req.params.jobId || ''), req.user?.email || 'admin');
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );

  app.get(
    '/api/studio/build/jobs/:jobId/export',
    requireAdminAuth,
    rateLimit(30),
    (req: AuthenticatedRequest, res: Response) => {
      const exp = exportBuildJobLogs(String(req.params.jobId || ''));
      if (!exp.ok) {
        res.status(exp.status).json(exp);
        return;
      }
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${exp.fileName}"`);
      res.send(exp.content);
    }
  );

  app.get(
    '/api/studio/deployment/hostinger/status',
    requireAdminAuth,
    rateLimit(60),
    (_req: AuthenticatedRequest, res: Response) => {
      res.json({ ok: true, hostinger: getHostingerAdapterStatus() });
    }
  );

  app.post(
    '/api/studio/deployment/hostinger/test',
    requireAdminAuth,
    requireStudioPermission('build_deploy'),
    rateLimit(10),
    async (_req: AuthenticatedRequest, res: Response) => {
      const result = await testHostingerAdapterConnection();
      res.status(result.ok ? 200 : 422).json(result);
    }
  );

  app.get(
    '/api/studio/deployment/worker/status',
    requireAdminAuth,
    rateLimit(60),
    (_req: AuthenticatedRequest, res: Response) => {
      res.json({ ok: true, worker: getExternalBuildWorkerStatus() });
    }
  );

  app.post(
    '/api/studio/releases/verify-live',
    requireAdminAuth,
    rateLimit(15),
    async (_req: AuthenticatedRequest, res: Response) => {
      const baseUrl = `http://127.0.0.1:${PORT}`;
      const report = await verifyLiveRelease(baseUrl);
      res.json(report);
    }
  );

  // Unknown API route returns JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const isWrapConceptLpPath = (reqPath: string) =>
    reqPath.replace(/\/+$/, '') === '/lp/wrap-design-concept';

  const escapeAttr = (val: string) =>
    val
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const upsertHeadTag = (html: string, regex: RegExp, replacement: string): string => {
    if (regex.test(html)) {
      return html.replace(regex, replacement);
    }
    return html.replace(/<\/head>/i, `    ${replacement}\n  </head>`);
  };

  const applyRouteSeoToHtml = (
    rawHtml: string,
    reqPath: string,
    assetBaseUrl: string
  ): { html: string; xRobotsTag: string } => {
    const normPath = normalizeSeoRoutePath(reqPath);
    if (isWrapConceptLpPath(normPath)) {
      let lpHtml = rawHtml.replace(
        /<title>[\s\S]*?<\/title>/i,
        '<title>Free Wrap Concept Design — 48hr Turnaround | ReachWick</title>'
      );
      lpHtml = upsertHeadTag(
        lpHtml,
        /<meta\s+name=["']robots["'][^>]*>/i,
        '<meta name="robots" content="noindex, follow" />'
      );
      lpHtml = upsertHeadTag(
        lpHtml,
        /<meta\s+name=["']googlebot["'][^>]*>/i,
        '<meta name="googlebot" content="noindex, follow" />'
      );
      return { html: lpHtml, xRobotsTag: 'noindex, follow' };
    }

    const profile = getIndexableSeoProfile(normPath);
    if (!profile) {
      let blockedHtml = rawHtml
        .replace(/<link\s+rel=["']canonical["'][^>]*>\s*/gi, '')
        .replace(/<link\s+rel=["']alternate["'][^>]*hreflang=[^>]*>\s*/gi, '')
        .replace(/<script\s+id=["']rw-page-schema["'][\s\S]*?<\/script>\s*/gi, '');
      blockedHtml = upsertHeadTag(
        blockedHtml,
        /<meta\s+name=["']robots["'][^>]*>/i,
        `<meta name="robots" content="${NOINDEX_ROBOTS_CONTENT}" />`
      );
      blockedHtml = upsertHeadTag(
        blockedHtml,
        /<meta\s+name=["']googlebot["'][^>]*>/i,
        `<meta name="googlebot" content="${NOINDEX_ROBOTS_CONTENT}" />`
      );
      return { html: blockedHtml, xRobotsTag: NOINDEX_ROBOTS_CONTENT };
    }

    const ogImageUrl = `${assetBaseUrl}${profile.ogImagePath}`;
    const logoUrl = `${assetBaseUrl}${APP_ICON_PATH}`;
    const canonicalOgUrl = `${SITE_BASE_URL}${profile.path === '/' ? '/' : profile.path}`;
    const jsonLd = buildJsonLdForRoute(normPath, assetBaseUrl);

    let out = rawHtml.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttr(profile.title)}</title>`);
    out = upsertHeadTag(
      out,
      /<meta\s+name=["']description["'][^>]*>/i,
      `<meta name="description" content="${escapeAttr(profile.description)}" />`
    );
    out = upsertHeadTag(
      out,
      /<meta\s+name=["']keywords["'][^>]*>/i,
      `<meta name="keywords" content="${escapeAttr(profile.keywords)}" />`
    );
    out = upsertHeadTag(
      out,
      /<meta\s+name=["']robots["'][^>]*>/i,
      `<meta name="robots" content="${INDEX_ROBOTS_CONTENT}" />`
    );
    out = upsertHeadTag(
      out,
      /<meta\s+name=["']googlebot["'][^>]*>/i,
      `<meta name="googlebot" content="${INDEX_ROBOTS_CONTENT}" />`
    );
    out = upsertHeadTag(
      out,
      /<link\s+rel=["']canonical["'][^>]*>/i,
      `<link rel="canonical" href="${escapeAttr(profile.canonicalUrl)}" />`
    );
    out = upsertHeadTag(
      out,
      /<link\s+rel=["']alternate["'][^>]*hreflang=["']en-gb["'][^>]*>/i,
      `<link rel="alternate" hreflang="en-gb" href="${escapeAttr(profile.canonicalUrl)}" />`
    );
    out = upsertHeadTag(
      out,
      /<link\s+rel=["']alternate["'][^>]*hreflang=["']x-default["'][^>]*>/i,
      `<link rel="alternate" hreflang="x-default" href="${escapeAttr(profile.canonicalUrl)}" />`
    );
    out = upsertHeadTag(
      out,
      /<meta\s+property=["']og:url["'][^>]*>/i,
      `<meta property="og:url" content="${escapeAttr(canonicalOgUrl)}" />`
    );
    out = upsertHeadTag(
      out,
      /<meta\s+property=["']og:title["'][^>]*>/i,
      `<meta property="og:title" content="${escapeAttr(profile.ogTitle)}" />`
    );
    out = upsertHeadTag(
      out,
      /<meta\s+property=["']og:description["'][^>]*>/i,
      `<meta property="og:description" content="${escapeAttr(profile.ogDescription)}" />`
    );
    out = upsertHeadTag(
      out,
      /<meta\s+property=["']og:image["'][^>]*>/i,
      `<meta property="og:image" content="${escapeAttr(ogImageUrl)}" />`
    );
    out = upsertHeadTag(
      out,
      /<meta\s+property=["']og:image:secure_url["'][^>]*>/i,
      `<meta property="og:image:secure_url" content="${escapeAttr(ogImageUrl)}" />`
    );
    out = upsertHeadTag(
      out,
      /<meta\s+property=["']og:image:alt["'][^>]*>/i,
      `<meta property="og:image:alt" content="${escapeAttr(profile.ogImageAlt)}" />`
    );
    out = upsertHeadTag(
      out,
      /<meta\s+property=["']og:logo["'][^>]*>/i,
      `<meta property="og:logo" content="${escapeAttr(logoUrl)}" />`
    );
    out = upsertHeadTag(
      out,
      /<meta\s+name=["']twitter:title["'][^>]*>/i,
      `<meta name="twitter:title" content="${escapeAttr(profile.twitterTitle)}" />`
    );
    out = upsertHeadTag(
      out,
      /<meta\s+name=["']twitter:description["'][^>]*>/i,
      `<meta name="twitter:description" content="${escapeAttr(profile.twitterDescription)}" />`
    );
    out = upsertHeadTag(
      out,
      /<meta\s+name=["']twitter:image["'][^>]*>/i,
      `<meta name="twitter:image" content="${escapeAttr(ogImageUrl)}" />`
    );
    out = upsertHeadTag(
      out,
      /<meta\s+name=["']twitter:image:alt["'][^>]*>/i,
      `<meta name="twitter:image:alt" content="${escapeAttr(profile.ogImageAlt)}" />`
    );
    if (jsonLd) {
      out = out.replace(/<script\s+id=["']rw-page-schema["'][\s\S]*?<\/script>\s*/gi, '');
      out = out.replace(
        /<\/head>/i,
        `    <script id="rw-page-schema" type="application/ld+json">${jsonLd}</script>\n  </head>`
      );
    }
    return { html: out, xRobotsTag: INDEX_ROBOTS_CONTENT };
  };

  const isHtmlSpaNavigationRequest = (req: Request): boolean => {
    if (req.method !== 'GET') return false;
    const reqPath = req.path || '/';
    if (
      reqPath.startsWith('/api/') ||
      reqPath.startsWith('/assets/') ||
      reqPath.startsWith('/src/') ||
      reqPath.startsWith('/uploads/') ||
      reqPath.startsWith('/@') ||
      reqPath.startsWith('/node_modules/')
    ) {
      return false;
    }
    const baseName = path.posix.basename(reqPath);
    if (baseName.includes('.')) return false;
    const accept = String(req.headers.accept || '');
    return !accept || accept.includes('text/html') || accept.includes('*/*');
  };

  // Serve sitemap.xml & robots.txt with explicit cache & XML headers
  app.get('/sitemap.xml', (_req: Request, res: Response, next: NextFunction) => {
    const file = path.resolve(ROOT_DIR, 'public', 'sitemap.xml');
    if (!fs.existsSync(file)) {
      next();
      return;
    }
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.sendFile(file);
  });

  app.get('/robots.txt', (_req: Request, res: Response, next: NextFunction) => {
    const file = path.resolve(ROOT_DIR, 'public', 'robots.txt');
    if (!fs.existsSync(file)) {
      next();
      return;
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.sendFile(file);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.get('*', async (req: Request, res: Response, next: NextFunction) => {
      if (!isHtmlSpaNavigationRequest(req)) {
        next();
        return;
      }
      try {
        const rawHtml = fs.readFileSync(path.resolve(ROOT_DIR, 'index.html'), 'utf-8');
        const assetBaseUrl = getPublicAppUrl();
        const { html, xRobotsTag } = applyRouteSeoToHtml(rawHtml, req.path, assetBaseUrl);
        const transformed = await vite.transformIndexHtml(req.originalUrl, html);
        res.setHeader('X-Robots-Tag', xRobotsTag);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(transformed);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    const distIndexPath = path.join(distDir, 'index.html');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req: Request, res: Response) => {
      if (fs.existsSync(distIndexPath)) {
        const rawHtml = fs.readFileSync(distIndexPath, 'utf-8');
        const assetBaseUrl = getPublicAppUrl();
        const { html, xRobotsTag } = applyRouteSeoToHtml(rawHtml, req.path, assetBaseUrl);
        res.setHeader('X-Robots-Tag', xRobotsTag);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).send(html);
        return;
      }
      res.status(404).send('Not found');
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`ReachWick server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ReachWick server:', err);
  process.exit(1);
});
