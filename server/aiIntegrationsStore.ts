import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  bestEffortRevokeOAuthToken,
  fetchOpenRouterKeyAllowance,
  isOAuthSupportedProvider,
  refreshOAuthAccessToken,
  type OAuthExchangeResult,
  type OAuthFlowMode,
  type PendingOAuthSession,
} from './aiOAuthManager.ts';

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

export type ConnectionStatus = 'untested' | 'connected' | 'error' | 'disconnected';

export type ErrorCategory =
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

export interface ProviderDefinition {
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

export const PROVIDER_CATALOG: Record<AiIntegrationProvider, ProviderDefinition> = {
  openai: {
    id: 'openai',
    label: 'OpenAI / ChatGPT',
    description: 'OpenAI GPT, o-series reasoning models, and official Sign in with ChatGPT',
    defaultBaseUrl: 'https://api.openai.com/v1',
    requiresCustomBaseUrl: false,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: true,
    supportsApiKeyAuth: true,
    accountAuthLabel: 'Sign in with ChatGPT (OAuth)',
    accountAuthDocsUrl: 'https://developers.openai.com/siwc',
    accountAuthSummary:
      'Official OpenID Connect + OAuth 2.0 PKCE flow. Separates identity sign-in from eligible ChatGPT subscription plan usage.',
    suggestedDefaultModel: 'gpt-4o-mini',
    envKeyName: 'OPENAI_API_KEY',
  },
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    description: 'Gemini Developer API and Google Cloud OAuth (Gemini / Vertex AI)',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    requiresCustomBaseUrl: false,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: true,
    supportsApiKeyAuth: true,
    accountAuthLabel: 'Google Cloud OAuth (Gemini / Vertex AI)',
    accountAuthDocsUrl: 'https://console.cloud.google.com/apis/credentials',
    accountAuthSummary:
      'Official Google Cloud OAuth 2.0 with PKCE for Gemini API or Vertex AI. Never uses consumer Gemini web sessions or CLI credentials.',
    suggestedDefaultModel: 'gemini-2.5-flash',
    envKeyName: 'GEMINI_API_KEY',
  },
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic Claude',
    description: 'Anthropic Messages API and Claude Platform OAuth linked billing',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    requiresCustomBaseUrl: false,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: true,
    supportsApiKeyAuth: true,
    accountAuthLabel: 'Claude Platform OAuth (Linked Billing)',
    accountAuthDocsUrl: 'https://platform.claude.com/docs/en/manage-claude/oauth-apps/overview',
    accountAuthSummary:
      'Official Claude Platform OAuth (auth.claude.com) with billing:attribution linked organisation billing.',
    suggestedDefaultModel: 'claude-3-5-haiku-latest',
    envKeyName: 'ANTHROPIC_API_KEY',
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter',
    description: 'Unified multi-model gateway with official PKCE OAuth key provisioning',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    requiresCustomBaseUrl: false,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: true,
    supportsApiKeyAuth: true,
    accountAuthLabel: 'OpenRouter OAuth (PKCE)',
    accountAuthDocsUrl: 'https://openrouter.ai/docs/guides/overview/auth/oauth',
    accountAuthSummary:
      'Official OpenRouter PKCE flow that provisions a user-controlled API key with live credit allowance visibility.',
    suggestedDefaultModel: 'openai/gpt-4o-mini',
    envKeyName: 'OPENROUTER_API_KEY',
  },
  deepseek: {
    id: 'deepseek',
    label: 'DeepSeek',
    description: 'DeepSeek Chat and Reasoner API (API key authentication)',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    requiresCustomBaseUrl: false,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: false,
    supportsApiKeyAuth: true,
    accountAuthSummary: 'Official third-party OAuth for AI inference is not currently offered by DeepSeek.',
    suggestedDefaultModel: 'deepseek-chat',
    envKeyName: 'DEEPSEEK_API_KEY',
  },
  groq: {
    id: 'groq',
    label: 'Groq',
    description: 'Groq low-latency inference API (API key authentication)',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    requiresCustomBaseUrl: false,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: false,
    supportsApiKeyAuth: true,
    accountAuthSummary: 'Official third-party OAuth for AI inference is not currently offered by Groq.',
    suggestedDefaultModel: 'llama-3.3-70b-versatile',
    envKeyName: 'GROQ_API_KEY',
  },
  mistral: {
    id: 'mistral',
    label: 'Mistral AI',
    description: 'Mistral, Codestral, Magistral, and Pixtral API (API key authentication)',
    defaultBaseUrl: 'https://api.mistral.ai/v1',
    requiresCustomBaseUrl: false,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: false,
    supportsApiKeyAuth: true,
    accountAuthSummary: 'Official third-party OAuth for AI inference is not currently offered by Mistral.',
    suggestedDefaultModel: 'mistral-small-latest',
    envKeyName: 'MISTRAL_API_KEY',
  },
  ollama: {
    id: 'ollama',
    label: 'Ollama',
    description: 'Authorised remote Ollama HTTPS server endpoint (optional Bearer token)',
    defaultBaseUrl: '',
    requiresCustomBaseUrl: true,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: false,
    supportsApiKeyAuth: false,
    supportsServerEndpointAuth: true,
    accountAuthSummary: 'Connect via an authorised HTTPS Ollama server endpoint (e.g. authenticated reverse proxy or tunnel).',
    suggestedDefaultModel: 'llama3.2',
  },
  custom: {
    id: 'custom',
    label: 'Custom OpenAI-Compatible API',
    description: 'Any HTTPS OpenAI-compatible provider endpoint',
    defaultBaseUrl: '',
    requiresCustomBaseUrl: true,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: false,
    supportsApiKeyAuth: true,
    accountAuthSummary: 'Uses standard API key authentication against your custom HTTPS endpoint.',
    suggestedDefaultModel: '',
  },
};

