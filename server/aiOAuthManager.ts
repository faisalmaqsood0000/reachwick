import crypto from 'node:crypto';
import type { AiIntegrationProvider } from './aiIntegrationsStore.ts';

export type OAuthSupportedProvider = 'openai' | 'gemini' | 'anthropic' | 'openrouter';

export type OAuthFlowMode =
  | 'identity'
  | 'plan_usage'
  | 'generative_language'
  | 'vertex_ai'
  | 'linked_billing'
  | 'pkce_key';

export interface OAuthProviderReadiness {
  provider: OAuthSupportedProvider;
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

export interface PendingOAuthSession {
  state: string;
  provider: OAuthSupportedProvider;
  adminEmail: string;
  codeVerifier: string;
  nonce: string;
  redirectUri: string;
  mode: OAuthFlowMode;
  integrationId?: string;
  name?: string;
  gcpProjectId?: string;
  gcpLocation?: string;
  anthropicUserProfileId?: string;
  createdAt: number;
  expiresAt: number;
}

export interface OAuthExchangeResult {
  ok: true;
  provider: OAuthSupportedProvider;
  mode: OAuthFlowMode;
  accessToken: string;
  refreshToken: string;
  idToken: string;
  expiresAt: string;
  grantedScopes: string[];
  accountLabel: string;
  accountEmail: string;
  accountId: string;
  organizationName: string;
  planTier: string;
  provisionedApiKey?: string;
  subscriptionAllowance?: {
    status: 'available' | 'limited' | 'exhausted' | 'unavailable';
    summary: string;
    remainingCredits: number | null;
    limitCredits: number | null;
    usedCredits: number | null;
    resetsAt: string;
  };
  anthropicUserProfileId?: string;
}

export interface OAuthExchangeFailure {
  ok: false;
  error: string;
  errorCode: string;
}

const SESSION_TTL_MS = 10 * 60 * 1000;
const pendingSessions = new Map<string, PendingOAuthSession>();

// OpenAI OIDC discovery cache
let cachedOpenAiDiscovery: {
  fetchedAt: number;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  userinfoEndpoint: string;
} | null = null;

function pruneExpiredSessions(): void {
  const now = Date.now();
  for (const [key, session] of pendingSessions.entries()) {
    if (session.expiresAt <= now) {
      pendingSessions.delete(key);
    }
  }
}

export function isOAuthSupportedProvider(val: string): val is OAuthSupportedProvider {
  return val === 'openai' || val === 'gemini' || val === 'anthropic' || val === 'openrouter';
}

export function getPublicAppBaseUrl(): string {
  const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envUrl && envUrl !== 'MY_APP_URL' && /^https?:\/\//i.test(envUrl)) {
    return envUrl;
  }
  return 'http://localhost:3000';
}

export function getOAuthCallbackUrl(provider: OAuthSupportedProvider): string {
  return `${getPublicAppBaseUrl()}/api/ai-integrations/oauth/callback/${provider}`;
}

function generateCodeVerifier(): string {
  return crypto.randomBytes(48).toString('base64url');
}

function generateCodeChallengeS256(verifier: string): string {
  return crypto.createHash('sha256').update(verifier).digest('base64url');
}

function generateOpaqueToken(bytes = 24): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

