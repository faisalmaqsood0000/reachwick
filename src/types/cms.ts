import type { Timestamp } from 'firebase/firestore';

export type ContentStatus = 'draft' | 'published';
export type EnquiryStatus = 'new' | 'contacted' | 'qualified' | 'archived';
export type AdminRole = 'admin' | 'editor';
export type MediaAssetMode = 'generated' | 'edited' | 'uploaded' | 'curated';

export interface ProjectRecord {
  id: string;
  title: string;
  slug: string;
  category: string;
  client: string;
  industry: string;
  year: string;
  summary: string;
  overview: string;
  challenge: string;
  approach: string;
  solution: string;
  results: string[];
  deliverables: string[];
  services: string[];
  coverImage: string;
  beforeImage: string;
  afterImage: string;
  enableBeforeAfter?: boolean;
  estimatedCost?: string;
  galleryImages: string[];
  status: ContentStatus;
  featured: boolean;
  authorUid: string;
  authorEmail: string;
  createdAt?: Timestamp | string | null;
  updatedAt?: Timestamp | string | null;
}

export interface ProjectInput {
  title: string;
  slug: string;
  category: string;
  client: string;
  industry: string;
  year: string;
  summary: string;
  overview: string;
  challenge: string;
  approach: string;
  solution: string;
  results: string[];
  deliverables: string[];
  services: string[];
  coverImage: string;
  beforeImage: string;
  afterImage: string;
  enableBeforeAfter: boolean;
  estimatedCost: string;
  galleryImages: string[];
  status: ContentStatus;
  featured: boolean;
}

export interface BlogPostRecord {
  id: string;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content: string;
  coverImage: string;
  authorName: string;
  authorRole: string;
  readTime: string;
  tags: string[];
  status: ContentStatus;
  featured: boolean;
  authorUid: string;
  authorEmail: string;
  createdAt?: Timestamp | string | null;
  updatedAt?: Timestamp | string | null;
}

export interface BlogPostInput {
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content: string;
  coverImage: string;
  authorName: string;
  authorRole: string;
  readTime: string;
  tags: string[];
  status: ContentStatus;
  featured: boolean;
}

export interface EnquiryRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  serviceInterest: string;
  budget: string;
  message: string;
  linkedProjectId?: string;
  linkedProjectTitle?: string;
  linkedProjectEstimate?: string;
  status: EnquiryStatus;
  adminNotes: string;
  createdAt?: Timestamp | string | null;
  updatedAt?: Timestamp | string | null;
}

export interface EnquiryInput {
  name: string;
  email: string;
  phone: string;
  company: string;
  serviceInterest: string;
  budget: string;
  message: string;
  linkedProjectId?: string;
  linkedProjectTitle?: string;
  linkedProjectEstimate?: string;
}

export interface AllowedAdminRecord {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  addedByUid: string;
  addedByEmail: string;
  createdAt?: Timestamp | string | null;
}

export interface MediaAssetRecord {
  id: string;
  title: string;
  url: string;
  prompt: string;
  mode: MediaAssetMode;
  aspectRatio: string;
  createdByUid: string;
  createdByEmail: string;
  createdAt?: Timestamp | string | null;
}

export type BookingStatus = 'confirmed' | 'completed' | 'cancelled';
export type MeetingProvider = 'google_meet' | 'zoom' | 'phone';
export type BookingSource = 'booking_page' | 'voice_assistant';
export type ChatSessionMode = 'voice' | 'chat' | 'hybrid';
export type ChatSessionStatus = 'active' | 'confirmed_lead' | 'reviewed' | 'archived';

export interface VoiceFaqItem {
  question: string;
  answer: string;
}

export interface VoiceAssistantConfig {
  enabled: boolean;
  autoLaunchOnLand: boolean;
  assistantName: string;
  voiceName: string;
  greeting: string;
  systemPrompt: string;
  knowledgeBase: string;
  faqPairs: string[];
  updatedByUid?: string;
  updatedByEmail?: string;
  updatedAt?: Timestamp | string | null;
}