export interface EncryptedSecretBlob {
  iv: string;
  authTag: string;
  ciphertext: string;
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

interface StoredIntegrationRecord {
  id: string;
  provider: AiIntegrationProvider;
  name: string;
  authMethod?: AiAuthMethod;
  oauthMode?: OAuthFlowMode | '';
  isDefault?: boolean;
  enabled: boolean;
  baseUrl: string;
  timeoutMs?: number;
  gcpProjectId?: string;
  gcpLocation?: string;
  anthropicUserProfileId?: string;
  defaultModel: string;
  availableModels: string[];
  connectionStatus: ConnectionStatus;
  lastTestedAt: string;
  lastLatencyMs: number | null;
  lastError: string;
  lastErrorCategory: ErrorCategory | '';
  encryptedApiKey: EncryptedSecretBlob | null;
  encryptedAccessToken?: EncryptedSecretBlob | null;
  encryptedRefreshToken?: EncryptedSecretBlob | null;
  keyHint: string;
  connectedAccount?: ConnectedAccountInfo | null;
  billingMethod?: AiBillingMethod;
  subscriptionAllowance?: SubscriptionAllowanceInfo | null;
  grantedPermissions?: string[];
  tokenExpiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type IntelligenceLevel = 'basic' | 'medium' | 'advanced' | 'max';

export interface ModelCapabilityInfo {
  id: string;
  reasoning: boolean;
  coding: boolean;
  vision: boolean;
  streaming: boolean;
  toolCalling: boolean;
  structuredOutput: boolean;
  freeTier: boolean;
}

export interface StudioChatAttachmentInput {
  id: string;
  kind: 'image' | 'screenshot' | 'document';
  name: string;
  mimeType: string;
  sizeBytes: number;
  data: string;
}

export interface IntelligenceLevelSpec {
  id: IntelligenceLevel;
  label: string;
  summary: string;
  historyLimit: number;
  maxOutputTokens: number;
  maxContextChars: number;
  maxToolSteps: number;
  validationDepth: 'standard' | 'thorough' | 'strict' | 'comprehensive';
  temperature: number;
  systemDirective: string;
}

export const INTELLIGENCE_LEVEL_SPECS: Record<IntelligenceLevel, IntelligenceLevelSpec> = {
  basic: {
    id: 'basic',
    label: 'Basic',
    summary: 'Fast responses, simple content and styling changes.',
    historyLimit: 4,
    maxOutputTokens: 700,
    maxContextChars: 8000,
    maxToolSteps: 1,
    validationDepth: 'standard',
    temperature: 0.35,
    systemDirective:
      'Intelligence Level: BASIC. Keep responses concise, direct, and fast—focus on clear copy edits, quick styling tweaks, and immediate visual improvements.',
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    summary: 'Balanced reasoning, section redesign and responsive improvements.',
    historyLimit: 8,
    maxOutputTokens: 1500,
    maxContextChars: 16000,
    maxToolSteps: 2,
    validationDepth: 'thorough',
    temperature: 0.4,
    systemDirective:
      'Intelligence Level: MEDIUM. Provide balanced UX reasoning, structured section redesign recommendations, hierarchy refinements, and responsive layout improvements across desktop, tablet, and mobile.',
  },
  advanced: {
    id: 'advanced',
    label: 'Advanced',
    summary: 'Complex components, coding and functionality development.',
    historyLimit: 14,
    maxOutputTokens: 3200,
    maxContextChars: 32000,
    maxToolSteps: 4,
    validationDepth: 'strict',
    temperature: 0.3,
    systemDirective:
      'Intelligence Level: ADVANCED. Deliver detailed component architecture, production-ready implementation patterns, accessibility edge cases, state management strategies, and technical UI engineering recommendations.',
  },
  max: {
    id: 'max',
    label: 'Max',
    summary: 'Deep project analysis, complex development and comprehensive problem-solving.',
    historyLimit: 24,
    maxOutputTokens: 6000,
    maxContextChars: 64000,
    maxToolSteps: 6,
    validationDepth: 'comprehensive',
    temperature: 0.25,
    systemDirective:
      'Intelligence Level: MAX. Perform deep, thorough analysis covering architecture trade-offs, performance, conversion strategy, accessibility, cross-page consistency, and step-by-step engineering plans.',
  },
};

export function isValidIntelligenceLevel(val: unknown): val is IntelligenceLevel {
  return val === 'basic' || val === 'medium' || val === 'advanced' || val === 'max';
}

export interface StudioPreferences {
  integrationId: string;
  model: string;
  intelligenceLevel: IntelligenceLevel;
  updatedAt: string;
}

export interface SanitizedIntegrationRecord {
  id: string;
  provider: AiIntegrationProvider;
  name: string;
  authMethod: AiAuthMethod;
  oauthMode: OAuthFlowMode | '';
  isDefault: boolean;
  enabled: boolean;
  baseUrl: string;
  timeoutMs: number;
  gcpProjectId?: string;
  gcpLocation?: string;
  anthropicUserProfileId?: string;
  defaultModel: string;
  availableModels: string[];
  modelCapabilities: ModelCapabilityInfo[];
  connectionStatus: ConnectionStatus;
  lastTestedAt: string;
  lastLatencyMs: number | null;
  lastError: string;
  lastErrorCategory: ErrorCategory | '';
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

export interface BillingSwitchAlternative {
  id: string;
  name: string;
  provider: AiIntegrationProvider;
  billingMethodLabel: string;
  defaultModel: string;
}

interface VaultFileSchema {
  version: number;
  items: StoredIntegrationRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), '.reachwick-data');
const VAULT_FILE = path.resolve(DATA_DIR, 'ai-integrations.vault.json');
const VAULT_KEY_FILE = path.resolve(DATA_DIR, '.vault.key');
const STUDIO_PREFS_FILE = path.resolve(DATA_DIR, 'studio-preferences.json');

fs.mkdirSync(DATA_DIR, { recursive: true });

let cachedMasterKey: Buffer | null = null;

function getMasterKey(): Buffer {
  if (cachedMasterKey) return cachedMasterKey;

  const envMaster = process.env.AI_INTEGRATIONS_MASTER_KEY?.trim();
  if (envMaster && envMaster.length >= 16) {
    cachedMasterKey = crypto.scryptSync(envMaster, 'reachwick-ai-vault-salt-v1', 32);
    return cachedMasterKey;
  }

  try {
    if (fs.existsSync(VAULT_KEY_FILE)) {
      const hex = fs.readFileSync(VAULT_KEY_FILE, 'utf8').trim();
      if (/^[0-9a-f]{64}$/i.test(hex)) {
        cachedMasterKey = Buffer.from(hex, 'hex');
        return cachedMasterKey;
      }
    }
  } catch {
    // Fall through to fresh key creation
  }

  const generated = crypto.randomBytes(32);
  try {
    fs.writeFileSync(VAULT_KEY_FILE, generated.toString('hex'), {
      encoding: 'utf8',
      mode: 0o600,
    });
  } catch {
    // Keep in-memory fallback if filesystem is read-only
  }
  cachedMasterKey = generated;
  return cachedMasterKey;
}

function encryptSecret(plainText: string): EncryptedSecretBlob {
  const key = getMasterKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
    ciphertext: encrypted.toString('base64'),
  };
}

function decryptSecret(blob: EncryptedSecretBlob | null | undefined): string {
  if (!blob || !blob.iv || !blob.authTag || !blob.ciphertext) return '';
  try {
    const key = getMasterKey();
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      key,
      Buffer.from(blob.iv, 'base64')
    );
    decipher.setAuthTag(Buffer.from(blob.authTag, 'base64'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(blob.ciphertext, 'base64')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8').trim();
  } catch {
    return '';
  }
}

function buildKeyHint(plainKey: string): string {
  const trimmed = plainKey.trim();
  if (!trimmed) return '';
  if (trimmed.length <= 6) return '••••';
  return `••••${trimmed.slice(-4)}`;
}

function readEnvApiKeyForProvider(provider: AiIntegrationProvider): string {
  const envName = PROVIDER_CATALOG[provider]?.envKeyName;
  if (!envName) return '';
  const val = process.env[envName]?.trim() || '';
  if (!val || val === 'MY_GEMINI_API_KEY' || val === 'YOUR_API_KEY') return '';
  return val;
}

export function isValidProviderId(val: unknown): val is AiIntegrationProvider {
  return typeof val === 'string' && Object.prototype.hasOwnProperty.call(PROVIDER_CATALOG, val);
}

export function getBillingMethodLabel(billingMethod: AiBillingMethod): string {
  switch (billingMethod) {
    case 'chatgpt_subscription':
      return 'ChatGPT Subscription Plan (SIWC)';
    case 'google_cloud_oauth':
      return 'Google Cloud OAuth Billing';
    case 'claude_linked_org':
      return 'Claude Linked Organisation Billing';
    case 'openrouter_oauth_key':
      return 'OpenRouter Account Credits (PKCE)';
    case 'self_hosted':
      return 'Self-Hosted Endpoint (No Metered API)';
    case 'identity_only':
      return 'Identity Only (No Plan Inference)';
    case 'api_key':
    default:
      return 'Direct API Key Billing';
  }
}

function inferDefaultAuthMethod(rec: StoredIntegrationRecord): AiAuthMethod {
  if (rec.authMethod === 'oauth_account' || rec.authMethod === 'server_endpoint' || rec.authMethod === 'api_key') {
    return rec.authMethod;
  }
  return rec.provider === 'ollama' ? 'server_endpoint' : 'api_key';
}

function inferBillingMethod(rec: StoredIntegrationRecord): AiBillingMethod {
  if (rec.billingMethod) return rec.billingMethod;
  const authMethod = inferDefaultAuthMethod(rec);
  if (authMethod === 'server_endpoint' || rec.provider === 'ollama') return 'self_hosted';
  if (authMethod === 'oauth_account') {
    if (rec.provider === 'openai') {
      return rec.oauthMode === 'plan_usage' ? 'chatgpt_subscription' : 'identity_only';
    }
    if (rec.provider === 'gemini') return 'google_cloud_oauth';
    if (rec.provider === 'anthropic') return 'claude_linked_org';
    if (rec.provider === 'openrouter') return 'openrouter_oauth_key';
  }
  return 'api_key';
}

function computeTokenStatus(rec: StoredIntegrationRecord): AiTokenStatus {
  const authMethod = inferDefaultAuthMethod(rec);
  if (authMethod !== 'oauth_account') {
    return 'not_applicable';
  }
  if (rec.provider === 'openrouter') {
    const hasKey = Boolean(rec.encryptedApiKey && decryptSecret(rec.encryptedApiKey));
    return hasKey ? 'non_expiring' : 'expired';
  }
  const hasAccess = Boolean(rec.encryptedAccessToken && decryptSecret(rec.encryptedAccessToken));
  if (!hasAccess) return 'expired';
  if (!rec.tokenExpiresAt) return 'valid';
  const expMs = new Date(rec.tokenExpiresAt).getTime();
  if (Number.isNaN(expMs)) return 'valid';
  const remainingMs = expMs - Date.now();
  if (remainingMs <= 0) return 'expired';
  if (remainingMs <= 15 * 60 * 1000) return 'expiring_soon';
  return 'valid';
}

function isCloudMetadataHostname(hostname: string): boolean {
  const h = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  return (
    h === '169.254.169.254' ||
    h === 'metadata.google.internal' ||
    h === 'metadata' ||
    h === '100.100.100.200' ||
    h.startsWith('169.254.') ||
    h.startsWith('fe80')
  );
}

function isPrivateOrBlockedHostname(hostname: string): boolean {
  const h = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  if (
    h === 'localhost' ||
    h.endsWith('.localhost') ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    h === '0.0.0.0' ||
    h === '::' ||
    h === '::1' ||
    isCloudMetadataHostname(h)
  ) {
    return true;
  }

  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map(Number);
    if (octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
    const [a, b] = octets;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }

  if (
    h.startsWith('fc') ||
    h.startsWith('fd') ||
    h.startsWith('fe80') ||
    h.startsWith('::ffff:')
  ) {
    return true;
  }

  return false;
}

export function validateEndpointUrl(
  rawUrl: string,
  provider: AiIntegrationProvider
): { ok: true; url: string } | { ok: false; error: string } {
  const def = PROVIDER_CATALOG[provider];
  const trimmed = rawUrl.trim();

  if (!trimmed) {
    if (def.requiresCustomBaseUrl) {
      return {
        ok: false,
        error:
          provider === 'ollama'
            ? 'An authorised HTTPS Ollama server endpoint URL is required (e.g. https://ollama.your-domain.com).'
            : 'A valid HTTPS API endpoint URL is required for Custom OpenAI-compatible API.',
      };
    }
    return { ok: true, url: def.defaultBaseUrl };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Endpoint must be a valid HTTPS URL (e.g. https://api.example.com/v1).' };
  }

  const allowLocalOllama =
    provider === 'ollama' && (process.env.OLLAMA_ALLOW_LOCAL || '').trim().toLowerCase() === 'true';

  if (parsed.protocol !== 'https:' && !(allowLocalOllama && parsed.protocol === 'http:')) {
    return { ok: false, error: 'Only HTTPS API endpoints are permitted for security.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Endpoint URLs must not contain embedded credentials.' };
  }

  if (isCloudMetadataHostname(parsed.hostname)) {
    return {
      ok: false,
      error: 'Cloud metadata and link-local endpoints are strictly blocked.',
    };
  }

  if (!allowLocalOllama && isPrivateOrBlockedHostname(parsed.hostname)) {
    return {
      ok: false,
      error:
        provider === 'ollama'
          ? 'Use an authorised public HTTPS Ollama endpoint (e.g. Cloudflare Tunnel, Tailscale Funnel, or authenticated reverse proxy). Localhost and private IPs are blocked.'
          : 'Localhost, private network, and cloud metadata endpoints are blocked.',
    };
  }

  const normalizedPath = parsed.pathname.replace(/\/+$/, '');
  const cleanUrl = `${parsed.origin}${normalizedPath}`;
  return { ok: true, url: cleanUrl };
}

function loadVault(): VaultFileSchema {
  try {
    if (fs.existsSync(VAULT_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(VAULT_FILE, 'utf8')) as Partial<VaultFileSchema>;
      if (Array.isArray(parsed.items)) {
        return { version: 2, items: parsed.items };
      }
    }
  } catch (err) {
    console.error('Failed to read AI integrations vault:', err);
  }
  return { version: 2, items: [] };
}

function saveVault(vault: VaultFileSchema): void {
  fs.writeFileSync(VAULT_FILE, JSON.stringify(vault, null, 2), {
    encoding: 'utf8',
    mode: 0o600,
  });
}

export function describeModelCapabilities(
  provider: AiIntegrationProvider,
  rawModelId: string
): ModelCapabilityInfo {
  const id = rawModelId.trim();
  const lower = id.toLowerCase();

  if (provider === 'gemini') {
    const isMediaOnly =
      lower.includes('embedding') ||
      lower.includes('imagen') ||
      lower.includes('veo') ||
      lower.includes('tts') ||
      lower.includes('lyria');
    const isReasoning =
      !isMediaOnly &&
      (lower.includes('gemini-4') ||
        lower.includes('gemini-3') ||
        lower.includes('gemini-2.5') ||
        lower.includes('thinking') ||
        lower.includes('pro'));
    const isVision =
      !isMediaOnly &&
      (lower.includes('gemini-4') ||
        lower.includes('gemini-3') ||
        lower.includes('gemini-2.5') ||
        lower.includes('gemini-2.0') ||
        lower.includes('gemini-1.5') ||
        lower.includes('gemini-flash') ||
        lower.includes('gemini-pro') ||
        lower.includes('vision'));
    const isFreeTier =
      !isMediaOnly &&
      (lower.includes('flash') || lower.includes('gemma') || lower.includes('exp'));
    return {
      id,
      reasoning: isReasoning,
      coding: !isMediaOnly,
      vision: isVision,
      streaming: !isMediaOnly,
      toolCalling: !isMediaOnly,
      structuredOutput: !isMediaOnly,
      freeTier: isFreeTier,
    };
  }

  if (provider === 'openai') {
    const isReasoning =
      /^o[134]/.test(lower) || lower.startsWith('gpt-5') || lower.includes('reasoning');
    const isVision =
      lower.startsWith('gpt-4o') ||
      lower.startsWith('gpt-4.1') ||
      lower.startsWith('gpt-4-turbo') ||
      lower.startsWith('gpt-5') ||
      lower.startsWith('chatgpt-4o') ||
      (/^o[134](-|$)/.test(lower) && !lower.includes('o1-mini') && !lower.includes('o1-preview'));
    const isCoding =
      lower.startsWith('gpt-4') ||
      lower.startsWith('gpt-5') ||
      /^o[134]/.test(lower) ||
      lower.includes('codex');
    const supportsTools =
      !lower.includes('o1-mini') && !lower.includes('o1-preview') && !lower.includes('embedding');
    return {
      id,
      reasoning: isReasoning,
      coding: isCoding,
      vision: isVision,
      streaming: true,
      toolCalling: supportsTools,
      structuredOutput: supportsTools,
      freeTier: false,
    };
  }

  if (provider === 'anthropic') {
    const isReasoning =
      lower.includes('3-7') ||
      lower.includes('3.7') ||
      lower.includes('sonnet-4') ||
      lower.includes('opus-4') ||
      lower.includes('haiku-4') ||
      lower.includes('claude-4');
    const isVision =
      lower.includes('claude-3') ||
      lower.includes('claude-4') ||
      lower.includes('sonnet-4') ||
      lower.includes('opus-4') ||
      lower.includes('haiku-4');
    const isCoding =
      lower.includes('3-5') ||
      lower.includes('3.5') ||
      lower.includes('3-7') ||
      lower.includes('3.7') ||
      lower.includes('sonnet') ||
      lower.includes('opus') ||
      lower.includes('4');
    return {
      id,
      reasoning: isReasoning,
      coding: isCoding,
      vision: isVision,
      streaming: true,
      toolCalling: true,
      structuredOutput: true,
      freeTier: false,
    };
  }

  if (provider === 'deepseek') {
    const isReasoning = lower.includes('reasoner') || lower.includes('r1');
    return {
      id,
      reasoning: isReasoning,
      coding: true,
      vision: lower.includes('vl') || lower.includes('vision'),
      streaming: true,
      toolCalling: !isReasoning,
      structuredOutput: true,
      freeTier: false,
    };
  }

  if (provider === 'mistral') {
    const isReasoning = lower.includes('magistral') || lower.includes('reasoning');
    const isVision =
      lower.includes('pixtral') ||
      lower.includes('mistral-small-3') ||
      lower.includes('mistral-medium-3');
    const isCoding =
      lower.includes('codestral') ||
      lower.includes('devstral') ||
      lower.includes('mistral-large') ||
      lower.includes('mistral-medium') ||
      lower.includes('mistral-small');
    return {
      id,
      reasoning: isReasoning,
      coding: isCoding,
      vision: isVision,
      streaming: true,
      toolCalling: !lower.includes('embed'),
      structuredOutput: !lower.includes('embed'),
      freeTier: lower.includes('small') || lower.includes('nemo'),
    };
  }

  if (provider === 'groq') {
    const isReasoning =
      lower.includes('r1') ||
      lower.includes('qwq') ||
      lower.includes('qwen3') ||
      lower.includes('gpt-oss') ||
      lower.includes('reason');
    const isVision =
      lower.includes('vision') ||
      lower.includes('llama-4-scout') ||
      lower.includes('llama-4-maverick');
    const isCoding =
      lower.includes('llama-3.3') ||
      lower.includes('llama-3.1') ||
      lower.includes('llama-4') ||
      lower.includes('qwen') ||
      lower.includes('deepseek') ||
      lower.includes('mixtral') ||
      lower.includes('gpt-oss');
    return {
      id,
      reasoning: isReasoning,
      coding: isCoding,
      vision: isVision,
      streaming: true,
      toolCalling: lower.includes('llama-3') || lower.includes('llama-4') || lower.includes('qwen'),
      structuredOutput: !lower.includes('whisper'),
      freeTier: true,
    };
  }

  // OpenRouter, Ollama & Custom OpenAI-compatible endpoints
  const isReasoning =
    lower.includes('reasoner') ||
    lower.includes('thinking') ||
    lower.includes('qwq') ||
    lower.includes('magistral') ||
    /(^|\/|-|:)(r1|o1|o3|o4|gpt-5)($|-|:)/.test(lower) ||
    lower.includes('claude-3.7') ||
    lower.includes('claude-3-7') ||
    lower.includes('sonnet-4') ||
    lower.includes('opus-4') ||
    lower.includes('gemini-2.5') ||
    lower.includes('gemini-3') ||
    lower.includes('gemini-4');

  const isVision =
    lower.includes('vision') ||
    lower.includes('-vl') ||
    lower.includes('llava') ||
    lower.includes('gpt-4o') ||
    lower.includes('gpt-4.1') ||
    lower.includes('gpt-5') ||
    lower.includes('claude-3') ||
    lower.includes('claude-4') ||
    lower.includes('sonnet-4') ||
    lower.includes('opus-4') ||
    lower.includes('gemini-2') ||
    lower.includes('gemini-3') ||
    lower.includes('gemini-4') ||
    lower.includes('llama-4') ||
    lower.includes('gemma3') ||
    lower.includes('pixtral');

  const isCoding =
    lower.includes('code') ||
    lower.includes('coder') ||
    lower.includes('codestral') ||
    lower.includes('devstral') ||
    lower.includes('gpt-4') ||
    lower.includes('gpt-5') ||
    lower.includes('claude') ||
    lower.includes('gemini') ||
    lower.includes('deepseek') ||
    lower.includes('qwen') ||
    lower.includes('llama') ||
    lower.includes('mistral') ||
    /(^|\/|-)(o1|o3|o4)($|-)/.test(lower);

  const isFreeTier =
    provider === 'ollama' ||
    lower.endsWith(':free') ||
    lower.includes(':free') ||
    lower.includes('/free');

  const supportsTools =
    lower.includes('gpt-4') ||
    lower.includes('gpt-5') ||
    lower.includes('claude') ||
    lower.includes('gemini') ||
    lower.includes('llama-3') ||
    lower.includes('llama-4') ||
    lower.includes('qwen') ||
    lower.includes('mistral');

  return {
    id,
    reasoning: isReasoning,
    coding: isCoding,
    vision: isVision,
    streaming: true,
    toolCalling: supportsTools,
    structuredOutput: true,
    freeTier: isFreeTier,
  };
}

function buildModelCapabilitiesList(
  provider: AiIntegrationProvider,
  defaultModel: string,
  availableModels: string[]
): ModelCapabilityInfo[] {
  const uniqueIds = Array.from(
    new Set([defaultModel, ...availableModels].map((m) => m.trim()).filter(Boolean))
  );
  return uniqueIds.map((modelId) => describeModelCapabilities(provider, modelId));
}

function sanitizeRecord(rec: StoredIntegrationRecord): SanitizedIntegrationRecord {
  const authMethod = inferDefaultAuthMethod(rec);
  const billingMethod = inferBillingMethod(rec);
  const hasStoredKey = Boolean(rec.encryptedApiKey && decryptSecret(rec.encryptedApiKey));
  const hasEnvKey =
    authMethod === 'api_key' && !hasStoredKey && Boolean(readEnvApiKeyForProvider(rec.provider));
  const hasAccessToken = Boolean(
    rec.encryptedAccessToken && decryptSecret(rec.encryptedAccessToken)
  );
  const hasRefreshToken = Boolean(
    rec.encryptedRefreshToken && decryptSecret(rec.encryptedRefreshToken)
  );
  const hasOAuthTokens =
    authMethod === 'oauth_account' &&
    (rec.provider === 'openrouter' ? hasStoredKey : hasAccessToken);

  let keySource: 'stored' | 'env' | 'oauth' | 'endpoint' | 'none' = 'none';
  if (authMethod === 'oauth_account') {
    keySource = hasOAuthTokens ? 'oauth' : 'none';
  } else if (authMethod === 'server_endpoint') {
    keySource = hasStoredKey ? 'stored' : rec.baseUrl ? 'endpoint' : 'none';
  } else {
    keySource = hasStoredKey ? 'stored' : hasEnvKey ? 'env' : 'none';
  }

  const tokenStatus = computeTokenStatus(rec);
  const defaultPermissions =
    authMethod === 'oauth_account'
      ? rec.grantedPermissions || []
      : authMethod === 'server_endpoint'
      ? ['endpoint:models', 'endpoint:chat']
      : ['api:inference', 'models:read'];

  return {
    id: rec.id,
    provider: rec.provider,
    name: rec.name,
    authMethod,
    oauthMode: rec.oauthMode || '',
    isDefault: Boolean(rec.isDefault),
    enabled: rec.enabled,
    baseUrl: rec.baseUrl,
    timeoutMs: clampTimeoutMs(rec.timeoutMs),
    gcpProjectId: rec.gcpProjectId || '',
    gcpLocation: rec.gcpLocation || '',
    anthropicUserProfileId: rec.anthropicUserProfileId || '',
    defaultModel: rec.defaultModel,
    availableModels: rec.availableModels,
    modelCapabilities: buildModelCapabilitiesList(
      rec.provider,
      rec.defaultModel,
      rec.availableModels
    ),
    connectionStatus: rec.connectionStatus,
    lastTestedAt: rec.lastTestedAt,
    lastLatencyMs: rec.lastLatencyMs,
    lastError: rec.lastError,
    lastErrorCategory: rec.lastErrorCategory,
    hasApiKey: hasStoredKey || hasEnvKey,
    hasOAuthTokens,
    hasRefreshToken,
    keySource,
    keyHint: hasStoredKey
      ? rec.keyHint
      : hasEnvKey
      ? 'Server Secret (Env)'
      : authMethod === 'oauth_account' && hasOAuthTokens
      ? 'Encrypted OAuth Token'
      : authMethod === 'server_endpoint'
      ? 'Authorised Endpoint'
      : '',
    connectedAccount: rec.connectedAccount || null,
    billingMethod,
    billingMethodLabel: getBillingMethodLabel(billingMethod),
    subscriptionAllowance: rec.subscriptionAllowance || null,
    grantedPermissions: defaultPermissions,
    tokenStatus,
    tokenExpiresAt: rec.tokenExpiresAt || '',
    createdAt: rec.createdAt,
    updatedAt: rec.updatedAt,
  };
}

export function listAiIntegrations(): SanitizedIntegrationRecord[] {
  const vault = loadVault();
  return vault.items.map(sanitizeRecord);
}

export function getAiIntegrationById(id: string): SanitizedIntegrationRecord | null {
  const vault = loadVault();
  const found = vault.items.find((item) => item.id === id);
  return found ? sanitizeRecord(found) : null;
}

// ------------------------------------------------------------------
// Persisted AI Website Studio Preferences (Per-Admin)
// ------------------------------------------------------------------
function loadStudioPreferencesMap(): Record<string, StudioPreferences> {
  try {
    if (fs.existsSync(STUDIO_PREFS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STUDIO_PREFS_FILE, 'utf8')) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, StudioPreferences>;
      }
    }
  } catch {
    // Ignore corrupt file
  }
  return {};
}

export function getStudioPreferences(adminEmail: string): StudioPreferences {
  const key = adminEmail.trim().toLowerCase();
  const map = loadStudioPreferencesMap();
  const saved = map[key];
  if (saved) {
    return {
      integrationId: typeof saved.integrationId === 'string' ? saved.integrationId : '',
      model: typeof saved.model === 'string' ? saved.model : '',
      intelligenceLevel: isValidIntelligenceLevel(saved.intelligenceLevel)
        ? saved.intelligenceLevel
        : 'medium',
      updatedAt: typeof saved.updatedAt === 'string' ? saved.updatedAt : '',
    };
  }
  return {
    integrationId: '',
    model: '',
    intelligenceLevel: 'medium',
    updatedAt: '',
  };
}

export function saveStudioPreferences(
  adminEmail: string,
  input: {
    integrationId?: string;
    model?: string;
    intelligenceLevel?: IntelligenceLevel;
  }
): StudioPreferences {
  const key = adminEmail.trim().toLowerCase();
  const map = loadStudioPreferencesMap();
  const current = getStudioPreferences(key);
  const next: StudioPreferences = {
    integrationId:
      typeof input.integrationId === 'string'
        ? input.integrationId.trim().slice(0, 64)
        : current.integrationId,
    model:
      typeof input.model === 'string' ? input.model.trim().slice(0, 140) : current.model,
    intelligenceLevel: isValidIntelligenceLevel(input.intelligenceLevel)
      ? input.intelligenceLevel
      : current.intelligenceLevel,
    updatedAt: new Date().toISOString(),
  };
  map[key] = next;
  fs.writeFileSync(STUDIO_PREFS_FILE, JSON.stringify(map, null, 2), {
    encoding: 'utf8',
    mode: 0o600,
  });
  return next;
}

// ------------------------------------------------------------------
// Credential Resolution + Automatic OAuth Token Refresh
// ------------------------------------------------------------------
interface ResolvedAuthContext {
  authMethod: AiAuthMethod;
  oauthMode: OAuthFlowMode | '';
  billingMethod: AiBillingMethod;
  apiKey: string;
  accessToken: string;
  baseUrl: string;
  gcpProjectId: string;
  gcpLocation: string;
  anthropicUserProfileId: string;
}

async function resolveAuthContextWithRefresh(
  vault: VaultFileSchema,
  rec: StoredIntegrationRecord,
  overrides?: { apiKey?: string; baseUrl?: string }
): Promise<
  | { ok: true; ctx: ResolvedAuthContext }
  | { ok: false; error: string; category: ErrorCategory }
> {
  const authMethod = inferDefaultAuthMethod(rec);
  const billingMethod = inferBillingMethod(rec);
  const oauthMode = rec.oauthMode || '';

  const baseCheck = validateEndpointUrl(overrides?.baseUrl ?? rec.baseUrl, rec.provider);
  if (!baseCheck.ok) {
    return { ok: false, error: baseCheck.error, category: 'invalid_endpoint' };
  }

  if (authMethod === 'server_endpoint') {
    const token = overrides?.apiKey?.trim() || decryptSecret(rec.encryptedApiKey);
    return {
      ok: true,
      ctx: {
        authMethod,
        oauthMode,
        billingMethod,
        apiKey: token,
        accessToken: '',
        baseUrl: baseCheck.url,
        gcpProjectId: '',
        gcpLocation: '',
        anthropicUserProfileId: '',
      },
    };
  }

  if (authMethod === 'api_key') {
    const key =
      overrides?.apiKey?.trim() ||
      decryptSecret(rec.encryptedApiKey) ||
      readEnvApiKeyForProvider(rec.provider);
    if (!key) {
      return {
        ok: false,
        category: 'invalid_api_key',
        error: `No API key is configured for ${rec.name}. Add an API key in AI Integrations.`,
      };
    }
    return {
      ok: true,
      ctx: {
        authMethod,
        oauthMode,
        billingMethod,
        apiKey: key,
        accessToken: '',
        baseUrl: baseCheck.url,
        gcpProjectId: '',
        gcpLocation: '',
        anthropicUserProfileId: '',
      },
    };
  }

  // OAuth Account Connection
  if (rec.provider === 'openrouter') {
    const provisionedKey = decryptSecret(rec.encryptedApiKey);
    if (!provisionedKey) {
      return {
        ok: false,
        category: 'token_expired',
        error: 'OpenRouter OAuth connection is disconnected. Click Reconnect to authorise again.',
      };
    }
    return {
      ok: true,
      ctx: {
        authMethod,
        oauthMode: 'pkce_key',
        billingMethod: 'openrouter_oauth_key',
        apiKey: provisionedKey,
        accessToken: '',
        baseUrl: baseCheck.url,
        gcpProjectId: '',
        gcpLocation: '',
        anthropicUserProfileId: '',
      },
    };
  }

  // OAuth token-based providers (OpenAI SIWC, Google Cloud Gemini/Vertex, Anthropic Claude Platform)
  let accessToken = decryptSecret(rec.encryptedAccessToken);
  const refreshToken = decryptSecret(rec.encryptedRefreshToken);

  const expMs = rec.tokenExpiresAt ? new Date(rec.tokenExpiresAt).getTime() : NaN;
  const needsRefresh =
    !accessToken || (!Number.isNaN(expMs) && expMs - Date.now() <= 2 * 60 * 1000);

  if (needsRefresh) {
    if (refreshToken && isOAuthSupportedProvider(rec.provider)) {
      const refreshed = await refreshOAuthAccessToken({
        provider: rec.provider,
        refreshToken,
      });
      if (refreshed.ok) {
        accessToken = refreshed.accessToken;
        rec.encryptedAccessToken = encryptSecret(refreshed.accessToken);
        if (refreshed.refreshToken) {
          rec.encryptedRefreshToken = encryptSecret(refreshed.refreshToken);
        }
        rec.tokenExpiresAt = refreshed.expiresAt;
        if (refreshed.grantedScopes && refreshed.grantedScopes.length > 0) {
          rec.grantedPermissions = refreshed.grantedScopes;
        }
        rec.updatedAt = new Date().toISOString();
        saveVault(vault);
      } else {
        rec.connectionStatus = 'error';
        rec.lastErrorCategory = 'token_expired';
        rec.lastError = refreshed.error;
        rec.updatedAt = new Date().toISOString();
        saveVault(vault);
        return {
          ok: false,
          category: 'token_expired',
          error: `${rec.name}: OAuth token expired and automatic refresh failed. ${refreshed.error}`,
        };
      }
    } else if (!accessToken || (!Number.isNaN(expMs) && expMs <= Date.now())) {
      return {
        ok: false,
        category: 'token_expired',
        error: `${rec.name}: OAuth access token has expired. Click Reconnect in AI Integrations to re-authorise your account.`,
      };
    }
  }

  // For Claude Linked Billing, app-level API key is optional if OAuth token handles auth directly; include if configured
  const appApiKeyForAnthropic =
    rec.provider === 'anthropic' ? readEnvApiKeyForProvider('anthropic') : '';

  return {
    ok: true,
    ctx: {
      authMethod,
      oauthMode,
      billingMethod,
      apiKey: appApiKeyForAnthropic,
      accessToken,
      baseUrl: baseCheck.url,
      gcpProjectId: rec.gcpProjectId || '',
      gcpLocation: rec.gcpLocation || 'us-central1',
      anthropicUserProfileId: rec.anthropicUserProfileId || '',
    },
  };
}

export async function refreshIntegrationOAuthToken(
  id: string
): Promise<{ ok: boolean; item: SanitizedIntegrationRecord | null; error?: string }> {
  const vault = loadVault();
  const rec = vault.items.find((x) => x.id === id);
  if (!rec) {
    return { ok: false, item: null, error: 'Integration not found.' };
  }
  if (inferDefaultAuthMethod(rec) !== 'oauth_account') {
    return { ok: false, item: sanitizeRecord(rec), error: 'Only OAuth account connections support token refresh.' };
  }
  if (rec.provider === 'openrouter') {
    const key = decryptSecret(rec.encryptedApiKey);
    if (!key) {
      return { ok: false, item: sanitizeRecord(rec), error: 'OpenRouter account is disconnected.' };
    }
    const meta = await fetchOpenRouterKeyAllowance(key);
    if (meta) {
      rec.subscriptionAllowance = meta.allowance;
      rec.connectedAccount = {
        label: meta.accountLabel,
        email: rec.connectedAccount?.email || '',
        accountId: rec.connectedAccount?.accountId || '',
        organizationName: 'OpenRouter',
        planTier: meta.planTier,
      };
      rec.updatedAt = new Date().toISOString();
      saveVault(vault);
    }
    return { ok: true, item: sanitizeRecord(rec) };
  }

  const refreshToken = decryptSecret(rec.encryptedRefreshToken);
  if (!refreshToken || !isOAuthSupportedProvider(rec.provider)) {
    return {
      ok: false,
      item: sanitizeRecord(rec),
      error: 'No refresh token is stored for this account. Click Reconnect to re-authorise.',
    };
  }

  const refreshed = await refreshOAuthAccessToken({
    provider: rec.provider,
    refreshToken,
  });
  if (!refreshed.ok) {
    rec.connectionStatus = 'error';
    rec.lastErrorCategory = 'token_expired';
    rec.lastError = refreshed.error;
    rec.updatedAt = new Date().toISOString();
    saveVault(vault);
    return { ok: false, item: sanitizeRecord(rec), error: refreshed.error };
  }

  rec.encryptedAccessToken = encryptSecret(refreshed.accessToken);
  if (refreshed.refreshToken) {
    rec.encryptedRefreshToken = encryptSecret(refreshed.refreshToken);
  }
  rec.tokenExpiresAt = refreshed.expiresAt;
  if (refreshed.grantedScopes?.length) {
    rec.grantedPermissions = refreshed.grantedScopes;
  }
  rec.lastError = '';
  rec.lastErrorCategory = '';
  rec.updatedAt = new Date().toISOString();
  saveVault(vault);
  return { ok: true, item: sanitizeRecord(rec) };
}

export async function saveOAuthConnectionFromExchange(
  session: PendingOAuthSession,
  exchange: OAuthExchangeResult
): Promise<SanitizedIntegrationRecord> {
  const vault = loadVault();
  const nowIso = new Date().toISOString();
  const def = PROVIDER_CATALOG[session.provider];

  const existingIdx = session.integrationId
    ? vault.items.findIndex((x) => x.id === session.integrationId)
    : -1;
  const existing = existingIdx >= 0 ? vault.items[existingIdx] : null;

  let baseUrl = def.defaultBaseUrl;
  if (session.provider === 'gemini' && exchange.mode === 'vertex_ai' && session.gcpProjectId) {
    const loc = session.gcpLocation || 'us-central1';
    baseUrl = `https://${loc}-aiplatform.googleapis.com/v1/projects/${encodeURIComponent(
      session.gcpProjectId
    )}/locations/${encodeURIComponent(loc)}/publishers/google`;
  }

  let billingMethod: AiBillingMethod = 'api_key';
  if (session.provider === 'openai') {
    billingMethod = exchange.mode === 'plan_usage' ? 'chatgpt_subscription' : 'identity_only';
  } else if (session.provider === 'gemini') {
    billingMethod = 'google_cloud_oauth';
  } else if (session.provider === 'anthropic') {
    billingMethod = 'claude_linked_org';
  } else if (session.provider === 'openrouter') {
    billingMethod = 'openrouter_oauth_key';
  }

  const defaultName =
    session.name?.trim() ||
    existing?.name ||
    `${def.label} (${exchange.accountLabel || 'Account'})`.slice(0, 80);

  const id =
    existing?.id || `${session.provider}-oauth-${crypto.randomBytes(4).toString('hex')}`;

  const record: StoredIntegrationRecord = {
    id,
    provider: session.provider,
    name: defaultName,
    authMethod: 'oauth_account',
    oauthMode: exchange.mode,
    isDefault: existing?.isDefault ?? vault.items.every((x) => !x.isDefault),
    enabled: true,
    baseUrl,
    gcpProjectId: session.gcpProjectId || existing?.gcpProjectId || '',
    gcpLocation: session.gcpLocation || existing?.gcpLocation || 'us-central1',
    anthropicUserProfileId:
      exchange.anthropicUserProfileId ||
      session.anthropicUserProfileId ||
      existing?.anthropicUserProfileId ||
      '',
    defaultModel: existing?.defaultModel || def.suggestedDefaultModel,
    availableModels: existing?.availableModels || [],
    connectionStatus: 'untested',
    lastTestedAt: '',
    lastLatencyMs: null,
    lastError: '',
    lastErrorCategory: '',
    encryptedApiKey: exchange.provisionedApiKey
      ? encryptSecret(exchange.provisionedApiKey)
      : existing?.encryptedApiKey || null,
    encryptedAccessToken: exchange.accessToken ? encryptSecret(exchange.accessToken) : null,
    encryptedRefreshToken: exchange.refreshToken
      ? encryptSecret(exchange.refreshToken)
      : existing?.encryptedRefreshToken || null,
    keyHint: exchange.provisionedApiKey ? buildKeyHint(exchange.provisionedApiKey) : 'OAuth',
    connectedAccount: {
      label: exchange.accountLabel,
      email: exchange.accountEmail,
      accountId: exchange.accountId,
      organizationName: exchange.organizationName,
      planTier: exchange.planTier,
    },
    billingMethod,
    subscriptionAllowance: exchange.subscriptionAllowance || null,
    grantedPermissions: exchange.grantedScopes,
    tokenExpiresAt: exchange.expiresAt,
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
  };

  if (existingIdx >= 0) {
    vault.items[existingIdx] = record;
  } else {
    vault.items.push(record);
  }
  saveVault(vault);

  // Immediately run live verification (for OpenAI identity-only mode, verify identity without calling inference)
  if (session.provider === 'openai' && exchange.mode === 'identity') {
    record.connectionStatus = 'connected';
    record.lastTestedAt = new Date().toISOString();
    record.lastError = '';
    record.lastErrorCategory = '';
    saveVault(vault);
    return sanitizeRecord(record);
  }

  const testResult = await testStoredIntegrationConnection(id);
  return testResult.item || sanitizeRecord(record);
}

export async function disconnectAiIntegration(
  id: string
): Promise<{ ok: boolean; item: SanitizedIntegrationRecord | null; error?: string }> {
  const vault = loadVault();
  const idx = vault.items.findIndex((x) => x.id === id);
  if (idx < 0) {
    return { ok: false, item: null, error: 'Integration record not found.' };
  }
  const rec = vault.items[idx];
  const accessToken = decryptSecret(rec.encryptedAccessToken);
  if (accessToken) {
    await bestEffortRevokeOAuthToken(rec.provider, accessToken);
  }

  rec.encryptedAccessToken = null;
  rec.encryptedRefreshToken = null;
  if (inferDefaultAuthMethod(rec) === 'oauth_account') {
    rec.encryptedApiKey = null;
  }
  rec.keyHint = '';
  rec.connectedAccount = null;
  rec.tokenExpiresAt = '';
  rec.subscriptionAllowance = null;
  rec.grantedPermissions = [];
  rec.connectionStatus = 'disconnected';
  rec.lastError = '';
  rec.lastErrorCategory = '';
  rec.enabled = false;
  rec.updatedAt = new Date().toISOString();
  saveVault(vault);
  return { ok: true, item: sanitizeRecord(rec) };
}

export function setDefaultAiIntegration(
  id: string
): { ok: boolean; item: SanitizedIntegrationRecord | null; items: SanitizedIntegrationRecord[]; error?: string } {
  const vault = loadVault();
  const target = vault.items.find((x) => x.id === id);
  if (!target) {
    return {
      ok: false,
      item: null,
      items: vault.items.map(sanitizeRecord),
      error: 'Integration not found.',
    };
  }
  const nowIso = new Date().toISOString();
  for (const item of vault.items) {
    item.isDefault = item.id === id;
    if (item.id === id) {
      item.updatedAt = nowIso;
    }
  }
  saveVault(vault);
  return {
    ok: true,
    item: sanitizeRecord(target),
    items: vault.items.map(sanitizeRecord),
  };
}

export function clampTimeoutMs(val: unknown): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num) || num <= 0) return 45_000;
  return Math.min(120_000, Math.max(5_000, Math.round(num)));
}