function decodeJwtPayloadUnsafe(jwt: string): Record<string, unknown> | null {
  try {
    const parts = jwt.split('.');
    if (parts.length < 2) return null;
    const json = Buffer.from(parts[1], 'base64url').toString('utf8');
    const parsed = JSON.parse(json) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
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

async function getOpenAiOidcEndpoints(): Promise<{
  authorizationEndpoint: string;
  tokenEndpoint: string;
  userinfoEndpoint: string;
}> {
  const fallback = {
    authorizationEndpoint: 'https://auth.openai.com/api/accounts/authorize',
    tokenEndpoint: 'https://auth.openai.com/api/accounts/oauth/token',
    userinfoEndpoint: 'https://auth.openai.com/userinfo',
  };

  if (cachedOpenAiDiscovery && Date.now() - cachedOpenAiDiscovery.fetchedAt < 3600_000) {
    return cachedOpenAiDiscovery;
  }

  try {
    const res = await fetchWithTimeout(
      'https://auth.openai.com/.well-known/openid-configuration',
      { method: 'GET' },
      6000
    );
    if (!res.ok) return fallback;
    const doc = (await res.json()) as {
      authorization_endpoint?: string;
      token_endpoint?: string;
      userinfo_endpoint?: string;
    };
    cachedOpenAiDiscovery = {
      fetchedAt: Date.now(),
      authorizationEndpoint:
        typeof doc.authorization_endpoint === 'string' &&
        doc.authorization_endpoint.startsWith('https://auth.openai.com/')
          ? doc.authorization_endpoint
          : fallback.authorizationEndpoint,
      tokenEndpoint:
        typeof doc.token_endpoint === 'string' &&
        doc.token_endpoint.startsWith('https://auth.openai.com/')
          ? doc.token_endpoint
          : fallback.tokenEndpoint,
      userinfoEndpoint:
        typeof doc.userinfo_endpoint === 'string' &&
        doc.userinfo_endpoint.startsWith('https://auth.openai.com/')
          ? doc.userinfo_endpoint
          : fallback.userinfoEndpoint,
    };
    return cachedOpenAiDiscovery;
  } catch {
    return fallback;
  }
}

export function getOAuthReadinessMap(): Record<OAuthSupportedProvider, OAuthProviderReadiness> {
  const openAiClientId = (process.env.OPENAI_OAUTH_CLIENT_ID || '').trim();
  const openAiPlanApproved =
    (process.env.OPENAI_SIWC_PLAN_USAGE_APPROVED || '').trim().toLowerCase() === 'true';

  const googleClientId = (process.env.GOOGLE_CLOUD_OAUTH_CLIENT_ID || '').trim();
  const googleClientSecret = (process.env.GOOGLE_CLOUD_OAUTH_CLIENT_SECRET || '').trim();

  const anthropicClientId = (process.env.ANTHROPIC_OAUTH_CLIENT_ID || '').trim();
  const anthropicClientSecret = (process.env.ANTHROPIC_OAUTH_CLIENT_SECRET || '').trim();

  const openAiMissing: string[] = [];
  if (!openAiClientId) openAiMissing.push('OPENAI_OAUTH_CLIENT_ID');

  const googleMissing: string[] = [];
  if (!googleClientId) googleMissing.push('GOOGLE_CLOUD_OAUTH_CLIENT_ID');
  if (!googleClientSecret) googleMissing.push('GOOGLE_CLOUD_OAUTH_CLIENT_SECRET');

  const anthropicMissing: string[] = [];
  if (!anthropicClientId) anthropicMissing.push('ANTHROPIC_OAUTH_CLIENT_ID');
  if (!anthropicClientSecret) anthropicMissing.push('ANTHROPIC_OAUTH_CLIENT_SECRET');

  const openAiCallback = getOAuthCallbackUrl('openai');
  const geminiCallback = getOAuthCallbackUrl('gemini');
  const anthropicCallback = getOAuthCallbackUrl('anthropic');
  const openRouterCallback = getOAuthCallbackUrl('openrouter');

  return {
    openai: {
      provider: 'openai',
      supported: true,
      configured: Boolean(openAiClientId),
      requiresAppRegistration: true,
      planUsageEligible: openAiPlanApproved,
      callbackUrl: openAiCallback,
      docsUrl: 'https://developers.openai.com/siwc',
      missingEnvVars: openAiMissing,
      setupRequirements: [
        'Register an OAuth application with Sign in with ChatGPT at developers.openai.com/siwc.',
        `Add the exact Redirect URI: ${openAiCallback}`,
        'Set OPENAI_OAUTH_CLIENT_ID (and OPENAI_OAUTH_CLIENT_SECRET if confidential client) in server Secrets.',
        'To enable ChatGPT subscription plan usage (beyond identity sign-in), complete OpenAI application eligibility approval and set OPENAI_SIWC_PLAN_USAGE_APPROVED=true.',
      ],
      notes:
        'Identity sign-in (openid profile email) is strictly separated from ChatGPT subscription plan delegation (resource.invoke chatgpt.tokens.use.direct).',
    },
    gemini: {
      provider: 'gemini',
      supported: true,
      configured: Boolean(googleClientId && googleClientSecret),
      requiresAppRegistration: true,
      callbackUrl: geminiCallback,
      docsUrl: 'https://console.cloud.google.com/apis/credentials',
      missingEnvVars: googleMissing,
      setupRequirements: [
        'Create a Google Cloud OAuth 2.0 Web Client in Google Cloud Console (APIs & Services > Credentials).',
        'Enable the Generative Language API and/or Vertex AI API on your Google Cloud project.',
        `Add the exact Authorized Redirect URI: ${geminiCallback}`,
        'Set GOOGLE_CLOUD_OAUTH_CLIENT_ID and GOOGLE_CLOUD_OAUTH_CLIENT_SECRET in server Secrets.',
      ],
      notes:
        'Uses official Google Cloud OAuth 2.0 with PKCE for Gemini Developer API or Vertex AI. Never uses consumer Gemini web cookies or Gemini CLI credentials.',
    },
    anthropic: {
      provider: 'anthropic',
      supported: true,
      configured: Boolean(anthropicClientId && anthropicClientSecret),
      requiresAppRegistration: true,
      callbackUrl: anthropicCallback,
      docsUrl: 'https://platform.claude.com/docs/en/manage-claude/oauth-apps/overview',
      missingEnvVars: anthropicMissing,
      setupRequirements: [
        'Register an OAuth App in the Claude Platform Console with Linked Billing (billing:attribution) and Offline Access enabled.',
        `Add the exact Redirect URI: ${anthropicCallback}`,
        'Set ANTHROPIC_OAUTH_CLIENT_ID and ANTHROPIC_OAUTH_CLIENT_SECRET in server Secrets.',
        'For linked organisation billing attribution, ensure your app has an active Claude Platform organisation API key or OAuth token with billing:attribution scope.',
      ],
      notes:
        'Implements official Claude Platform OAuth (auth.claude.com) with billing:attribution linked organisation billing and strict no-silent-fallback enforcement.',
    },
    openrouter: {
      provider: 'openrouter',
      supported: true,
      configured: true,
      requiresAppRegistration: false,
      callbackUrl: openRouterCallback,
      docsUrl: 'https://openrouter.ai/docs/guides/overview/auth/oauth',
      missingEnvVars: [],
      setupRequirements: [
        'Official OpenRouter PKCE OAuth works immediately without separate app registration.',
        'Click Connect Account to authorise ReachWick and provision a user-controlled OpenRouter API key into the encrypted server vault.',
      ],
      notes:
        'Uses OpenRouter PKCE S256 OAuth (openrouter.ai/auth -> /api/v1/auth/keys) and reads live key allowance metadata.',
    },
  };
}

export async function createOAuthAuthorizationUrl(params: {
  provider: OAuthSupportedProvider;
  adminEmail: string;
  mode?: OAuthFlowMode;
  integrationId?: string;
  name?: string;
  gcpProjectId?: string;
  gcpLocation?: string;
  anthropicUserProfileId?: string;
}): Promise<
  | { ok: true; authUrl: string; state: string; callbackUrl: string; mode: OAuthFlowMode }
  | { ok: false; error: string; missingEnvVars?: string[]; callbackUrl?: string }
> {
  pruneExpiredSessions();
  const readiness = getOAuthReadinessMap()[params.provider];

  if (!readiness.configured) {
    return {
      ok: false,
      error: `OAuth credentials are not configured on the server for ${params.provider}. Missing: ${readiness.missingEnvVars.join(', ')}.`,
      missingEnvVars: readiness.missingEnvVars,
      callbackUrl: readiness.callbackUrl,
    };
  }

  const state = generateOpaqueToken(24);
  const nonce = generateOpaqueToken(16);
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = generateCodeChallengeS256(codeVerifier);
  const redirectUri = readiness.callbackUrl;

  let mode: OAuthFlowMode = params.mode || 'pkce_key';

  if (params.provider === 'openai') {
    mode = params.mode === 'plan_usage' ? 'plan_usage' : 'identity';
    if (mode === 'plan_usage' && !readiness.planUsageEligible) {
      return {
        ok: false,
        error:
          'ChatGPT subscription plan usage requires verified OpenAI SIWC application eligibility. Set OPENAI_SIWC_PLAN_USAGE_APPROVED=true after OpenAI approval, or connect in Identity Sign-In mode first.',
        callbackUrl: redirectUri,
      };
    }

    const endpoints = await getOpenAiOidcEndpoints();
    const clientId = (process.env.OPENAI_OAUTH_CLIENT_ID || '').trim();
    const scopes =
      mode === 'plan_usage'
        ? 'openid profile email offline_access resource.invoke chatgpt.tokens.use.direct'
        : 'openid profile email offline_access';

    const query = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: scopes,
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    if (mode === 'plan_usage') {
      query.set('resource', 'https://api.openai.com/v1');
    }

    pendingSessions.set(state, {
      state,
      provider: 'openai',
      adminEmail: params.adminEmail,
      codeVerifier,
      nonce,
      redirectUri,
      mode,
      integrationId: params.integrationId,
      name: params.name,
      createdAt: Date.now(),
      expiresAt: Date.now() + SESSION_TTL_MS,
    });

    return {
      ok: true,
      authUrl: `${endpoints.authorizationEndpoint}?${query.toString()}`,
      state,
      callbackUrl: redirectUri,
      mode,
    };
  }

  if (params.provider === 'gemini') {
    mode = params.mode === 'vertex_ai' ? 'vertex_ai' : 'generative_language';
    const clientId = (process.env.GOOGLE_CLOUD_OAUTH_CLIENT_ID || '').trim();
    const scopeList =
      mode === 'vertex_ai'
        ? [
            'openid',
            'email',
            'profile',
            'https://www.googleapis.com/auth/cloud-platform',
          ]
        : [
            'openid',
            'email',
            'profile',
            'https://www.googleapis.com/auth/cloud-platform',
            'https://www.googleapis.com/auth/generative-language.retriever',
          ];

    const query = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: scopeList.join(' '),
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    pendingSessions.set(state, {
      state,
      provider: 'gemini',
      adminEmail: params.adminEmail,
      codeVerifier,
      nonce,
      redirectUri,
      mode,
      integrationId: params.integrationId,
      name: params.name,
      gcpProjectId: params.gcpProjectId?.trim(),
      gcpLocation: params.gcpLocation?.trim() || 'us-central1',
      createdAt: Date.now(),
      expiresAt: Date.now() + SESSION_TTL_MS,
    });

    return {
      ok: true,
      authUrl: `https://accounts.google.com/o/oauth2/v2/auth?${query.toString()}`,
      state,
      callbackUrl: redirectUri,
      mode,
    };
  }

  if (params.provider === 'anthropic') {
    mode = 'linked_billing';
    const clientId = (process.env.ANTHROPIC_OAUTH_CLIENT_ID || '').trim();
    const query = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'billing:attribution offline_access',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    pendingSessions.set(state, {
      state,
      provider: 'anthropic',
      adminEmail: params.adminEmail,
      codeVerifier,
      nonce,
      redirectUri,
      mode,
      integrationId: params.integrationId,
      name: params.name,
      anthropicUserProfileId: params.anthropicUserProfileId?.trim(),
      createdAt: Date.now(),
      expiresAt: Date.now() + SESSION_TTL_MS,
    });

    return {
      ok: true,
      authUrl: `https://auth.claude.com/oauth/authorize?${query.toString()}`,
      state,
      callbackUrl: redirectUri,
      mode,
    };
  }

  // OpenRouter PKCE OAuth
  mode = 'pkce_key';
  // Embed our CSRF state into callback_url query param because OpenRouter redirects back to callback_url with ?code=...
  const callbackWithState = `${redirectUri}?state=${encodeURIComponent(state)}`;
  const query = new URLSearchParams({
    callback_url: callbackWithState,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });

  pendingSessions.set(state, {
    state,
    provider: 'openrouter',
    adminEmail: params.adminEmail,
    codeVerifier,
    nonce,
    redirectUri: callbackWithState,
    mode,
    integrationId: params.integrationId,
    name: params.name,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL_MS,
  });

  return {
    ok: true,
    authUrl: `https://openrouter.ai/auth?${query.toString()}`,
    state,
    callbackUrl: redirectUri,
    mode,
  };
}

export function consumePendingOAuthSession(
  provider: OAuthSupportedProvider,
  state: string
): PendingOAuthSession | null {
  pruneExpiredSessions();
  if (!state || typeof state !== 'string') return null;
  const session = pendingSessions.get(state);
  if (!session) return null;
  // Single-use state token — delete immediately to prevent replay
  pendingSessions.delete(state);
  if (session.provider !== provider || session.expiresAt <= Date.now()) {
    return null;
  }
  return session;
}

export async function fetchOpenRouterKeyAllowance(apiKey: string): Promise<{
  accountLabel: string;
  allowance: {
    status: 'available' | 'limited' | 'exhausted' | 'unavailable';
    summary: string;
    remainingCredits: number | null;
    limitCredits: number | null;
    usedCredits: number | null;
    resetsAt: string;
  };
  planTier: string;
} | null> {
  try {
    const res = await fetchWithTimeout(
      'https://openrouter.ai/api/v1/key',
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'HTTP-Referer': getPublicAppBaseUrl(),
          'X-Title': 'ReachWick AI Website Studio',
        },
      },
      10_000
    );
    if (!res.ok) return null;
    const parsed = (await res.json()) as {
      data?: {
        label?: string;
        usage?: number;
        limit?: number | null;
        limit_remaining?: number | null;
        limit_reset?: string | null;
        is_free_tier?: boolean;
      };
    };
    const d = parsed.data;
    if (!d) return null;

    const used = typeof d.usage === 'number' ? Number(d.usage.toFixed(4)) : null;
    const limit = typeof d.limit === 'number' ? Number(d.limit.toFixed(4)) : null;
    const remaining =
      typeof d.limit_remaining === 'number'
        ? Number(d.limit_remaining.toFixed(4))
        : limit !== null && used !== null
        ? Number(Math.max(0, limit - used).toFixed(4))
        : null;

    let status: 'available' | 'limited' | 'exhausted' | 'unavailable' = 'available';
    let summary = '';
    if (limit !== null && remaining !== null) {
      if (remaining <= 0) {
        status = 'exhausted';
        summary = `$0.00 remaining of $${limit.toFixed(2)} key cap ($${(used ?? 0).toFixed(2)} used)`;
      } else if (remaining / Math.max(limit, 0.01) < 0.15) {
        status = 'limited';
        summary = `$${remaining.toFixed(2)} remaining of $${limit.toFixed(2)} key cap`;
      } else {
        summary = `$${remaining.toFixed(2)} remaining of $${limit.toFixed(2)} key cap`;
      }
    } else if (used !== null) {
      summary = `$${used.toFixed(4)} used · No key spend cap set`;
    } else {
      status = 'unavailable';
      summary = 'Account credit balance active on OpenRouter';
    }

    return {
      accountLabel: d.label || 'OpenRouter OAuth Key',
      planTier: d.is_free_tier ? 'Free Tier' : 'Paid Credits',
      allowance: {
        status,
        summary,
        remainingCredits: remaining,
        limitCredits: limit,
        usedCredits: used,
        resetsAt: typeof d.limit_reset === 'string' ? d.limit_reset : '',
      },
    };
  } catch {
    return null;
  }
}