export interface BookingRecord {
  id: string;
  bookingRef: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  service: string;
  date: string;
  time: string;
  timezone: string;
  notes: string;
  meetingProvider: MeetingProvider;
  meetingLink: string;
  confirmationEmailSent: boolean;
  reminderDaySent: boolean;
  reminder30MinSent: boolean;
  source: BookingSource;
  status: BookingStatus;
  adminNotes: string;
  createdAt?: Timestamp | string | null;
  updatedAt?: Timestamp | string | null;
}

export interface BookingInput {
  bookingRef: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  service: string;
  date: string;
  time: string;
  timezone: string;
  notes: string;
  meetingProvider: MeetingProvider;
  meetingLink: string;
  confirmationEmailSent: boolean;
  source: BookingSource;
}

export interface BookedSlotRecord {
  id: string;
  date: string;
  time: string;
  timezone: string;
  service: string;
  status: 'booked' | 'released';
  createdAt?: Timestamp | string | null;
}

export interface ChatSessionRecord {
  id: string;
  sessionToken: string;
  visitorName: string;
  visitorPhone: string;
  visitorEmail: string;
  interestedService: string;
  mode: ChatSessionMode;
  confirmedByVisitor: boolean;
  messages: string[];
  pagesVisited: string[];
  status: ChatSessionStatus;
  adminNotes: string;
  createdAt?: Timestamp | string | null;
  updatedAt?: Timestamp | string | null;
}

export interface SiteSettingsPublic {
  socialFacebook: string;
  socialInstagram: string;
  socialLinkedin: string;
  socialYoutube: string;
  socialTiktok: string;
  socialX: string;
  socialWhatsapp: string;
  meetingProvider: MeetingProvider;
  meetingHostName: string;
  slotDurationMinutes: number;
  workStartHour: number;
  workEndHour: number;
  timezone: string;
  enableAutoNavigate: boolean;
  enableAssistantBooking: boolean;
  enableAssistantLeadCapture: boolean;
  updatedByUid?: string;
  updatedByEmail?: string;
  updatedAt?: Timestamp | string | null;
}

export type AiProvider = 'gemini' | 'openai';
export type AiThinkingDepth = 'LOW' | 'MEDIUM' | 'HIGH';

export interface SiteSettingsPrivate {
  googleMeetUrl: string;
  zoomMeetingUrl: string;
  meetingInstructions: string;
  senderName: string;
  senderEmail: string;
  sendConfirmationEmail: boolean;
  sendDayStartedReminder: boolean;
  sendBefore30MinReminder: boolean;
  aiProvider: AiProvider;
  aiChatModel: string;
  aiVoiceModel: string;
  openaiModel: string;
  aiThinkingLevel: AiThinkingDepth;
  aiTone: string;
  aiLanguages: string;
  enableAiEmailWriter: boolean;
  enableAiContentWriter: boolean;
  enableAiImageStudio: boolean;
  updatedByUid?: string;
  updatedByEmail?: string;
  updatedAt?: Timestamp | string | null;
}

export type AiIntegrationProvider =
  | 'gemini'
  | 'openai'
  | 'anthropic'
  | 'deepseek'
  | 'openrouter'
  | 'groq'
  | 'mistral'
  | 'ollama'
  | 'custom';

export type AiAuthMethod = 'api_key' | 'oauth_account' | 'server_endpoint';

export type AiBillingMethod =
  | 'api_key'
  | 'chatgpt_subscription'
  | 'google_cloud_oauth'
  | 'claude_linked_org'
  | 'openrouter_oauth_key'
  | 'self_hosted'
  | 'identity_only';

export type AiTokenStatus =
  | 'valid'
  | 'expiring_soon'
  | 'expired'
  | 'non_expiring'
  | 'not_applicable';

export type AiOAuthFlowMode =
  | 'identity'
  | 'plan_usage'
  | 'generative_language'
  | 'vertex_ai'
  | 'linked_billing'
  | 'pkce_key'
  | '';