export interface UpsertIntegrationInput {
  id?: string;
  provider: AiIntegrationProvider;
  authMethod?: AiAuthMethod;
  name?: string;
  enabled?: boolean;
  isDefault?: boolean;
  baseUrl?: string;
  timeoutMs?: number;
  apiKey?: string;
  clearApiKey?: boolean;
  defaultModel?: string;
  availableModels?: string[];
  gcpProjectId?: string;
  gcpLocation?: string;
  anthropicUserProfileId?: string;
}

export function upsertAiIntegration(
  input: UpsertIntegrationInput
): { ok: true; item: SanitizedIntegrationRecord } | { ok: false; error: string } {
  const def = PROVIDER_CATALOG[input.provider];
  if (!def) {
    return { ok: false, error: 'Unsupported AI provider.' };
  }

  const vault = loadVault();
  const nowIso = new Date().toISOString();

  const existingIdx = input.id ? vault.items.findIndex((x) => x.id === input.id) : -1;
  const existing = existingIdx >= 0 ? vault.items[existingIdx] : null;

  const authMethod: AiAuthMethod =
    input.authMethod ||
    (existing ? inferDefaultAuthMethod(existing) : input.provider === 'ollama' ? 'server_endpoint' : 'api_key');

  const endpointCheck = validateEndpointUrl(
    input.baseUrl ?? existing?.baseUrl ?? '',
    input.provider
  );
  if (!endpointCheck.ok) {
    return { ok: false, error: endpointCheck.error };
  }

  const cleanName =
    typeof input.name === 'string' && input.name.trim()
      ? input.name.trim().slice(0, 80)
      : existing?.name || def.label;

  const cleanDefaultModel =
    typeof input.defaultModel === 'string'
      ? input.defaultModel.trim().slice(0, 140)
      : existing?.defaultModel ?? def.suggestedDefaultModel;

  const cleanModels = Array.isArray(input.availableModels)
    ? Array.from(
        new Set(
          input.availableModels
            .map((m) => String(m).trim())
            .filter((m) => m.length > 0 && m.length <= 140)
        )
      ).slice(0, 120)
    : existing?.availableModels || [];

  let nextEncryptedKey = existing?.encryptedApiKey || null;
  let nextKeyHint = existing?.keyHint || '';
  let keyChanged = false;

  if (input.clearApiKey) {
    nextEncryptedKey = null;
    nextKeyHint = '';
    keyChanged = true;
  } else if (typeof input.apiKey === 'string' && input.apiKey.trim()) {
    const trimmedKey = input.apiKey.trim();
    if (trimmedKey.length < 4 || trimmedKey.length > 512) {
      return { ok: false, error: 'API key / Bearer token must be between 4 and 512 characters.' };
    }
    nextEncryptedKey = encryptSecret(trimmedKey);
    nextKeyHint = buildKeyHint(trimmedKey);
    keyChanged = true;
  }

  const endpointChanged = existing ? existing.baseUrl !== endpointCheck.url : false;
  const modelChanged = existing ? existing.defaultModel !== cleanDefaultModel : false;
  const resetStatus = keyChanged || endpointChanged || modelChanged;

  const id =
    existing?.id ||
    (input.provider === 'custom' || input.provider === 'ollama'
      ? `${input.provider}-${crypto.randomBytes(4).toString('hex')}`
      : vault.items.some((x) => x.id === input.provider)
      ? `${input.provider}-${crypto.randomBytes(3).toString('hex')}`
      : input.provider);

  const shouldBeDefault =
    typeof input.isDefault === 'boolean'
      ? input.isDefault
      : existing?.isDefault ?? vault.items.every((x) => !x.isDefault);

  if (shouldBeDefault) {
    for (const other of vault.items) {
      if (other.id !== id) other.isDefault = false;
    }
  }

  const record: StoredIntegrationRecord = {
    id,
    provider: input.provider,
    name: cleanName,
    authMethod,
    oauthMode: existing?.oauthMode || '',
    isDefault: shouldBeDefault,
    enabled: typeof input.enabled === 'boolean' ? input.enabled : existing?.enabled ?? true,
    baseUrl: endpointCheck.url,
    timeoutMs:
      input.timeoutMs !== undefined
        ? clampTimeoutMs(input.timeoutMs)
        : clampTimeoutMs(existing?.timeoutMs),
    gcpProjectId:
      typeof input.gcpProjectId === 'string'
        ? input.gcpProjectId.trim().slice(0, 120)
        : existing?.gcpProjectId || '',
    gcpLocation:
      typeof input.gcpLocation === 'string' && input.gcpLocation.trim()
        ? input.gcpLocation.trim().slice(0, 64)
        : existing?.gcpLocation || 'us-central1',
    anthropicUserProfileId:
      typeof input.anthropicUserProfileId === 'string'
        ? input.anthropicUserProfileId.trim().slice(0, 120)
        : existing?.anthropicUserProfileId || '',
    defaultModel: cleanDefaultModel,
    availableModels: cleanModels,
    connectionStatus: resetStatus ? 'untested' : existing?.connectionStatus || 'untested',
    lastTestedAt: resetStatus ? '' : existing?.lastTestedAt || '',
    lastLatencyMs: resetStatus ? null : existing?.lastLatencyMs ?? null,
    lastError: resetStatus ? '' : existing?.lastError || '',
    lastErrorCategory: resetStatus ? '' : existing?.lastErrorCategory || '',
    encryptedApiKey: nextEncryptedKey,
    encryptedAccessToken: existing?.encryptedAccessToken || null,
    encryptedRefreshToken: existing?.encryptedRefreshToken || null,
    keyHint: nextKeyHint,
    connectedAccount: existing?.connectedAccount || null,
    billingMethod:
      existing?.billingMethod || (authMethod === 'server_endpoint' ? 'self_hosted' : 'api_key'),
    subscriptionAllowance: existing?.subscriptionAllowance || null,
    grantedPermissions: existing?.grantedPermissions,
    tokenExpiresAt: existing?.tokenExpiresAt || '',
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
  };

  if (existingIdx >= 0) {
    vault.items[existingIdx] = record;
  } else {
    vault.items.push(record);
  }

  saveVault(vault);
  return { ok: true, item: sanitizeRecord(record) };
}

