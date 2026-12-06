import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Server,
  ShieldCheck,
  Star,
  Trash2,
  Unlink,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import { auth } from '../../lib/firebase';
import {
  deleteAiIntegrationMetadataFromFirestore,
  syncAiIntegrationMetadataToFirestore,
} from '../../lib/cmsService';
import type {
  AiAuthMethod,
  AiIntegrationErrorCategory,
  AiIntegrationProvider,
  AiIntegrationRecord,
  AiOAuthFlowMode,
  AiTokenStatus,
  OAuthProviderReadiness,
  ProviderCatalogItem,
} from '../../types/cms';
import { ThemeSelect, type ThemeSelectOption } from '../../components/ThemeSelect';

type OAuthSupportedProvider = 'openai' | 'gemini' | 'anthropic' | 'openrouter';

const FALLBACK_CATALOG: ProviderCatalogItem[] = [
  {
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
    suggestedDefaultModel: 'gpt-4o-mini',
    envKeyName: 'OPENAI_API_KEY',
  },
  {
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
    suggestedDefaultModel: 'gemini-2.5-flash',
    envKeyName: 'GEMINI_API_KEY',
  },
  {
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
    suggestedDefaultModel: 'claude-3-5-haiku-latest',
    envKeyName: 'ANTHROPIC_API_KEY',
  },
  {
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
    suggestedDefaultModel: 'openai/gpt-4o-mini',
    envKeyName: 'OPENROUTER_API_KEY',
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    description: 'DeepSeek Chat and Reasoner API (API key authentication)',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    requiresCustomBaseUrl: false,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: false,
    supportsApiKeyAuth: true,
    suggestedDefaultModel: 'deepseek-chat',
    envKeyName: 'DEEPSEEK_API_KEY',
  },
  {
    id: 'groq',
    label: 'Groq',
    description: 'Groq low-latency inference API (API key authentication)',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    requiresCustomBaseUrl: false,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: false,
    supportsApiKeyAuth: true,
    suggestedDefaultModel: 'llama-3.3-70b-versatile',
    envKeyName: 'GROQ_API_KEY',
  },
  {
    id: 'mistral',
    label: 'Mistral AI',
    description: 'Mistral, Codestral, Magistral, and Pixtral API (API key authentication)',
    defaultBaseUrl: 'https://api.mistral.ai/v1',
    requiresCustomBaseUrl: false,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: false,
    supportsApiKeyAuth: true,
    suggestedDefaultModel: 'mistral-small-latest',
    envKeyName: 'MISTRAL_API_KEY',
  },
  {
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
    suggestedDefaultModel: 'llama3.2',
  },
  {
    id: 'custom',
    label: 'Custom OpenAI-Compatible API',
    description: 'Any HTTPS OpenAI-compatible provider endpoint',
    defaultBaseUrl: '',
    requiresCustomBaseUrl: true,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: false,
    supportsApiKeyAuth: true,
    suggestedDefaultModel: '',
  },
];

const ERROR_CATEGORY_LABELS: Record<AiIntegrationErrorCategory, string> = {
  '': 'Connection Error',
  invalid_api_key: 'Invalid Credentials',
  insufficient_permissions: 'Insufficient Permissions',
  quota_exceeded: 'Quota / Allowance Limit',
  model_unavailable: 'Model Unavailable',
  invalid_endpoint: 'Invalid Endpoint',
  network_error: 'Network Error',
  provider_error: 'Provider Error',
  token_expired: 'OAuth Token Expired',
  subscription_ineligible: 'Subscription Not Eligible',
  billing_approval_required: 'Billing Switch Approval Needed',
};

interface EditorFormState {
  mode: 'create' | 'edit';
  id?: string;
  provider: AiIntegrationProvider;
  authMethod: AiAuthMethod;
  name: string;
  enabled: boolean;
  baseUrl: string;
  timeoutMs: number;
  apiKey: string;
  clearApiKey: boolean;
  defaultModel: string;
  availableModels: string[];
  existingHasKey: boolean;
  existingKeySource: AiIntegrationRecord['keySource'];
  existingKeyHint: string;
  gcpProjectId: string;
  gcpLocation: string;
  anthropicUserProfileId: string;
}

interface ConnectAccountModalState {
  provider: OAuthSupportedProvider;
  integrationId?: string;
  name: string;
  mode: AiOAuthFlowMode;
  gcpProjectId: string;
  gcpLocation: string;
  anthropicUserProfileId: string;
}

function isOAuthProvider(provider: AiIntegrationProvider): provider is OAuthSupportedProvider {
  return (
    provider === 'openai' ||
    provider === 'gemini' ||
    provider === 'anthropic' ||
    provider === 'openrouter'
  );
}

function formatTimestamp(iso: string): string {
  if (!iso) return 'Never tested';
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return 'Never tested';
    return dt.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Never tested';
  }
}

function formatAuthMethodLabel(method: AiAuthMethod, oauthMode?: AiOAuthFlowMode): string {
  if (method === 'oauth_account') {
    if (oauthMode === 'pkce_key') return 'Account OAuth (PKCE Key)';
    if (oauthMode === 'plan_usage') return 'Sign in with ChatGPT (Plan Usage)';
    if (oauthMode === 'identity') return 'Sign in with ChatGPT (Identity Only)';
    if (oauthMode === 'vertex_ai') return 'Google Cloud OAuth (Vertex AI)';
    if (oauthMode === 'generative_language') return 'Google Cloud OAuth (Gemini API)';
    if (oauthMode === 'linked_billing') return 'Claude Platform OAuth (Linked Org)';
    return 'Connected Account (OAuth)';
  }
  if (method === 'server_endpoint') return 'Authorised Server Endpoint';
  return 'API Key';
}

function formatTokenStatusText(status: AiTokenStatus, expiresAt: string): {
  label: string;
  tone: 'emerald' | 'amber' | 'red' | 'neutral';
} {
  if (status === 'not_applicable') {
    return { label: 'N/A (Static Credential)', tone: 'neutral' };
  }
  if (status === 'non_expiring') {
    return { label: 'Non-expiring PKCE Key', tone: 'emerald' };
  }
  if (status === 'expired') {
    return { label: 'Expired — Reconnect or Refresh', tone: 'red' };
  }
  if (status === 'expiring_soon') {
    return {
      label: expiresAt ? `Expiring soon (${formatTimestamp(expiresAt)})` : 'Expiring soon',
      tone: 'amber',
    };
  }
  return {
    label: expiresAt ? `Valid until ${formatTimestamp(expiresAt)}` : 'Active OAuth Token',
    tone: 'emerald',
  };
}