export type AiIntegrationStatus = 'untested' | 'connected' | 'error' | 'disconnected';

export type AiIntegrationErrorCategory =
  | ''
  | 'invalid_api_key'
  | 'insufficient_permissions'
  | 'quota_exceeded'
  | 'model_unavailable'
  | 'invalid_endpoint'
  | 'network_error'
  | 'provider_error'
  | 'token_expired'
  | 'subscription_ineligible'
  | 'billing_approval_required';

export interface ProviderCatalogItem {
  id: AiIntegrationProvider;
  label: string;
  description: string;
  defaultBaseUrl: string;
  requiresCustomBaseUrl: boolean;
  supportsCustomBaseUrl: boolean;
  supportsModelDiscovery: boolean;
  supportsAccountAuth: boolean;
  supportsApiKeyAuth: boolean;
  supportsServerEndpointAuth?: boolean;
  accountAuthLabel?: string;
  accountAuthDocsUrl?: string;
  accountAuthSummary?: string;
  suggestedDefaultModel: string;
  envKeyName?: string;
}

export interface OAuthProviderReadiness {
  provider: 'openai' | 'gemini' | 'anthropic' | 'openrouter';
  supported: boolean;
  configured: boolean;
  requiresAppRegistration: boolean;
  planUsageEligible?: boolean;
  callbackUrl: string;
  docsUrl: string;
  missingEnvVars: string[];
  setupRequirements: string[];
  notes: string;
}

export interface ConnectedAccountInfo {
  label: string;
  email: string;
  accountId: string;
  organizationName: string;
  planTier: string;
}

export interface SubscriptionAllowanceInfo {
  status: 'available' | 'limited' | 'exhausted' | 'unavailable';
  summary: string;
  remainingCredits: number | null;
  limitCredits: number | null;
  usedCredits: number | null;
  resetsAt: string;
}

export type IntelligenceLevel = 'basic' | 'medium' | 'advanced' | 'max';

export interface ModelCapabilityInfo {
  id: string;
  reasoning: boolean;
  coding: boolean;
  vision: boolean;
  streaming: boolean;
  toolCalling?: boolean;
  structuredOutput?: boolean;
  freeTier?: boolean;
}

export interface StudioChatAttachment {
  id: string;
  kind: 'image' | 'screenshot' | 'document';
  name: string;
  mimeType: string;
  sizeBytes: number;
  /** Base64 data URL (images/screenshots) or UTF-8 text content (documents) */
  data: string;
}

export interface StudioPreferences {
  integrationId: string;
  model: string;
  intelligenceLevel: IntelligenceLevel;
  updatedAt: string;
}

export interface AiIntegrationRecord {
  id: string;
  provider: AiIntegrationProvider;
  name: string;
  authMethod: AiAuthMethod;
  oauthMode: AiOAuthFlowMode;
  isDefault: boolean;
  enabled: boolean;
  baseUrl: string;
  timeoutMs?: number;
  gcpProjectId?: string;
  gcpLocation?: string;
  anthropicUserProfileId?: string;
  defaultModel: string;
  availableModels: string[];
  modelCapabilities?: ModelCapabilityInfo[];
  connectionStatus: AiIntegrationStatus;
  lastTestedAt: string;
  lastLatencyMs: number | null;
  lastError: string;
  lastErrorCategory: AiIntegrationErrorCategory;
  hasApiKey: boolean;
  hasOAuthTokens: boolean;
  hasRefreshToken: boolean;
  keySource: 'stored' | 'env' | 'oauth' | 'endpoint' | 'none';
  keyHint: string;
  connectedAccount: ConnectedAccountInfo | null;
  billingMethod: AiBillingMethod;
  billingMethodLabel: string;
  subscriptionAllowance: SubscriptionAllowanceInfo | null;
  grantedPermissions: string[];
  tokenStatus: AiTokenStatus;
  tokenExpiresAt: string;
  createdAt: string;
  updatedAt: string;
}