export function deleteAiIntegration(id: string): boolean {
  const vault = loadVault();
  const next = vault.items.filter((x) => x.id !== id);
  if (next.length === vault.items.length) return false;
  vault.items = next;
  saveVault(vault);
  return true;
}

// ------------------------------------------------------------------
// Real Provider Error Classification & Billing Protection
// ------------------------------------------------------------------
function extractProviderErrorMessage(rawBody: string): string {
  try {
    const parsed = JSON.parse(rawBody) as {
      error?: string | { message?: string; type?: string; code?: string; status?: string };
      message?: string;
      detail?: string;
    };
    if (typeof parsed.error === 'string' && parsed.error.trim()) return parsed.error.trim();
    if (parsed.error && typeof parsed.error === 'object' && parsed.error.message) {
      return String(parsed.error.message).trim();
    }
    if (parsed.message) return String(parsed.message).trim();
    if (parsed.detail) return String(parsed.detail).trim();
  } catch {
    // Plain text error body
  }
  return rawBody.replace(/\s+/g, ' ').trim().slice(0, 320);
}

export function classifyHttpError(
  status: number,
  rawBody: string,
  model?: string,
  authMethod: AiAuthMethod = 'api_key'
): { category: ErrorCategory; message: string } {
  const detail = extractProviderErrorMessage(rawBody);
  const lower = detail.toLowerCase();

  if (
    authMethod === 'oauth_account' &&
    (status === 401 || lower.includes('token_expired') || lower.includes('invalid_token'))
  ) {
    return {
      category: 'token_expired',
      message: `OAuth authorisation expired or revoked (HTTP ${status}): ${detail || 'Reconnect your account in AI Integrations.'}`,
    };
  }

  if (
    status === 401 ||
    lower.includes('api_key_invalid') ||
    lower.includes('invalid api key') ||
    lower.includes('incorrect api key') ||
    lower.includes('authentication_error') ||
    lower.includes('invalid x-api-key') ||
    lower.includes('unauthorized')
  ) {
    return {
      category: 'invalid_api_key',
      message: `Invalid credentials (HTTP ${status}): ${detail || 'Authentication was rejected by the provider.'}`,
    };
  }

  if (
    status === 429 ||
    status === 402 ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('rate_limit') ||
    lower.includes('resource_exhausted') ||
    lower.includes('insufficient_quota') ||
    lower.includes('billing') ||
    lower.includes('credit balance') ||
    lower.includes('spend limit') ||
    lower.includes('usage limit')
  ) {
    return {
      category: 'quota_exceeded',
      message: `Subscription / quota limit reached (HTTP ${status}): ${detail || 'Account quota, subscription allowance, or credit limit reached.'}`,
    };
  }

  if (
    status === 403 ||
    lower.includes('permission_denied') ||
    lower.includes('permission denied') ||
    lower.includes('insufficient permissions') ||
    lower.includes('forbidden') ||
    lower.includes('not authorized') ||
    lower.includes('not eligible')
  ) {
    return {
      category:
        authMethod === 'oauth_account' && lower.includes('eligible')
          ? 'subscription_ineligible'
          : 'insufficient_permissions',
      message: `Insufficient permissions (HTTP ${status}): ${detail || 'This account or key does not have permission for the requested resource.'}`,
    };
  }

  if (
    status === 404 ||
    lower.includes('model_not_found') ||
    lower.includes('not found') ||
    lower.includes('does not exist') ||
    lower.includes('unsupported model') ||
    lower.includes('invalid model')
  ) {
    return {
      category: 'model_unavailable',
      message: `Model unavailable${model ? ` (${model})` : ''} (HTTP ${status}): ${detail || 'The selected model was not found or is unavailable for this connection.'}`,
    };
  }

  return {
    category: 'provider_error',
    message: `Provider error (HTTP ${status}): ${detail || 'Request was rejected by the upstream API.'}`,
  };
}