export async function exchangeOAuthCode(
  session: PendingOAuthSession,
  code: string
): Promise<OAuthExchangeResult | OAuthExchangeFailure> {
  try {
    if (session.provider === 'openrouter') {
      const res = await fetchWithTimeout(
        'https://openrouter.ai/api/v1/auth/keys',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code,
            code_verifier: session.codeVerifier,
            code_challenge_method: 'S256',
          }),
        },
        15_000
      );
      const raw = await res.text();
      if (!res.ok) {
        return {
          ok: false,
          errorCode: 'token_exchange_failed',
          error: `OpenRouter PKCE key exchange failed (HTTP ${res.status}): ${raw.slice(0, 220)}`,
        };
      }
      const parsed = JSON.parse(raw) as { key?: string; user_id?: string };
      const provisionedKey = (parsed.key || '').trim();
      if (!provisionedKey) {
        return {
          ok: false,
          errorCode: 'missing_key',
          error: 'OpenRouter did not return a provisioned API key.',
        };
      }

      const keyMeta = await fetchOpenRouterKeyAllowance(provisionedKey);
      return {
        ok: true,
        provider: 'openrouter',
        mode: 'pkce_key',
        accessToken: '',
        refreshToken: '',
        idToken: '',
        expiresAt: '',
        grantedScopes: ['openrouter:pkce_key', 'models:read', 'chat:completions'],
        accountLabel: keyMeta?.accountLabel || parsed.user_id || 'OpenRouter Account',
        accountEmail: '',
        accountId: parsed.user_id || '',
        organizationName: 'OpenRouter',
        planTier: keyMeta?.planTier || 'User-Controlled Key',
        provisionedApiKey: provisionedKey,
        subscriptionAllowance: keyMeta?.allowance,
      };
    }

    if (session.provider === 'gemini') {
      const clientId = (process.env.GOOGLE_CLOUD_OAUTH_CLIENT_ID || '').trim();
      const clientSecret = (process.env.GOOGLE_CLOUD_OAUTH_CLIENT_SECRET || '').trim();

      const body = new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: session.redirectUri,
        grant_type: 'authorization_code',
        code_verifier: session.codeVerifier,
      });

      const res = await fetchWithTimeout(
        'https://oauth2.googleapis.com/token',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString(),
        },
        15_000
      );
      const raw = await res.text();
      if (!res.ok) {
        return {
          ok: false,
          errorCode: 'token_exchange_failed',
          error: `Google Cloud OAuth token exchange failed (HTTP ${res.status}): ${raw.slice(0, 240)}`,
        };
      }

      const tokenData = JSON.parse(raw) as {
        access_token?: string;
        refresh_token?: string;
        id_token?: string;
        expires_in?: number;
        scope?: string;
      };

      if (!tokenData.access_token) {
        return {
          ok: false,
          errorCode: 'missing_access_token',
          error: 'Google OAuth did not return an access token.',
        };
      }

      let email = '';
      let accountLabel = 'Google Cloud Account';
      let accountId = '';

      if (tokenData.id_token) {
        const claims = decodeJwtPayloadUnsafe(tokenData.id_token);
        if (claims) {
          if (typeof claims.email === 'string') email = claims.email;
          if (typeof claims.name === 'string' && claims.name) accountLabel = claims.name;
          if (typeof claims.sub === 'string') accountId = claims.sub;
        }
      }

      if (!email) {
        try {
          const uiRes = await fetchWithTimeout(
            'https://openidconnect.googleapis.com/v1/userinfo',
            {
              method: 'GET',
              headers: { Authorization: `Bearer ${tokenData.access_token}` },
            },
            8000
          );
          if (uiRes.ok) {
            const ui = (await uiRes.json()) as { email?: string; name?: string; sub?: string };
            if (ui.email) email = ui.email;
            if (ui.name) accountLabel = ui.name;
            if (ui.sub) accountId = ui.sub;
          }
        } catch {
          // Non-fatal userinfo fallback
        }
      }

      const expiresAt = tokenData.expires_in
        ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString()
        : '';
      const grantedScopes = (tokenData.scope || '').split(/\s+/).filter(Boolean);

      return {
        ok: true,
        provider: 'gemini',
        mode: session.mode,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token || '',
        idToken: tokenData.id_token || '',
        expiresAt,
        grantedScopes,
        accountLabel: email ? `${accountLabel} (${email})` : accountLabel,
        accountEmail: email,
        accountId,
        organizationName: session.gcpProjectId ? `GCP Project: ${session.gcpProjectId}` : 'Google Cloud',
        planTier: session.mode === 'vertex_ai' ? 'Google Cloud Vertex AI' : 'Google Cloud Gemini API',
      };
    }

    if (session.provider === 'openai') {
      const endpoints = await getOpenAiOidcEndpoints();
      const clientId = (process.env.OPENAI_OAUTH_CLIENT_ID || '').trim();
      const clientSecret = (process.env.OPENAI_OAUTH_CLIENT_SECRET || '').trim();

      const body = new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: clientId,
        redirect_uri: session.redirectUri,
        code_verifier: session.codeVerifier,
      });
      if (clientSecret) {
        body.set('client_secret', clientSecret);
      }

      const res = await fetchWithTimeout(
        endpoints.tokenEndpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString(),
        },
        15_000
      );
      const raw = await res.text();
      if (!res.ok) {
        return {
          ok: false,
          errorCode: 'token_exchange_failed',
          error: `Sign in with ChatGPT token exchange failed (HTTP ${res.status}): ${raw.slice(0, 240)}`,
        };
      }

      const tokenData = JSON.parse(raw) as {
        access_token?: string;
        refresh_token?: string;
        id_token?: string;
        expires_in?: number;
        scope?: string;
      };

      if (!tokenData.access_token) {
        return {
          ok: false,
          errorCode: 'missing_access_token',
          error: 'OpenAI OAuth did not return an access token.',
        };
      }

      let email = '';
      let accountLabel = 'ChatGPT Account';
      let accountId = '';
      let planTier = session.mode === 'plan_usage' ? 'ChatGPT Plan Delegated' : 'Identity Verified Only';

      if (tokenData.id_token) {
        const claims = decodeJwtPayloadUnsafe(tokenData.id_token);
        if (claims) {
          if (typeof claims.nonce === 'string' && claims.nonce !== session.nonce) {
            return {
              ok: false,
              errorCode: 'invalid_nonce',
              error: 'OpenID Connect nonce verification failed. Please retry Sign in with ChatGPT.',
            };
          }
          if (typeof claims.email === 'string') email = claims.email;
          if (typeof claims.name === 'string' && claims.name) accountLabel = claims.name;
          if (typeof claims.sub === 'string') accountId = claims.sub;
          const authClaim = claims['https://api.openai.com/auth'] as
            | { chatgpt_plan_type?: string }
            | undefined;
          if (authClaim?.chatgpt_plan_type) {
            planTier = `ChatGPT ${authClaim.chatgpt_plan_type}`;
          }
        }
      }

      const grantedScopes = (tokenData.scope || '').split(/\s+/).filter(Boolean);
      const hasPlanScope =
        grantedScopes.includes('chatgpt.tokens.use.direct') ||
        grantedScopes.includes('resource.invoke');

      const effectiveMode: OAuthFlowMode =
        session.mode === 'plan_usage' && hasPlanScope ? 'plan_usage' : 'identity';

      const expiresAt = tokenData.expires_in
        ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString()
        : '';

      return {
        ok: true,
        provider: 'openai',
        mode: effectiveMode,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token || '',
        idToken: tokenData.id_token || '',
        expiresAt,
        grantedScopes:
          grantedScopes.length > 0
            ? grantedScopes
            : effectiveMode === 'plan_usage'
            ? ['openid', 'profile', 'email', 'resource.invoke', 'chatgpt.tokens.use.direct']
            : ['openid', 'profile', 'email'],
        accountLabel: email ? `${accountLabel} (${email})` : accountLabel,
        accountEmail: email,
        accountId,
        organizationName: 'OpenAI / ChatGPT',
        planTier,
        subscriptionAllowance:
          effectiveMode === 'plan_usage'
            ? {
                status: 'available',
                summary: 'ChatGPT subscription usage authorised via SIWC',
                remainingCredits: null,
                limitCredits: null,
                usedCredits: null,
                resetsAt: '',
              }
            : {
                status: 'unavailable',
                summary: 'Identity sign-in only — plan inference permission not granted',
                remainingCredits: null,
                limitCredits: null,
                usedCredits: null,
                resetsAt: '',
              },
      };
    }

    // Anthropic Claude Platform OAuth
    const clientId = (process.env.ANTHROPIC_OAUTH_CLIENT_ID || '').trim();
    const clientSecret = (process.env.ANTHROPIC_OAUTH_CLIENT_SECRET || '').trim();

    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: session.redirectUri,
      code_verifier: session.codeVerifier,
    });

    const res = await fetchWithTimeout(
      'https://auth.claude.com/v1/oauth/token',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      },
      15_000
    );
    const raw = await res.text();
    if (!res.ok) {
      return {
        ok: false,
        errorCode: 'token_exchange_failed',
        error: `Claude Platform OAuth token exchange failed (HTTP ${res.status}): ${raw.slice(0, 240)}`,
      };
    }

    const tokenData = JSON.parse(raw) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      scope?: string;
      organization?: { id?: string; name?: string };
      account?: { email_address?: string; uuid?: string };
      user_profile_id?: string;
    };

    if (!tokenData.access_token) {
      return {
        ok: false,
        errorCode: 'missing_access_token',
        error: 'Claude Platform OAuth did not return an access token.',
      };
    }

    const expiresAt = tokenData.expires_in
      ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString()
      : '';
    const grantedScopes = (tokenData.scope || 'billing:attribution').split(/\s+/).filter(Boolean);
    const email = tokenData.account?.email_address || '';
    const orgName = tokenData.organization?.name || 'Claude Organisation';
    const userProfileId = tokenData.user_profile_id || session.anthropicUserProfileId || '';

    return {
      ok: true,
      provider: 'anthropic',
      mode: 'linked_billing',
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token || '',
      idToken: '',
      expiresAt,
      grantedScopes,
      accountLabel: email ? `${orgName} (${email})` : orgName,
      accountEmail: email,
      accountId: tokenData.account?.uuid || tokenData.organization?.id || '',
      organizationName: orgName,
      planTier: 'Claude Platform Linked Org Billing',
      anthropicUserProfileId: userProfileId,
      subscriptionAllowance: {
        status: 'available',
        summary: 'Billed to linked Claude organisation (strict customer attribution)',
        remainingCredits: null,
        limitCredits: null,
        usedCredits: null,
        resetsAt: '',
      },
    };
  } catch (err) {
    return {
      ok: false,
      errorCode: 'network_error',
      error: `OAuth token exchange failed: ${err instanceof Error ? err.message : 'Network error'}`,
    };
  }
}