export function AdminAiIntegrations() {
  const [catalog, setCatalog] = useState<ProviderCatalogItem[]>(FALLBACK_CATALOG);
  const [oauthReadiness, setOAuthReadiness] = useState<
    Partial<Record<OAuthSupportedProvider, OAuthProviderReadiness>>
  >({});
  const [items, setItems] = useState<AiIntegrationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [testingId, setTestingId] = useState<string | null>(null);
  const [discoveringId, setDiscoveringId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [disconnectingId, setDisconnectingId] = useState<string | null>(null);
  const [settingDefaultId, setSettingDefaultId] = useState<string | null>(null);
  const [refreshingTokenId, setRefreshingTokenId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [bannerMessage, setBannerMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // API Key / Endpoint modal
  const [editor, setEditor] = useState<EditorFormState | null>(null);
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [savingEditor, setSavingEditor] = useState(false);
  const [savingAndTesting, setSavingAndTesting] = useState(false);
  const [discoveringInModal, setDiscoveringInModal] = useState(false);
  const [editorError, setEditorError] = useState('');

  // Official OAuth Account Connection modal
  const [oauthModal, setOAuthModal] = useState<ConnectAccountModalState | null>(null);
  const [launchingOAuth, setLaunchingOAuth] = useState(false);
  const [oauthModalError, setOAuthModalError] = useState('');

  const catalogById = useMemo(() => {
    const map = new Map<AiIntegrationProvider, ProviderCatalogItem>();
    for (const entry of catalog) {
      map.set(entry.id, entry);
    }
    return map;
  }, [catalog]);

  const getAuthHeaders = useCallback(async () => {
    const token = await auth.currentUser?.getIdToken();
    if (!token) {
      throw new Error('Your admin session expired. Please sign in again.');
    }
    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  }, []);

  const fetchIntegrations = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/ai-integrations', { headers });
      const data = (await res.json()) as {
        catalog?: ProviderCatalogItem[];
        oauthReadiness?: Partial<Record<OAuthSupportedProvider, OAuthProviderReadiness>>;
        items?: AiIntegrationRecord[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || `Failed to load AI integrations (HTTP ${res.status}).`);
      }
      if (Array.isArray(data.catalog) && data.catalog.length > 0) {
        setCatalog(data.catalog);
      }
      if (data.oauthReadiness && typeof data.oauthReadiness === 'object') {
        setOAuthReadiness(data.oauthReadiness);
      }
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load AI integrations.');
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    void fetchIntegrations();
  }, [fetchIntegrations]);

  // Listen for official OAuth popup callback messages
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin || '';
      if (
        origin !== window.location.origin &&
        !origin.endsWith('.run.app') &&
        !origin.includes('localhost')
      ) {
        return;
      }

      const payload = event.data as
        | {
            type?: string;
            provider?: string;
            integrationId?: string;
            accountLabel?: string;
            error?: string;
          }
        | undefined;

      if (!payload || typeof payload !== 'object') return;

      if (payload.type === 'REACHWICK_AI_OAUTH_SUCCESS') {
        setOAuthModal(null);
        setOAuthModalError('');
        setLaunchingOAuth(false);
        setBannerMessage({
          type: 'success',
          text: `Connected ${payload.accountLabel || payload.provider || 'account'} via official OAuth.`,
        });
        void fetchIntegrations();
      } else if (payload.type === 'REACHWICK_AI_OAUTH_ERROR') {
        setLaunchingOAuth(false);
        const msg = payload.error || 'OAuth authorisation was cancelled or rejected.';
        setOAuthModalError(msg);
        setBannerMessage({ type: 'error', text: msg });
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [fetchIntegrations]);

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      // Ignore clipboard permission denial
    }
  };

  const openConnectAccountModal = (
    provider: OAuthSupportedProvider,
    existing?: AiIntegrationRecord
  ) => {
    const def = catalogById.get(provider);
    const readiness = oauthReadiness[provider];
    let defaultMode: AiOAuthFlowMode = 'pkce_key';
    if (provider === 'openai') {
      defaultMode = existing?.oauthMode
        ? existing.oauthMode
        : readiness?.planUsageEligible
        ? 'plan_usage'
        : 'identity';
    } else if (provider === 'gemini') {
      defaultMode = existing?.oauthMode || 'generative_language';
    } else if (provider === 'anthropic') {
      defaultMode = 'linked_billing';
    } else if (provider === 'openrouter') {
      defaultMode = 'pkce_key';
    }

    setOAuthModalError('');
    setOAuthModal({
      provider,
      integrationId: existing?.id,
      name: existing?.name || `${def?.label || provider} Account`,
      mode: defaultMode,
      gcpProjectId: existing?.gcpProjectId || '',
      gcpLocation: existing?.gcpLocation || 'us-central1',
      anthropicUserProfileId: existing?.anthropicUserProfileId || '',
    });
  };

  const handleStartOAuthPopup = async () => {
    if (!oauthModal) return;
    setLaunchingOAuth(true);
    setOAuthModalError('');
    setBannerMessage(null);

    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/ai-integrations/oauth/start', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          provider: oauthModal.provider,
          mode: oauthModal.mode,
          integrationId: oauthModal.integrationId,
          name: oauthModal.name.trim(),
          gcpProjectId: oauthModal.gcpProjectId.trim() || undefined,
          gcpLocation: oauthModal.gcpLocation.trim() || undefined,
          anthropicUserProfileId: oauthModal.anthropicUserProfileId.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        authUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.authUrl) {
        setOAuthModalError(data.error || `Failed to start OAuth flow (HTTP ${res.status}).`);
        setLaunchingOAuth(false);
        return;
      }

      // Open the OAuth provider's authorization URL directly in a popup (required for iframe preview)
      const popup = window.open(
        data.authUrl,
        `reachwick_oauth_${oauthModal.provider}`,
        'width=620,height=740,noopener=no,noreferrer=no'
      );

      if (!popup) {
        setOAuthModalError(
          'Your browser blocked the authorisation popup. Allow popups for this site and click Authorise again.'
        );
        setLaunchingOAuth(false);
        return;
      }

      // Detect if user manually closes the popup without completing OAuth
      const poll = window.setInterval(() => {
        if (popup.closed) {
          window.clearInterval(poll);
          setLaunchingOAuth(false);
        }
      }, 600);
    } catch (err) {
      setOAuthModalError(err instanceof Error ? err.message : 'Unable to start OAuth flow.');
      setLaunchingOAuth(false);
    }
  };

  const openCreateApiKeyModal = (provider: AiIntegrationProvider) => {
    const def = catalogById.get(provider) || FALLBACK_CATALOG[0];
    const authMethod: AiAuthMethod = provider === 'ollama' ? 'server_endpoint' : 'api_key';
    setEditorError('');
    setShowKeyInput(false);
    setEditor({
      mode: 'create',
      provider,
      authMethod,
      name:
        provider === 'ollama'
          ? 'Ollama Server Endpoint'
          : `${def.label}${def.supportsAccountAuth ? ' (API Key)' : ''}`,
      enabled: true,
      baseUrl: def.defaultBaseUrl,
      timeoutMs: 45000,
      apiKey: '',
      clearApiKey: false,
      defaultModel: def.suggestedDefaultModel,
      availableModels: [],
      existingHasKey: false,
      existingKeySource: 'none',
      existingKeyHint: '',
      gcpProjectId: '',
      gcpLocation: 'us-central1',
      anthropicUserProfileId: '',
    });
  };

  const openEditModal = (item: AiIntegrationRecord) => {
    setEditorError('');
    setShowKeyInput(false);
    setEditor({
      mode: 'edit',
      id: item.id,
      provider: item.provider,
      authMethod: item.authMethod,
      name: item.name,
      enabled: item.enabled,
      baseUrl: item.baseUrl,
      timeoutMs: item.timeoutMs || 45000,
      apiKey: '',
      clearApiKey: false,
      defaultModel: item.defaultModel,
      availableModels: item.availableModels,
      existingHasKey: item.hasApiKey,
      existingKeySource: item.keySource,
      existingKeyHint: item.keyHint,
      gcpProjectId: item.gcpProjectId || '',
      gcpLocation: item.gcpLocation || 'us-central1',
      anthropicUserProfileId: item.anthropicUserProfileId || '',
    });
  };

  const handleProviderChangeInModal = (nextProviderStr: string) => {
    const nextProvider = nextProviderStr as AiIntegrationProvider;
    const def = catalogById.get(nextProvider);
    if (!def) return;
    setEditor((prev) =>
      prev
        ? {
            ...prev,
            provider: nextProvider,
            authMethod: nextProvider === 'ollama' ? 'server_endpoint' : 'api_key',
            name:
              nextProvider === 'ollama'
                ? 'Ollama Server Endpoint'
                : `${def.label}${def.supportsAccountAuth ? ' (API Key)' : ''}`,
            baseUrl: def.defaultBaseUrl,
            defaultModel: def.suggestedDefaultModel,
            availableModels: [],
          }
        : null
    );
  };

  const upsertFromEditor = async (runLiveTestAfter: boolean) => {
    if (!editor) return;
    setEditorError('');
    setBannerMessage(null);

    const def = catalogById.get(editor.provider);
    if (def?.requiresCustomBaseUrl && !editor.baseUrl.trim()) {
      setEditorError(
        editor.provider === 'ollama'
          ? 'An authorised HTTPS Ollama server endpoint URL is required.'
          : 'An HTTPS API Endpoint URL is required for Custom OpenAI-compatible API.'
      );
      return;
    }
    if (!editor.name.trim()) {
      setEditorError('Please enter a display name for this connection.');
      return;
    }

    if (runLiveTestAfter) {
      setSavingAndTesting(true);
    } else {
      setSavingEditor(true);
    }

    try {
      const headers = await getAuthHeaders();
      const payload: Record<string, unknown> = {
        provider: editor.provider,
        authMethod: editor.authMethod,
        name: editor.name.trim(),
        enabled: editor.enabled,
        baseUrl: editor.baseUrl.trim(),
        timeoutMs: Math.min(120000, Math.max(5000, Math.round(editor.timeoutMs || 45000))),
        defaultModel: editor.defaultModel.trim(),
        availableModels: editor.availableModels,
      };
      if (editor.authMethod === 'oauth_account') {
        payload.gcpProjectId = editor.gcpProjectId.trim();
        payload.gcpLocation = editor.gcpLocation.trim();
        payload.anthropicUserProfileId = editor.anthropicUserProfileId.trim();
      } else if (editor.clearApiKey) {
        payload.clearApiKey = true;
      } else if (editor.apiKey.trim()) {
        payload.apiKey = editor.apiKey.trim();
      }

      const endpoint =
        editor.mode === 'edit' && editor.id
          ? `/api/ai-integrations/${encodeURIComponent(editor.id)}`
          : '/api/ai-integrations';
      const method = editor.mode === 'edit' && editor.id ? 'PUT' : 'POST';

      const saveRes = await fetch(endpoint, {
        method,
        headers,
        body: JSON.stringify(payload),
      });
      const saveData = (await saveRes.json()) as {
        ok?: boolean;
        item?: AiIntegrationRecord;
        error?: string;
      };

      if (!saveRes.ok || !saveData.item) {
        setEditorError(saveData.error || `Could not save integration (HTTP ${saveRes.status}).`);
        return;
      }

      let finalItem = saveData.item;
      void syncAiIntegrationMetadataToFirestore(finalItem);

      setItems((prev) => {
        const idx = prev.findIndex((x) => x.id === finalItem.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = finalItem;
          return copy;
        }
        return [...prev, finalItem];
      });

      if (runLiveTestAfter) {
        const testRes = await fetch(
          `/api/ai-integrations/${encodeURIComponent(finalItem.id)}/test`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify({}),
          }
        );
        const testData = (await testRes.json()) as {
          ok?: boolean;
          item?: AiIntegrationRecord;
          verifiedModel?: string;
          latencyMs?: number;
          error?: string;
        };

        if (testData.item) {
          finalItem = testData.item;
          void syncAiIntegrationMetadataToFirestore(finalItem);
          setItems((prev) => prev.map((x) => (x.id === finalItem.id ? finalItem : x)));
        }

        if (!testRes.ok || !testData.ok) {
          setEditor({
            mode: 'edit',
            id: finalItem.id,
            provider: finalItem.provider,
            authMethod: finalItem.authMethod,
            name: finalItem.name,
            enabled: finalItem.enabled,
            baseUrl: finalItem.baseUrl,
            timeoutMs: finalItem.timeoutMs || 45000,
            apiKey: '',
            clearApiKey: false,
            defaultModel: finalItem.defaultModel,
            availableModels: finalItem.availableModels,
            existingHasKey: finalItem.hasApiKey,
            existingKeySource: finalItem.keySource,
            existingKeyHint: finalItem.keyHint,
            gcpProjectId: finalItem.gcpProjectId || '',
            gcpLocation: finalItem.gcpLocation || 'us-central1',
            anthropicUserProfileId: finalItem.anthropicUserProfileId || '',
          });
          setEditorError(
            testData.error || `Connection verification failed (HTTP ${testRes.status}).`
          );
          return;
        }

        setBannerMessage({
          type: 'success',
          text: `${finalItem.name} verified live (${testData.verifiedModel || finalItem.defaultModel}${
            typeof testData.latencyMs === 'number' ? ` · ${testData.latencyMs} ms` : ''
          }).`,
        });
      } else {
        setBannerMessage({
          type: 'success',
          text: `Saved ${finalItem.name}. Click Test Connection to verify credentials live.`,
        });
      }

      setEditor(null);
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Unexpected network error while saving.');
    } finally {
      setSavingEditor(false);
      setSavingAndTesting(false);
    }
  };

  const handleDiscoverInModal = async () => {
    if (!editor || editor.mode !== 'edit' || !editor.id) return;
    setDiscoveringInModal(true);
    setEditorError('');
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(
        `/api/ai-integrations/${encodeURIComponent(editor.id)}/discover-models`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            baseUrl: editor.baseUrl.trim(),
            ...(editor.apiKey.trim() ? { apiKey: editor.apiKey.trim() } : {}),
          }),
        }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        item?: AiIntegrationRecord;
        models?: string[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setEditorError(data.error || `Model discovery failed (HTTP ${res.status}).`);
        return;
      }
      const nextModels = Array.isArray(data.models) ? data.models : [];
      if (data.item) {
        void syncAiIntegrationMetadataToFirestore(data.item);
        setItems((prev) => prev.map((x) => (x.id === data.item!.id ? data.item! : x)));
      }
      setEditor((prev) =>
        prev
          ? {
              ...prev,
              availableModels: nextModels,
              defaultModel: prev.defaultModel || nextModels[0] || '',
            }
          : null
      );
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Failed to discover models.');
    } finally {
      setDiscoveringInModal(false);
    }
  };

  const handleToggleEnabled = async (item: AiIntegrationRecord) => {
    setTogglingId(item.id);
    setBannerMessage(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/ai-integrations/${encodeURIComponent(item.id)}/toggle`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ enabled: !item.enabled }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: AiIntegrationRecord;
        error?: string;
      };
      if (!res.ok || !data.item) {
        setBannerMessage({
          type: 'error',
          text: data.error || 'Could not update integration state.',
        });
        return;
      }
      void syncAiIntegrationMetadataToFirestore(data.item);
      setItems((prev) => prev.map((x) => (x.id === data.item!.id ? data.item! : x)));
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to toggle integration.',
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleTestConnection = async (item: AiIntegrationRecord) => {
    setTestingId(item.id);
    setBannerMessage(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/ai-integrations/${encodeURIComponent(item.id)}/test`, {
        method: 'POST',
        headers,
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: AiIntegrationRecord;
        verifiedModel?: string;
        latencyMs?: number;
        error?: string;
      };
      if (data.item) {
        void syncAiIntegrationMetadataToFirestore(data.item);
        setItems((prev) => prev.map((x) => (x.id === data.item!.id ? data.item! : x)));
      }
      if (!res.ok || !data.ok) {
        setBannerMessage({
          type: 'error',
          text: `${item.name}: ${data.error || `Connection failed (HTTP ${res.status}).`}`,
        });
        return;
      }
      setBannerMessage({
        type: 'success',
        text: `${item.name} verified (${data.verifiedModel || item.defaultModel}${
          typeof data.latencyMs === 'number' ? ` · ${data.latencyMs} ms` : ''
        }).`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Connection test request failed.',
      });
    } finally {
      setTestingId(null);
    }
  };

  const handleDiscoverModels = async (item: AiIntegrationRecord) => {
    setDiscoveringId(item.id);
    setBannerMessage(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(
        `/api/ai-integrations/${encodeURIComponent(item.id)}/discover-models`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({}),
        }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        item?: AiIntegrationRecord;
        models?: string[];
        error?: string;
      };
      if (data.item) {
        void syncAiIntegrationMetadataToFirestore(data.item);
        setItems((prev) => prev.map((x) => (x.id === data.item!.id ? data.item! : x)));
      }
      if (!res.ok || !data.ok) {
        setBannerMessage({
          type: 'error',
          text: `${item.name}: ${data.error || `Model discovery failed (HTTP ${res.status}).`}`,
        });
        return;
      }
      setBannerMessage({
        type: 'success',
        text: `Discovered ${data.models?.length ?? 0} models for ${item.name}.`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Model discovery failed.',
      });
    } finally {
      setDiscoveringId(null);
    }
  };

  const handleDisconnect = async (item: AiIntegrationRecord) => {
    setDisconnectingId(item.id);
    setBannerMessage(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/ai-integrations/${encodeURIComponent(item.id)}/disconnect`, {
        method: 'POST',
        headers,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: AiIntegrationRecord;
        error?: string;
      };
      if (!res.ok || !data.item) {
        setBannerMessage({
          type: 'error',
          text: data.error || 'Could not disconnect account.',
        });
        return;
      }
      void syncAiIntegrationMetadataToFirestore(data.item);
      setItems((prev) => prev.map((x) => (x.id === data.item!.id ? data.item! : x)));
      setBannerMessage({
        type: 'success',
        text: `Disconnected ${item.name} and purged stored credentials from the server vault.`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to disconnect account.',
      });
    } finally {
      setDisconnectingId(null);
    }
  };

  const handleSetDefault = async (item: AiIntegrationRecord) => {
    setSettingDefaultId(item.id);
    setBannerMessage(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/ai-integrations/${encodeURIComponent(item.id)}/set-default`, {
        method: 'POST',
        headers,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        items?: AiIntegrationRecord[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setBannerMessage({
          type: 'error',
          text: data.error || 'Could not set default connection.',
        });
        return;
      }
      if (Array.isArray(data.items)) {
        setItems(data.items);
      }
      setBannerMessage({
        type: 'success',
        text: `${item.name} is now your default AI connection for AI Website Studio.`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to set default connection.',
      });
    } finally {
      setSettingDefaultId(null);
    }
  };

  const handleRefreshToken = async (item: AiIntegrationRecord) => {
    setRefreshingTokenId(item.id);
    setBannerMessage(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/ai-integrations/${encodeURIComponent(item.id)}/refresh-token`, {
        method: 'POST',
        headers,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: AiIntegrationRecord;
        error?: string;
      };
      if (data.item) {
        setItems((prev) => prev.map((x) => (x.id === data.item!.id ? data.item! : x)));
      }
      if (!res.ok || !data.ok) {
        setBannerMessage({
          type: 'error',
          text: data.error || 'Could not refresh OAuth token.',
        });
        return;
      }
      setBannerMessage({
        type: 'success',
        text: `Refreshed credentials and allowance metadata for ${item.name}.`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Token refresh failed.',
      });
    } finally {
      setRefreshingTokenId(null);
    }
  };

  const handleDelete = async (item: AiIntegrationRecord) => {
    setDeletingId(item.id);
    setBannerMessage(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/ai-integrations/${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
        headers,
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setBannerMessage({
          type: 'error',
          text: data.error || 'Could not delete integration.',
        });
        return;
      }
      void deleteAiIntegrationMetadataFromFirestore(item.id);
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      setConfirmDeleteId(null);
      setBannerMessage({
        type: 'success',
        text: `Removed ${item.name} and purged its server-side encrypted credentials.`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete integration.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const accountConnectionsCount = items.filter((i) => i.authMethod === 'oauth_account').length;
  const connectedCount = items.filter((i) => i.connectionStatus === 'connected').length;

  const providerSelectOptions = useMemo<ThemeSelectOption[]>(
    () =>
      catalog.map((p) => ({
        value: p.id,
        label: p.label,
        sublabel: p.defaultBaseUrl || (p.id === 'ollama' ? 'Authorised HTTPS Ollama URL' : 'Custom HTTPS endpoint'),
      })),
    [catalog]
  );

  const editorModelSelectOptions = useMemo<ThemeSelectOption[]>(() => {
    if (!editor || editor.availableModels.length === 0) return [];
    const list =
      editor.defaultModel && !editor.availableModels.includes(editor.defaultModel)
        ? [editor.defaultModel, ...editor.availableModels]
        : editor.availableModels;
    return list.map((m) => ({ value: m, label: m }));
  }, [editor]);

  const activeEditorDef = editor ? catalogById.get(editor.provider) : undefined;
  const activeOAuthDef = oauthModal ? catalogById.get(oauthModal.provider) : undefined;
  const activeOAuthReadiness = oauthModal ? oauthReadiness[oauthModal.provider] : undefined;

  return (
    <div className="space-y-6">
      {/* Top Security & Dual-Auth Summary Header */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#101114]">
            <ShieldCheck className="w-4 h-4 text-[#FF1935]" />
            <span>Dual Authentication · Official OAuth 2.0 PKCE & Encrypted API Key Vault</span>
          </div>
          <p className="text-sm text-[#555B66] leading-relaxed">
            Connect providers using official account-based OAuth (Sign in with ChatGPT, Google Cloud
            OAuth, Claude Platform Linked Billing, OpenRouter PKCE) or traditional API keys and
            authorised Ollama endpoints. Tokens and keys are encrypted with AES-256-GCM on the
            server and never exposed to the browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 shrink-0">
          <div className="flex items-center gap-5 px-4 py-2.5 rounded-xl bg-[#F8F9FB] border border-[#E5E7EB]">
            <div>
              <p className="text-[11px] font-medium text-[#555B66]">Total</p>
              <p className="text-base font-extrabold text-[#101114] tabular-nums">{items.length}</p>
            </div>
            <div className="w-px h-7 bg-[#E5E7EB]" />
            <div>
              <p className="text-[11px] font-medium text-[#555B66]">OAuth Accounts</p>
              <p className="text-base font-extrabold text-[#101114] tabular-nums">
                {accountConnectionsCount}
              </p>
            </div>
            <div className="w-px h-7 bg-[#E5E7EB]" />
            <div>
              <p className="text-[11px] font-medium text-[#555B66]">Verified</p>
              <p className="text-base font-extrabold text-emerald-700 tabular-nums">
                {connectedCount}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openCreateApiKeyModal('openai')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF1935] text-white text-xs font-bold hover:bg-[#101114] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add API Key / Endpoint</span>
          </button>
        </div>
      </div>

      {/* Operation Feedback Banner */}
      {bannerMessage && (
        <div
          role="status"
          className={`flex items-start justify-between gap-3 p-4 rounded-xl border text-xs leading-relaxed ${
            bannerMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            {bannerMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            )}
            <span className="font-medium break-words">{bannerMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            aria-label="Dismiss notification"
            className="p-0.5 rounded hover:bg-black/5 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Supported Providers Directory with Dual Connection Methods */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#101114]">AI Providers & Connection Methods</h2>
            <p className="text-xs text-[#555B66] mt-0.5">
              Account-based OAuth is enabled strictly for providers offering official third-party
              authorisation for AI inference.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void fetchIntegrations()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#555B66] hover:text-[#101114] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {catalog.map((prov) => {
            const configured = items.filter((i) => i.provider === prov.id);
            const hasActive = configured.some((i) => i.enabled && i.connectionStatus === 'connected');
            const readiness = isOAuthProvider(prov.id) ? oauthReadiness[prov.id] : undefined;

            return (
              <div
                key={prov.id}
                className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#101114] truncate">{prov.label}</h3>
                    <span
                      className={`text-[11px] font-semibold whitespace-nowrap ${
                        hasActive ? 'text-emerald-700' : 'text-[#555B66]'
                      }`}
                    >
                      {configured.length > 0
                        ? `${configured.length} configured`
                        : prov.supportsAccountAuth
                        ? 'OAuth · API Key'
                        : prov.supportsServerEndpointAuth
                        ? 'Server Endpoint'
                        : 'API Key only'}
                    </span>
                  </div>
                  <p className="text-xs text-[#555B66] leading-snug">{prov.description}</p>

                  {prov.supportsAccountAuth && readiness && (
                    <p className="text-[11px] text-[#555B66] pt-0.5">
                      {readiness.configured ? (
                        <span className="font-semibold text-emerald-700">
                          OAuth ready{prov.id === 'openrouter' ? ' (PKCE)' : ''}
                        </span>
                      ) : (
                        <span className="font-semibold text-amber-700">
                          OAuth setup required ({readiness.missingEnvVars.length} env var
                          {readiness.missingEnvVars.length === 1 ? '' : 's'})
                        </span>
                      )}
                      {prov.id === 'openai' && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>
                            {readiness.planUsageEligible
                              ? 'Plan usage eligible'
                              : 'Identity ready (Plan usage pending approval)'}
                          </span>
                        </>
                      )}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#F1F3F5]">
                  {prov.supportsAccountAuth && isOAuthProvider(prov.id) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isOAuthProvider(prov.id)) openConnectAccountModal(prov.id);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#101114] text-white text-xs font-semibold hover:bg-[#FF1935] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Connect Account</span>
                    </button>
                  )}

                  {prov.supportsApiKeyAuth && (
                    <button
                      type="button"
                      onClick={() => openCreateApiKeyModal(prov.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#101114] hover:border-[#FF1935] hover:text-[#FF1935] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Configure API Key</span>
                    </button>
                  )}

                  {prov.supportsServerEndpointAuth && (
                    <button
                      type="button"
                      onClick={() => openCreateApiKeyModal(prov.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#101114] hover:border-[#FF1935] hover:text-[#FF1935] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Server className="w-3.5 h-3.5" />
                      <span>Configure Endpoint</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Configured Connections Management */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-sm font-extrabold text-[#101114]">
            Configured Connections ({items.length})
          </h2>
          <span className="text-xs text-[#555B66]">
            Enabled and verified connections appear directly in AI Website Studio. Subscription
            billing never silently falls back to paid API keys.
          </span>
        </div>

        {loading ? (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-10 flex items-center justify-center gap-2.5 text-sm text-[#555B66]">
            <Loader2 className="w-4 h-4 text-[#FF1935] animate-spin" />
            <span>Loading AI connections...</span>
          </div>
        ) : loadError ? (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-center justify-between gap-4 text-sm text-red-900">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={() => void fetchIntegrations()}
              className="px-3.5 py-1.5 rounded-lg bg-white border border-red-300 text-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-10 text-center space-y-3">
            <div className="w-11 h-11 rounded-xl bg-[#F6F7F8] border border-[#E5E7EB] text-[#101114] flex items-center justify-center mx-auto">
              <Cpu className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-extrabold text-[#101114]">No AI connections yet</h3>
              <p className="text-xs text-[#555B66] max-w-lg mx-auto leading-relaxed">
                Choose <strong>Connect Account</strong> on any OAuth-enabled provider above (such as
                OpenRouter PKCE, OpenAI SIWC, Google Cloud Gemini/Vertex, or Claude Platform) or
                click <strong>Configure API Key</strong> / <strong>Configure Endpoint</strong> to
                add credentials.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {items.map((item) => {
              const def = catalogById.get(item.provider);
              const isTesting = testingId === item.id;
              const isDiscovering = discoveringId === item.id;
              const isToggling = togglingId === item.id;
              const isDisconnecting = disconnectingId === item.id;
              const isSettingDefault = settingDefaultId === item.id;
              const isRefreshingToken = refreshingTokenId === item.id;
              const isDeleting = deletingId === item.id;
              const isConfirmingDelete = confirmDeleteId === item.id;
              const tokenInfo = formatTokenStatusText(item.tokenStatus, item.tokenExpiresAt);

              return (
                <article
                  key={item.id}
                  className={`bg-white border rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                    item.isDefault
                      ? 'border-[#101114]/35'
                      : item.enabled
                      ? 'border-[#E5E7EB]'
                      : 'border-[#E5E7EB] bg-[#FAFAFB] opacity-90'
                  }`}
                >
                  <div className="space-y-4">
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-extrabold text-[#101114] truncate">
                            {item.name}
                          </h3>
                          {item.isDefault && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF1935]">
                              <Star className="w-3 h-3 fill-current" />
                              <span>Default</span>
                            </span>
                          )}
                        </div>

                        {/* Unboxed Typographic Metadata & Status Row */}
                        <div className="flex items-center gap-2 text-xs flex-wrap text-[#555B66]">
                          <span className="font-semibold text-[#101114]">
                            {def?.label || item.provider}
                          </span>
                          <span aria-hidden="true">·</span>
                          {item.connectionStatus === 'connected' ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>
                                {item.billingMethod === 'identity_only'
                                  ? 'Connected (Identity Only)'
                                  : 'Connected'}
                              </span>
                            </span>
                          ) : item.connectionStatus === 'disconnected' ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                              <Unlink className="w-3.5 h-3.5" />
                              <span>Disconnected</span>
                            </span>
                          ) : item.connectionStatus === 'error' ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>
                                {ERROR_CATEGORY_LABELS[item.lastErrorCategory] || 'Connection Error'}
                              </span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#555B66]">
                              <Clock className="w-3.5 h-3.5" />
                              <span>Not tested yet</span>
                            </span>
                          )}

                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {formatTimestamp(item.lastTestedAt)}
                            {typeof item.lastLatencyMs === 'number' &&
                            item.connectionStatus === 'connected'
                              ? ` (${item.lastLatencyMs} ms)`
                              : ''}
                          </span>
                        </div>
                      </div>

                      {/* Enable / Disable Toggle */}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={item.enabled}
                        aria-label={`${item.enabled ? 'Disable' : 'Enable'} ${item.name}`}
                        disabled={isToggling}
                        onClick={() => void handleToggleEnabled(item)}
                        className="inline-flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        <span className="text-xs font-semibold text-[#555B66]">
                          {item.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                        <span
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                            item.enabled ? 'bg-[#101114]' : 'bg-[#D1D5DB]'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                              item.enabled ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </span>
                      </button>
                    </div>

                    {/* Comprehensive Connection Details Table */}
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 p-3.5 rounded-xl bg-[#F8F9FB] border border-[#ECEEF2] text-xs">
                      {/* Connected Account */}
                      <div className="space-y-0.5 min-w-0">
                        <dt className="text-[11px] font-medium text-[#555B66] flex items-center gap-1.5">
                          <UserCheck className="w-3 h-3" />
                          <span>Connected Account</span>
                        </dt>
                        <dd className="text-xs font-semibold text-[#101114] truncate">
                          {item.connectedAccount?.label ? (
                            <span title={item.connectedAccount.label}>
                              {item.connectedAccount.label}
                              {item.connectedAccount.planTier && (
                                <span className="font-normal text-[#555B66]">
                                  {' '}
                                  · {item.connectedAccount.planTier}
                                </span>
                              )}
                            </span>
                          ) : item.authMethod === 'oauth_account' ? (
                            <span className="text-amber-700">Not connected</span>
                          ) : item.authMethod === 'server_endpoint' ? (
                            'Authorised Ollama Server'
                          ) : item.keySource === 'stored' ? (
                            `Encrypted Key (${item.keyHint || '••••'})`
                          ) : item.keySource === 'env' ? (
                            'Server Secret (Env)'
                          ) : (
                            'Missing API key'
                          )}
                        </dd>
                      </div>

                      {/* Authentication Method */}
                      <div className="space-y-0.5 min-w-0">
                        <dt className="text-[11px] font-medium text-[#555B66] flex items-center gap-1.5">
                          <Lock className="w-3 h-3" />
                          <span>Authentication Method</span>
                        </dt>
                        <dd className="text-xs font-semibold text-[#101114] truncate">
                          {formatAuthMethodLabel(item.authMethod, item.oauthMode)}
                        </dd>
                      </div>

                      {/* Billing Method */}
                      <div className="space-y-0.5 min-w-0">
                        <dt className="text-[11px] font-medium text-[#555B66] flex items-center gap-1.5">
                          <CreditCard className="w-3 h-3" />
                          <span>Billing Method</span>
                        </dt>
                        <dd className="text-xs font-semibold text-[#101114] truncate">
                          {item.billingMethodLabel}
                        </dd>
                      </div>

                      {/* Subscription Allowance */}
                      <div className="space-y-0.5 min-w-0">
                        <dt className="text-[11px] font-medium text-[#555B66] flex items-center gap-1.5">
                          <Zap className="w-3 h-3" />
                          <span>Subscription Allowance</span>
                        </dt>
                        <dd
                          className={`text-xs font-semibold truncate tabular-nums ${
                            item.subscriptionAllowance?.status === 'exhausted'
                              ? 'text-red-700'
                              : item.subscriptionAllowance?.status === 'limited'
                              ? 'text-amber-700'
                              : 'text-[#101114]'
                          }`}
                          title={item.subscriptionAllowance?.summary || ''}
                        >
                          {item.subscriptionAllowance?.summary
                            ? item.subscriptionAllowance.summary
                            : item.authMethod === 'server_endpoint'
                            ? 'Local / Self-hosted compute'
                            : 'Metered on provider account'}
                        </dd>
                      </div>

                      {/* Available Models */}
                      <div className="space-y-0.5 min-w-0">
                        <dt className="text-[11px] font-medium text-[#555B66] flex items-center gap-1.5">
                          <Cpu className="w-3 h-3" />
                          <span>Available Models</span>
                        </dt>
                        <dd
                          className="font-mono text-xs font-semibold text-[#101114] truncate"
                          title={item.defaultModel || 'Not selected'}
                        >
                          {item.defaultModel || 'Not selected'}
                          {item.availableModels.length > 0 && (
                            <span className="font-sans font-normal text-[#555B66] ml-1.5 tabular-nums">
                              ({item.availableModels.length} available)
                            </span>
                          )}
                        </dd>
                      </div>

                      {/* Token Expiration Status */}
                      <div className="space-y-0.5 min-w-0">
                        <dt className="text-[11px] font-medium text-[#555B66] flex items-center gap-1.5">
                          <Clock className="w-3 h-3" />
                          <span>Token Expiration</span>
                        </dt>
                        <dd className="flex items-center gap-2 min-w-0">
                          <span
                            className={`text-xs font-semibold truncate tabular-nums ${
                              tokenInfo.tone === 'emerald'
                                ? 'text-emerald-700'
                                : tokenInfo.tone === 'amber'
                                ? 'text-amber-700'
                                : tokenInfo.tone === 'red'
                                ? 'text-red-700'
                                : 'text-[#555B66]'
                            }`}
                          >
                            {tokenInfo.label}
                          </span>
                          {item.authMethod === 'oauth_account' &&
                            (item.hasRefreshToken || item.provider === 'openrouter') && (
                              <button
                                type="button"
                                onClick={() => void handleRefreshToken(item)}
                                disabled={isRefreshingToken}
                                title="Refresh token / credit allowance"
                                className="text-[11px] font-semibold text-[#2563EB] hover:underline shrink-0 cursor-pointer disabled:opacity-50"
                              >
                                {isRefreshingToken ? 'Refreshing...' : 'Refresh'}
                              </button>
                            )}
                        </dd>
                      </div>

                      {/* Granted Permissions */}
                      <div className="sm:col-span-2 space-y-0.5 min-w-0">
                        <dt className="text-[11px] font-medium text-[#555B66] flex items-center gap-1.5">
                          <ShieldCheck className="w-3 h-3" />
                          <span>Granted Permissions</span>
                        </dt>
                        <dd className="font-mono text-[11px] text-[#334155] break-words">
                          {item.grantedPermissions.length > 0
                            ? item.grantedPermissions.join(' · ')
                            : 'None granted'}
                        </dd>
                      </div>

                      {/* API Endpoint & Request Timeout */}
                      <div className="sm:col-span-2 space-y-0.5 min-w-0">
                        <dt className="text-[11px] font-medium text-[#555B66] flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5">
                            <Globe className="w-3 h-3" />
                            <span>Endpoint</span>
                          </span>
                          <span className="font-mono text-[10px] text-[#555B66] tabular-nums">
                            Timeout: {Math.round((item.timeoutMs || 45000) / 1000)}s
                          </span>
                        </dt>
                        <dd
                          className="font-mono text-[11px] text-[#334155] truncate"
                          title={item.baseUrl}
                        >
                          {item.baseUrl}
                        </dd>
                      </div>
                    </dl>

                    {/* Real Provider Error Detail */}
                    {item.connectionStatus === 'error' && item.lastError && (
                      <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 space-y-1">
                        <p className="font-bold text-red-800">
                          {ERROR_CATEGORY_LABELS[item.lastErrorCategory] || 'Verification Error'}
                        </p>
                        <p className="leading-relaxed break-words">{item.lastError}</p>
                      </div>
                    )}
                  </div>

                  {/* Card Actions Footer */}
                  <div className="pt-3 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleTestConnection(item)}
                        disabled={isTesting || isDiscovering}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#101114] text-white text-xs font-semibold hover:bg-[#FF1935] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                      >
                        {isTesting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Zap className="w-3.5 h-3.5" />
                        )}
                        <span>{isTesting ? 'Testing...' : 'Test Connection'}</span>
                      </button>

                      {item.authMethod === 'oauth_account' && isOAuthProvider(item.provider) ? (
                        <button
                          type="button"
                          onClick={() => openConnectAccountModal(item.provider as OAuthSupportedProvider, item)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#101114] hover:border-[#101114]/40 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>Reconnect</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#101114] hover:border-[#101114]/40 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>Reconnect</span>
                        </button>
                      )}

                      {item.connectionStatus !== 'disconnected' && (
                        <button
                          type="button"
                          onClick={() => void handleDisconnect(item)}
                          disabled={isDisconnecting}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#555B66] hover:border-amber-400 hover:text-amber-800 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                        >
                          <Unlink className="w-3.5 h-3.5" />
                          <span>{isDisconnecting ? 'Disconnecting...' : 'Disconnect'}</span>
                        </button>
                      )}

                      {!item.isDefault && (
                        <button
                          type="button"
                          onClick={() => void handleSetDefault(item)}
                          disabled={isSettingDefault}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#101114] hover:border-[#FF1935] hover:text-[#FF1935] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5" />
                          <span>{isSettingDefault ? 'Saving...' : 'Set as Default'}</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {def?.supportsModelDiscovery && item.billingMethod !== 'identity_only' && (
                        <button
                          type="button"
                          onClick={() => void handleDiscoverModels(item)}
                          disabled={isDiscovering || isTesting}
                          title="Discover live models"
                          aria-label={`Discover models for ${item.name}`}
                          className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#555B66] hover:text-[#101114] hover:border-[#101114]/40 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isDiscovering ? 'animate-spin' : ''}`} />
                        </button>
                      )}

                      {isConfirmingDelete ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleDelete(item)}
                            disabled={isDeleting}
                            className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                          >
                            {isDeleting ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#555B66] hover:text-[#101114] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            aria-label={`Edit ${item.name}`}
                            title="Edit connection settings"
                            className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#555B66] hover:text-[#101114] hover:border-[#101114]/40 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`Delete ${item.name}`}
                            title="Delete connection"
                            className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#555B66] hover:border-red-300 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Official Connect Account (OAuth 2.0 PKCE) Modal */}
      {oauthModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="oauth-connect-modal-title"
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden my-auto">
            <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between gap-3">
              <div>
                <h2
                  id="oauth-connect-modal-title"
                  className="text-base font-extrabold text-[#101114]"
                >
                  {oauthModal.integrationId ? 'Reconnect' : 'Connect'}{' '}
                  {activeOAuthDef?.label || oauthModal.provider} Account
                </h2>
                <p className="text-xs text-[#555B66] mt-0.5">
                  {activeOAuthDef?.accountAuthLabel || 'Official OAuth 2.0 + PKCE'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOAuthModal(null);
                  setLaunchingOAuth(false);
                }}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[#555B66] hover:text-[#101114] hover:bg-[#F3F4F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {oauthModalError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed break-words">{oauthModalError}</span>
                </div>
              )}

              {/* Connection Name */}
              <div className="space-y-1.5">
                <label htmlFor="oauth-conn-name" className="block text-xs font-bold text-[#101114]">
                  Connection Label
                </label>
                <input
                  id="oauth-conn-name"
                  type="text"
                  value={oauthModal.name}
                  onChange={(e) => setOAuthModal({ ...oauthModal, name: e.target.value })}
                  maxLength={80}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] bg-white text-sm text-[#101114] focus:outline-none focus:border-[#FF1935]"
                />
              </div>

              {/* Provider-Specific Official Authorisation Options */}
              {oauthModal.provider === 'openai' && (
                <div className="space-y-2">
                  <span className="block text-xs font-bold text-[#101114]">
                    Sign in with ChatGPT Permission Scope
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setOAuthModal({ ...oauthModal, mode: 'identity' })}
                      className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                        oauthModal.mode === 'identity'
                          ? 'border-[#101114] bg-[#F8F9FB]'
                          : 'border-[#E5E7EB] hover:border-[#CBD5E1]'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#101114]">Identity Sign-In Only</p>
                      <p className="text-[11px] text-[#555B66] mt-0.5 leading-snug">
                        Verifies ChatGPT account identity (openid, profile, email). Does not invoke
                        plan inference.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setOAuthModal({ ...oauthModal, mode: 'plan_usage' })}
                      className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                        oauthModal.mode === 'plan_usage'
                          ? 'border-[#101114] bg-[#F8F9FB]'
                          : 'border-[#E5E7EB] hover:border-[#CBD5E1]'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#101114]">
                        ChatGPT Plan Usage{' '}
                        <span
                          className={`font-semibold ${
                            activeOAuthReadiness?.planUsageEligible
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }`}
                        >
                          ({activeOAuthReadiness?.planUsageEligible ? 'Eligible' : 'Approval Req.'})
                        </span>
                      </p>
                      <p className="text-[11px] text-[#555B66] mt-0.5 leading-snug">
                        Requests explicit permission to use an eligible ChatGPT subscription for AI
                        inference.
                      </p>
                    </button>
                  </div>
                </div>
              )}

              {oauthModal.provider === 'gemini' && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <span className="block text-xs font-bold text-[#101114]">
                      Google Cloud Service Target
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setOAuthModal({ ...oauthModal, mode: 'generative_language' })
                        }
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          oauthModal.mode === 'generative_language'
                            ? 'border-[#101114] bg-[#F8F9FB]'
                            : 'border-[#E5E7EB] hover:border-[#CBD5E1]'
                        }`}
                      >
                        <p className="text-xs font-bold text-[#101114]">Gemini Developer API</p>
                        <p className="text-[11px] text-[#555B66] mt-0.5">
                          Google Cloud OAuth for generativelanguage.googleapis.com
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setOAuthModal({ ...oauthModal, mode: 'vertex_ai' })}
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          oauthModal.mode === 'vertex_ai'
                            ? 'border-[#101114] bg-[#F8F9FB]'
                            : 'border-[#E5E7EB] hover:border-[#CBD5E1]'
                        }`}
                      >
                        <p className="text-xs font-bold text-[#101114]">Google Cloud Vertex AI</p>
                        <p className="text-[11px] text-[#555B66] mt-0.5">
                          Enterprise Vertex AI endpoint (requires Project ID & region)
                        </p>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="gcp-project-id" className="block text-xs font-bold text-[#101114]">
                        Google Cloud Project ID{' '}
                        <span className="font-normal text-[#555B66]">
                          {oauthModal.mode === 'vertex_ai' ? '(Required)' : '(Optional)'}
                        </span>
                      </label>
                      <input
                        id="gcp-project-id"
                        type="text"
                        value={oauthModal.gcpProjectId}
                        onChange={(e) =>
                          setOAuthModal({ ...oauthModal, gcpProjectId: e.target.value })
                        }
                        placeholder="my-gcp-project-id"
                        className="w-full px-3 py-2 rounded-xl border border-[#E3E6EC] font-mono text-xs text-[#101114] focus:outline-none focus:border-[#FF1935]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="gcp-location" className="block text-xs font-bold text-[#101114]">
                        Region
                      </label>
                      <input
                        id="gcp-location"
                        type="text"
                        value={oauthModal.gcpLocation}
                        onChange={(e) =>
                          setOAuthModal({ ...oauthModal, gcpLocation: e.target.value })
                        }
                        placeholder="us-central1"
                        className="w-full px-3 py-2 rounded-xl border border-[#E3E6EC] font-mono text-xs text-[#101114] focus:outline-none focus:border-[#FF1935]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {oauthModal.provider === 'anthropic' && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="anthropic-profile-id"
                    className="block text-xs font-bold text-[#101114]"
                  >
                    Linked Organisation User Profile ID{' '}
                    <span className="font-normal text-[#555B66]">(Optional)</span>
                  </label>
                  <input
                    id="anthropic-profile-id"
                    type="text"
                    value={oauthModal.anthropicUserProfileId}
                    onChange={(e) =>
                      setOAuthModal({ ...oauthModal, anthropicUserProfileId: e.target.value })
                    }
                    placeholder="prof_..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] font-mono text-xs text-[#101114] focus:outline-none focus:border-[#FF1935]"
                  />
                  <p className="text-[11px] text-[#555B66]">
                    Requests enforce strict linked organisation billing attribution and will never
                    silently fall back to another billing account.
                  </p>
                </div>
              )}

              {/* Server OAuth Readiness & Remaining Setup Requirements */}
              {activeOAuthReadiness && (
                <div
                  className={`p-4 rounded-xl border space-y-2.5 text-xs ${
                    activeOAuthReadiness.configured
                      ? 'bg-[#F8F9FB] border-[#E5E7EB]'
                      : 'bg-amber-50/70 border-amber-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-bold text-[#101114]">
                      {activeOAuthReadiness.configured
                        ? 'OAuth Configuration Verified'
                        : 'External OAuth Setup Required'}
                    </span>
                    <a
                      href={activeOAuthReadiness.docsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
                    >
                      <span>Official Docs</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <p className="text-[#555B66] leading-relaxed">{activeOAuthReadiness.notes}</p>

                  {/* Copyable Callback URL */}
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-[#334155]">
                      Registered OAuth Callback URL
                    </span>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E5E7EB] font-mono text-[11px] text-[#101114] truncate">
                        {activeOAuthReadiness.callbackUrl}
                      </code>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyText(
                            activeOAuthReadiness.provider,
                            activeOAuthReadiness.callbackUrl
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] bg-white text-[11px] font-semibold text-[#101114] hover:border-[#101114]/40 cursor-pointer shrink-0"
                      >
                        {copiedKey === activeOAuthReadiness.provider ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {activeOAuthReadiness.missingEnvVars.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <span className="text-[11px] font-bold text-amber-900">
                        Missing Server Secrets:
                      </span>
                      <p className="font-mono text-[11px] text-amber-900">
                        {activeOAuthReadiness.missingEnvVars.join(' · ')}
                      </p>
                    </div>
                  )}

                  <ol className="list-decimal list-inside space-y-1 text-[11px] text-[#475569] leading-relaxed pt-1">
                    {activeOAuthReadiness.setupRequirements.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#E5E7EB] bg-[#F8F9FB] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  const prov = oauthModal.provider;
                  setOAuthModal(null);
                  openCreateApiKeyModal(prov);
                }}
                className="text-xs font-semibold text-[#555B66] hover:text-[#101114] underline cursor-pointer"
              >
                Use API Key instead
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setOAuthModal(null);
                    setLaunchingOAuth(false);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs font-semibold text-[#555B66] hover:text-[#101114] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={
                    launchingOAuth ||
                    !activeOAuthReadiness?.configured ||
                    (oauthModal.provider === 'openai' &&
                      oauthModal.mode === 'plan_usage' &&
                      !activeOAuthReadiness?.planUsageEligible) ||
                    (oauthModal.provider === 'gemini' &&
                      oauthModal.mode === 'vertex_ai' &&
                      !oauthModal.gcpProjectId.trim())
                  }
                  onClick={() => void handleStartOAuthPopup()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF1935] text-white text-xs font-bold hover:bg-[#101114] transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  {launchingOAuth ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ExternalLink className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {launchingOAuth
                      ? 'Waiting for authorisation...'
                      : `Authorise with ${activeOAuthDef?.label || oauthModal.provider}`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit API Key or Server Endpoint Modal */}
      {editor && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-integration-modal-title"
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden my-auto">
            <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between gap-3">
              <div>
                <h2
                  id="ai-integration-modal-title"
                  className="text-base font-extrabold text-[#101114]"
                >
                  {editor.mode === 'create'
                    ? editor.provider === 'ollama'
                      ? 'Configure Ollama Server Endpoint'
                      : 'Configure AI Provider API Key'
                    : `Edit ${editor.name}`}
                </h2>
                <p className="text-xs text-[#555B66] mt-0.5">
                  Credentials are encrypted server-side and verified directly against the provider.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditor(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[#555B66] hover:text-[#101114] hover:bg-[#F3F4F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {editorError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed break-words">{editorError}</span>
                </div>
              )}

              {/* Provider Selector */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#101114]">AI Provider</label>
                {editor.mode === 'create' ? (
                  <ThemeSelect
                    ariaLabel="Select AI provider"
                    value={editor.provider}
                    onChange={handleProviderChangeInModal}
                    options={providerSelectOptions}
                    variant="light"
                    size="md"
                  />
                ) : (
                  <div className="px-3.5 py-2.5 rounded-xl bg-[#F8F9FB] border border-[#E5E7EB] text-xs font-semibold text-[#101114]">
                    {activeEditorDef?.label || editor.provider} ·{' '}
                    {formatAuthMethodLabel(editor.authMethod)}
                  </div>
                )}
              </div>

              {/* Integration Name */}
              <div className="space-y-1.5">
                <label htmlFor="ai-integration-name" className="block text-xs font-bold text-[#101114]">
                  Connection Name
                </label>
                <input
                  id="ai-integration-name"
                  type="text"
                  value={editor.name}
                  onChange={(e) => setEditor({ ...editor, name: e.target.value })}
                  maxLength={80}
                  placeholder="e.g. OpenAI Production API Key"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] bg-white text-sm text-[#101114] focus:outline-none focus:border-[#FF1935]"
                />
              </div>

              {/* Endpoint URL */}
              <div className="space-y-1.5">
                <label
                  htmlFor="ai-integration-endpoint"
                  className="block text-xs font-bold text-[#101114]"
                >
                  {editor.provider === 'ollama' ? 'Authorised Ollama Server URL' : 'API Endpoint URL'}{' '}
                  <span className="font-normal text-[#555B66]">
                    {activeEditorDef?.requiresCustomBaseUrl ? '(Required · HTTPS)' : '(Optional)'}
                  </span>
                </label>
                <input
                  id="ai-integration-endpoint"
                  type="url"
                  value={editor.baseUrl}
                  onChange={(e) => setEditor({ ...editor, baseUrl: e.target.value })}
                  placeholder={
                    editor.provider === 'ollama'
                      ? 'https://ollama.your-domain.com'
                      : activeEditorDef?.defaultBaseUrl || 'https://api.your-provider.com/v1'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] bg-white font-mono text-xs text-[#101114] focus:outline-none focus:border-[#FF1935]"
                />
                <p className="text-[11px] text-[#555B66]">
                  {editor.provider === 'ollama'
                    ? 'HTTPS endpoint exposed via an authenticated reverse proxy, Cloudflare Tunnel, or Tailscale Funnel. Supports /api/tags and /v1/chat/completions.'
                    : 'HTTPS only. Localhost, private network, and cloud metadata URLs are blocked automatically.'}
                </p>
              </div>

              {/* OAuth extra fields when editing an OAuth connection */}
              {editor.authMethod === 'oauth_account' && editor.provider === 'gemini' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="edit-gcp-project" className="block text-xs font-bold text-[#101114]">
                      Google Cloud Project ID
                    </label>
                    <input
                      id="edit-gcp-project"
                      type="text"
                      value={editor.gcpProjectId}
                      onChange={(e) => setEditor({ ...editor, gcpProjectId: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E3E6EC] font-mono text-xs text-[#101114]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="edit-gcp-loc" className="block text-xs font-bold text-[#101114]">
                      Region
                    </label>
                    <input
                      id="edit-gcp-loc"
                      type="text"
                      value={editor.gcpLocation}
                      onChange={(e) => setEditor({ ...editor, gcpLocation: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E3E6EC] font-mono text-xs text-[#101114]"
                    />
                  </div>
                </div>
              )}

              {editor.authMethod === 'oauth_account' && editor.provider === 'anthropic' && (
                <div className="space-y-1">
                  <label htmlFor="edit-anth-prof" className="block text-xs font-bold text-[#101114]">
                    Anthropic Linked Billing User Profile ID
                  </label>
                  <input
                    id="edit-anth-prof"
                    type="text"
                    value={editor.anthropicUserProfileId}
                    onChange={(e) =>
                      setEditor({ ...editor, anthropicUserProfileId: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E6EC] font-mono text-xs text-[#101114]"
                  />
                </div>
              )}

              {/* API Key / Bearer Token (Write-Only — hidden for OAuth account connections) */}
              {editor.authMethod !== 'oauth_account' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="ai-integration-key" className="block text-xs font-bold text-[#101114]">
                      {editor.provider === 'ollama' ? 'Bearer Token (Optional)' : 'API Key'}{' '}
                      <span className="font-normal text-[#555B66]">(Encrypted Write-Only)</span>
                    </label>
                    {editor.mode === 'edit' && editor.existingHasKey && (
                      <span className="text-[11px] font-mono text-emerald-700">
                        Stored: {editor.existingKeyHint || 'Encrypted'}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="ai-integration-key"
                      type={showKeyInput ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={editor.apiKey}
                      disabled={editor.clearApiKey}
                      onChange={(e) => setEditor({ ...editor, apiKey: e.target.value })}
                      placeholder={
                        editor.mode === 'edit' && editor.existingHasKey
                          ? 'Leave blank to keep existing encrypted credential'
                          : editor.provider === 'ollama'
                          ? 'Optional Bearer token for authorised Ollama gateway'
                          : 'Paste provider API key...'
                      }
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#E3E6EC] bg-white font-mono text-xs text-[#101114] focus:outline-none focus:border-[#FF1935] disabled:bg-[#F3F4F6]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKeyInput((v) => !v)}
                      aria-label={showKeyInput ? 'Hide credential' : 'Show credential'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#555B66] hover:text-[#101114] cursor-pointer"
                    >
                      {showKeyInput ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {editor.mode === 'edit' && editor.existingKeySource === 'stored' && (
                    <label className="inline-flex items-center gap-2 text-xs text-[#555B66] pt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editor.clearApiKey}
                        onChange={(e) =>
                          setEditor({
                            ...editor,
                            clearApiKey: e.target.checked,
                            apiKey: e.target.checked ? '' : editor.apiKey,
                          })
                        }
                        className="rounded border-[#CBD5E1]"
                      />
                      <span>Remove stored encrypted credential from vault</span>
                    </label>
                  )}
                </div>
              )}

              {/* Default Model & Discovery */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="ai-integration-model" className="block text-xs font-bold text-[#101114]">
                    Default Model
                  </label>
                  {editor.mode === 'edit' && editor.id && (
                    <button
                      type="button"
                      onClick={() => void handleDiscoverInModal()}
                      disabled={discoveringInModal}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF1935] hover:text-[#101114] cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3 h-3 ${discoveringInModal ? 'animate-spin' : ''}`}
                      />
                      <span>{discoveringInModal ? 'Discovering...' : 'Discover Live Models'}</span>
                    </button>
                  )}
                </div>

                {editorModelSelectOptions.length > 0 && (
                  <ThemeSelect
                    ariaLabel="Select default model"
                    value={editor.defaultModel}
                    onChange={(val) => setEditor({ ...editor, defaultModel: val })}
                    options={editorModelSelectOptions}
                    variant="light"
                    size="sm"
                  />
                )}

                <input
                  id="ai-integration-model"
                  type="text"
                  value={editor.defaultModel}
                  onChange={(e) => setEditor({ ...editor, defaultModel: e.target.value })}
                  placeholder={activeEditorDef?.suggestedDefaultModel || 'e.g. gpt-4o-mini'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] bg-white font-mono text-xs text-[#101114] focus:outline-none focus:border-[#FF1935]"
                />
              </div>

              {/* Request Timeout Configuration */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="ai-integration-timeout" className="block text-xs font-bold text-[#101114]">
                    Request Timeout (ms)
                  </label>
                  <span className="font-mono text-[11px] text-[#555B66] tabular-nums">
                    {Math.round((editor.timeoutMs || 45000) / 1000)}s (5s–120s)
                  </span>
                </div>
                <input
                  id="ai-integration-timeout"
                  type="number"
                  min={5000}
                  max={120000}
                  step={1000}
                  value={editor.timeoutMs}
                  onChange={(e) =>
                    setEditor({
                      ...editor,
                      timeoutMs: Math.min(120000, Math.max(5000, Number(e.target.value) || 45000)),
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E3E6EC] bg-white font-mono text-xs text-[#101114] focus:outline-none focus:border-[#FF1935]"
                />
              </div>

              {/* Enabled Checkbox */}
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#101114] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editor.enabled}
                  onChange={(e) => setEditor({ ...editor, enabled: e.target.checked })}
                  className="rounded border-[#CBD5E1]"
                />
                <span>Enable this connection for AI Website Studio</span>
              </label>
            </div>

            <div className="px-6 py-4 border-t border-[#E5E7EB] bg-[#F8F9FB] flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditor(null)}
                disabled={savingEditor || savingAndTesting}
                className="px-4 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs font-semibold text-[#555B66] hover:text-[#101114] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void upsertFromEditor(false)}
                disabled={savingEditor || savingAndTesting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#101114] bg-white text-xs font-bold text-[#101114] hover:bg-[#F3F4F6] disabled:opacity-50 cursor-pointer"
              >
                {savingEditor && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Only</span>
              </button>
              <button
                type="button"
                onClick={() => void upsertFromEditor(true)}
                disabled={savingEditor || savingAndTesting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF1935] text-white text-xs font-bold hover:bg-[#101114] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {savingAndTesting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Zap className="w-3.5 h-3.5" />
                )}
                <span>{savingAndTesting ? 'Verifying...' : 'Save & Test Connection'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