function buildBillingSwitchPayload(
  rec: StoredIntegrationRecord,
  category: ErrorCategory
): {
  billingSwitchRequired: boolean;
  currentBillingMethod?: string;
  alternativeConnections?: BillingSwitchAlternative[];
} {
  const authMethod = inferDefaultAuthMethod(rec);
  if (authMethod !== 'oauth_account') {
    return { billingSwitchRequired: false };
  }

  const isBillingOrSubscriptionFailure =
    category === 'quota_exceeded' ||
    category === 'subscription_ineligible' ||
    category === 'token_expired' ||
    category === 'insufficient_permissions' ||
    category === 'billing_approval_required';

  if (!isBillingOrSubscriptionFailure) {
    return { billingSwitchRequired: false };
  }

  const vault = loadVault();
  const alternatives = vault.items
    .filter(
      (item) =>
        item.id !== rec.id &&
        item.enabled &&
        item.connectionStatus === 'connected' &&
        inferDefaultAuthMethod(item) !== 'oauth_account'
    )
    .sort((a, b) => {
      // Prefer same provider API key connection first
      const aSame = a.provider === rec.provider ? 0 : 1;
      const bSame = b.provider === rec.provider ? 0 : 1;
      return aSame - bSame;
    })
    .slice(0, 4)
    .map((item) => ({
      id: item.id,
      name: item.name,
      provider: item.provider,
      billingMethodLabel: getBillingMethodLabel(inferBillingMethod(item)),
      defaultModel: item.defaultModel,
    }));

  return {
    billingSwitchRequired: true,
    currentBillingMethod: getBillingMethodLabel(inferBillingMethod(rec)),
    alternativeConnections: alternatives,
  };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 15_000
): Promise<globalThis.Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function buildProviderHeaders(
  provider: AiIntegrationProvider,
  ctx: ResolvedAuthContext
): Record<string, string> {
  if (provider === 'gemini') {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (ctx.authMethod === 'oauth_account' && ctx.accessToken) {
      headers.Authorization = `Bearer ${ctx.accessToken}`;
      if (ctx.gcpProjectId) {
        headers['x-goog-user-project'] = ctx.gcpProjectId;
      }
    } else {
      headers['x-goog-api-key'] = ctx.apiKey;
    }
    return headers;
  }

  if (provider === 'anthropic') {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01',
    };
    if (ctx.authMethod === 'oauth_account' && ctx.accessToken) {
      headers.Authorization = `Bearer ${ctx.accessToken}`;
      if (ctx.apiKey) {
        headers['x-api-key'] = ctx.apiKey;
      }
      if (ctx.anthropicUserProfileId) {
        headers['anthropic-beta'] = 'user-profiles-billing-2026-10-01';
        headers['anthropic-user-profile-id'] = ctx.anthropicUserProfileId;
      }
    } else {
      headers['x-api-key'] = ctx.apiKey;
    }
    return headers;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const bearer =
    ctx.authMethod === 'oauth_account' && ctx.accessToken ? ctx.accessToken : ctx.apiKey;
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  }

  if (provider === 'openrouter') {
    headers['HTTP-Referer'] = process.env.APP_URL?.trim() || 'https://reachwick.co.uk';
    headers['X-Title'] = 'ReachWick AI Website Studio';
  }
  return headers;
}

// ------------------------------------------------------------------
// Real Model Discovery (All Providers + OAuth + Ollama /api/tags)
// ------------------------------------------------------------------
async function discoverModelsWithContext(
  provider: AiIntegrationProvider,
  ctx: ResolvedAuthContext
): Promise<
  | { ok: true; models: string[] }
  | { ok: false; category: ErrorCategory; error: string }
> {
  const cleanBase = ctx.baseUrl;

  try {
    if (provider === 'gemini') {
      if (ctx.authMethod === 'oauth_account' && ctx.oauthMode === 'vertex_ai') {
        // Vertex AI publisher models endpoint doesn't list standard models identically to AI Studio; verify token via live completion check
        const vertexModels = [
          'gemini-2.5-flash',
          'gemini-2.5-pro',
          'gemini-2.0-flash',
        ];
        return { ok: true, models: vertexModels };
      }

      const url = `${cleanBase}/models?pageSize=100`;
      const headers = buildProviderHeaders('gemini', ctx);
      delete headers['Content-Type'];
      const res = await fetchWithTimeout(url, { method: 'GET', headers });
      const text = await res.text();
      if (!res.ok) {
        const classified = classifyHttpError(res.status, text, undefined, ctx.authMethod);
        return { ok: false, category: classified.category, error: classified.message };
      }
      const parsed = JSON.parse(text) as {
        models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
      };
      const models = (parsed.models || [])
        .filter(
          (m) =>
            !m.supportedGenerationMethods ||
            m.supportedGenerationMethods.includes('generateContent')
        )
        .map((m) => String(m.name || '').replace(/^models\//, '').trim())
        .filter((id) => id.length > 0 && !id.includes('embedding'))
        .slice(0, 80);
      return { ok: true, models };
    }

    if (provider === 'anthropic') {
      const url = `${cleanBase}/models?limit=100`;
      const headers = buildProviderHeaders('anthropic', ctx);
      delete headers['Content-Type'];
      const res = await fetchWithTimeout(url, { method: 'GET', headers });
      const text = await res.text();
      if (!res.ok) {
        const classified = classifyHttpError(res.status, text, undefined, ctx.authMethod);
        return { ok: false, category: classified.category, error: classified.message };
      }
      const parsed = JSON.parse(text) as { data?: Array<{ id?: string }> };
      const models = (parsed.data || [])
        .map((m) => String(m.id || '').trim())
        .filter(Boolean)
        .slice(0, 80);
      return { ok: true, models };
    }

    if (provider === 'ollama') {
      const headers = buildProviderHeaders('ollama', ctx);
      delete headers['Content-Type'];

      // Try native Ollama /api/tags first, then OpenAI-compatible /v1/models
      const rootBase = cleanBase.replace(/\/v1$/, '');
      const tagsRes = await fetchWithTimeout(`${rootBase}/api/tags`, { method: 'GET', headers });
      if (tagsRes.ok) {
        const parsed = (await tagsRes.json()) as { models?: Array<{ name?: string; model?: string }> };
        const models = (parsed.models || [])
          .map((m) => String(m.name || m.model || '').trim())
          .filter(Boolean)
          .slice(0, 100);
        return { ok: true, models };
      }

      const v1Url = cleanBase.endsWith('/v1') ? `${cleanBase}/models` : `${cleanBase}/v1/models`;
      const v1Res = await fetchWithTimeout(v1Url, { method: 'GET', headers });
      const text = await v1Res.text();
      if (!v1Res.ok) {
        const classified = classifyHttpError(v1Res.status, text, undefined, ctx.authMethod);
        return { ok: false, category: classified.category, error: classified.message };
      }
      const parsed = JSON.parse(text) as { data?: Array<{ id?: string }> };
      const models = (parsed.data || [])
        .map((m) => String(m.id || '').trim())
        .filter(Boolean)
        .slice(0, 100);
      return { ok: true, models };
    }

    // OpenAI, DeepSeek, OpenRouter, Groq, Mistral, Custom OpenAI-compatible
    const url = `${cleanBase}/models`;
    const headers = buildProviderHeaders(provider, ctx);
    delete headers['Content-Type'];
    const res = await fetchWithTimeout(url, { method: 'GET', headers });
    const text = await res.text();
    if (!res.ok) {
      const classified = classifyHttpError(res.status, text, undefined, ctx.authMethod);
      return { ok: false, category: classified.category, error: classified.message };
    }

    const parsed = JSON.parse(text) as { data?: Array<{ id?: string }> };
    let models = (parsed.data || [])
      .map((m) => String(m.id || '').trim())
      .filter(Boolean);

    if (provider === 'openai') {
      const chatOnly = models.filter(
        (id) =>
          (id.startsWith('gpt-') ||
            id.startsWith('o1') ||
            id.startsWith('o3') ||
            id.startsWith('o4') ||
            id.startsWith('chatgpt-')) &&
          !id.includes('audio') &&
          !id.includes('realtime') &&
          !id.includes('transcribe') &&
          !id.includes('tts') &&
          !id.includes('image')
      );
      if (chatOnly.length > 0) models = chatOnly;
    }

    models = Array.from(new Set(models)).sort().slice(0, 100);
    return { ok: true, models };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      category: 'network_error',
      error: isAbort
        ? 'Connection timed out while contacting the provider endpoint.'
        : `Network error contacting endpoint: ${err instanceof Error ? err.message : 'Unknown error'}`,
    };
  }
}

// ------------------------------------------------------------------
// Real Connection Test (Verifies Auth + Quota/Billing + Model Access)
// ------------------------------------------------------------------
async function runMinimalCompletionCheck(params: {
  provider: AiIntegrationProvider;
  ctx: ResolvedAuthContext;
  model: string;
}): Promise<{ ok: true; verifiedModel: string } | { ok: false; category: ErrorCategory; error: string }> {
  const { provider, ctx, model } = params;

  try {
    if (provider === 'gemini') {
      const cleanModel = model.replace(/^models\//, '');
      const url = `${ctx.baseUrl}/models/${encodeURIComponent(cleanModel)}:generateContent`;
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: buildProviderHeaders('gemini', ctx),
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Reply with OK.' }] }],
          generationConfig: { maxOutputTokens: 8, temperature: 0 },
        }),
      });
      const text = await res.text();
      if (!res.ok) {
        const classified = classifyHttpError(res.status, text, cleanModel, ctx.authMethod);
        return { ok: false, category: classified.category, error: classified.message };
      }
      return { ok: true, verifiedModel: cleanModel };
    }

    if (provider === 'anthropic') {
      const url = `${ctx.baseUrl}/messages`;
      const bodyPayload: Record<string, unknown> = {
        model,
        max_tokens: 8,
        messages: [{ role: 'user', content: 'Reply with OK.' }],
      };
      // Enforce strict linked-organisation billing policy so Anthropic never silently falls back to app billing
      if (ctx.authMethod === 'oauth_account' && ctx.anthropicUserProfileId) {
        bodyPayload.billing_policy = { bill_to: 'user_profile' };
      }
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: buildProviderHeaders('anthropic', ctx),
        body: JSON.stringify(bodyPayload),
      });
      const text = await res.text();
      if (!res.ok) {
        const classified = classifyHttpError(res.status, text, model, ctx.authMethod);
        return { ok: false, category: classified.category, error: classified.message };
      }
      return { ok: true, verifiedModel: model };
    }

    if (provider === 'ollama') {
      const v1Base = ctx.baseUrl.endsWith('/v1') ? ctx.baseUrl : `${ctx.baseUrl}/v1`;
      const res = await fetchWithTimeout(`${v1Base}/chat/completions`, {
        method: 'POST',
        headers: buildProviderHeaders('ollama', ctx),
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: 'Reply with OK.' }],
          max_tokens: 8,
          temperature: 0,
        }),
      });
      const text = await res.text();
      if (!res.ok) {
        const classified = classifyHttpError(res.status, text, model, ctx.authMethod);
        return { ok: false, category: classified.category, error: classified.message };
      }
      return { ok: true, verifiedModel: model };
    }

    // OpenAI (API Key & SIWC Plan Usage), DeepSeek, OpenRouter (API Key & PKCE), Groq, Mistral, Custom
    const url = `${ctx.baseUrl}/chat/completions`;
    const isOpenAiReasoning =
      provider === 'openai' && (/^o[134]/.test(model) || model.startsWith('gpt-5'));
    const bodyPayload: Record<string, unknown> = {
      model,
      messages: [{ role: 'user', content: 'Reply with OK.' }],
    };
    if (isOpenAiReasoning) {
      bodyPayload.max_completion_tokens = 16;
    } else {
      bodyPayload.max_tokens = 8;
      bodyPayload.temperature = 0;
    }

    const res = await fetchWithTimeout(url, {
      method: 'POST',
      headers: buildProviderHeaders(provider, ctx),
      body: JSON.stringify(bodyPayload),
    });
    const text = await res.text();
    if (!res.ok) {
      const classified = classifyHttpError(res.status, text, model, ctx.authMethod);
      return { ok: false, category: classified.category, error: classified.message };
    }
    return { ok: true, verifiedModel: model };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      category: 'network_error',
      error: isAbort
        ? 'Verification request timed out after 15 seconds.'
        : `Failed to reach provider API: ${err instanceof Error ? err.message : 'Network error'}`,
    };
  }
}