export async function refreshOAuthAccessToken(params: {
  provider: OAuthSupportedProvider;
  refreshToken: string;
}): Promise<
  | {
      ok: true;
      accessToken: string;
      refreshToken?: string;
      expiresAt: string;
      grantedScopes?: string[];
    }
  | { ok: false; error: string }
> {
  if (!params.refreshToken) {
    return { ok: false, error: 'No refresh token is stored. Reconnect your account to re-authorise.' };
  }

  try {
    if (params.provider === 'gemini') {
      const clientId = (process.env.GOOGLE_CLOUD_OAUTH_CLIENT_ID || '').trim();
      const clientSecret = (process.env.GOOGLE_CLOUD_OAUTH_CLIENT_SECRET || '').trim();
      if (!clientId || !clientSecret) {
        return { ok: false, error: 'Google Cloud OAuth client credentials are missing on the server.' };
      }

      const body = new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: params.refreshToken,
        client_id: clientId,
        client_secret: clientSecret,
      });

      const res = await fetchWithTimeout(
        'https://oauth2.googleapis.com/token',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString(),
        },
        12_000
      );
      const raw = await res.text();
      if (!res.ok) {
        return {
          ok: false,
          error: `Google Cloud token refresh failed (HTTP ${res.status}): ${raw.slice(0, 200)}`,
        };
      }
      const data = JSON.parse(raw) as {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        scope?: string;
      };
      if (!data.access_token) {
        return { ok: false, error: 'Google OAuth refresh did not return an access token.' };
      }
      return {
        ok: true,
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt: data.expires_in ? new Date(Date.now() + data.expires_in * 1000).toISOString() : '',
        grantedScopes: data.scope ? data.scope.split(/\s+/).filter(Boolean) : undefined,
      };
    }

    if (params.provider === 'openai') {
      const endpoints = await getOpenAiOidcEndpoints();
      const clientId = (process.env.OPENAI_OAUTH_CLIENT_ID || '').trim();
      const clientSecret = (process.env.OPENAI_OAUTH_CLIENT_SECRET || '').trim();
      if (!clientId) {
        return { ok: false, error: 'OPENAI_OAUTH_CLIENT_ID is missing on the server.' };
      }

      const body = new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: params.refreshToken,
        client_id: clientId,
      });
      if (clientSecret) body.set('client_secret', clientSecret);

      const res = await fetchWithTimeout(
        endpoints.tokenEndpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString(),
        },
        12_000
      );
      const raw = await res.text();
      if (!res.ok) {
        return {
          ok: false,
          error: `OpenAI OAuth token refresh failed (HTTP ${res.status}): ${raw.slice(0, 200)}`,
        };
      }
      const data = JSON.parse(raw) as {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        scope?: string;
      };
      if (!data.access_token) {
        return { ok: false, error: 'OpenAI OAuth refresh did not return an access token.' };
      }
      return {
        ok: true,
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt: data.expires_in ? new Date(Date.now() + data.expires_in * 1000).toISOString() : '',
        grantedScopes: data.scope ? data.scope.split(/\s+/).filter(Boolean) : undefined,
      };
    }

    if (params.provider === 'anthropic') {
      const clientId = (process.env.ANTHROPIC_OAUTH_CLIENT_ID || '').trim();
      const clientSecret = (process.env.ANTHROPIC_OAUTH_CLIENT_SECRET || '').trim();
      if (!clientId || !clientSecret) {
        return { ok: false, error: 'Claude Platform OAuth credentials are missing on the server.' };
      }

      const body = new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: params.refreshToken,
        client_id: clientId,
        client_secret: clientSecret,
      });

      const res = await fetchWithTimeout(
        'https://auth.claude.com/v1/oauth/token',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString(),
        },
        12_000
      );
      const raw = await res.text();
      if (!res.ok) {
        return {
          ok: false,
          error: `Claude Platform token refresh failed (HTTP ${res.status}): ${raw.slice(0, 200)}`,
        };
      }
      const data = JSON.parse(raw) as {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        scope?: string;
      };
      if (!data.access_token) {
        return { ok: false, error: 'Claude Platform refresh did not return an access token.' };
      }
      return {
        ok: true,
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt: data.expires_in ? new Date(Date.now() + data.expires_in * 1000).toISOString() : '',
        grantedScopes: data.scope ? data.scope.split(/\s+/).filter(Boolean) : undefined,
      };
    }

    return { ok: false, error: 'This provider uses a non-expiring PKCE provisioned key.' };
  } catch (err) {
    return {
      ok: false,
      error: `Token refresh network error: ${err instanceof Error ? err.message : 'Unknown error'}`,
    };
  }
}