export async function testStoredIntegrationConnection(
  id: string,
  overrides?: { apiKey?: string; baseUrl?: string; defaultModel?: string }
): Promise<{
  ok: boolean;
  item: SanitizedIntegrationRecord | null;
  discoveredModels: string[];
  verifiedModel?: string;
  latencyMs: number;
  error?: string;
  errorCategory?: ErrorCategory;
}> {
  const startedAt = Date.now();
  const vault = loadVault();
  const idx = vault.items.findIndex((x) => x.id === id);
  if (idx < 0) {
    return {
      ok: false,
      item: null,
      discoveredModels: [],
      latencyMs: Date.now() - startedAt,
      error: 'Integration record not found.',
      errorCategory: 'provider_error',
    };
  }

  const rec = vault.items[idx];
  const resolved = await resolveAuthContextWithRefresh(vault, rec, overrides);
  if (!resolved.ok) {
    rec.connectionStatus = 'error';
    rec.lastTestedAt = new Date().toISOString();
    rec.lastLatencyMs = Date.now() - startedAt;
    rec.lastError = resolved.error;
    rec.lastErrorCategory = resolved.category;
    rec.updatedAt = rec.lastTestedAt;
    saveVault(vault);
    return {
      ok: false,
      item: sanitizeRecord(rec),
      discoveredModels: rec.availableModels,
      latencyMs: rec.lastLatencyMs,
      error: resolved.error,
      errorCategory: resolved.category,
    };
  }

  const ctx = resolved.ctx;

  // OpenAI SIWC Identity-Only Mode: explicitly distinguish identity authentication from ChatGPT plan inference
  if (rec.provider === 'openai' && ctx.authMethod === 'oauth_account' && ctx.oauthMode === 'identity') {
    rec.connectionStatus = 'connected';
    rec.lastTestedAt = new Date().toISOString();
    rec.lastLatencyMs = Date.now() - startedAt;
    rec.lastError = '';
    rec.lastErrorCategory = '';
    rec.updatedAt = rec.lastTestedAt;
    saveVault(vault);
    return {
      ok: true,
      item: sanitizeRecord(rec),
      discoveredModels: [],
      verifiedModel: 'Identity Verified Only (Plan usage not granted)',
      latencyMs: rec.lastLatencyMs,
    };
  }

  // Refresh OpenRouter credit allowance metadata when applicable
  if (rec.provider === 'openrouter' && ctx.apiKey) {
    const keyMeta = await fetchOpenRouterKeyAllowance(ctx.apiKey);
    if (keyMeta) {
      rec.subscriptionAllowance = keyMeta.allowance;
      if (ctx.authMethod === 'oauth_account') {
        rec.connectedAccount = {
          label: keyMeta.accountLabel,
          email: rec.connectedAccount?.email || '',
          accountId: rec.connectedAccount?.accountId || '',
          organizationName: 'OpenRouter',
          planTier: keyMeta.planTier,
        };
      }
    }
  }

  // Step 1: Live Model Discovery
  let discoveredModels = rec.availableModels;
  const discovery = await discoverModelsWithContext(rec.provider, ctx);
  if (discovery.ok && discovery.models.length > 0) {
    discoveredModels = discovery.models;
    rec.availableModels = discovery.models;
  } else if (
    !discovery.ok &&
    (discovery.category === 'invalid_api_key' || discovery.category === 'token_expired')
  ) {
    rec.connectionStatus = 'error';
    rec.lastTestedAt = new Date().toISOString();
    rec.lastLatencyMs = Date.now() - startedAt;
    rec.lastError = discovery.error;
    rec.lastErrorCategory = discovery.category;
    rec.updatedAt = rec.lastTestedAt;
    saveVault(vault);
    return {
      ok: false,
      item: sanitizeRecord(rec),
      discoveredModels: rec.availableModels,
      latencyMs: rec.lastLatencyMs,
      error: discovery.error,
      errorCategory: discovery.category,
    };
  }

  // Step 2: Live Minimal Completion Check
  const targetModel = (
    overrides?.defaultModel?.trim() ||
    rec.defaultModel.trim() ||
    discoveredModels[0] ||
    ''
  ).trim();

  if (!targetModel) {
    const msg =
      'Model discovery did not return a default model. Enter a valid Default Model ID and test again.';
    rec.connectionStatus = 'error';
    rec.lastTestedAt = new Date().toISOString();
    rec.lastLatencyMs = Date.now() - startedAt;
    rec.lastError = msg;
    rec.lastErrorCategory = 'model_unavailable';
    rec.updatedAt = rec.lastTestedAt;
    saveVault(vault);
    return {
      ok: false,
      item: sanitizeRecord(rec),
      discoveredModels,
      latencyMs: rec.lastLatencyMs,
      error: msg,
      errorCategory: 'model_unavailable',
    };
  }

  const completionCheck = await runMinimalCompletionCheck({
    provider: rec.provider,
    ctx,
    model: targetModel,
  });

  const latencyMs = Date.now() - startedAt;
  const nowIso = new Date().toISOString();

  if (!completionCheck.ok) {
    rec.connectionStatus = 'error';
    rec.lastTestedAt = nowIso;
    rec.lastLatencyMs = latencyMs;
    rec.lastError = completionCheck.error;
    rec.lastErrorCategory = completionCheck.category;
    rec.updatedAt = nowIso;
    saveVault(vault);
    return {
      ok: false,
      item: sanitizeRecord(rec),
      discoveredModels,
      latencyMs,
      error: completionCheck.error,
      errorCategory: completionCheck.category,
    };
  }

  if (!rec.defaultModel) {
    rec.defaultModel = completionCheck.verifiedModel;
  }
  rec.connectionStatus = 'connected';
  rec.lastTestedAt = nowIso;
  rec.lastLatencyMs = latencyMs;
  rec.lastError = '';
  rec.lastErrorCategory = '';
  rec.updatedAt = nowIso;
  saveVault(vault);

  return {
    ok: true,
    item: sanitizeRecord(rec),
    discoveredModels,
    verifiedModel: completionCheck.verifiedModel,
    latencyMs,
  };
}

export async function discoverAndSaveIntegrationModels(
  id: string,
  overrides?: { apiKey?: string; baseUrl?: string }
): Promise<{
  ok: boolean;
  item: SanitizedIntegrationRecord | null;
  models: string[];
  error?: string;
  errorCategory?: ErrorCategory;
}> {
  const vault = loadVault();
  const idx = vault.items.findIndex((x) => x.id === id);
  if (idx < 0) {
    return { ok: false, item: null, models: [], error: 'Integration record not found.' };
  }
  const rec = vault.items[idx];
  const resolved = await resolveAuthContextWithRefresh(vault, rec, overrides);
  if (!resolved.ok) {
    return {
      ok: false,
      item: sanitizeRecord(rec),
      models: rec.availableModels,
      error: resolved.error,
      errorCategory: resolved.category,
    };
  }

  if (
    rec.provider === 'openai' &&
    resolved.ctx.authMethod === 'oauth_account' &&
    resolved.ctx.oauthMode === 'identity'
  ) {
    return {
      ok: false,
      item: sanitizeRecord(rec),
      models: [],
      error:
        'This Sign in with ChatGPT connection is Identity Only. Authorise ChatGPT Plan Usage to discover inference models.',
      errorCategory: 'subscription_ineligible',
    };
  }

  const res = await discoverModelsWithContext(rec.provider, resolved.ctx);
  if (!res.ok) {
    return {
      ok: false,
      item: sanitizeRecord(rec),
      models: rec.availableModels,
      error: res.error,
      errorCategory: res.category,
    };
  }

  rec.availableModels = res.models;
  if (!rec.defaultModel && res.models[0]) {
    rec.defaultModel = res.models[0];
  }
  rec.updatedAt = new Date().toISOString();
  saveVault(vault);
  return {
    ok: true,
    item: sanitizeRecord(rec),
    models: res.models,
  };
}

export async function getIntegrationModelsWithCapabilities(
  id: string,
  refresh = false
): Promise<{
  ok: boolean;
  models: ModelCapabilityInfo[];
  defaultModel: string;
  error?: string;
  errorCategory?: ErrorCategory;
}> {
  if (refresh) {
    const discovered = await discoverAndSaveIntegrationModels(id);
    if (!discovered.ok) {
      return {
        ok: false,
        models: discovered.item?.modelCapabilities || [],
        defaultModel: discovered.item?.defaultModel || '',
        error: discovered.error,
        errorCategory: discovered.errorCategory,
      };
    }
    return {
      ok: true,
      models: discovered.item?.modelCapabilities || [],
      defaultModel: discovered.item?.defaultModel || '',
    };
  }

  const existing = getAiIntegrationById(id);
  if (!existing) {
    return {
      ok: false,
      models: [],
      defaultModel: '',
      error: 'Integration not found.',
      errorCategory: 'provider_error',
    };
  }

  if (
    existing.availableModels.length === 0 &&
    (existing.hasApiKey || existing.hasOAuthTokens || existing.authMethod === 'server_endpoint') &&
    existing.billingMethod !== 'identity_only'
  ) {
    const discovered = await discoverAndSaveIntegrationModels(id);
    if (discovered.ok && discovered.item) {
      return {
        ok: true,
        models: discovered.item.modelCapabilities,
        defaultModel: discovered.item.defaultModel,
      };
    }
  }

  return {
    ok: true,
    models: existing.modelCapabilities,
    defaultModel: existing.defaultModel,
  };
}

// ------------------------------------------------------------------
// Real Advisory Chat & Live SSE Streaming for AI Website Studio
// ------------------------------------------------------------------
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);
const ALLOWED_DOC_MIME_TYPES = new Set([
  'text/plain',
  'text/markdown',
  'application/json',
  'text/csv',
  'text/css',
  'text/html',
]);
const MAX_ATTACHMENTS_PER_MESSAGE = 3;
const MAX_IMAGE_ATTACHMENT_BYTES = 4 * 1024 * 1024; // 4 MB
const MAX_DOC_ATTACHMENT_BYTES = 256 * 1024; // 256 KB

export interface ValidatedStudioAttachment {
  id: string;
  kind: 'image' | 'screenshot' | 'document';
  name: string;
  mimeType: string;
  sizeBytes: number;
  base64Data?: string;
  textContent?: string;
}

export function validateStudioAttachments(
  raw: unknown
): { ok: true; attachments: ValidatedStudioAttachment[] } | { ok: false; error: string } {
  if (raw === undefined || raw === null) return { ok: true, attachments: [] };
  if (!Array.isArray(raw)) {
    return { ok: false, error: 'Attachments must be provided as an array.' };
  }
  if (raw.length > MAX_ATTACHMENTS_PER_MESSAGE) {
    return {
      ok: false,
      error: `Maximum ${MAX_ATTACHMENTS_PER_MESSAGE} attachments are allowed per message.`,
    };
  }

  const out: ValidatedStudioAttachment[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      return { ok: false, error: 'Invalid attachment payload.' };
    }
    const rec = item as Record<string, unknown>;
    const kind =
      rec.kind === 'image' || rec.kind === 'screenshot' || rec.kind === 'document'
        ? rec.kind
        : null;
    if (!kind) {
      return { ok: false, error: 'Unsupported attachment kind.' };
    }
    const name =
      typeof rec.name === 'string'
        ? rec.name.replace(/[^a-zA-Z0-9._\-\s]/g, '').trim().slice(0, 120)
        : 'attachment';
    const mimeType = typeof rec.mimeType === 'string' ? rec.mimeType.trim().toLowerCase() : '';
    const data = typeof rec.data === 'string' ? rec.data : '';
    const id =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim().slice(0, 64)
        : `att-${crypto.randomBytes(4).toString('hex')}`;

    if (kind === 'image' || kind === 'screenshot') {
      if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
        return {
          ok: false,
          error: `Unsupported image type "${mimeType || 'unknown'}". Allowed: PNG, JPEG, WEBP, GIF.`,
        };
      }
      const prefixMatch = data.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
      if (!prefixMatch) {
        return { ok: false, error: `Invalid base64 image data for "${name}".` };
      }
      const b64 = prefixMatch[2];
      const decodedBytes = Math.floor((b64.length * 3) / 4);
      if (decodedBytes <= 0 || decodedBytes > MAX_IMAGE_ATTACHMENT_BYTES) {
        return {
          ok: false,
          error: `Image "${name}" exceeds the 4 MB attachment size limit.`,
        };
      }
      out.push({
        id,
        kind,
        name: name || 'reference-image.png',
        mimeType: prefixMatch[1],
        sizeBytes: decodedBytes,
        base64Data: b64,
      });
    } else {
      if (!ALLOWED_DOC_MIME_TYPES.has(mimeType)) {
        return {
          ok: false,
          error: `Unsupported document type "${mimeType || 'unknown'}". Allowed: TXT, MD, JSON, CSV, CSS, HTML.`,
        };
      }
      const byteLength = Buffer.byteLength(data, 'utf8');
      if (byteLength <= 0 || byteLength > MAX_DOC_ATTACHMENT_BYTES) {
        return {
          ok: false,
          error: `Document "${name}" exceeds the 256 KB text attachment limit.`,
        };
      }
      out.push({
        id,
        kind: 'document',
        name: name || 'document.txt',
        mimeType,
        sizeBytes: byteLength,
        textContent: data.slice(0, 48_000),
      });
    }
  }

  return { ok: true, attachments: out };
}

export interface StudioSelectedTargetRef {
  name: string;
  id: string;
  type: string;
  tag: string;
  pagePath: string;
  parentComponent?: string;
  isSharedGlobal?: boolean;
}

export interface StudioChatRequest {
  integrationId: string;
  model?: string;
  intelligenceLevel?: IntelligenceLevel;
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  pageLabel?: string;
  pagePath?: string;
  viewport?: string;
  selectedElement?: StudioSelectedTargetRef | null;
  selectedElements?: StudioSelectedTargetRef[];
  attachments?: ValidatedStudioAttachment[];
  systemPromptOverride?: string;
}

interface PreparedStudioCall {
  rec: StoredIntegrationRecord;
  ctx: ResolvedAuthContext;
  model: string;
  level: IntelligenceLevel;
  spec: IntelligenceLevelSpec;
  timeoutMs: number;
  systemPrompt: string;
  safeHistory: Array<{ role: 'user' | 'assistant'; text: string }>;
  cleanMessage: string;
  attachments: ValidatedStudioAttachment[];
}

export interface StudioCallError {
  ok: false;
  error: string;
  errorCategory: ErrorCategory;
  status: number;
  billingSwitchRequired?: boolean;
  currentBillingMethod?: string;
  alternativeConnections?: BillingSwitchAlternative[];
}

async function prepareStudioCall(
  req: StudioChatRequest
): Promise<{ ok: true; prepared: PreparedStudioCall } | StudioCallError> {
  const vault = loadVault();
  const rec = vault.items.find((x) => x.id === req.integrationId);

  if (!rec) {
    return {
      ok: false,
      error: 'Selected AI integration was not found. Configure a provider in AI Integrations.',
      errorCategory: 'provider_error',
      status: 404,
    };
  }

  if (!rec.enabled) {
    return {
      ok: false,
      error: `${rec.name} is currently disabled. Enable it in AI Integrations first.`,
      errorCategory: 'insufficient_permissions',
      status: 403,
    };
  }

  if (rec.connectionStatus !== 'connected') {
    const billingCtx = buildBillingSwitchPayload(rec, 'token_expired');
    return {
      ok: false,
      error: `${rec.name} is not verified as connected. Run Test Connection or Reconnect in AI Integrations first.`,
      errorCategory: 'insufficient_permissions',
      status: 403,
      ...billingCtx,
    };
  }

  // Strictly block inference on OpenAI SIWC Identity-Only connections — never silently fall back to paid API billing
  if (
    rec.provider === 'openai' &&
    inferDefaultAuthMethod(rec) === 'oauth_account' &&
    rec.oauthMode === 'identity'
  ) {
    const billingCtx = buildBillingSwitchPayload(rec, 'subscription_ineligible');
    return {
      ok: false,
      error:
        'This Sign in with ChatGPT connection only authorised Identity Sign-In, not ChatGPT plan usage. Reconnect with eligible Plan Usage permission or explicitly approve switching to an API key connection.',
      errorCategory: 'subscription_ineligible',
      status: 403,
      ...billingCtx,
    };
  }

  const resolved = await resolveAuthContextWithRefresh(vault, rec);
  if (!resolved.ok) {
    const billingCtx = buildBillingSwitchPayload(rec, resolved.category);
    return {
      ok: false,
      error: resolved.error,
      errorCategory: resolved.category,
      status: resolved.category === 'token_expired' ? 401 : 400,
      ...billingCtx,
    };
  }

  const model = (
    req.model?.trim() ||
    rec.defaultModel.trim() ||
    rec.availableModels[0] ||
    ''
  ).trim();
  if (!model) {
    return {
      ok: false,
      error: `No default model is selected for ${rec.name}. Choose a model in AI Integrations.`,
      errorCategory: 'model_unavailable',
      status: 400,
    };
  }

  const attachments = Array.isArray(req.attachments) ? req.attachments : [];
  const hasImageAttachments = attachments.some(
    (a) => a.kind === 'image' || a.kind === 'screenshot'
  );
  if (hasImageAttachments) {
    const caps = describeModelCapabilities(rec.provider, model);
    if (!caps.vision) {
      return {
        ok: false,
        error: `Model "${model}" does not support image/screenshot vision attachments. Switch to a Vision-capable model or remove image attachments.`,
        errorCategory: 'model_unavailable',
        status: 400,
      };
    }
  }

  const level: IntelligenceLevel = isValidIntelligenceLevel(req.intelligenceLevel)
    ? req.intelligenceLevel
    : 'medium';
  const spec = INTELLIGENCE_LEVEL_SPECS[level];

  const multiTargets = Array.isArray(req.selectedElements) && req.selectedElements.length > 0
    ? req.selectedElements
    : req.selectedElement
    ? [req.selectedElement]
    : [];

  const elementContext =
    multiTargets.length === 1
      ? [
          'Selected DOM Target:',
          `- Name: ${multiTargets[0].name}`,
          `- Stable ID / Selector: ${multiTargets[0].id}`,
          `- Type: ${multiTargets[0].type} (${multiTargets[0].tag})`,
          multiTargets[0].parentComponent
            ? `- Parent Component: ${multiTargets[0].parentComponent}`
            : null,
          multiTargets[0].isSharedGlobal
            ? '- Scope: Shared Global Component (changes affect all public pages)'
            : '- Scope: Page-Local Component',
          `- Page: ${multiTargets[0].pagePath}`,
        ]
          .filter(Boolean)
          .join('\n')
      : multiTargets.length > 1
      ? [
          `Selected DOM Targets (${multiTargets.length} multi-selected):`,
          ...multiTargets.map(
            (t, idx) =>
              `${idx + 1}. ${t.name} | ID: ${t.id} | Type: ${t.type} (${t.tag})${
                t.isSharedGlobal ? ' [Global Shared]' : ''
              }`
          ),
        ].join('\n')
      : 'Selected DOM Target: None (reviewing the full page).';

  const defaultSystemPrompt = [
    'You are the AI Website Studio design, copy, and architecture advisor inside the ReachWick admin dashboard.',
    spec.systemDirective,
    `Context Budget: ${spec.maxContextChars} chars · Validation Depth: ${spec.validationDepth} · Max Tool Steps: ${spec.maxToolSteps}.`,
    'Language Support: Understand and respond accurately to instructions written in English, Urdu (اردو), and Roman Urdu, replying naturally in the same language the administrator used.',
    `Active Website Page: ${req.pageLabel || 'Home'} (${req.pagePath || '/'}) · Viewport: ${req.viewport || 'Desktop'}.`,
    elementContext,
    'Provide clear, practical recommendations tailored specifically to the active page and selected element(s).',
    'Important boundary: You are operating in functional conversation mode only. Do not claim to have modified source code, applied visual edits to live files, run builds, or published changes.',
  ].join('\n\n');

  const systemPrompt =
    typeof req.systemPromptOverride === 'string' && req.systemPromptOverride.trim()
      ? req.systemPromptOverride.trim()
      : defaultSystemPrompt;

  const safeHistory = (req.history || [])
    .slice(-spec.historyLimit)
    .map((m) => ({
      role: m.role === 'assistant' ? ('assistant' as const) : ('user' as const),
      text: String(m.text || '').trim().slice(0, 4000),
    }))
    .filter((m) => m.text.length > 0);

  const docAttachments = attachments.filter((a) => a.kind === 'document' && a.textContent);
  const docSuffix =
    docAttachments.length > 0
      ? '\n\n--- Attached Reference Documents ---\n' +
        docAttachments
          .map(
            (doc) =>
              `[Document: ${doc.name} (${doc.mimeType})]\n${(doc.textContent || '').slice(
                0,
                Math.floor(spec.maxContextChars / 3)
              )}`
          )
          .join('\n\n')
      : '';

  const maxMsgLen = req.systemPromptOverride ? 18000 : 4000;
  const cleanMessage = `${req.message.trim().slice(0, maxMsgLen)}${docSuffix}`;

  return {
    ok: true,
    prepared: {
      rec,
      ctx: resolved.ctx,
      model,
      level,
      spec,
      timeoutMs: clampTimeoutMs(rec.timeoutMs),
      systemPrompt,
      safeHistory,
      cleanMessage,
      attachments,
    },
  };
}

function buildGeminiGenerationConfig(
  model: string,
  level: IntelligenceLevel,
  spec: IntelligenceLevelSpec
): Record<string, unknown> {
  const lower = model.toLowerCase();
  const cfg: Record<string, unknown> = {
    maxOutputTokens: spec.maxOutputTokens,
    temperature: spec.temperature,
  };

  const supportsThinkingLevel =
    (lower.includes('gemini-4') || lower.includes('gemini-3')) &&
    !lower.includes('image') &&
    !lower.includes('tts') &&
    !lower.includes('embedding');

  const supportsThinkingBudget =
    lower.includes('gemini-2.5') && !lower.includes('image') && !lower.includes('tts');

  if (supportsThinkingLevel) {
    if (level === 'medium') {
      cfg.thinkingConfig = { thinkingLevel: 'LOW' };
    } else if (level === 'advanced') {
      cfg.thinkingConfig = { thinkingLevel: 'MEDIUM' };
    } else if (level === 'max') {
      cfg.thinkingConfig = { thinkingLevel: 'HIGH' };
    }
  } else if (supportsThinkingBudget) {
    const isPro25 = lower.includes('pro');
    if (level === 'basic' && !isPro25) {
      cfg.thinkingConfig = { thinkingBudget: 0 };
    } else if (level === 'medium') {
      cfg.thinkingConfig = { thinkingBudget: 2048 };
    } else if (level === 'advanced') {
      cfg.thinkingConfig = { thinkingBudget: 8192 };
    } else if (level === 'max') {
      cfg.thinkingConfig = { thinkingBudget: 16384 };
    }
  }

  return cfg;
}

function buildGeminiUserParts(prepared: PreparedStudioCall): Array<Record<string, unknown>> {
  const parts: Array<Record<string, unknown>> = [{ text: prepared.cleanMessage }];
  for (const att of prepared.attachments) {
    if ((att.kind === 'image' || att.kind === 'screenshot') && att.base64Data) {
      parts.push({
        inlineData: {
          mimeType: att.mimeType,
          data: att.base64Data,
        },
      });
    }
  }
  return parts;
}

function buildAnthropicPayload(
  prepared: PreparedStudioCall,
  stream: boolean
): Record<string, unknown> {
  const lower = prepared.model.toLowerCase();
  const supportsThinking =
    lower.includes('3-7') ||
    lower.includes('3.7') ||
    lower.includes('sonnet-4') ||
    lower.includes('opus-4') ||
    lower.includes('haiku-4') ||
    lower.includes('claude-4');

  const imageAtts = prepared.attachments.filter(
    (a) => (a.kind === 'image' || a.kind === 'screenshot') && a.base64Data
  );
  const userContent =
    imageAtts.length > 0
      ? [
          ...imageAtts.map((att) => ({
            type: 'image',
            source: {
              type: 'base64',
              media_type: att.mimeType,
              data: att.base64Data,
            },
          })),
          { type: 'text', text: prepared.cleanMessage },
        ]
      : prepared.cleanMessage;

  const payload: Record<string, unknown> = {
    model: prepared.model,
    system: prepared.systemPrompt,
    messages: [
      ...prepared.safeHistory.map((m) => ({ role: m.role, content: m.text })),
      { role: 'user', content: userContent },
    ],
    stream,
  };

  // Enforce linked-organisation billing policy so Claude API never silently falls back to app billing
  if (prepared.ctx.authMethod === 'oauth_account' && prepared.ctx.anthropicUserProfileId) {
    payload.billing_policy = { bill_to: 'user_profile' };
  }

  if (supportsThinking && (prepared.level === 'advanced' || prepared.level === 'max')) {
    const budgetTokens = prepared.level === 'max' ? 10240 : 4096;
    const maxTokens = Math.max(prepared.spec.maxOutputTokens + budgetTokens, budgetTokens + 2048);
    payload.max_tokens = Math.min(maxTokens, 16384);
    payload.thinking = {
      type: 'enabled',
      budget_tokens: budgetTokens,
    };
  } else {
    payload.max_tokens = prepared.spec.maxOutputTokens;
    payload.temperature = prepared.spec.temperature;
  }

  return payload;
}

function buildOpenAiCompatiblePayload(
  prepared: PreparedStudioCall,
  stream: boolean
): Record<string, unknown> {
  const lower = prepared.model.toLowerCase();
  const provider = prepared.rec.provider;

  const isOpenAiReasoningFamily =
    provider === 'openai' && (/^o[134]/.test(lower) || lower.startsWith('gpt-5'));
  const supportsOpenAiReasoningEffort =
    isOpenAiReasoningFamily && !lower.startsWith('o1-mini') && !lower.startsWith('o1-preview');
  const isDeepSeekReasoner =
    provider === 'deepseek' && (lower.includes('reasoner') || lower.includes('r1'));
  const isOpenRouterOpenAiReasoning =
    provider === 'openrouter' && /^openai\/(o[134]|gpt-5)/.test(lower);

  const imageAtts = prepared.attachments.filter(
    (a) => (a.kind === 'image' || a.kind === 'screenshot') && a.base64Data
  );
  const userContent =
    imageAtts.length > 0
      ? [
          { type: 'text', text: prepared.cleanMessage },
          ...imageAtts.map((att) => ({
            type: 'image_url',
            image_url: {
              url: `data:${att.mimeType};base64,${att.base64Data}`,
            },
          })),
        ]
      : prepared.cleanMessage;

  const payload: Record<string, unknown> = {
    model: prepared.model,
    messages: [
      { role: 'system', content: prepared.systemPrompt },
      ...prepared.safeHistory.map((m) => ({ role: m.role, content: m.text })),
      { role: 'user', content: userContent },
    ],
    stream,
  };

  if (isOpenAiReasoningFamily) {
    const reasoningHeadroom =
      prepared.level === 'max'
        ? 8192
        : prepared.level === 'advanced'
        ? 4096
        : prepared.level === 'medium'
        ? 2048
        : 1024;
    payload.max_completion_tokens = Math.min(
      prepared.spec.maxOutputTokens + reasoningHeadroom,
      16384
    );
    if (supportsOpenAiReasoningEffort) {
      payload.reasoning_effort =
        prepared.level === 'max'
          ? 'high'
          : prepared.level === 'advanced'
          ? 'medium'
          : 'low';
    }
  } else if (isDeepSeekReasoner || isOpenRouterOpenAiReasoning) {
    payload.max_tokens = prepared.spec.maxOutputTokens;
  } else {
    payload.max_tokens = prepared.spec.maxOutputTokens;
    payload.temperature = prepared.spec.temperature;
  }

  return payload;
}

export async function executeStudioAdvisoryChat(
  req: StudioChatRequest
): Promise<
  | {
      ok: true;
      reply: string;
      provider: AiIntegrationProvider;
      model: string;
      latencyMs: number;
      authMethod: AiAuthMethod;
      billingMethodLabel: string;
    }
  | StudioCallError