export async function bestEffortRevokeOAuthToken(
  provider: AiIntegrationProvider,
  token: string
): Promise<void> {
  if (!token) return;
  try {
    if (provider === 'gemini') {
      await fetchWithTimeout(
        `https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        },
        5000
      );
    }
  } catch {
    // Revocation is best-effort; server-side vault tokens are still purged unconditionally
  }
}

export function renderOAuthCallbackHtml(payload: {
  ok: boolean;
  provider: OAuthSupportedProvider;
  integrationId?: string;
  accountLabel?: string;
  error?: string;
}): string {
  // Escape JSON safely for inline script tag (prevent </script> injection)
  const safeMessageJson = JSON.stringify({
    type: payload.ok ? 'REACHWICK_AI_OAUTH_SUCCESS' : 'REACHWICK_AI_OAUTH_ERROR',
    provider: payload.provider,
    integrationId: payload.integrationId || '',
    accountLabel: payload.accountLabel || '',
    error: payload.error || '',
  }).replace(/</g, '\\u003c');

  const escapeHtml = (input: string) =>
    input
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const title = payload.ok ? 'Account Connected' : 'Authorisation Failed';
  const description = payload.ok
    ? `Connected ${payload.accountLabel || payload.provider}. This window will close automatically.`
    : payload.error || 'Could not complete OAuth authorisation.';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(title)} — ReachWick</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #F6F7F8; color: #101114; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 24px; }
    .card { background: #fff; border: 1px solid #E5E7EB; border-radius: 16px; padding: 28px; max-width: 420px; width: 100%; box-shadow: 0 8px 30px rgba(16,17,20,0.08); }
    h1 { font-size: 18px; margin: 0 0 8px; color: ${payload.ok ? '#047857' : '#B91C1C'}; }
    p { font-size: 13px; line-height: 1.5; color: #555B66; margin: 0 0 18px; word-break: break-word; }
    button { background: #101114; color: #fff; border: 0; border-radius: 10px; padding: 9px 16px; font-size: 13px; font-weight: 600; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(description)}</p>
    <button type="button" onclick="window.close()">Close Window</button>
  </div>
  <script>
    (function () {
      var msg = ${safeMessageJson};
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(msg, '*');
          setTimeout(function () { window.close(); }, ${payload.ok ? 400 : 1800});
        }
      } catch (e) {}
    })();
  </script>
</body>
</html>`;
}