> {
  const startedAt = Date.now();
  const prep = await prepareStudioCall(req);
  if (!prep.ok) return prep;
  const p = prep.prepared;

  try {
    if (p.rec.provider === 'gemini') {
      const cleanModel = p.model.replace(/^models\//, '');
      const url = `${p.ctx.baseUrl}/models/${encodeURIComponent(cleanModel)}:generateContent`;
      const contents = [
        ...p.safeHistory.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.text }],
        })),
        { role: 'user', parts: buildGeminiUserParts(p) },
      ];

      const res = await fetchWithTimeout(
        url,
        {
          method: 'POST',
          headers: buildProviderHeaders('gemini', p.ctx),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: p.systemPrompt }] },
            contents,
            generationConfig: buildGeminiGenerationConfig(cleanModel, p.level, p.spec),
          }),
        },
        p.timeoutMs
      );
      const raw = await res.text();
      if (!res.ok) {
        const classified = classifyHttpError(res.status, raw, cleanModel, p.ctx.authMethod);
        return {
          ok: false,
          error: classified.message,
          errorCategory: classified.category,
          status: res.status >= 400 && res.status < 600 ? res.status : 502,
          ...buildBillingSwitchPayload(p.rec, classified.category),
        };
      }
      const parsed = JSON.parse(raw) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
      };
      const reply = (
        parsed.candidates?.[0]?.content?.parts
          ?.filter((part) => !part.thought)
          .map((part) => part.text || '')
          .join('') || ''
      ).trim();

      if (!reply) {
        return {
          ok: false,
          error: 'Google Gemini returned an empty response.',
          errorCategory: 'provider_error',
          status: 502,
        };
      }

      return {
        ok: true,
        reply,
        provider: p.rec.provider,
        model: cleanModel,
        latencyMs: Date.now() - startedAt,
        authMethod: p.ctx.authMethod,
        billingMethodLabel: getBillingMethodLabel(p.ctx.billingMethod),
      };
    }

    if (p.rec.provider === 'anthropic') {
      const url = `${p.ctx.baseUrl}/messages`;
      const res = await fetchWithTimeout(
        url,
        {
          method: 'POST',
          headers: buildProviderHeaders('anthropic', p.ctx),
          body: JSON.stringify(buildAnthropicPayload(p, false)),
        },
        p.timeoutMs
      );
      const raw = await res.text();
      if (!res.ok) {
        const classified = classifyHttpError(res.status, raw, p.model, p.ctx.authMethod);
        return {
          ok: false,
          error: classified.message,
          errorCategory: classified.category,
          status: res.status >= 400 && res.status < 600 ? res.status : 502,
          ...buildBillingSwitchPayload(p.rec, classified.category),
        };
      }
      const parsed = JSON.parse(raw) as {
        content?: Array<{ type?: string; text?: string }>;
      };
      const reply = (
        parsed.content
          ?.filter((c) => c.type === 'text')
          .map((c) => c.text || '')
          .join('\n') || ''
      ).trim();

      if (!reply) {
        return {
          ok: false,
          error: 'Anthropic Claude returned an empty response.',
          errorCategory: 'provider_error',
          status: 502,
        };
      }

      return {
        ok: true,
        reply,
        provider: p.rec.provider,
        model: p.model,
        latencyMs: Date.now() - startedAt,
        authMethod: p.ctx.authMethod,
        billingMethodLabel: getBillingMethodLabel(p.ctx.billingMethod),
      };
    }

    const baseForChat =
      p.rec.provider === 'ollama' && !p.ctx.baseUrl.endsWith('/v1')
        ? `${p.ctx.baseUrl}/v1`
        : p.ctx.baseUrl;
    const url = `${baseForChat}/chat/completions`;
    const res = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: buildProviderHeaders(p.rec.provider, p.ctx),
        body: JSON.stringify(buildOpenAiCompatiblePayload(p, false)),
      },
      p.timeoutMs
    );
    const raw = await res.text();
    if (!res.ok) {
      const classified = classifyHttpError(res.status, raw, p.model, p.ctx.authMethod);
      return {
        ok: false,
        error: classified.message,
        errorCategory: classified.category,
        status: res.status >= 400 && res.status < 600 ? res.status : 502,
        ...buildBillingSwitchPayload(p.rec, classified.category),
      };
    }

    const parsed = JSON.parse(raw) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const reply = (parsed.choices?.[0]?.message?.content || '').trim();
    if (!reply) {
      return {
        ok: false,
        error: `${p.rec.name} returned an empty response.`,
        errorCategory: 'provider_error',
        status: 502,
      };
    }

    return {
      ok: true,
      reply,
      provider: p.rec.provider,
      model: p.model,
      latencyMs: Date.now() - startedAt,
      authMethod: p.ctx.authMethod,
      billingMethodLabel: getBillingMethodLabel(p.ctx.billingMethod),
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      error: isAbort
        ? 'Request timed out waiting for the AI provider.'
        : `Network error calling ${p.rec.name}: ${err instanceof Error ? err.message : 'Unknown error'}`,
      errorCategory: 'network_error',
      status: 504,
    };
  }
}

export interface StudioStreamCallbacks {
  onMeta: (meta: {
    provider: AiIntegrationProvider;
    providerLabel: string;
    model: string;
    intelligenceLevel: IntelligenceLevel;
    authMethod: AiAuthMethod;
    billingMethodLabel: string;
  }) => void;
  onDelta: (text: string) => void;
  onDone: (info: {
    provider: AiIntegrationProvider;
    model: string;
    latencyMs: number;
    streamed: boolean;
  }) => void;
  onError: (err: {
    error: string;
    errorCategory: ErrorCategory;
    status: number;
    billingSwitchRequired?: boolean;
    currentBillingMethod?: string;
    alternativeConnections?: BillingSwitchAlternative[];
  }) => void;
}

async function consumeSseLines(
  body: ReadableStream<Uint8Array>,
  onDataLine: (dataStr: string) => void,
  signal: AbortSignal
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  try {
    while (true) {
      if (signal.aborted) break;
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith(':')) continue;
        if (trimmed.startsWith('data:')) {
          const payload = trimmed.slice(5).trim();
          if (payload && payload !== '[DONE]') {
            onDataLine(payload);
          }
        }
      }
    }

    if (!signal.aborted && buffer.trim().startsWith('data:')) {
      const payload = buffer.trim().slice(5).trim();
      if (payload && payload !== '[DONE]') {
        onDataLine(payload);
      }
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // Ignore lock release errors
    }
  }
}

export async function streamStudioAdvisoryChat(
  req: StudioChatRequest,
  callbacks: StudioStreamCallbacks,
  externalSignal?: AbortSignal
): Promise<void> {
  const startedAt = Date.now();
  const prep = await prepareStudioCall(req);
  if (!prep.ok) {
    callbacks.onError(prep);
    return;
  }

  const p = prep.prepared;
  const cleanModel = p.rec.provider === 'gemini' ? p.model.replace(/^models\//, '') : p.model;

  callbacks.onMeta({
    provider: p.rec.provider,
    providerLabel: p.rec.name,
    model: cleanModel,
    intelligenceLevel: p.level,
    authMethod: p.ctx.authMethod,
    billingMethodLabel: getBillingMethodLabel(p.ctx.billingMethod),
  });

  const controller = new AbortController();
  const timeoutTimer = setTimeout(() => controller.abort(), Math.max(p.timeoutMs, 15_000));

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutTimer);
      return;
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  let receivedAnyText = false;

  try {
    if (p.rec.provider === 'gemini') {
      const url = `${p.ctx.baseUrl}/models/${encodeURIComponent(cleanModel)}:streamGenerateContent?alt=sse`;
      const contents = [
        ...p.safeHistory.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.text }],
        })),
        { role: 'user', parts: buildGeminiUserParts(p) },
      ];

      const res = await fetch(url, {
        method: 'POST',
        headers: buildProviderHeaders('gemini', p.ctx),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: p.systemPrompt }] },
          contents,
          generationConfig: buildGeminiGenerationConfig(cleanModel, p.level, p.spec),
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const raw = await res.text();
        const classified = classifyHttpError(res.status, raw, cleanModel, p.ctx.authMethod);
        callbacks.onError({
          error: classified.message,
          errorCategory: classified.category,
          status: res.status >= 400 && res.status < 600 ? res.status : 502,
          ...buildBillingSwitchPayload(p.rec, classified.category),
        });
        return;
      }

      if (!res.body) {
        callbacks.onError({
          error: 'Google Gemini did not return a readable stream.',
          errorCategory: 'provider_error',
          status: 502,
        });
        return;
      }

      await consumeSseLines(
        res.body,
        (dataStr) => {
          try {
            const parsed = JSON.parse(dataStr) as {
              candidates?: Array<{
                content?: { parts?: Array<{ text?: string; thought?: boolean }> };
              }>;
            };
            const parts = parsed.candidates?.[0]?.content?.parts ?? [];
            for (const part of parts) {
              if (!part.thought && typeof part.text === 'string' && part.text.length > 0) {
                receivedAnyText = true;
                callbacks.onDelta(part.text);
              }
            }
          } catch {
            // Skip malformed SSE chunk
          }
        },
        controller.signal
      );

      if (!controller.signal.aborted) {
        if (!receivedAnyText) {
          callbacks.onError({
            error: 'Google Gemini returned an empty response.',
            errorCategory: 'provider_error',
            status: 502,
          });
          return;
        }
        callbacks.onDone({
          provider: p.rec.provider,
          model: cleanModel,
          latencyMs: Date.now() - startedAt,
          streamed: true,
        });
      }
      return;
    }

    if (p.rec.provider === 'anthropic') {
      const url = `${p.ctx.baseUrl}/messages`;
      const res = await fetch(url, {
        method: 'POST',
        headers: buildProviderHeaders('anthropic', p.ctx),
        body: JSON.stringify(buildAnthropicPayload(p, true)),
        signal: controller.signal,
      });

      if (!res.ok) {
        const raw = await res.text();
        const classified = classifyHttpError(res.status, raw, p.model, p.ctx.authMethod);
        callbacks.onError({
          error: classified.message,
          errorCategory: classified.category,
          status: res.status >= 400 && res.status < 600 ? res.status : 502,
          ...buildBillingSwitchPayload(p.rec, classified.category),
        });
        return;
      }

      if (!res.body) {
        callbacks.onError({
          error: 'Anthropic Claude did not return a readable stream.',
          errorCategory: 'provider_error',
          status: 502,
        });
        return;
      }

      let streamError: string | null = null;
      await consumeSseLines(
        res.body,
        (dataStr) => {
          try {
            const parsed = JSON.parse(dataStr) as {
              type?: string;
              delta?: { type?: string; text?: string };
              error?: { message?: string };
            };
            if (parsed.type === 'content_block_delta' && parsed.delta?.type === 'text_delta') {
              const chunk = parsed.delta.text || '';
              if (chunk) {
                receivedAnyText = true;
                callbacks.onDelta(chunk);
              }
            } else if (parsed.type === 'error' && parsed.error?.message) {
              streamError = parsed.error.message;
            }
          } catch {
            // Skip malformed SSE chunk
          }
        },
        controller.signal
      );

      if (!controller.signal.aborted) {
        if (streamError) {
          callbacks.onError({
            error: streamError,
            errorCategory: 'provider_error',
            status: 502,
          });
          return;
        }
        if (!receivedAnyText) {
          callbacks.onError({
            error: 'Anthropic Claude returned an empty response.',
            errorCategory: 'provider_error',
            status: 502,
          });
          return;
        }
        callbacks.onDone({
          provider: p.rec.provider,
          model: p.model,
          latencyMs: Date.now() - startedAt,
          streamed: true,
        });
      }
      return;
    }

    // OpenAI (API Key & SIWC), DeepSeek, OpenRouter (API Key & PKCE), Groq, Mistral, Ollama, Custom
    const baseForChat =
      p.rec.provider === 'ollama' && !p.ctx.baseUrl.endsWith('/v1')
        ? `${p.ctx.baseUrl}/v1`
        : p.ctx.baseUrl;
    const url = `${baseForChat}/chat/completions`;
    const res = await fetch(url, {
      method: 'POST',
      headers: buildProviderHeaders(p.rec.provider, p.ctx),
      body: JSON.stringify(buildOpenAiCompatiblePayload(p, true)),
      signal: controller.signal,
    });

    if (!res.ok) {
      const raw = await res.text();
      const classified = classifyHttpError(res.status, raw, p.model, p.ctx.authMethod);
      callbacks.onError({
        error: classified.message,
        errorCategory: classified.category,
        status: res.status >= 400 && res.status < 600 ? res.status : 502,
        ...buildBillingSwitchPayload(p.rec, classified.category),
      });
      return;
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('application/json')) {
      const raw = await res.text();
      const parsed = JSON.parse(raw) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = (parsed.choices?.[0]?.message?.content || '').trim();
      if (!text) {
        callbacks.onError({
          error: `${p.rec.name} returned an empty response.`,
          errorCategory: 'provider_error',
          status: 502,
        });
        return;
      }
      callbacks.onDelta(text);
      callbacks.onDone({
        provider: p.rec.provider,
        model: p.model,
        latencyMs: Date.now() - startedAt,
        streamed: false,
      });
      return;
    }

    if (!res.body) {
      callbacks.onError({
        error: `${p.rec.name} did not return a readable stream.`,
        errorCategory: 'provider_error',
        status: 502,
      });
      return;
    }

    let streamError: string | null = null;
    await consumeSseLines(
      res.body,
      (dataStr) => {
        try {
          const parsed = JSON.parse(dataStr) as {
            choices?: Array<{ delta?: { content?: string }; message?: { content?: string } }>;
            error?: { message?: string };
          };
          if (parsed.error?.message) {
            streamError = parsed.error.message;
            return;
          }
          const chunk =
            parsed.choices?.[0]?.delta?.content ?? parsed.choices?.[0]?.message?.content ?? '';
          if (typeof chunk === 'string' && chunk.length > 0) {
            receivedAnyText = true;
            callbacks.onDelta(chunk);
          }
        } catch {
          // Skip malformed SSE chunk
        }
      },
      controller.signal
    );

    if (!controller.signal.aborted) {
      if (streamError) {
        callbacks.onError({
          error: streamError,
          errorCategory: 'provider_error',
          status: 502,
        });
        return;
      }
      if (!receivedAnyText) {
        callbacks.onError({
          error: `${p.rec.name} returned an empty response.`,
          errorCategory: 'provider_error',
          status: 502,
        });
        return;
      }
      callbacks.onDone({
        provider: p.rec.provider,
        model: p.model,
        latencyMs: Date.now() - startedAt,
        streamed: true,
      });
    }
  } catch (err) {
    if (externalSignal?.aborted) {
      return;
    }
    const isAbort = err instanceof Error && err.name === 'AbortError';
    callbacks.onError({
      error: isAbort
        ? 'Request timed out waiting for the AI provider.'
        : `Network error calling ${p.rec.name}: ${err instanceof Error ? err.message : 'Unknown error'}`,
      errorCategory: 'network_error',
      status: 504,
    });
  } finally {
    clearTimeout(timeoutTimer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}
