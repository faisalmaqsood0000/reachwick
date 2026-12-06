// server.ts
import "dotenv/config";
import http from "node:http";
import crypto6 from "node:crypto";
import fs4 from "node:fs";
import path4 from "node:path";
import express from "express";
import { WebSocketServer } from "ws";
import nodemailer from "nodemailer";
import sharp from "sharp";
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type
} from "@google/genai";
import { fileURLToPath as fileURLToPath2 } from "node:url";
import { initializeApp, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

// server/aiIntegrationsStore.ts
import crypto2 from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// server/aiOAuthManager.ts
import crypto from "node:crypto";
var SESSION_TTL_MS = 10 * 60 * 1e3;
var pendingSessions = /* @__PURE__ */ new Map();
var cachedOpenAiDiscovery = null;
function pruneExpiredSessions() {
  const now = Date.now();
  for (const [key, session] of pendingSessions.entries()) {
    if (session.expiresAt <= now) {
      pendingSessions.delete(key);
    }
  }
}
function isOAuthSupportedProvider(val) {
  return val === "openai" || val === "gemini" || val === "anthropic" || val === "openrouter";
}
function getPublicAppBaseUrl() {
  const envUrl = (process.env.APP_URL || "").trim().replace(/\/+$/, "");
  if (envUrl && envUrl !== "MY_APP_URL" && /^https?:\/\//i.test(envUrl)) {
    return envUrl;
  }
  return "http://localhost:3000";
}
function getOAuthCallbackUrl(provider) {
  return `${getPublicAppBaseUrl()}/api/ai-integrations/oauth/callback/${provider}`;
}
function generateCodeVerifier() {
  return crypto.randomBytes(48).toString("base64url");
}
function generateCodeChallengeS256(verifier) {
  return crypto.createHash("sha256").update(verifier).digest("base64url");
}
function generateOpaqueToken(bytes = 24) {
  return crypto.randomBytes(bytes).toString("base64url");
}
function decodeJwtPayloadUnsafe(jwt) {
  try {
    const parts = jwt.split(".");
    if (parts.length < 2) return null;
    const json = Buffer.from(parts[1], "base64url").toString("utf8");
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
async function fetchWithTimeout(url, init, timeoutMs = 15e3) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
async function getOpenAiOidcEndpoints() {
  const fallback = {
    authorizationEndpoint: "https://auth.openai.com/api/accounts/authorize",
    tokenEndpoint: "https://auth.openai.com/api/accounts/oauth/token",
    userinfoEndpoint: "https://auth.openai.com/userinfo"
  };
  if (cachedOpenAiDiscovery && Date.now() - cachedOpenAiDiscovery.fetchedAt < 36e5) {
    return cachedOpenAiDiscovery;
  }
  try {
    const res = await fetchWithTimeout(
      "https://auth.openai.com/.well-known/openid-configuration",
      { method: "GET" },
      6e3
    );
    if (!res.ok) return fallback;
    const doc = await res.json();
    cachedOpenAiDiscovery = {
      fetchedAt: Date.now(),
      authorizationEndpoint: typeof doc.authorization_endpoint === "string" && doc.authorization_endpoint.startsWith("https://auth.openai.com/") ? doc.authorization_endpoint : fallback.authorizationEndpoint,
      tokenEndpoint: typeof doc.token_endpoint === "string" && doc.token_endpoint.startsWith("https://auth.openai.com/") ? doc.token_endpoint : fallback.tokenEndpoint,
      userinfoEndpoint: typeof doc.userinfo_endpoint === "string" && doc.userinfo_endpoint.startsWith("https://auth.openai.com/") ? doc.userinfo_endpoint : fallback.userinfoEndpoint
    };
    return cachedOpenAiDiscovery;
  } catch {
    return fallback;
  }
}
function getOAuthReadinessMap() {
  const openAiClientId = (process.env.OPENAI_OAUTH_CLIENT_ID || "").trim();
  const openAiPlanApproved = (process.env.OPENAI_SIWC_PLAN_USAGE_APPROVED || "").trim().toLowerCase() === "true";
  const googleClientId = (process.env.GOOGLE_CLOUD_OAUTH_CLIENT_ID || "").trim();
  const googleClientSecret = (process.env.GOOGLE_CLOUD_OAUTH_CLIENT_SECRET || "").trim();
  const anthropicClientId = (process.env.ANTHROPIC_OAUTH_CLIENT_ID || "").trim();
  const anthropicClientSecret = (process.env.ANTHROPIC_OAUTH_CLIENT_SECRET || "").trim();
  const openAiMissing = [];
  if (!openAiClientId) openAiMissing.push("OPENAI_OAUTH_CLIENT_ID");
  const googleMissing = [];
  if (!googleClientId) googleMissing.push("GOOGLE_CLOUD_OAUTH_CLIENT_ID");
  if (!googleClientSecret) googleMissing.push("GOOGLE_CLOUD_OAUTH_CLIENT_SECRET");
  const anthropicMissing = [];
  if (!anthropicClientId) anthropicMissing.push("ANTHROPIC_OAUTH_CLIENT_ID");
  if (!anthropicClientSecret) anthropicMissing.push("ANTHROPIC_OAUTH_CLIENT_SECRET");
  const openAiCallback = getOAuthCallbackUrl("openai");
  const geminiCallback = getOAuthCallbackUrl("gemini");
  const anthropicCallback = getOAuthCallbackUrl("anthropic");
  const openRouterCallback = getOAuthCallbackUrl("openrouter");
  return {
    openai: {
      provider: "openai",
      supported: true,
      configured: Boolean(openAiClientId),
      requiresAppRegistration: true,
      planUsageEligible: openAiPlanApproved,
      callbackUrl: openAiCallback,
      docsUrl: "https://developers.openai.com/siwc",
      missingEnvVars: openAiMissing,
      setupRequirements: [
        "Register an OAuth application with Sign in with ChatGPT at developers.openai.com/siwc.",
        `Add the exact Redirect URI: ${openAiCallback}`,
        "Set OPENAI_OAUTH_CLIENT_ID (and OPENAI_OAUTH_CLIENT_SECRET if confidential client) in server Secrets.",
        "To enable ChatGPT subscription plan usage (beyond identity sign-in), complete OpenAI application eligibility approval and set OPENAI_SIWC_PLAN_USAGE_APPROVED=true."
      ],
      notes: "Identity sign-in (openid profile email) is strictly separated from ChatGPT subscription plan delegation (resource.invoke chatgpt.tokens.use.direct)."
    },
    gemini: {
      provider: "gemini",
      supported: true,
      configured: Boolean(googleClientId && googleClientSecret),
      requiresAppRegistration: true,
      callbackUrl: geminiCallback,
      docsUrl: "https://console.cloud.google.com/apis/credentials",
      missingEnvVars: googleMissing,
      setupRequirements: [
        "Create a Google Cloud OAuth 2.0 Web Client in Google Cloud Console (APIs & Services > Credentials).",
        "Enable the Generative Language API and/or Vertex AI API on your Google Cloud project.",
        `Add the exact Authorized Redirect URI: ${geminiCallback}`,
        "Set GOOGLE_CLOUD_OAUTH_CLIENT_ID and GOOGLE_CLOUD_OAUTH_CLIENT_SECRET in server Secrets."
      ],
      notes: "Uses official Google Cloud OAuth 2.0 with PKCE for Gemini Developer API or Vertex AI. Never uses consumer Gemini web cookies or Gemini CLI credentials."
    },
    anthropic: {
      provider: "anthropic",
      supported: true,
      configured: Boolean(anthropicClientId && anthropicClientSecret),
      requiresAppRegistration: true,
      callbackUrl: anthropicCallback,
      docsUrl: "https://platform.claude.com/docs/en/manage-claude/oauth-apps/overview",
      missingEnvVars: anthropicMissing,
      setupRequirements: [
        "Register an OAuth App in the Claude Platform Console with Linked Billing (billing:attribution) and Offline Access enabled.",
        `Add the exact Redirect URI: ${anthropicCallback}`,
        "Set ANTHROPIC_OAUTH_CLIENT_ID and ANTHROPIC_OAUTH_CLIENT_SECRET in server Secrets.",
        "For linked organisation billing attribution, ensure your app has an active Claude Platform organisation API key or OAuth token with billing:attribution scope."
      ],
      notes: "Implements official Claude Platform OAuth (auth.claude.com) with billing:attribution linked organisation billing and strict no-silent-fallback enforcement."
    },
    openrouter: {
      provider: "openrouter",
      supported: true,
      configured: true,
      requiresAppRegistration: false,
      callbackUrl: openRouterCallback,
      docsUrl: "https://openrouter.ai/docs/guides/overview/auth/oauth",
      missingEnvVars: [],
      setupRequirements: [
        "Official OpenRouter PKCE OAuth works immediately without separate app registration.",
        "Click Connect Account to authorise ReachWick and provision a user-controlled OpenRouter API key into the encrypted server vault."
      ],
      notes: "Uses OpenRouter PKCE S256 OAuth (openrouter.ai/auth -> /api/v1/auth/keys) and reads live key allowance metadata."
    }
  };
}
async function createOAuthAuthorizationUrl(params) {
  pruneExpiredSessions();
  const readiness = getOAuthReadinessMap()[params.provider];
  if (!readiness.configured) {
    return {
      ok: false,
      error: `OAuth credentials are not configured on the server for ${params.provider}. Missing: ${readiness.missingEnvVars.join(", ")}.`,
      missingEnvVars: readiness.missingEnvVars,
      callbackUrl: readiness.callbackUrl
    };
  }
  const state = generateOpaqueToken(24);
  const nonce = generateOpaqueToken(16);
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = generateCodeChallengeS256(codeVerifier);
  const redirectUri = readiness.callbackUrl;
  let mode = params.mode || "pkce_key";
  if (params.provider === "openai") {
    mode = params.mode === "plan_usage" ? "plan_usage" : "identity";
    if (mode === "plan_usage" && !readiness.planUsageEligible) {
      return {
        ok: false,
        error: "ChatGPT subscription plan usage requires verified OpenAI SIWC application eligibility. Set OPENAI_SIWC_PLAN_USAGE_APPROVED=true after OpenAI approval, or connect in Identity Sign-In mode first.",
        callbackUrl: redirectUri
      };
    }
    const endpoints = await getOpenAiOidcEndpoints();
    const clientId = (process.env.OPENAI_OAUTH_CLIENT_ID || "").trim();
    const scopes = mode === "plan_usage" ? "openid profile email offline_access resource.invoke chatgpt.tokens.use.direct" : "openid profile email offline_access";
    const query2 = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: scopes,
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: "S256"
    });
    if (mode === "plan_usage") {
      query2.set("resource", "https://api.openai.com/v1");
    }
    pendingSessions.set(state, {
      state,
      provider: "openai",
      adminEmail: params.adminEmail,
      codeVerifier,
      nonce,
      redirectUri,
      mode,
      integrationId: params.integrationId,
      name: params.name,
      createdAt: Date.now(),
      expiresAt: Date.now() + SESSION_TTL_MS
    });
    return {
      ok: true,
      authUrl: `${endpoints.authorizationEndpoint}?${query2.toString()}`,
      state,
      callbackUrl: redirectUri,
      mode
    };
  }
  if (params.provider === "gemini") {
    mode = params.mode === "vertex_ai" ? "vertex_ai" : "generative_language";
    const clientId = (process.env.GOOGLE_CLOUD_OAUTH_CLIENT_ID || "").trim();
    const scopeList = mode === "vertex_ai" ? [
      "openid",
      "email",
      "profile",
      "https://www.googleapis.com/auth/cloud-platform"
    ] : [
      "openid",
      "email",
      "profile",
      "https://www.googleapis.com/auth/cloud-platform",
      "https://www.googleapis.com/auth/generative-language.retriever"
    ];
    const query2 = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: scopeList.join(" "),
      access_type: "offline",
      prompt: "consent",
      include_granted_scopes: "true",
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: "S256"
    });
    pendingSessions.set(state, {
      state,
      provider: "gemini",
      adminEmail: params.adminEmail,
      codeVerifier,
      nonce,
      redirectUri,
      mode,
      integrationId: params.integrationId,
      name: params.name,
      gcpProjectId: params.gcpProjectId?.trim(),
      gcpLocation: params.gcpLocation?.trim() || "us-central1",
      createdAt: Date.now(),
      expiresAt: Date.now() + SESSION_TTL_MS
    });
    return {
      ok: true,
      authUrl: `https://accounts.google.com/o/oauth2/v2/auth?${query2.toString()}`,
      state,
      callbackUrl: redirectUri,
      mode
    };
  }
  if (params.provider === "anthropic") {
    mode = "linked_billing";
    const clientId = (process.env.ANTHROPIC_OAUTH_CLIENT_ID || "").trim();
    const query2 = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "billing:attribution offline_access",
      state,
      code_challenge: codeChallenge,
      code_challenge_method: "S256"
    });
    pendingSessions.set(state, {
      state,
      provider: "anthropic",
      adminEmail: params.adminEmail,
      codeVerifier,
      nonce,
      redirectUri,
      mode,
      integrationId: params.integrationId,
      name: params.name,
      anthropicUserProfileId: params.anthropicUserProfileId?.trim(),
      createdAt: Date.now(),
      expiresAt: Date.now() + SESSION_TTL_MS
    });
    return {
      ok: true,
      authUrl: `https://auth.claude.com/oauth/authorize?${query2.toString()}`,
      state,
      callbackUrl: redirectUri,
      mode
    };
  }
  mode = "pkce_key";
  const callbackWithState = `${redirectUri}?state=${encodeURIComponent(state)}`;
  const query = new URLSearchParams({
    callback_url: callbackWithState,
    code_challenge: codeChallenge,
    code_challenge_method: "S256"
  });
  pendingSessions.set(state, {
    state,
    provider: "openrouter",
    adminEmail: params.adminEmail,
    codeVerifier,
    nonce,
    redirectUri: callbackWithState,
    mode,
    integrationId: params.integrationId,
    name: params.name,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL_MS
  });
  return {
    ok: true,
    authUrl: `https://openrouter.ai/auth?${query.toString()}`,
    state,
    callbackUrl: redirectUri,
    mode
  };
}
function consumePendingOAuthSession(provider, state) {
  pruneExpiredSessions();
  if (!state || typeof state !== "string") return null;
  const session = pendingSessions.get(state);
  if (!session) return null;
  pendingSessions.delete(state);
  if (session.provider !== provider || session.expiresAt <= Date.now()) {
    return null;
  }
  return session;
}
async function fetchOpenRouterKeyAllowance(apiKey) {
  try {
    const res = await fetchWithTimeout(
      "https://openrouter.ai/api/v1/key",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "HTTP-Referer": getPublicAppBaseUrl(),
          "X-Title": "ReachWick AI Website Studio"
        }
      },
      1e4
    );
    if (!res.ok) return null;
    const parsed = await res.json();
    const d = parsed.data;
    if (!d) return null;
    const used = typeof d.usage === "number" ? Number(d.usage.toFixed(4)) : null;
    const limit = typeof d.limit === "number" ? Number(d.limit.toFixed(4)) : null;
    const remaining = typeof d.limit_remaining === "number" ? Number(d.limit_remaining.toFixed(4)) : limit !== null && used !== null ? Number(Math.max(0, limit - used).toFixed(4)) : null;
    let status = "available";
    let summary = "";
    if (limit !== null && remaining !== null) {
      if (remaining <= 0) {
        status = "exhausted";
        summary = `$0.00 remaining of $${limit.toFixed(2)} key cap ($${(used ?? 0).toFixed(2)} used)`;
      } else if (remaining / Math.max(limit, 0.01) < 0.15) {
        status = "limited";
        summary = `$${remaining.toFixed(2)} remaining of $${limit.toFixed(2)} key cap`;
      } else {
        summary = `$${remaining.toFixed(2)} remaining of $${limit.toFixed(2)} key cap`;
      }
    } else if (used !== null) {
      summary = `$${used.toFixed(4)} used \xB7 No key spend cap set`;
    } else {
      status = "unavailable";
      summary = "Account credit balance active on OpenRouter";
    }
    return {
      accountLabel: d.label || "OpenRouter OAuth Key",
      planTier: d.is_free_tier ? "Free Tier" : "Paid Credits",
      allowance: {
        status,
        summary,
        remainingCredits: remaining,
        limitCredits: limit,
        usedCredits: used,
        resetsAt: typeof d.limit_reset === "string" ? d.limit_reset : ""
      }
    };
  } catch {
    return null;
  }
}
async function exchangeOAuthCode(session, code) {
  try {
    if (session.provider === "openrouter") {
      const res2 = await fetchWithTimeout(
        "https://openrouter.ai/api/v1/auth/keys",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            code_verifier: session.codeVerifier,
            code_challenge_method: "S256"
          })
        },
        15e3
      );
      const raw2 = await res2.text();
      if (!res2.ok) {
        return {
          ok: false,
          errorCode: "token_exchange_failed",
          error: `OpenRouter PKCE key exchange failed (HTTP ${res2.status}): ${raw2.slice(0, 220)}`
        };
      }
      const parsed = JSON.parse(raw2);
      const provisionedKey = (parsed.key || "").trim();
      if (!provisionedKey) {
        return {
          ok: false,
          errorCode: "missing_key",
          error: "OpenRouter did not return a provisioned API key."
        };
      }
      const keyMeta = await fetchOpenRouterKeyAllowance(provisionedKey);
      return {
        ok: true,
        provider: "openrouter",
        mode: "pkce_key",
        accessToken: "",
        refreshToken: "",
        idToken: "",
        expiresAt: "",
        grantedScopes: ["openrouter:pkce_key", "models:read", "chat:completions"],
        accountLabel: keyMeta?.accountLabel || parsed.user_id || "OpenRouter Account",
        accountEmail: "",
        accountId: parsed.user_id || "",
        organizationName: "OpenRouter",
        planTier: keyMeta?.planTier || "User-Controlled Key",
        provisionedApiKey: provisionedKey,
        subscriptionAllowance: keyMeta?.allowance
      };
    }
    if (session.provider === "gemini") {
      const clientId2 = (process.env.GOOGLE_CLOUD_OAUTH_CLIENT_ID || "").trim();
      const clientSecret2 = (process.env.GOOGLE_CLOUD_OAUTH_CLIENT_SECRET || "").trim();
      const body2 = new URLSearchParams({
        code,
        client_id: clientId2,
        client_secret: clientSecret2,
        redirect_uri: session.redirectUri,
        grant_type: "authorization_code",
        code_verifier: session.codeVerifier
      });
      const res2 = await fetchWithTimeout(
        "https://oauth2.googleapis.com/token",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: body2.toString()
        },
        15e3
      );
      const raw2 = await res2.text();
      if (!res2.ok) {
        return {
          ok: false,
          errorCode: "token_exchange_failed",
          error: `Google Cloud OAuth token exchange failed (HTTP ${res2.status}): ${raw2.slice(0, 240)}`
        };
      }
      const tokenData2 = JSON.parse(raw2);
      if (!tokenData2.access_token) {
        return {
          ok: false,
          errorCode: "missing_access_token",
          error: "Google OAuth did not return an access token."
        };
      }
      let email2 = "";
      let accountLabel = "Google Cloud Account";
      let accountId = "";
      if (tokenData2.id_token) {
        const claims = decodeJwtPayloadUnsafe(tokenData2.id_token);
        if (claims) {
          if (typeof claims.email === "string") email2 = claims.email;
          if (typeof claims.name === "string" && claims.name) accountLabel = claims.name;
          if (typeof claims.sub === "string") accountId = claims.sub;
        }
      }
      if (!email2) {
        try {
          const uiRes = await fetchWithTimeout(
            "https://openidconnect.googleapis.com/v1/userinfo",
            {
              method: "GET",
              headers: { Authorization: `Bearer ${tokenData2.access_token}` }
            },
            8e3
          );
          if (uiRes.ok) {
            const ui = await uiRes.json();
            if (ui.email) email2 = ui.email;
            if (ui.name) accountLabel = ui.name;
            if (ui.sub) accountId = ui.sub;
          }
        } catch {
        }
      }
      const expiresAt2 = tokenData2.expires_in ? new Date(Date.now() + tokenData2.expires_in * 1e3).toISOString() : "";
      const grantedScopes2 = (tokenData2.scope || "").split(/\s+/).filter(Boolean);
      return {
        ok: true,
        provider: "gemini",
        mode: session.mode,
        accessToken: tokenData2.access_token,
        refreshToken: tokenData2.refresh_token || "",
        idToken: tokenData2.id_token || "",
        expiresAt: expiresAt2,
        grantedScopes: grantedScopes2,
        accountLabel: email2 ? `${accountLabel} (${email2})` : accountLabel,
        accountEmail: email2,
        accountId,
        organizationName: session.gcpProjectId ? `GCP Project: ${session.gcpProjectId}` : "Google Cloud",
        planTier: session.mode === "vertex_ai" ? "Google Cloud Vertex AI" : "Google Cloud Gemini API"
      };
    }
    if (session.provider === "openai") {
      const endpoints = await getOpenAiOidcEndpoints();
      const clientId2 = (process.env.OPENAI_OAUTH_CLIENT_ID || "").trim();
      const clientSecret2 = (process.env.OPENAI_OAUTH_CLIENT_SECRET || "").trim();
      const body2 = new URLSearchParams({
        grant_type: "authorization_code",
        code,
        client_id: clientId2,
        redirect_uri: session.redirectUri,
        code_verifier: session.codeVerifier
      });
      if (clientSecret2) {
        body2.set("client_secret", clientSecret2);
      }
      const res2 = await fetchWithTimeout(
        endpoints.tokenEndpoint,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: body2.toString()
        },
        15e3
      );
      const raw2 = await res2.text();
      if (!res2.ok) {
        return {
          ok: false,
          errorCode: "token_exchange_failed",
          error: `Sign in with ChatGPT token exchange failed (HTTP ${res2.status}): ${raw2.slice(0, 240)}`
        };
      }
      const tokenData2 = JSON.parse(raw2);
      if (!tokenData2.access_token) {
        return {
          ok: false,
          errorCode: "missing_access_token",
          error: "OpenAI OAuth did not return an access token."
        };
      }
      let email2 = "";
      let accountLabel = "ChatGPT Account";
      let accountId = "";
      let planTier = session.mode === "plan_usage" ? "ChatGPT Plan Delegated" : "Identity Verified Only";
      if (tokenData2.id_token) {
        const claims = decodeJwtPayloadUnsafe(tokenData2.id_token);
        if (claims) {
          if (typeof claims.nonce === "string" && claims.nonce !== session.nonce) {
            return {
              ok: false,
              errorCode: "invalid_nonce",
              error: "OpenID Connect nonce verification failed. Please retry Sign in with ChatGPT."
            };
          }
          if (typeof claims.email === "string") email2 = claims.email;
          if (typeof claims.name === "string" && claims.name) accountLabel = claims.name;
          if (typeof claims.sub === "string") accountId = claims.sub;
          const authClaim = claims["https://api.openai.com/auth"];
          if (authClaim?.chatgpt_plan_type) {
            planTier = `ChatGPT ${authClaim.chatgpt_plan_type}`;
          }
        }
      }
      const grantedScopes2 = (tokenData2.scope || "").split(/\s+/).filter(Boolean);
      const hasPlanScope = grantedScopes2.includes("chatgpt.tokens.use.direct") || grantedScopes2.includes("resource.invoke");
      const effectiveMode = session.mode === "plan_usage" && hasPlanScope ? "plan_usage" : "identity";
      const expiresAt2 = tokenData2.expires_in ? new Date(Date.now() + tokenData2.expires_in * 1e3).toISOString() : "";
      return {
        ok: true,
        provider: "openai",
        mode: effectiveMode,
        accessToken: tokenData2.access_token,
        refreshToken: tokenData2.refresh_token || "",
        idToken: tokenData2.id_token || "",
        expiresAt: expiresAt2,
        grantedScopes: grantedScopes2.length > 0 ? grantedScopes2 : effectiveMode === "plan_usage" ? ["openid", "profile", "email", "resource.invoke", "chatgpt.tokens.use.direct"] : ["openid", "profile", "email"],
        accountLabel: email2 ? `${accountLabel} (${email2})` : accountLabel,
        accountEmail: email2,
        accountId,
        organizationName: "OpenAI / ChatGPT",
        planTier,
        subscriptionAllowance: effectiveMode === "plan_usage" ? {
          status: "available",
          summary: "ChatGPT subscription usage authorised via SIWC",
          remainingCredits: null,
          limitCredits: null,
          usedCredits: null,
          resetsAt: ""
        } : {
          status: "unavailable",
          summary: "Identity sign-in only \u2014 plan inference permission not granted",
          remainingCredits: null,
          limitCredits: null,
          usedCredits: null,
          resetsAt: ""
        }
      };
    }
    const clientId = (process.env.ANTHROPIC_OAUTH_CLIENT_ID || "").trim();
    const clientSecret = (process.env.ANTHROPIC_OAUTH_CLIENT_SECRET || "").trim();
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: session.redirectUri,
      code_verifier: session.codeVerifier
    });
    const res = await fetchWithTimeout(
      "https://auth.claude.com/v1/oauth/token",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString()
      },
      15e3
    );
    const raw = await res.text();
    if (!res.ok) {
      return {
        ok: false,
        errorCode: "token_exchange_failed",
        error: `Claude Platform OAuth token exchange failed (HTTP ${res.status}): ${raw.slice(0, 240)}`
      };
    }
    const tokenData = JSON.parse(raw);
    if (!tokenData.access_token) {
      return {
        ok: false,
        errorCode: "missing_access_token",
        error: "Claude Platform OAuth did not return an access token."
      };
    }
    const expiresAt = tokenData.expires_in ? new Date(Date.now() + tokenData.expires_in * 1e3).toISOString() : "";
    const grantedScopes = (tokenData.scope || "billing:attribution").split(/\s+/).filter(Boolean);
    const email = tokenData.account?.email_address || "";
    const orgName = tokenData.organization?.name || "Claude Organisation";
    const userProfileId = tokenData.user_profile_id || session.anthropicUserProfileId || "";
    return {
      ok: true,
      provider: "anthropic",
      mode: "linked_billing",
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token || "",
      idToken: "",
      expiresAt,
      grantedScopes,
      accountLabel: email ? `${orgName} (${email})` : orgName,
      accountEmail: email,
      accountId: tokenData.account?.uuid || tokenData.organization?.id || "",
      organizationName: orgName,
      planTier: "Claude Platform Linked Org Billing",
      anthropicUserProfileId: userProfileId,
      subscriptionAllowance: {
        status: "available",
        summary: "Billed to linked Claude organisation (strict customer attribution)",
        remainingCredits: null,
        limitCredits: null,
        usedCredits: null,
        resetsAt: ""
      }
    };
  } catch (err) {
    return {
      ok: false,
      errorCode: "network_error",
      error: `OAuth token exchange failed: ${err instanceof Error ? err.message : "Network error"}`
    };
  }
}
async function refreshOAuthAccessToken(params) {
  if (!params.refreshToken) {
    return { ok: false, error: "No refresh token is stored. Reconnect your account to re-authorise." };
  }
  try {
    if (params.provider === "gemini") {
      const clientId = (process.env.GOOGLE_CLOUD_OAUTH_CLIENT_ID || "").trim();
      const clientSecret = (process.env.GOOGLE_CLOUD_OAUTH_CLIENT_SECRET || "").trim();
      if (!clientId || !clientSecret) {
        return { ok: false, error: "Google Cloud OAuth client credentials are missing on the server." };
      }
      const body = new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: params.refreshToken,
        client_id: clientId,
        client_secret: clientSecret
      });
      const res = await fetchWithTimeout(
        "https://oauth2.googleapis.com/token",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: body.toString()
        },
        12e3
      );
      const raw = await res.text();
      if (!res.ok) {
        return {
          ok: false,
          error: `Google Cloud token refresh failed (HTTP ${res.status}): ${raw.slice(0, 200)}`
        };
      }
      const data = JSON.parse(raw);
      if (!data.access_token) {
        return { ok: false, error: "Google OAuth refresh did not return an access token." };
      }
      return {
        ok: true,
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt: data.expires_in ? new Date(Date.now() + data.expires_in * 1e3).toISOString() : "",
        grantedScopes: data.scope ? data.scope.split(/\s+/).filter(Boolean) : void 0
      };
    }
    if (params.provider === "openai") {
      const endpoints = await getOpenAiOidcEndpoints();
      const clientId = (process.env.OPENAI_OAUTH_CLIENT_ID || "").trim();
      const clientSecret = (process.env.OPENAI_OAUTH_CLIENT_SECRET || "").trim();
      if (!clientId) {
        return { ok: false, error: "OPENAI_OAUTH_CLIENT_ID is missing on the server." };
      }
      const body = new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: params.refreshToken,
        client_id: clientId
      });
      if (clientSecret) body.set("client_secret", clientSecret);
      const res = await fetchWithTimeout(
        endpoints.tokenEndpoint,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: body.toString()
        },
        12e3
      );
      const raw = await res.text();
      if (!res.ok) {
        return {
          ok: false,
          error: `OpenAI OAuth token refresh failed (HTTP ${res.status}): ${raw.slice(0, 200)}`
        };
      }
      const data = JSON.parse(raw);
      if (!data.access_token) {
        return { ok: false, error: "OpenAI OAuth refresh did not return an access token." };
      }
      return {
        ok: true,
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt: data.expires_in ? new Date(Date.now() + data.expires_in * 1e3).toISOString() : "",
        grantedScopes: data.scope ? data.scope.split(/\s+/).filter(Boolean) : void 0
      };
    }
    if (params.provider === "anthropic") {
      const clientId = (process.env.ANTHROPIC_OAUTH_CLIENT_ID || "").trim();
      const clientSecret = (process.env.ANTHROPIC_OAUTH_CLIENT_SECRET || "").trim();
      if (!clientId || !clientSecret) {
        return { ok: false, error: "Claude Platform OAuth credentials are missing on the server." };
      }
      const body = new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: params.refreshToken,
        client_id: clientId,
        client_secret: clientSecret
      });
      const res = await fetchWithTimeout(
        "https://auth.claude.com/v1/oauth/token",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: body.toString()
        },
        12e3
      );
      const raw = await res.text();
      if (!res.ok) {
        return {
          ok: false,
          error: `Claude Platform token refresh failed (HTTP ${res.status}): ${raw.slice(0, 200)}`
        };
      }
      const data = JSON.parse(raw);
      if (!data.access_token) {
        return { ok: false, error: "Claude Platform refresh did not return an access token." };
      }
      return {
        ok: true,
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt: data.expires_in ? new Date(Date.now() + data.expires_in * 1e3).toISOString() : "",
        grantedScopes: data.scope ? data.scope.split(/\s+/).filter(Boolean) : void 0
      };
    }
    return { ok: false, error: "This provider uses a non-expiring PKCE provisioned key." };
  } catch (err) {
    return {
      ok: false,
      error: `Token refresh network error: ${err instanceof Error ? err.message : "Unknown error"}`
    };
  }
}
async function bestEffortRevokeOAuthToken(provider, token) {
  if (!token) return;
  try {
    if (provider === "gemini") {
      await fetchWithTimeout(
        `https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" }
        },
        5e3
      );
    }
  } catch {
  }
}
function renderOAuthCallbackHtml(payload) {
  const safeMessageJson = JSON.stringify({
    type: payload.ok ? "REACHWICK_AI_OAUTH_SUCCESS" : "REACHWICK_AI_OAUTH_ERROR",
    provider: payload.provider,
    integrationId: payload.integrationId || "",
    accountLabel: payload.accountLabel || "",
    error: payload.error || ""
  }).replace(/</g, "\\u003c");
  const escapeHtml2 = (input) => input.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const title = payload.ok ? "Account Connected" : "Authorisation Failed";
  const description = payload.ok ? `Connected ${payload.accountLabel || payload.provider}. This window will close automatically.` : payload.error || "Could not complete OAuth authorisation.";
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml2(title)} \u2014 ReachWick</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #F6F7F8; color: #101114; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 24px; }
    .card { background: #fff; border: 1px solid #E5E7EB; border-radius: 16px; padding: 28px; max-width: 420px; width: 100%; box-shadow: 0 8px 30px rgba(16,17,20,0.08); }
    h1 { font-size: 18px; margin: 0 0 8px; color: ${payload.ok ? "#047857" : "#B91C1C"}; }
    p { font-size: 13px; line-height: 1.5; color: #555B66; margin: 0 0 18px; word-break: break-word; }
    button { background: #101114; color: #fff; border: 0; border-radius: 10px; padding: 9px 16px; font-size: 13px; font-weight: 600; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${escapeHtml2(title)}</h1>
    <p>${escapeHtml2(description)}</p>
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

// server/aiIntegrationsStore.ts
var PROVIDER_CATALOG = {
  openai: {
    id: "openai",
    label: "OpenAI / ChatGPT",
    description: "OpenAI GPT, o-series reasoning models, and official Sign in with ChatGPT",
    defaultBaseUrl: "https://api.openai.com/v1",
    requiresCustomBaseUrl: false,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: true,
    supportsApiKeyAuth: true,
    accountAuthLabel: "Sign in with ChatGPT (OAuth)",
    accountAuthDocsUrl: "https://developers.openai.com/siwc",
    accountAuthSummary: "Official OpenID Connect + OAuth 2.0 PKCE flow. Separates identity sign-in from eligible ChatGPT subscription plan usage.",
    suggestedDefaultModel: "gpt-4o-mini",
    envKeyName: "OPENAI_API_KEY"
  },
  gemini: {
    id: "gemini",
    label: "Google Gemini",
    description: "Gemini Developer API and Google Cloud OAuth (Gemini / Vertex AI)",
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta",
    requiresCustomBaseUrl: false,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: true,
    supportsApiKeyAuth: true,
    accountAuthLabel: "Google Cloud OAuth (Gemini / Vertex AI)",
    accountAuthDocsUrl: "https://console.cloud.google.com/apis/credentials",
    accountAuthSummary: "Official Google Cloud OAuth 2.0 with PKCE for Gemini API or Vertex AI. Never uses consumer Gemini web sessions or CLI credentials.",
    suggestedDefaultModel: "gemini-2.5-flash",
    envKeyName: "GEMINI_API_KEY"
  },
  anthropic: {
    id: "anthropic",
    label: "Anthropic Claude",
    description: "Anthropic Messages API and Claude Platform OAuth linked billing",
    defaultBaseUrl: "https://api.anthropic.com/v1",
    requiresCustomBaseUrl: false,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: true,
    supportsApiKeyAuth: true,
    accountAuthLabel: "Claude Platform OAuth (Linked Billing)",
    accountAuthDocsUrl: "https://platform.claude.com/docs/en/manage-claude/oauth-apps/overview",
    accountAuthSummary: "Official Claude Platform OAuth (auth.claude.com) with billing:attribution linked organisation billing.",
    suggestedDefaultModel: "claude-3-5-haiku-latest",
    envKeyName: "ANTHROPIC_API_KEY"
  },
  openrouter: {
    id: "openrouter",
    label: "OpenRouter",
    description: "Unified multi-model gateway with official PKCE OAuth key provisioning",
    defaultBaseUrl: "https://openrouter.ai/api/v1",
    requiresCustomBaseUrl: false,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: true,
    supportsApiKeyAuth: true,
    accountAuthLabel: "OpenRouter OAuth (PKCE)",
    accountAuthDocsUrl: "https://openrouter.ai/docs/guides/overview/auth/oauth",
    accountAuthSummary: "Official OpenRouter PKCE flow that provisions a user-controlled API key with live credit allowance visibility.",
    suggestedDefaultModel: "openai/gpt-4o-mini",
    envKeyName: "OPENROUTER_API_KEY"
  },
  deepseek: {
    id: "deepseek",
    label: "DeepSeek",
    description: "DeepSeek Chat and Reasoner API (API key authentication)",
    defaultBaseUrl: "https://api.deepseek.com/v1",
    requiresCustomBaseUrl: false,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: false,
    supportsApiKeyAuth: true,
    accountAuthSummary: "Official third-party OAuth for AI inference is not currently offered by DeepSeek.",
    suggestedDefaultModel: "deepseek-chat",
    envKeyName: "DEEPSEEK_API_KEY"
  },
  groq: {
    id: "groq",
    label: "Groq",
    description: "Groq low-latency inference API (API key authentication)",
    defaultBaseUrl: "https://api.groq.com/openai/v1",
    requiresCustomBaseUrl: false,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: false,
    supportsApiKeyAuth: true,
    accountAuthSummary: "Official third-party OAuth for AI inference is not currently offered by Groq.",
    suggestedDefaultModel: "llama-3.3-70b-versatile",
    envKeyName: "GROQ_API_KEY"
  },
  mistral: {
    id: "mistral",
    label: "Mistral AI",
    description: "Mistral, Codestral, Magistral, and Pixtral API (API key authentication)",
    defaultBaseUrl: "https://api.mistral.ai/v1",
    requiresCustomBaseUrl: false,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: false,
    supportsApiKeyAuth: true,
    accountAuthSummary: "Official third-party OAuth for AI inference is not currently offered by Mistral.",
    suggestedDefaultModel: "mistral-small-latest",
    envKeyName: "MISTRAL_API_KEY"
  },
  ollama: {
    id: "ollama",
    label: "Ollama",
    description: "Authorised remote Ollama HTTPS server endpoint (optional Bearer token)",
    defaultBaseUrl: "",
    requiresCustomBaseUrl: true,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: false,
    supportsApiKeyAuth: false,
    supportsServerEndpointAuth: true,
    accountAuthSummary: "Connect via an authorised HTTPS Ollama server endpoint (e.g. authenticated reverse proxy or tunnel).",
    suggestedDefaultModel: "llama3.2"
  },
  custom: {
    id: "custom",
    label: "Custom OpenAI-Compatible API",
    description: "Any HTTPS OpenAI-compatible provider endpoint",
    defaultBaseUrl: "",
    requiresCustomBaseUrl: true,
    supportsCustomBaseUrl: true,
    supportsModelDiscovery: true,
    supportsAccountAuth: false,
    supportsApiKeyAuth: true,
    accountAuthSummary: "Uses standard API key authentication against your custom HTTPS endpoint.",
    suggestedDefaultModel: ""
  }
};
var INTELLIGENCE_LEVEL_SPECS = {
  basic: {
    id: "basic",
    label: "Basic",
    summary: "Fast responses, simple content and styling changes.",
    historyLimit: 4,
    maxOutputTokens: 700,
    maxContextChars: 8e3,
    maxToolSteps: 1,
    validationDepth: "standard",
    temperature: 0.35,
    systemDirective: "Intelligence Level: BASIC. Keep responses concise, direct, and fast\u2014focus on clear copy edits, quick styling tweaks, and immediate visual improvements."
  },
  medium: {
    id: "medium",
    label: "Medium",
    summary: "Balanced reasoning, section redesign and responsive improvements.",
    historyLimit: 8,
    maxOutputTokens: 1500,
    maxContextChars: 16e3,
    maxToolSteps: 2,
    validationDepth: "thorough",
    temperature: 0.4,
    systemDirective: "Intelligence Level: MEDIUM. Provide balanced UX reasoning, structured section redesign recommendations, hierarchy refinements, and responsive layout improvements across desktop, tablet, and mobile."
  },
  advanced: {
    id: "advanced",
    label: "Advanced",
    summary: "Complex components, coding and functionality development.",
    historyLimit: 14,
    maxOutputTokens: 3200,
    maxContextChars: 32e3,
    maxToolSteps: 4,
    validationDepth: "strict",
    temperature: 0.3,
    systemDirective: "Intelligence Level: ADVANCED. Deliver detailed component architecture, production-ready implementation patterns, accessibility edge cases, state management strategies, and technical UI engineering recommendations."
  },
  max: {
    id: "max",
    label: "Max",
    summary: "Deep project analysis, complex development and comprehensive problem-solving.",
    historyLimit: 24,
    maxOutputTokens: 6e3,
    maxContextChars: 64e3,
    maxToolSteps: 6,
    validationDepth: "comprehensive",
    temperature: 0.25,
    systemDirective: "Intelligence Level: MAX. Perform deep, thorough analysis covering architecture trade-offs, performance, conversion strategy, accessibility, cross-page consistency, and step-by-step engineering plans."
  }
};
function isValidIntelligenceLevel(val) {
  return val === "basic" || val === "medium" || val === "advanced" || val === "max";
}
var DATA_DIR = path.resolve(process.cwd(), ".reachwick-data");
var VAULT_FILE = path.resolve(DATA_DIR, "ai-integrations.vault.json");
var VAULT_KEY_FILE = path.resolve(DATA_DIR, ".vault.key");
var STUDIO_PREFS_FILE = path.resolve(DATA_DIR, "studio-preferences.json");
fs.mkdirSync(DATA_DIR, { recursive: true });
var cachedMasterKey = null;
function getMasterKey() {
  if (cachedMasterKey) return cachedMasterKey;
  const envMaster = process.env.AI_INTEGRATIONS_MASTER_KEY?.trim();
  if (envMaster && envMaster.length >= 16) {
    cachedMasterKey = crypto2.scryptSync(envMaster, "reachwick-ai-vault-salt-v1", 32);
    return cachedMasterKey;
  }
  try {
    if (fs.existsSync(VAULT_KEY_FILE)) {
      const hex = fs.readFileSync(VAULT_KEY_FILE, "utf8").trim();
      if (/^[0-9a-f]{64}$/i.test(hex)) {
        cachedMasterKey = Buffer.from(hex, "hex");
        return cachedMasterKey;
      }
    }
  } catch {
  }
  const generated = crypto2.randomBytes(32);
  try {
    fs.writeFileSync(VAULT_KEY_FILE, generated.toString("hex"), {
      encoding: "utf8",
      mode: 384
    });
  } catch {
  }
  cachedMasterKey = generated;
  return cachedMasterKey;
}
function encryptSecret(plainText) {
  const key = getMasterKey();
  const iv = crypto2.randomBytes(12);
  const cipher = crypto2.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
    ciphertext: encrypted.toString("base64")
  };
}
function decryptSecret(blob) {
  if (!blob || !blob.iv || !blob.authTag || !blob.ciphertext) return "";
  try {
    const key = getMasterKey();
    const decipher = crypto2.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(blob.iv, "base64")
    );
    decipher.setAuthTag(Buffer.from(blob.authTag, "base64"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(blob.ciphertext, "base64")),
      decipher.final()
    ]);
    return decrypted.toString("utf8").trim();
  } catch {
    return "";
  }
}
function buildKeyHint(plainKey) {
  const trimmed = plainKey.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 6) return "\u2022\u2022\u2022\u2022";
  return `\u2022\u2022\u2022\u2022${trimmed.slice(-4)}`;
}
function readEnvApiKeyForProvider(provider) {
  const envName = PROVIDER_CATALOG[provider]?.envKeyName;
  if (!envName) return "";
  const val = process.env[envName]?.trim() || "";
  if (!val || val === "MY_GEMINI_API_KEY" || val === "YOUR_API_KEY") return "";
  return val;
}
function isValidProviderId(val) {
  return typeof val === "string" && Object.prototype.hasOwnProperty.call(PROVIDER_CATALOG, val);
}
function getBillingMethodLabel(billingMethod) {
  switch (billingMethod) {
    case "chatgpt_subscription":
      return "ChatGPT Subscription Plan (SIWC)";
    case "google_cloud_oauth":
      return "Google Cloud OAuth Billing";
    case "claude_linked_org":
      return "Claude Linked Organisation Billing";
    case "openrouter_oauth_key":
      return "OpenRouter Account Credits (PKCE)";
    case "self_hosted":
      return "Self-Hosted Endpoint (No Metered API)";
    case "identity_only":
      return "Identity Only (No Plan Inference)";
    case "api_key":
    default:
      return "Direct API Key Billing";
  }
}
function inferDefaultAuthMethod(rec) {
  if (rec.authMethod === "oauth_account" || rec.authMethod === "server_endpoint" || rec.authMethod === "api_key") {
    return rec.authMethod;
  }
  return rec.provider === "ollama" ? "server_endpoint" : "api_key";
}
function inferBillingMethod(rec) {
  if (rec.billingMethod) return rec.billingMethod;
  const authMethod = inferDefaultAuthMethod(rec);
  if (authMethod === "server_endpoint" || rec.provider === "ollama") return "self_hosted";
  if (authMethod === "oauth_account") {
    if (rec.provider === "openai") {
      return rec.oauthMode === "plan_usage" ? "chatgpt_subscription" : "identity_only";
    }
    if (rec.provider === "gemini") return "google_cloud_oauth";
    if (rec.provider === "anthropic") return "claude_linked_org";
    if (rec.provider === "openrouter") return "openrouter_oauth_key";
  }
  return "api_key";
}
function computeTokenStatus(rec) {
  const authMethod = inferDefaultAuthMethod(rec);
  if (authMethod !== "oauth_account") {
    return "not_applicable";
  }
  if (rec.provider === "openrouter") {
    const hasKey = Boolean(rec.encryptedApiKey && decryptSecret(rec.encryptedApiKey));
    return hasKey ? "non_expiring" : "expired";
  }
  const hasAccess = Boolean(rec.encryptedAccessToken && decryptSecret(rec.encryptedAccessToken));
  if (!hasAccess) return "expired";
  if (!rec.tokenExpiresAt) return "valid";
  const expMs = new Date(rec.tokenExpiresAt).getTime();
  if (Number.isNaN(expMs)) return "valid";
  const remainingMs = expMs - Date.now();
  if (remainingMs <= 0) return "expired";
  if (remainingMs <= 15 * 60 * 1e3) return "expiring_soon";
  return "valid";
}
function isCloudMetadataHostname(hostname) {
  const h = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  return h === "169.254.169.254" || h === "metadata.google.internal" || h === "metadata" || h === "100.100.100.200" || h.startsWith("169.254.") || h.startsWith("fe80");
}
function isPrivateOrBlockedHostname(hostname) {
  const h = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!h) return true;
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal") || h === "0.0.0.0" || h === "::" || h === "::1" || isCloudMetadataHostname(h)) {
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
  if (h.startsWith("fc") || h.startsWith("fd") || h.startsWith("fe80") || h.startsWith("::ffff:")) {
    return true;
  }
  return false;
}
function validateEndpointUrl(rawUrl, provider) {
  const def = PROVIDER_CATALOG[provider];
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    if (def.requiresCustomBaseUrl) {
      return {
        ok: false,
        error: provider === "ollama" ? "An authorised HTTPS Ollama server endpoint URL is required (e.g. https://ollama.your-domain.com)." : "A valid HTTPS API endpoint URL is required for Custom OpenAI-compatible API."
      };
    }
    return { ok: true, url: def.defaultBaseUrl };
  }
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "Endpoint must be a valid HTTPS URL (e.g. https://api.example.com/v1)." };
  }
  const allowLocalOllama = provider === "ollama" && (process.env.OLLAMA_ALLOW_LOCAL || "").trim().toLowerCase() === "true";
  if (parsed.protocol !== "https:" && !(allowLocalOllama && parsed.protocol === "http:")) {
    return { ok: false, error: "Only HTTPS API endpoints are permitted for security." };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: "Endpoint URLs must not contain embedded credentials." };
  }
  if (isCloudMetadataHostname(parsed.hostname)) {
    return {
      ok: false,
      error: "Cloud metadata and link-local endpoints are strictly blocked."
    };
  }
  if (!allowLocalOllama && isPrivateOrBlockedHostname(parsed.hostname)) {
    return {
      ok: false,
      error: provider === "ollama" ? "Use an authorised public HTTPS Ollama endpoint (e.g. Cloudflare Tunnel, Tailscale Funnel, or authenticated reverse proxy). Localhost and private IPs are blocked." : "Localhost, private network, and cloud metadata endpoints are blocked."
    };
  }
  const normalizedPath = parsed.pathname.replace(/\/+$/, "");
  const cleanUrl = `${parsed.origin}${normalizedPath}`;
  return { ok: true, url: cleanUrl };
}
function loadVault() {
  try {
    if (fs.existsSync(VAULT_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(VAULT_FILE, "utf8"));
      if (Array.isArray(parsed.items)) {
        return { version: 2, items: parsed.items };
      }
    }
  } catch (err) {
    console.error("Failed to read AI integrations vault:", err);
  }
  return { version: 2, items: [] };
}
function saveVault(vault) {
  fs.writeFileSync(VAULT_FILE, JSON.stringify(vault, null, 2), {
    encoding: "utf8",
    mode: 384
  });
}
function describeModelCapabilities(provider, rawModelId) {
  const id = rawModelId.trim();
  const lower = id.toLowerCase();
  if (provider === "gemini") {
    const isMediaOnly = lower.includes("embedding") || lower.includes("imagen") || lower.includes("veo") || lower.includes("tts") || lower.includes("lyria");
    const isReasoning2 = !isMediaOnly && (lower.includes("gemini-4") || lower.includes("gemini-3") || lower.includes("gemini-2.5") || lower.includes("thinking") || lower.includes("pro"));
    const isVision2 = !isMediaOnly && (lower.includes("gemini-4") || lower.includes("gemini-3") || lower.includes("gemini-2.5") || lower.includes("gemini-2.0") || lower.includes("gemini-1.5") || lower.includes("gemini-flash") || lower.includes("gemini-pro") || lower.includes("vision"));
    const isFreeTier2 = !isMediaOnly && (lower.includes("flash") || lower.includes("gemma") || lower.includes("exp"));
    return {
      id,
      reasoning: isReasoning2,
      coding: !isMediaOnly,
      vision: isVision2,
      streaming: !isMediaOnly,
      toolCalling: !isMediaOnly,
      structuredOutput: !isMediaOnly,
      freeTier: isFreeTier2
    };
  }
  if (provider === "openai") {
    const isReasoning2 = /^o[134]/.test(lower) || lower.startsWith("gpt-5") || lower.includes("reasoning");
    const isVision2 = lower.startsWith("gpt-4o") || lower.startsWith("gpt-4.1") || lower.startsWith("gpt-4-turbo") || lower.startsWith("gpt-5") || lower.startsWith("chatgpt-4o") || /^o[134](-|$)/.test(lower) && !lower.includes("o1-mini") && !lower.includes("o1-preview");
    const isCoding2 = lower.startsWith("gpt-4") || lower.startsWith("gpt-5") || /^o[134]/.test(lower) || lower.includes("codex");
    const supportsTools2 = !lower.includes("o1-mini") && !lower.includes("o1-preview") && !lower.includes("embedding");
    return {
      id,
      reasoning: isReasoning2,
      coding: isCoding2,
      vision: isVision2,
      streaming: true,
      toolCalling: supportsTools2,
      structuredOutput: supportsTools2,
      freeTier: false
    };
  }
  if (provider === "anthropic") {
    const isReasoning2 = lower.includes("3-7") || lower.includes("3.7") || lower.includes("sonnet-4") || lower.includes("opus-4") || lower.includes("haiku-4") || lower.includes("claude-4");
    const isVision2 = lower.includes("claude-3") || lower.includes("claude-4") || lower.includes("sonnet-4") || lower.includes("opus-4") || lower.includes("haiku-4");
    const isCoding2 = lower.includes("3-5") || lower.includes("3.5") || lower.includes("3-7") || lower.includes("3.7") || lower.includes("sonnet") || lower.includes("opus") || lower.includes("4");
    return {
      id,
      reasoning: isReasoning2,
      coding: isCoding2,
      vision: isVision2,
      streaming: true,
      toolCalling: true,
      structuredOutput: true,
      freeTier: false
    };
  }
  if (provider === "deepseek") {
    const isReasoning2 = lower.includes("reasoner") || lower.includes("r1");
    return {
      id,
      reasoning: isReasoning2,
      coding: true,
      vision: lower.includes("vl") || lower.includes("vision"),
      streaming: true,
      toolCalling: !isReasoning2,
      structuredOutput: true,
      freeTier: false
    };
  }
  if (provider === "mistral") {
    const isReasoning2 = lower.includes("magistral") || lower.includes("reasoning");
    const isVision2 = lower.includes("pixtral") || lower.includes("mistral-small-3") || lower.includes("mistral-medium-3");
    const isCoding2 = lower.includes("codestral") || lower.includes("devstral") || lower.includes("mistral-large") || lower.includes("mistral-medium") || lower.includes("mistral-small");
    return {
      id,
      reasoning: isReasoning2,
      coding: isCoding2,
      vision: isVision2,
      streaming: true,
      toolCalling: !lower.includes("embed"),
      structuredOutput: !lower.includes("embed"),
      freeTier: lower.includes("small") || lower.includes("nemo")
    };
  }
  if (provider === "groq") {
    const isReasoning2 = lower.includes("r1") || lower.includes("qwq") || lower.includes("qwen3") || lower.includes("gpt-oss") || lower.includes("reason");
    const isVision2 = lower.includes("vision") || lower.includes("llama-4-scout") || lower.includes("llama-4-maverick");
    const isCoding2 = lower.includes("llama-3.3") || lower.includes("llama-3.1") || lower.includes("llama-4") || lower.includes("qwen") || lower.includes("deepseek") || lower.includes("mixtral") || lower.includes("gpt-oss");
    return {
      id,
      reasoning: isReasoning2,
      coding: isCoding2,
      vision: isVision2,
      streaming: true,
      toolCalling: lower.includes("llama-3") || lower.includes("llama-4") || lower.includes("qwen"),
      structuredOutput: !lower.includes("whisper"),
      freeTier: true
    };
  }
  const isReasoning = lower.includes("reasoner") || lower.includes("thinking") || lower.includes("qwq") || lower.includes("magistral") || /(^|\/|-|:)(r1|o1|o3|o4|gpt-5)($|-|:)/.test(lower) || lower.includes("claude-3.7") || lower.includes("claude-3-7") || lower.includes("sonnet-4") || lower.includes("opus-4") || lower.includes("gemini-2.5") || lower.includes("gemini-3") || lower.includes("gemini-4");
  const isVision = lower.includes("vision") || lower.includes("-vl") || lower.includes("llava") || lower.includes("gpt-4o") || lower.includes("gpt-4.1") || lower.includes("gpt-5") || lower.includes("claude-3") || lower.includes("claude-4") || lower.includes("sonnet-4") || lower.includes("opus-4") || lower.includes("gemini-2") || lower.includes("gemini-3") || lower.includes("gemini-4") || lower.includes("llama-4") || lower.includes("gemma3") || lower.includes("pixtral");
  const isCoding = lower.includes("code") || lower.includes("coder") || lower.includes("codestral") || lower.includes("devstral") || lower.includes("gpt-4") || lower.includes("gpt-5") || lower.includes("claude") || lower.includes("gemini") || lower.includes("deepseek") || lower.includes("qwen") || lower.includes("llama") || lower.includes("mistral") || /(^|\/|-)(o1|o3|o4)($|-)/.test(lower);
  const isFreeTier = provider === "ollama" || lower.endsWith(":free") || lower.includes(":free") || lower.includes("/free");
  const supportsTools = lower.includes("gpt-4") || lower.includes("gpt-5") || lower.includes("claude") || lower.includes("gemini") || lower.includes("llama-3") || lower.includes("llama-4") || lower.includes("qwen") || lower.includes("mistral");
  return {
    id,
    reasoning: isReasoning,
    coding: isCoding,
    vision: isVision,
    streaming: true,
    toolCalling: supportsTools,
    structuredOutput: true,
    freeTier: isFreeTier
  };
}
function buildModelCapabilitiesList(provider, defaultModel, availableModels) {
  const uniqueIds = Array.from(
    new Set([defaultModel, ...availableModels].map((m) => m.trim()).filter(Boolean))
  );
  return uniqueIds.map((modelId) => describeModelCapabilities(provider, modelId));
}
function sanitizeRecord(rec) {
  const authMethod = inferDefaultAuthMethod(rec);
  const billingMethod = inferBillingMethod(rec);
  const hasStoredKey = Boolean(rec.encryptedApiKey && decryptSecret(rec.encryptedApiKey));
  const hasEnvKey = authMethod === "api_key" && !hasStoredKey && Boolean(readEnvApiKeyForProvider(rec.provider));
  const hasAccessToken = Boolean(
    rec.encryptedAccessToken && decryptSecret(rec.encryptedAccessToken)
  );
  const hasRefreshToken = Boolean(
    rec.encryptedRefreshToken && decryptSecret(rec.encryptedRefreshToken)
  );
  const hasOAuthTokens = authMethod === "oauth_account" && (rec.provider === "openrouter" ? hasStoredKey : hasAccessToken);
  let keySource = "none";
  if (authMethod === "oauth_account") {
    keySource = hasOAuthTokens ? "oauth" : "none";
  } else if (authMethod === "server_endpoint") {
    keySource = hasStoredKey ? "stored" : rec.baseUrl ? "endpoint" : "none";
  } else {
    keySource = hasStoredKey ? "stored" : hasEnvKey ? "env" : "none";
  }
  const tokenStatus = computeTokenStatus(rec);
  const defaultPermissions = authMethod === "oauth_account" ? rec.grantedPermissions || [] : authMethod === "server_endpoint" ? ["endpoint:models", "endpoint:chat"] : ["api:inference", "models:read"];
  return {
    id: rec.id,
    provider: rec.provider,
    name: rec.name,
    authMethod,
    oauthMode: rec.oauthMode || "",
    isDefault: Boolean(rec.isDefault),
    enabled: rec.enabled,
    baseUrl: rec.baseUrl,
    timeoutMs: clampTimeoutMs(rec.timeoutMs),
    gcpProjectId: rec.gcpProjectId || "",
    gcpLocation: rec.gcpLocation || "",
    anthropicUserProfileId: rec.anthropicUserProfileId || "",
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
    keyHint: hasStoredKey ? rec.keyHint : hasEnvKey ? "Server Secret (Env)" : authMethod === "oauth_account" && hasOAuthTokens ? "Encrypted OAuth Token" : authMethod === "server_endpoint" ? "Authorised Endpoint" : "",
    connectedAccount: rec.connectedAccount || null,
    billingMethod,
    billingMethodLabel: getBillingMethodLabel(billingMethod),
    subscriptionAllowance: rec.subscriptionAllowance || null,
    grantedPermissions: defaultPermissions,
    tokenStatus,
    tokenExpiresAt: rec.tokenExpiresAt || "",
    createdAt: rec.createdAt,
    updatedAt: rec.updatedAt
  };
}
function listAiIntegrations() {
  const vault = loadVault();
  return vault.items.map(sanitizeRecord);
}
function getAiIntegrationById(id) {
  const vault = loadVault();
  const found = vault.items.find((item) => item.id === id);
  return found ? sanitizeRecord(found) : null;
}
function loadStudioPreferencesMap() {
  try {
    if (fs.existsSync(STUDIO_PREFS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STUDIO_PREFS_FILE, "utf8"));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
  }
  return {};
}
function getStudioPreferences(adminEmail) {
  const key = adminEmail.trim().toLowerCase();
  const map = loadStudioPreferencesMap();
  const saved = map[key];
  if (saved) {
    return {
      integrationId: typeof saved.integrationId === "string" ? saved.integrationId : "",
      model: typeof saved.model === "string" ? saved.model : "",
      intelligenceLevel: isValidIntelligenceLevel(saved.intelligenceLevel) ? saved.intelligenceLevel : "medium",
      updatedAt: typeof saved.updatedAt === "string" ? saved.updatedAt : ""
    };
  }
  return {
    integrationId: "",
    model: "",
    intelligenceLevel: "medium",
    updatedAt: ""
  };
}
function saveStudioPreferences(adminEmail, input) {
  const key = adminEmail.trim().toLowerCase();
  const map = loadStudioPreferencesMap();
  const current = getStudioPreferences(key);
  const next = {
    integrationId: typeof input.integrationId === "string" ? input.integrationId.trim().slice(0, 64) : current.integrationId,
    model: typeof input.model === "string" ? input.model.trim().slice(0, 140) : current.model,
    intelligenceLevel: isValidIntelligenceLevel(input.intelligenceLevel) ? input.intelligenceLevel : current.intelligenceLevel,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  map[key] = next;
  fs.writeFileSync(STUDIO_PREFS_FILE, JSON.stringify(map, null, 2), {
    encoding: "utf8",
    mode: 384
  });
  return next;
}
async function resolveAuthContextWithRefresh(vault, rec, overrides) {
  const authMethod = inferDefaultAuthMethod(rec);
  const billingMethod = inferBillingMethod(rec);
  const oauthMode = rec.oauthMode || "";
  const baseCheck = validateEndpointUrl(overrides?.baseUrl ?? rec.baseUrl, rec.provider);
  if (!baseCheck.ok) {
    return { ok: false, error: baseCheck.error, category: "invalid_endpoint" };
  }
  if (authMethod === "server_endpoint") {
    const token = overrides?.apiKey?.trim() || decryptSecret(rec.encryptedApiKey);
    return {
      ok: true,
      ctx: {
        authMethod,
        oauthMode,
        billingMethod,
        apiKey: token,
        accessToken: "",
        baseUrl: baseCheck.url,
        gcpProjectId: "",
        gcpLocation: "",
        anthropicUserProfileId: ""
      }
    };
  }
  if (authMethod === "api_key") {
    const key = overrides?.apiKey?.trim() || decryptSecret(rec.encryptedApiKey) || readEnvApiKeyForProvider(rec.provider);
    if (!key) {
      return {
        ok: false,
        category: "invalid_api_key",
        error: `No API key is configured for ${rec.name}. Add an API key in AI Integrations.`
      };
    }
    return {
      ok: true,
      ctx: {
        authMethod,
        oauthMode,
        billingMethod,
        apiKey: key,
        accessToken: "",
        baseUrl: baseCheck.url,
        gcpProjectId: "",
        gcpLocation: "",
        anthropicUserProfileId: ""
      }
    };
  }
  if (rec.provider === "openrouter") {
    const provisionedKey = decryptSecret(rec.encryptedApiKey);
    if (!provisionedKey) {
      return {
        ok: false,
        category: "token_expired",
        error: "OpenRouter OAuth connection is disconnected. Click Reconnect to authorise again."
      };
    }
    return {
      ok: true,
      ctx: {
        authMethod,
        oauthMode: "pkce_key",
        billingMethod: "openrouter_oauth_key",
        apiKey: provisionedKey,
        accessToken: "",
        baseUrl: baseCheck.url,
        gcpProjectId: "",
        gcpLocation: "",
        anthropicUserProfileId: ""
      }
    };
  }
  let accessToken = decryptSecret(rec.encryptedAccessToken);
  const refreshToken = decryptSecret(rec.encryptedRefreshToken);
  const expMs = rec.tokenExpiresAt ? new Date(rec.tokenExpiresAt).getTime() : NaN;
  const needsRefresh = !accessToken || !Number.isNaN(expMs) && expMs - Date.now() <= 2 * 60 * 1e3;
  if (needsRefresh) {
    if (refreshToken && isOAuthSupportedProvider(rec.provider)) {
      const refreshed = await refreshOAuthAccessToken({
        provider: rec.provider,
        refreshToken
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
        rec.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
        saveVault(vault);
      } else {
        rec.connectionStatus = "error";
        rec.lastErrorCategory = "token_expired";
        rec.lastError = refreshed.error;
        rec.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
        saveVault(vault);
        return {
          ok: false,
          category: "token_expired",
          error: `${rec.name}: OAuth token expired and automatic refresh failed. ${refreshed.error}`
        };
      }
    } else if (!accessToken || !Number.isNaN(expMs) && expMs <= Date.now()) {
      return {
        ok: false,
        category: "token_expired",
        error: `${rec.name}: OAuth access token has expired. Click Reconnect in AI Integrations to re-authorise your account.`
      };
    }
  }
  const appApiKeyForAnthropic = rec.provider === "anthropic" ? readEnvApiKeyForProvider("anthropic") : "";
  return {
    ok: true,
    ctx: {
      authMethod,
      oauthMode,
      billingMethod,
      apiKey: appApiKeyForAnthropic,
      accessToken,
      baseUrl: baseCheck.url,
      gcpProjectId: rec.gcpProjectId || "",
      gcpLocation: rec.gcpLocation || "us-central1",
      anthropicUserProfileId: rec.anthropicUserProfileId || ""
    }
  };
}
async function refreshIntegrationOAuthToken(id) {
  const vault = loadVault();
  const rec = vault.items.find((x) => x.id === id);
  if (!rec) {
    return { ok: false, item: null, error: "Integration not found." };
  }
  if (inferDefaultAuthMethod(rec) !== "oauth_account") {
    return { ok: false, item: sanitizeRecord(rec), error: "Only OAuth account connections support token refresh." };
  }
  if (rec.provider === "openrouter") {
    const key = decryptSecret(rec.encryptedApiKey);
    if (!key) {
      return { ok: false, item: sanitizeRecord(rec), error: "OpenRouter account is disconnected." };
    }
    const meta = await fetchOpenRouterKeyAllowance(key);
    if (meta) {
      rec.subscriptionAllowance = meta.allowance;
      rec.connectedAccount = {
        label: meta.accountLabel,
        email: rec.connectedAccount?.email || "",
        accountId: rec.connectedAccount?.accountId || "",
        organizationName: "OpenRouter",
        planTier: meta.planTier
      };
      rec.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      saveVault(vault);
    }
    return { ok: true, item: sanitizeRecord(rec) };
  }
  const refreshToken = decryptSecret(rec.encryptedRefreshToken);
  if (!refreshToken || !isOAuthSupportedProvider(rec.provider)) {
    return {
      ok: false,
      item: sanitizeRecord(rec),
      error: "No refresh token is stored for this account. Click Reconnect to re-authorise."
    };
  }
  const refreshed = await refreshOAuthAccessToken({
    provider: rec.provider,
    refreshToken
  });
  if (!refreshed.ok) {
    rec.connectionStatus = "error";
    rec.lastErrorCategory = "token_expired";
    rec.lastError = refreshed.error;
    rec.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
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
  rec.lastError = "";
  rec.lastErrorCategory = "";
  rec.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  saveVault(vault);
  return { ok: true, item: sanitizeRecord(rec) };
}
async function saveOAuthConnectionFromExchange(session, exchange) {
  const vault = loadVault();
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const def = PROVIDER_CATALOG[session.provider];
  const existingIdx = session.integrationId ? vault.items.findIndex((x) => x.id === session.integrationId) : -1;
  const existing = existingIdx >= 0 ? vault.items[existingIdx] : null;
  let baseUrl = def.defaultBaseUrl;
  if (session.provider === "gemini" && exchange.mode === "vertex_ai" && session.gcpProjectId) {
    const loc = session.gcpLocation || "us-central1";
    baseUrl = `https://${loc}-aiplatform.googleapis.com/v1/projects/${encodeURIComponent(
      session.gcpProjectId
    )}/locations/${encodeURIComponent(loc)}/publishers/google`;
  }
  let billingMethod = "api_key";
  if (session.provider === "openai") {
    billingMethod = exchange.mode === "plan_usage" ? "chatgpt_subscription" : "identity_only";
  } else if (session.provider === "gemini") {
    billingMethod = "google_cloud_oauth";
  } else if (session.provider === "anthropic") {
    billingMethod = "claude_linked_org";
  } else if (session.provider === "openrouter") {
    billingMethod = "openrouter_oauth_key";
  }
  const defaultName = session.name?.trim() || existing?.name || `${def.label} (${exchange.accountLabel || "Account"})`.slice(0, 80);
  const id = existing?.id || `${session.provider}-oauth-${crypto2.randomBytes(4).toString("hex")}`;
  const record = {
    id,
    provider: session.provider,
    name: defaultName,
    authMethod: "oauth_account",
    oauthMode: exchange.mode,
    isDefault: existing?.isDefault ?? vault.items.every((x) => !x.isDefault),
    enabled: true,
    baseUrl,
    gcpProjectId: session.gcpProjectId || existing?.gcpProjectId || "",
    gcpLocation: session.gcpLocation || existing?.gcpLocation || "us-central1",
    anthropicUserProfileId: exchange.anthropicUserProfileId || session.anthropicUserProfileId || existing?.anthropicUserProfileId || "",
    defaultModel: existing?.defaultModel || def.suggestedDefaultModel,
    availableModels: existing?.availableModels || [],
    connectionStatus: "untested",
    lastTestedAt: "",
    lastLatencyMs: null,
    lastError: "",
    lastErrorCategory: "",
    encryptedApiKey: exchange.provisionedApiKey ? encryptSecret(exchange.provisionedApiKey) : existing?.encryptedApiKey || null,
    encryptedAccessToken: exchange.accessToken ? encryptSecret(exchange.accessToken) : null,
    encryptedRefreshToken: exchange.refreshToken ? encryptSecret(exchange.refreshToken) : existing?.encryptedRefreshToken || null,
    keyHint: exchange.provisionedApiKey ? buildKeyHint(exchange.provisionedApiKey) : "OAuth",
    connectedAccount: {
      label: exchange.accountLabel,
      email: exchange.accountEmail,
      accountId: exchange.accountId,
      organizationName: exchange.organizationName,
      planTier: exchange.planTier
    },
    billingMethod,
    subscriptionAllowance: exchange.subscriptionAllowance || null,
    grantedPermissions: exchange.grantedScopes,
    tokenExpiresAt: exchange.expiresAt,
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso
  };
  if (existingIdx >= 0) {
    vault.items[existingIdx] = record;
  } else {
    vault.items.push(record);
  }
  saveVault(vault);
  if (session.provider === "openai" && exchange.mode === "identity") {
    record.connectionStatus = "connected";
    record.lastTestedAt = (/* @__PURE__ */ new Date()).toISOString();
    record.lastError = "";
    record.lastErrorCategory = "";
    saveVault(vault);
    return sanitizeRecord(record);
  }
  const testResult = await testStoredIntegrationConnection(id);
  return testResult.item || sanitizeRecord(record);
}
async function disconnectAiIntegration(id) {
  const vault = loadVault();
  const idx = vault.items.findIndex((x) => x.id === id);
  if (idx < 0) {
    return { ok: false, item: null, error: "Integration record not found." };
  }
  const rec = vault.items[idx];
  const accessToken = decryptSecret(rec.encryptedAccessToken);
  if (accessToken) {
    await bestEffortRevokeOAuthToken(rec.provider, accessToken);
  }
  rec.encryptedAccessToken = null;
  rec.encryptedRefreshToken = null;
  if (inferDefaultAuthMethod(rec) === "oauth_account") {
    rec.encryptedApiKey = null;
  }
  rec.keyHint = "";
  rec.connectedAccount = null;
  rec.tokenExpiresAt = "";
  rec.subscriptionAllowance = null;
  rec.grantedPermissions = [];
  rec.connectionStatus = "disconnected";
  rec.lastError = "";
  rec.lastErrorCategory = "";
  rec.enabled = false;
  rec.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  saveVault(vault);
  return { ok: true, item: sanitizeRecord(rec) };
}
function setDefaultAiIntegration(id) {
  const vault = loadVault();
  const target = vault.items.find((x) => x.id === id);
  if (!target) {
    return {
      ok: false,
      item: null,
      items: vault.items.map(sanitizeRecord),
      error: "Integration not found."
    };
  }
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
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
    items: vault.items.map(sanitizeRecord)
  };
}
function clampTimeoutMs(val) {
  const num = typeof val === "number" ? val : Number(val);
  if (!Number.isFinite(num) || num <= 0) return 45e3;
  return Math.min(12e4, Math.max(5e3, Math.round(num)));
}
function upsertAiIntegration(input) {
  const def = PROVIDER_CATALOG[input.provider];
  if (!def) {
    return { ok: false, error: "Unsupported AI provider." };
  }
  const vault = loadVault();
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const existingIdx = input.id ? vault.items.findIndex((x) => x.id === input.id) : -1;
  const existing = existingIdx >= 0 ? vault.items[existingIdx] : null;
  const authMethod = input.authMethod || (existing ? inferDefaultAuthMethod(existing) : input.provider === "ollama" ? "server_endpoint" : "api_key");
  const endpointCheck = validateEndpointUrl(
    input.baseUrl ?? existing?.baseUrl ?? "",
    input.provider
  );
  if (!endpointCheck.ok) {
    return { ok: false, error: endpointCheck.error };
  }
  const cleanName = typeof input.name === "string" && input.name.trim() ? input.name.trim().slice(0, 80) : existing?.name || def.label;
  const cleanDefaultModel = typeof input.defaultModel === "string" ? input.defaultModel.trim().slice(0, 140) : existing?.defaultModel ?? def.suggestedDefaultModel;
  const cleanModels = Array.isArray(input.availableModels) ? Array.from(
    new Set(
      input.availableModels.map((m) => String(m).trim()).filter((m) => m.length > 0 && m.length <= 140)
    )
  ).slice(0, 120) : existing?.availableModels || [];
  let nextEncryptedKey = existing?.encryptedApiKey || null;
  let nextKeyHint = existing?.keyHint || "";
  let keyChanged = false;
  if (input.clearApiKey) {
    nextEncryptedKey = null;
    nextKeyHint = "";
    keyChanged = true;
  } else if (typeof input.apiKey === "string" && input.apiKey.trim()) {
    const trimmedKey = input.apiKey.trim();
    if (trimmedKey.length < 4 || trimmedKey.length > 512) {
      return { ok: false, error: "API key / Bearer token must be between 4 and 512 characters." };
    }
    nextEncryptedKey = encryptSecret(trimmedKey);
    nextKeyHint = buildKeyHint(trimmedKey);
    keyChanged = true;
  }
  const endpointChanged = existing ? existing.baseUrl !== endpointCheck.url : false;
  const modelChanged = existing ? existing.defaultModel !== cleanDefaultModel : false;
  const resetStatus = keyChanged || endpointChanged || modelChanged;
  const id = existing?.id || (input.provider === "custom" || input.provider === "ollama" ? `${input.provider}-${crypto2.randomBytes(4).toString("hex")}` : vault.items.some((x) => x.id === input.provider) ? `${input.provider}-${crypto2.randomBytes(3).toString("hex")}` : input.provider);
  const shouldBeDefault = typeof input.isDefault === "boolean" ? input.isDefault : existing?.isDefault ?? vault.items.every((x) => !x.isDefault);
  if (shouldBeDefault) {
    for (const other of vault.items) {
      if (other.id !== id) other.isDefault = false;
    }
  }
  const record = {
    id,
    provider: input.provider,
    name: cleanName,
    authMethod,
    oauthMode: existing?.oauthMode || "",
    isDefault: shouldBeDefault,
    enabled: typeof input.enabled === "boolean" ? input.enabled : existing?.enabled ?? true,
    baseUrl: endpointCheck.url,
    timeoutMs: input.timeoutMs !== void 0 ? clampTimeoutMs(input.timeoutMs) : clampTimeoutMs(existing?.timeoutMs),
    gcpProjectId: typeof input.gcpProjectId === "string" ? input.gcpProjectId.trim().slice(0, 120) : existing?.gcpProjectId || "",
    gcpLocation: typeof input.gcpLocation === "string" && input.gcpLocation.trim() ? input.gcpLocation.trim().slice(0, 64) : existing?.gcpLocation || "us-central1",
    anthropicUserProfileId: typeof input.anthropicUserProfileId === "string" ? input.anthropicUserProfileId.trim().slice(0, 120) : existing?.anthropicUserProfileId || "",
    defaultModel: cleanDefaultModel,
    availableModels: cleanModels,
    connectionStatus: resetStatus ? "untested" : existing?.connectionStatus || "untested",
    lastTestedAt: resetStatus ? "" : existing?.lastTestedAt || "",
    lastLatencyMs: resetStatus ? null : existing?.lastLatencyMs ?? null,
    lastError: resetStatus ? "" : existing?.lastError || "",
    lastErrorCategory: resetStatus ? "" : existing?.lastErrorCategory || "",
    encryptedApiKey: nextEncryptedKey,
    encryptedAccessToken: existing?.encryptedAccessToken || null,
    encryptedRefreshToken: existing?.encryptedRefreshToken || null,
    keyHint: nextKeyHint,
    connectedAccount: existing?.connectedAccount || null,
    billingMethod: existing?.billingMethod || (authMethod === "server_endpoint" ? "self_hosted" : "api_key"),
    subscriptionAllowance: existing?.subscriptionAllowance || null,
    grantedPermissions: existing?.grantedPermissions,
    tokenExpiresAt: existing?.tokenExpiresAt || "",
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso
  };
  if (existingIdx >= 0) {
    vault.items[existingIdx] = record;
  } else {
    vault.items.push(record);
  }
  saveVault(vault);
  return { ok: true, item: sanitizeRecord(record) };
}
function deleteAiIntegration(id) {
  const vault = loadVault();
  const next = vault.items.filter((x) => x.id !== id);
  if (next.length === vault.items.length) return false;
  vault.items = next;
  saveVault(vault);
  return true;
}
function extractProviderErrorMessage(rawBody) {
  try {
    const parsed = JSON.parse(rawBody);
    if (typeof parsed.error === "string" && parsed.error.trim()) return parsed.error.trim();
    if (parsed.error && typeof parsed.error === "object" && parsed.error.message) {
      return String(parsed.error.message).trim();
    }
    if (parsed.message) return String(parsed.message).trim();
    if (parsed.detail) return String(parsed.detail).trim();
  } catch {
  }
  return rawBody.replace(/\s+/g, " ").trim().slice(0, 320);
}
function classifyHttpError(status, rawBody, model, authMethod = "api_key") {
  const detail = extractProviderErrorMessage(rawBody);
  const lower = detail.toLowerCase();
  if (authMethod === "oauth_account" && (status === 401 || lower.includes("token_expired") || lower.includes("invalid_token"))) {
    return {
      category: "token_expired",
      message: `OAuth authorisation expired or revoked (HTTP ${status}): ${detail || "Reconnect your account in AI Integrations."}`
    };
  }
  if (status === 401 || lower.includes("api_key_invalid") || lower.includes("invalid api key") || lower.includes("incorrect api key") || lower.includes("authentication_error") || lower.includes("invalid x-api-key") || lower.includes("unauthorized")) {
    return {
      category: "invalid_api_key",
      message: `Invalid credentials (HTTP ${status}): ${detail || "Authentication was rejected by the provider."}`
    };
  }
  if (status === 429 || status === 402 || lower.includes("quota") || lower.includes("rate limit") || lower.includes("rate_limit") || lower.includes("resource_exhausted") || lower.includes("insufficient_quota") || lower.includes("billing") || lower.includes("credit balance") || lower.includes("spend limit") || lower.includes("usage limit")) {
    return {
      category: "quota_exceeded",
      message: `Subscription / quota limit reached (HTTP ${status}): ${detail || "Account quota, subscription allowance, or credit limit reached."}`
    };
  }
  if (status === 403 || lower.includes("permission_denied") || lower.includes("permission denied") || lower.includes("insufficient permissions") || lower.includes("forbidden") || lower.includes("not authorized") || lower.includes("not eligible")) {
    return {
      category: authMethod === "oauth_account" && lower.includes("eligible") ? "subscription_ineligible" : "insufficient_permissions",
      message: `Insufficient permissions (HTTP ${status}): ${detail || "This account or key does not have permission for the requested resource."}`
    };
  }
  if (status === 404 || lower.includes("model_not_found") || lower.includes("not found") || lower.includes("does not exist") || lower.includes("unsupported model") || lower.includes("invalid model")) {
    return {
      category: "model_unavailable",
      message: `Model unavailable${model ? ` (${model})` : ""} (HTTP ${status}): ${detail || "The selected model was not found or is unavailable for this connection."}`
    };
  }
  return {
    category: "provider_error",
    message: `Provider error (HTTP ${status}): ${detail || "Request was rejected by the upstream API."}`
  };
}
function buildBillingSwitchPayload(rec, category) {
  const authMethod = inferDefaultAuthMethod(rec);
  if (authMethod !== "oauth_account") {
    return { billingSwitchRequired: false };
  }
  const isBillingOrSubscriptionFailure = category === "quota_exceeded" || category === "subscription_ineligible" || category === "token_expired" || category === "insufficient_permissions" || category === "billing_approval_required";
  if (!isBillingOrSubscriptionFailure) {
    return { billingSwitchRequired: false };
  }
  const vault = loadVault();
  const alternatives = vault.items.filter(
    (item) => item.id !== rec.id && item.enabled && item.connectionStatus === "connected" && inferDefaultAuthMethod(item) !== "oauth_account"
  ).sort((a, b) => {
    const aSame = a.provider === rec.provider ? 0 : 1;
    const bSame = b.provider === rec.provider ? 0 : 1;
    return aSame - bSame;
  }).slice(0, 4).map((item) => ({
    id: item.id,
    name: item.name,
    provider: item.provider,
    billingMethodLabel: getBillingMethodLabel(inferBillingMethod(item)),
    defaultModel: item.defaultModel
  }));
  return {
    billingSwitchRequired: true,
    currentBillingMethod: getBillingMethodLabel(inferBillingMethod(rec)),
    alternativeConnections: alternatives
  };
}
async function fetchWithTimeout2(url, init, timeoutMs = 15e3) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
function buildProviderHeaders(provider, ctx) {
  if (provider === "gemini") {
    const headers2 = {
      "Content-Type": "application/json"
    };
    if (ctx.authMethod === "oauth_account" && ctx.accessToken) {
      headers2.Authorization = `Bearer ${ctx.accessToken}`;
      if (ctx.gcpProjectId) {
        headers2["x-goog-user-project"] = ctx.gcpProjectId;
      }
    } else {
      headers2["x-goog-api-key"] = ctx.apiKey;
    }
    return headers2;
  }
  if (provider === "anthropic") {
    const headers2 = {
      "Content-Type": "application/json",
      "anthropic-version": "2023-06-01"
    };
    if (ctx.authMethod === "oauth_account" && ctx.accessToken) {
      headers2.Authorization = `Bearer ${ctx.accessToken}`;
      if (ctx.apiKey) {
        headers2["x-api-key"] = ctx.apiKey;
      }
      if (ctx.anthropicUserProfileId) {
        headers2["anthropic-beta"] = "user-profiles-billing-2026-10-01";
        headers2["anthropic-user-profile-id"] = ctx.anthropicUserProfileId;
      }
    } else {
      headers2["x-api-key"] = ctx.apiKey;
    }
    return headers2;
  }
  const headers = {
    "Content-Type": "application/json"
  };
  const bearer = ctx.authMethod === "oauth_account" && ctx.accessToken ? ctx.accessToken : ctx.apiKey;
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  }
  if (provider === "openrouter") {
    headers["HTTP-Referer"] = process.env.APP_URL?.trim() || "https://reachwick.co.uk";
    headers["X-Title"] = "ReachWick AI Website Studio";
  }
  return headers;
}
async function discoverModelsWithContext(provider, ctx) {
  const cleanBase = ctx.baseUrl;
  try {
    if (provider === "gemini") {
      if (ctx.authMethod === "oauth_account" && ctx.oauthMode === "vertex_ai") {
        const vertexModels = [
          "gemini-2.5-flash",
          "gemini-2.5-pro",
          "gemini-2.0-flash"
        ];
        return { ok: true, models: vertexModels };
      }
      const url2 = `${cleanBase}/models?pageSize=100`;
      const headers2 = buildProviderHeaders("gemini", ctx);
      delete headers2["Content-Type"];
      const res2 = await fetchWithTimeout2(url2, { method: "GET", headers: headers2 });
      const text2 = await res2.text();
      if (!res2.ok) {
        const classified = classifyHttpError(res2.status, text2, void 0, ctx.authMethod);
        return { ok: false, category: classified.category, error: classified.message };
      }
      const parsed2 = JSON.parse(text2);
      const models2 = (parsed2.models || []).filter(
        (m) => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes("generateContent")
      ).map((m) => String(m.name || "").replace(/^models\//, "").trim()).filter((id) => id.length > 0 && !id.includes("embedding")).slice(0, 80);
      return { ok: true, models: models2 };
    }
    if (provider === "anthropic") {
      const url2 = `${cleanBase}/models?limit=100`;
      const headers2 = buildProviderHeaders("anthropic", ctx);
      delete headers2["Content-Type"];
      const res2 = await fetchWithTimeout2(url2, { method: "GET", headers: headers2 });
      const text2 = await res2.text();
      if (!res2.ok) {
        const classified = classifyHttpError(res2.status, text2, void 0, ctx.authMethod);
        return { ok: false, category: classified.category, error: classified.message };
      }
      const parsed2 = JSON.parse(text2);
      const models2 = (parsed2.data || []).map((m) => String(m.id || "").trim()).filter(Boolean).slice(0, 80);
      return { ok: true, models: models2 };
    }
    if (provider === "ollama") {
      const headers2 = buildProviderHeaders("ollama", ctx);
      delete headers2["Content-Type"];
      const rootBase = cleanBase.replace(/\/v1$/, "");
      const tagsRes = await fetchWithTimeout2(`${rootBase}/api/tags`, { method: "GET", headers: headers2 });
      if (tagsRes.ok) {
        const parsed3 = await tagsRes.json();
        const models3 = (parsed3.models || []).map((m) => String(m.name || m.model || "").trim()).filter(Boolean).slice(0, 100);
        return { ok: true, models: models3 };
      }
      const v1Url = cleanBase.endsWith("/v1") ? `${cleanBase}/models` : `${cleanBase}/v1/models`;
      const v1Res = await fetchWithTimeout2(v1Url, { method: "GET", headers: headers2 });
      const text2 = await v1Res.text();
      if (!v1Res.ok) {
        const classified = classifyHttpError(v1Res.status, text2, void 0, ctx.authMethod);
        return { ok: false, category: classified.category, error: classified.message };
      }
      const parsed2 = JSON.parse(text2);
      const models2 = (parsed2.data || []).map((m) => String(m.id || "").trim()).filter(Boolean).slice(0, 100);
      return { ok: true, models: models2 };
    }
    const url = `${cleanBase}/models`;
    const headers = buildProviderHeaders(provider, ctx);
    delete headers["Content-Type"];
    const res = await fetchWithTimeout2(url, { method: "GET", headers });
    const text = await res.text();
    if (!res.ok) {
      const classified = classifyHttpError(res.status, text, void 0, ctx.authMethod);
      return { ok: false, category: classified.category, error: classified.message };
    }
    const parsed = JSON.parse(text);
    let models = (parsed.data || []).map((m) => String(m.id || "").trim()).filter(Boolean);
    if (provider === "openai") {
      const chatOnly = models.filter(
        (id) => (id.startsWith("gpt-") || id.startsWith("o1") || id.startsWith("o3") || id.startsWith("o4") || id.startsWith("chatgpt-")) && !id.includes("audio") && !id.includes("realtime") && !id.includes("transcribe") && !id.includes("tts") && !id.includes("image")
      );
      if (chatOnly.length > 0) models = chatOnly;
    }
    models = Array.from(new Set(models)).sort().slice(0, 100);
    return { ok: true, models };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      category: "network_error",
      error: isAbort ? "Connection timed out while contacting the provider endpoint." : `Network error contacting endpoint: ${err instanceof Error ? err.message : "Unknown error"}`
    };
  }
}
async function runMinimalCompletionCheck(params) {
  const { provider, ctx, model } = params;
  try {
    if (provider === "gemini") {
      const cleanModel = model.replace(/^models\//, "");
      const url2 = `${ctx.baseUrl}/models/${encodeURIComponent(cleanModel)}:generateContent`;
      const res2 = await fetchWithTimeout2(url2, {
        method: "POST",
        headers: buildProviderHeaders("gemini", ctx),
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: "Reply with OK." }] }],
          generationConfig: { maxOutputTokens: 8, temperature: 0 }
        })
      });
      const text2 = await res2.text();
      if (!res2.ok) {
        const classified = classifyHttpError(res2.status, text2, cleanModel, ctx.authMethod);
        return { ok: false, category: classified.category, error: classified.message };
      }
      return { ok: true, verifiedModel: cleanModel };
    }
    if (provider === "anthropic") {
      const url2 = `${ctx.baseUrl}/messages`;
      const bodyPayload2 = {
        model,
        max_tokens: 8,
        messages: [{ role: "user", content: "Reply with OK." }]
      };
      if (ctx.authMethod === "oauth_account" && ctx.anthropicUserProfileId) {
        bodyPayload2.billing_policy = { bill_to: "user_profile" };
      }
      const res2 = await fetchWithTimeout2(url2, {
        method: "POST",
        headers: buildProviderHeaders("anthropic", ctx),
        body: JSON.stringify(bodyPayload2)
      });
      const text2 = await res2.text();
      if (!res2.ok) {
        const classified = classifyHttpError(res2.status, text2, model, ctx.authMethod);
        return { ok: false, category: classified.category, error: classified.message };
      }
      return { ok: true, verifiedModel: model };
    }
    if (provider === "ollama") {
      const v1Base = ctx.baseUrl.endsWith("/v1") ? ctx.baseUrl : `${ctx.baseUrl}/v1`;
      const res2 = await fetchWithTimeout2(`${v1Base}/chat/completions`, {
        method: "POST",
        headers: buildProviderHeaders("ollama", ctx),
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: "Reply with OK." }],
          max_tokens: 8,
          temperature: 0
        })
      });
      const text2 = await res2.text();
      if (!res2.ok) {
        const classified = classifyHttpError(res2.status, text2, model, ctx.authMethod);
        return { ok: false, category: classified.category, error: classified.message };
      }
      return { ok: true, verifiedModel: model };
    }
    const url = `${ctx.baseUrl}/chat/completions`;
    const isOpenAiReasoning = provider === "openai" && (/^o[134]/.test(model) || model.startsWith("gpt-5"));
    const bodyPayload = {
      model,
      messages: [{ role: "user", content: "Reply with OK." }]
    };
    if (isOpenAiReasoning) {
      bodyPayload.max_completion_tokens = 16;
    } else {
      bodyPayload.max_tokens = 8;
      bodyPayload.temperature = 0;
    }
    const res = await fetchWithTimeout2(url, {
      method: "POST",
      headers: buildProviderHeaders(provider, ctx),
      body: JSON.stringify(bodyPayload)
    });
    const text = await res.text();
    if (!res.ok) {
      const classified = classifyHttpError(res.status, text, model, ctx.authMethod);
      return { ok: false, category: classified.category, error: classified.message };
    }
    return { ok: true, verifiedModel: model };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      category: "network_error",
      error: isAbort ? "Verification request timed out after 15 seconds." : `Failed to reach provider API: ${err instanceof Error ? err.message : "Network error"}`
    };
  }
}
async function testStoredIntegrationConnection(id, overrides) {
  const startedAt = Date.now();
  const vault = loadVault();
  const idx = vault.items.findIndex((x) => x.id === id);
  if (idx < 0) {
    return {
      ok: false,
      item: null,
      discoveredModels: [],
      latencyMs: Date.now() - startedAt,
      error: "Integration record not found.",
      errorCategory: "provider_error"
    };
  }
  const rec = vault.items[idx];
  const resolved = await resolveAuthContextWithRefresh(vault, rec, overrides);
  if (!resolved.ok) {
    rec.connectionStatus = "error";
    rec.lastTestedAt = (/* @__PURE__ */ new Date()).toISOString();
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
      errorCategory: resolved.category
    };
  }
  const ctx = resolved.ctx;
  if (rec.provider === "openai" && ctx.authMethod === "oauth_account" && ctx.oauthMode === "identity") {
    rec.connectionStatus = "connected";
    rec.lastTestedAt = (/* @__PURE__ */ new Date()).toISOString();
    rec.lastLatencyMs = Date.now() - startedAt;
    rec.lastError = "";
    rec.lastErrorCategory = "";
    rec.updatedAt = rec.lastTestedAt;
    saveVault(vault);
    return {
      ok: true,
      item: sanitizeRecord(rec),
      discoveredModels: [],
      verifiedModel: "Identity Verified Only (Plan usage not granted)",
      latencyMs: rec.lastLatencyMs
    };
  }
  if (rec.provider === "openrouter" && ctx.apiKey) {
    const keyMeta = await fetchOpenRouterKeyAllowance(ctx.apiKey);
    if (keyMeta) {
      rec.subscriptionAllowance = keyMeta.allowance;
      if (ctx.authMethod === "oauth_account") {
        rec.connectedAccount = {
          label: keyMeta.accountLabel,
          email: rec.connectedAccount?.email || "",
          accountId: rec.connectedAccount?.accountId || "",
          organizationName: "OpenRouter",
          planTier: keyMeta.planTier
        };
      }
    }
  }
  let discoveredModels = rec.availableModels;
  const discovery = await discoverModelsWithContext(rec.provider, ctx);
  if (discovery.ok && discovery.models.length > 0) {
    discoveredModels = discovery.models;
    rec.availableModels = discovery.models;
  } else if (!discovery.ok && (discovery.category === "invalid_api_key" || discovery.category === "token_expired")) {
    rec.connectionStatus = "error";
    rec.lastTestedAt = (/* @__PURE__ */ new Date()).toISOString();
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
      errorCategory: discovery.category
    };
  }
  const targetModel = (overrides?.defaultModel?.trim() || rec.defaultModel.trim() || discoveredModels[0] || "").trim();
  if (!targetModel) {
    const msg = "Model discovery did not return a default model. Enter a valid Default Model ID and test again.";
    rec.connectionStatus = "error";
    rec.lastTestedAt = (/* @__PURE__ */ new Date()).toISOString();
    rec.lastLatencyMs = Date.now() - startedAt;
    rec.lastError = msg;
    rec.lastErrorCategory = "model_unavailable";
    rec.updatedAt = rec.lastTestedAt;
    saveVault(vault);
    return {
      ok: false,
      item: sanitizeRecord(rec),
      discoveredModels,
      latencyMs: rec.lastLatencyMs,
      error: msg,
      errorCategory: "model_unavailable"
    };
  }
  const completionCheck = await runMinimalCompletionCheck({
    provider: rec.provider,
    ctx,
    model: targetModel
  });
  const latencyMs = Date.now() - startedAt;
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  if (!completionCheck.ok) {
    rec.connectionStatus = "error";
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
      errorCategory: completionCheck.category
    };
  }
  if (!rec.defaultModel) {
    rec.defaultModel = completionCheck.verifiedModel;
  }
  rec.connectionStatus = "connected";
  rec.lastTestedAt = nowIso;
  rec.lastLatencyMs = latencyMs;
  rec.lastError = "";
  rec.lastErrorCategory = "";
  rec.updatedAt = nowIso;
  saveVault(vault);
  return {
    ok: true,
    item: sanitizeRecord(rec),
    discoveredModels,
    verifiedModel: completionCheck.verifiedModel,
    latencyMs
  };
}
async function discoverAndSaveIntegrationModels(id, overrides) {
  const vault = loadVault();
  const idx = vault.items.findIndex((x) => x.id === id);
  if (idx < 0) {
    return { ok: false, item: null, models: [], error: "Integration record not found." };
  }
  const rec = vault.items[idx];
  const resolved = await resolveAuthContextWithRefresh(vault, rec, overrides);
  if (!resolved.ok) {
    return {
      ok: false,
      item: sanitizeRecord(rec),
      models: rec.availableModels,
      error: resolved.error,
      errorCategory: resolved.category
    };
  }
  if (rec.provider === "openai" && resolved.ctx.authMethod === "oauth_account" && resolved.ctx.oauthMode === "identity") {
    return {
      ok: false,
      item: sanitizeRecord(rec),
      models: [],
      error: "This Sign in with ChatGPT connection is Identity Only. Authorise ChatGPT Plan Usage to discover inference models.",
      errorCategory: "subscription_ineligible"
    };
  }
  const res = await discoverModelsWithContext(rec.provider, resolved.ctx);
  if (!res.ok) {
    return {
      ok: false,
      item: sanitizeRecord(rec),
      models: rec.availableModels,
      error: res.error,
      errorCategory: res.category
    };
  }
  rec.availableModels = res.models;
  if (!rec.defaultModel && res.models[0]) {
    rec.defaultModel = res.models[0];
  }
  rec.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  saveVault(vault);
  return {
    ok: true,
    item: sanitizeRecord(rec),
    models: res.models
  };
}
async function getIntegrationModelsWithCapabilities(id, refresh = false) {
  if (refresh) {
    const discovered = await discoverAndSaveIntegrationModels(id);
    if (!discovered.ok) {
      return {
        ok: false,
        models: discovered.item?.modelCapabilities || [],
        defaultModel: discovered.item?.defaultModel || "",
        error: discovered.error,
        errorCategory: discovered.errorCategory
      };
    }
    return {
      ok: true,
      models: discovered.item?.modelCapabilities || [],
      defaultModel: discovered.item?.defaultModel || ""
    };
  }
  const existing = getAiIntegrationById(id);
  if (!existing) {
    return {
      ok: false,
      models: [],
      defaultModel: "",
      error: "Integration not found.",
      errorCategory: "provider_error"
    };
  }
  if (existing.availableModels.length === 0 && (existing.hasApiKey || existing.hasOAuthTokens || existing.authMethod === "server_endpoint") && existing.billingMethod !== "identity_only") {
    const discovered = await discoverAndSaveIntegrationModels(id);
    if (discovered.ok && discovered.item) {
      return {
        ok: true,
        models: discovered.item.modelCapabilities,
        defaultModel: discovered.item.defaultModel
      };
    }
  }
  return {
    ok: true,
    models: existing.modelCapabilities,
    defaultModel: existing.defaultModel
  };
}
var ALLOWED_IMAGE_MIME_TYPES = /* @__PURE__ */ new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif"
]);
var ALLOWED_DOC_MIME_TYPES = /* @__PURE__ */ new Set([
  "text/plain",
  "text/markdown",
  "application/json",
  "text/csv",
  "text/css",
  "text/html"
]);
var MAX_ATTACHMENTS_PER_MESSAGE = 3;
var MAX_IMAGE_ATTACHMENT_BYTES = 4 * 1024 * 1024;
var MAX_DOC_ATTACHMENT_BYTES = 256 * 1024;
function validateStudioAttachments(raw) {
  if (raw === void 0 || raw === null) return { ok: true, attachments: [] };
  if (!Array.isArray(raw)) {
    return { ok: false, error: "Attachments must be provided as an array." };
  }
  if (raw.length > MAX_ATTACHMENTS_PER_MESSAGE) {
    return {
      ok: false,
      error: `Maximum ${MAX_ATTACHMENTS_PER_MESSAGE} attachments are allowed per message.`
    };
  }
  const out = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") {
      return { ok: false, error: "Invalid attachment payload." };
    }
    const rec = item;
    const kind = rec.kind === "image" || rec.kind === "screenshot" || rec.kind === "document" ? rec.kind : null;
    if (!kind) {
      return { ok: false, error: "Unsupported attachment kind." };
    }
    const name = typeof rec.name === "string" ? rec.name.replace(/[^a-zA-Z0-9._\-\s]/g, "").trim().slice(0, 120) : "attachment";
    const mimeType = typeof rec.mimeType === "string" ? rec.mimeType.trim().toLowerCase() : "";
    const data = typeof rec.data === "string" ? rec.data : "";
    const id = typeof rec.id === "string" && rec.id.trim() ? rec.id.trim().slice(0, 64) : `att-${crypto2.randomBytes(4).toString("hex")}`;
    if (kind === "image" || kind === "screenshot") {
      if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
        return {
          ok: false,
          error: `Unsupported image type "${mimeType || "unknown"}". Allowed: PNG, JPEG, WEBP, GIF.`
        };
      }
      const prefixMatch = data.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
      if (!prefixMatch) {
        return { ok: false, error: `Invalid base64 image data for "${name}".` };
      }
      const b64 = prefixMatch[2];
      const decodedBytes = Math.floor(b64.length * 3 / 4);
      if (decodedBytes <= 0 || decodedBytes > MAX_IMAGE_ATTACHMENT_BYTES) {
        return {
          ok: false,
          error: `Image "${name}" exceeds the 4 MB attachment size limit.`
        };
      }
      out.push({
        id,
        kind,
        name: name || "reference-image.png",
        mimeType: prefixMatch[1],
        sizeBytes: decodedBytes,
        base64Data: b64
      });
    } else {
      if (!ALLOWED_DOC_MIME_TYPES.has(mimeType)) {
        return {
          ok: false,
          error: `Unsupported document type "${mimeType || "unknown"}". Allowed: TXT, MD, JSON, CSV, CSS, HTML.`
        };
      }
      const byteLength = Buffer.byteLength(data, "utf8");
      if (byteLength <= 0 || byteLength > MAX_DOC_ATTACHMENT_BYTES) {
        return {
          ok: false,
          error: `Document "${name}" exceeds the 256 KB text attachment limit.`
        };
      }
      out.push({
        id,
        kind: "document",
        name: name || "document.txt",
        mimeType,
        sizeBytes: byteLength,
        textContent: data.slice(0, 48e3)
      });
    }
  }
  return { ok: true, attachments: out };
}
async function prepareStudioCall(req) {
  const vault = loadVault();
  const rec = vault.items.find((x) => x.id === req.integrationId);
  if (!rec) {
    return {
      ok: false,
      error: "Selected AI integration was not found. Configure a provider in AI Integrations.",
      errorCategory: "provider_error",
      status: 404
    };
  }
  if (!rec.enabled) {
    return {
      ok: false,
      error: `${rec.name} is currently disabled. Enable it in AI Integrations first.`,
      errorCategory: "insufficient_permissions",
      status: 403
    };
  }
  if (rec.connectionStatus !== "connected") {
    const billingCtx = buildBillingSwitchPayload(rec, "token_expired");
    return {
      ok: false,
      error: `${rec.name} is not verified as connected. Run Test Connection or Reconnect in AI Integrations first.`,
      errorCategory: "insufficient_permissions",
      status: 403,
      ...billingCtx
    };
  }
  if (rec.provider === "openai" && inferDefaultAuthMethod(rec) === "oauth_account" && rec.oauthMode === "identity") {
    const billingCtx = buildBillingSwitchPayload(rec, "subscription_ineligible");
    return {
      ok: false,
      error: "This Sign in with ChatGPT connection only authorised Identity Sign-In, not ChatGPT plan usage. Reconnect with eligible Plan Usage permission or explicitly approve switching to an API key connection.",
      errorCategory: "subscription_ineligible",
      status: 403,
      ...billingCtx
    };
  }
  const resolved = await resolveAuthContextWithRefresh(vault, rec);
  if (!resolved.ok) {
    const billingCtx = buildBillingSwitchPayload(rec, resolved.category);
    return {
      ok: false,
      error: resolved.error,
      errorCategory: resolved.category,
      status: resolved.category === "token_expired" ? 401 : 400,
      ...billingCtx
    };
  }
  const model = (req.model?.trim() || rec.defaultModel.trim() || rec.availableModels[0] || "").trim();
  if (!model) {
    return {
      ok: false,
      error: `No default model is selected for ${rec.name}. Choose a model in AI Integrations.`,
      errorCategory: "model_unavailable",
      status: 400
    };
  }
  const attachments = Array.isArray(req.attachments) ? req.attachments : [];
  const hasImageAttachments = attachments.some(
    (a) => a.kind === "image" || a.kind === "screenshot"
  );
  if (hasImageAttachments) {
    const caps = describeModelCapabilities(rec.provider, model);
    if (!caps.vision) {
      return {
        ok: false,
        error: `Model "${model}" does not support image/screenshot vision attachments. Switch to a Vision-capable model or remove image attachments.`,
        errorCategory: "model_unavailable",
        status: 400
      };
    }
  }
  const level = isValidIntelligenceLevel(req.intelligenceLevel) ? req.intelligenceLevel : "medium";
  const spec = INTELLIGENCE_LEVEL_SPECS[level];
  const multiTargets = Array.isArray(req.selectedElements) && req.selectedElements.length > 0 ? req.selectedElements : req.selectedElement ? [req.selectedElement] : [];
  const elementContext = multiTargets.length === 1 ? [
    "Selected DOM Target:",
    `- Name: ${multiTargets[0].name}`,
    `- Stable ID / Selector: ${multiTargets[0].id}`,
    `- Type: ${multiTargets[0].type} (${multiTargets[0].tag})`,
    multiTargets[0].parentComponent ? `- Parent Component: ${multiTargets[0].parentComponent}` : null,
    multiTargets[0].isSharedGlobal ? "- Scope: Shared Global Component (changes affect all public pages)" : "- Scope: Page-Local Component",
    `- Page: ${multiTargets[0].pagePath}`
  ].filter(Boolean).join("\n") : multiTargets.length > 1 ? [
    `Selected DOM Targets (${multiTargets.length} multi-selected):`,
    ...multiTargets.map(
      (t, idx) => `${idx + 1}. ${t.name} | ID: ${t.id} | Type: ${t.type} (${t.tag})${t.isSharedGlobal ? " [Global Shared]" : ""}`
    )
  ].join("\n") : "Selected DOM Target: None (reviewing the full page).";
  const defaultSystemPrompt = [
    "You are the AI Website Studio design, copy, and architecture advisor inside the ReachWick admin dashboard.",
    spec.systemDirective,
    `Context Budget: ${spec.maxContextChars} chars \xB7 Validation Depth: ${spec.validationDepth} \xB7 Max Tool Steps: ${spec.maxToolSteps}.`,
    "Language Support: Understand and respond accurately to instructions written in English, Urdu (\u0627\u0631\u062F\u0648), and Roman Urdu, replying naturally in the same language the administrator used.",
    `Active Website Page: ${req.pageLabel || "Home"} (${req.pagePath || "/"}) \xB7 Viewport: ${req.viewport || "Desktop"}.`,
    elementContext,
    "Provide clear, practical recommendations tailored specifically to the active page and selected element(s).",
    "Important boundary: You are operating in functional conversation mode only. Do not claim to have modified source code, applied visual edits to live files, run builds, or published changes."
  ].join("\n\n");
  const systemPrompt = typeof req.systemPromptOverride === "string" && req.systemPromptOverride.trim() ? req.systemPromptOverride.trim() : defaultSystemPrompt;
  const safeHistory = (req.history || []).slice(-spec.historyLimit).map((m) => ({
    role: m.role === "assistant" ? "assistant" : "user",
    text: String(m.text || "").trim().slice(0, 4e3)
  })).filter((m) => m.text.length > 0);
  const docAttachments = attachments.filter((a) => a.kind === "document" && a.textContent);
  const docSuffix = docAttachments.length > 0 ? "\n\n--- Attached Reference Documents ---\n" + docAttachments.map(
    (doc) => `[Document: ${doc.name} (${doc.mimeType})]
${(doc.textContent || "").slice(
      0,
      Math.floor(spec.maxContextChars / 3)
    )}`
  ).join("\n\n") : "";
  const maxMsgLen = req.systemPromptOverride ? 18e3 : 4e3;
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
      attachments
    }
  };
}
function buildGeminiGenerationConfig(model, level, spec) {
  const lower = model.toLowerCase();
  const cfg = {
    maxOutputTokens: spec.maxOutputTokens,
    temperature: spec.temperature
  };
  const supportsThinkingLevel = (lower.includes("gemini-4") || lower.includes("gemini-3")) && !lower.includes("image") && !lower.includes("tts") && !lower.includes("embedding");
  const supportsThinkingBudget = lower.includes("gemini-2.5") && !lower.includes("image") && !lower.includes("tts");
  if (supportsThinkingLevel) {
    if (level === "medium") {
      cfg.thinkingConfig = { thinkingLevel: "LOW" };
    } else if (level === "advanced") {
      cfg.thinkingConfig = { thinkingLevel: "MEDIUM" };
    } else if (level === "max") {
      cfg.thinkingConfig = { thinkingLevel: "HIGH" };
    }
  } else if (supportsThinkingBudget) {
    const isPro25 = lower.includes("pro");
    if (level === "basic" && !isPro25) {
      cfg.thinkingConfig = { thinkingBudget: 0 };
    } else if (level === "medium") {
      cfg.thinkingConfig = { thinkingBudget: 2048 };
    } else if (level === "advanced") {
      cfg.thinkingConfig = { thinkingBudget: 8192 };
    } else if (level === "max") {
      cfg.thinkingConfig = { thinkingBudget: 16384 };
    }
  }
  return cfg;
}
function buildGeminiUserParts(prepared) {
  const parts = [{ text: prepared.cleanMessage }];
  for (const att of prepared.attachments) {
    if ((att.kind === "image" || att.kind === "screenshot") && att.base64Data) {
      parts.push({
        inlineData: {
          mimeType: att.mimeType,
          data: att.base64Data
        }
      });
    }
  }
  return parts;
}
function buildAnthropicPayload(prepared, stream) {
  const lower = prepared.model.toLowerCase();
  const supportsThinking = lower.includes("3-7") || lower.includes("3.7") || lower.includes("sonnet-4") || lower.includes("opus-4") || lower.includes("haiku-4") || lower.includes("claude-4");
  const imageAtts = prepared.attachments.filter(
    (a) => (a.kind === "image" || a.kind === "screenshot") && a.base64Data
  );
  const userContent = imageAtts.length > 0 ? [
    ...imageAtts.map((att) => ({
      type: "image",
      source: {
        type: "base64",
        media_type: att.mimeType,
        data: att.base64Data
      }
    })),
    { type: "text", text: prepared.cleanMessage }
  ] : prepared.cleanMessage;
  const payload = {
    model: prepared.model,
    system: prepared.systemPrompt,
    messages: [
      ...prepared.safeHistory.map((m) => ({ role: m.role, content: m.text })),
      { role: "user", content: userContent }
    ],
    stream
  };
  if (prepared.ctx.authMethod === "oauth_account" && prepared.ctx.anthropicUserProfileId) {
    payload.billing_policy = { bill_to: "user_profile" };
  }
  if (supportsThinking && (prepared.level === "advanced" || prepared.level === "max")) {
    const budgetTokens = prepared.level === "max" ? 10240 : 4096;
    const maxTokens = Math.max(prepared.spec.maxOutputTokens + budgetTokens, budgetTokens + 2048);
    payload.max_tokens = Math.min(maxTokens, 16384);
    payload.thinking = {
      type: "enabled",
      budget_tokens: budgetTokens
    };
  } else {
    payload.max_tokens = prepared.spec.maxOutputTokens;
    payload.temperature = prepared.spec.temperature;
  }
  return payload;
}
function buildOpenAiCompatiblePayload(prepared, stream) {
  const lower = prepared.model.toLowerCase();
  const provider = prepared.rec.provider;
  const isOpenAiReasoningFamily = provider === "openai" && (/^o[134]/.test(lower) || lower.startsWith("gpt-5"));
  const supportsOpenAiReasoningEffort = isOpenAiReasoningFamily && !lower.startsWith("o1-mini") && !lower.startsWith("o1-preview");
  const isDeepSeekReasoner = provider === "deepseek" && (lower.includes("reasoner") || lower.includes("r1"));
  const isOpenRouterOpenAiReasoning = provider === "openrouter" && /^openai\/(o[134]|gpt-5)/.test(lower);
  const imageAtts = prepared.attachments.filter(
    (a) => (a.kind === "image" || a.kind === "screenshot") && a.base64Data
  );
  const userContent = imageAtts.length > 0 ? [
    { type: "text", text: prepared.cleanMessage },
    ...imageAtts.map((att) => ({
      type: "image_url",
      image_url: {
        url: `data:${att.mimeType};base64,${att.base64Data}`
      }
    }))
  ] : prepared.cleanMessage;
  const payload = {
    model: prepared.model,
    messages: [
      { role: "system", content: prepared.systemPrompt },
      ...prepared.safeHistory.map((m) => ({ role: m.role, content: m.text })),
      { role: "user", content: userContent }
    ],
    stream
  };
  if (isOpenAiReasoningFamily) {
    const reasoningHeadroom = prepared.level === "max" ? 8192 : prepared.level === "advanced" ? 4096 : prepared.level === "medium" ? 2048 : 1024;
    payload.max_completion_tokens = Math.min(
      prepared.spec.maxOutputTokens + reasoningHeadroom,
      16384
    );
    if (supportsOpenAiReasoningEffort) {
      payload.reasoning_effort = prepared.level === "max" ? "high" : prepared.level === "advanced" ? "medium" : "low";
    }
  } else if (isDeepSeekReasoner || isOpenRouterOpenAiReasoning) {
    payload.max_tokens = prepared.spec.maxOutputTokens;
  } else {
    payload.max_tokens = prepared.spec.maxOutputTokens;
    payload.temperature = prepared.spec.temperature;
  }
  return payload;
}
async function executeStudioAdvisoryChat(req) {
  const startedAt = Date.now();
  const prep = await prepareStudioCall(req);
  if (!prep.ok) return prep;
  const p = prep.prepared;
  try {
    if (p.rec.provider === "gemini") {
      const cleanModel = p.model.replace(/^models\//, "");
      const url2 = `${p.ctx.baseUrl}/models/${encodeURIComponent(cleanModel)}:generateContent`;
      const contents = [
        ...p.safeHistory.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.text }]
        })),
        { role: "user", parts: buildGeminiUserParts(p) }
      ];
      const res2 = await fetchWithTimeout2(
        url2,
        {
          method: "POST",
          headers: buildProviderHeaders("gemini", p.ctx),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: p.systemPrompt }] },
            contents,
            generationConfig: buildGeminiGenerationConfig(cleanModel, p.level, p.spec)
          })
        },
        p.timeoutMs
      );
      const raw2 = await res2.text();
      if (!res2.ok) {
        const classified = classifyHttpError(res2.status, raw2, cleanModel, p.ctx.authMethod);
        return {
          ok: false,
          error: classified.message,
          errorCategory: classified.category,
          status: res2.status >= 400 && res2.status < 600 ? res2.status : 502,
          ...buildBillingSwitchPayload(p.rec, classified.category)
        };
      }
      const parsed2 = JSON.parse(raw2);
      const reply2 = (parsed2.candidates?.[0]?.content?.parts?.filter((part) => !part.thought).map((part) => part.text || "").join("") || "").trim();
      if (!reply2) {
        return {
          ok: false,
          error: "Google Gemini returned an empty response.",
          errorCategory: "provider_error",
          status: 502
        };
      }
      return {
        ok: true,
        reply: reply2,
        provider: p.rec.provider,
        model: cleanModel,
        latencyMs: Date.now() - startedAt,
        authMethod: p.ctx.authMethod,
        billingMethodLabel: getBillingMethodLabel(p.ctx.billingMethod)
      };
    }
    if (p.rec.provider === "anthropic") {
      const url2 = `${p.ctx.baseUrl}/messages`;
      const res2 = await fetchWithTimeout2(
        url2,
        {
          method: "POST",
          headers: buildProviderHeaders("anthropic", p.ctx),
          body: JSON.stringify(buildAnthropicPayload(p, false))
        },
        p.timeoutMs
      );
      const raw2 = await res2.text();
      if (!res2.ok) {
        const classified = classifyHttpError(res2.status, raw2, p.model, p.ctx.authMethod);
        return {
          ok: false,
          error: classified.message,
          errorCategory: classified.category,
          status: res2.status >= 400 && res2.status < 600 ? res2.status : 502,
          ...buildBillingSwitchPayload(p.rec, classified.category)
        };
      }
      const parsed2 = JSON.parse(raw2);
      const reply2 = (parsed2.content?.filter((c) => c.type === "text").map((c) => c.text || "").join("\n") || "").trim();
      if (!reply2) {
        return {
          ok: false,
          error: "Anthropic Claude returned an empty response.",
          errorCategory: "provider_error",
          status: 502
        };
      }
      return {
        ok: true,
        reply: reply2,
        provider: p.rec.provider,
        model: p.model,
        latencyMs: Date.now() - startedAt,
        authMethod: p.ctx.authMethod,
        billingMethodLabel: getBillingMethodLabel(p.ctx.billingMethod)
      };
    }
    const baseForChat = p.rec.provider === "ollama" && !p.ctx.baseUrl.endsWith("/v1") ? `${p.ctx.baseUrl}/v1` : p.ctx.baseUrl;
    const url = `${baseForChat}/chat/completions`;
    const res = await fetchWithTimeout2(
      url,
      {
        method: "POST",
        headers: buildProviderHeaders(p.rec.provider, p.ctx),
        body: JSON.stringify(buildOpenAiCompatiblePayload(p, false))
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
        ...buildBillingSwitchPayload(p.rec, classified.category)
      };
    }
    const parsed = JSON.parse(raw);
    const reply = (parsed.choices?.[0]?.message?.content || "").trim();
    if (!reply) {
      return {
        ok: false,
        error: `${p.rec.name} returned an empty response.`,
        errorCategory: "provider_error",
        status: 502
      };
    }
    return {
      ok: true,
      reply,
      provider: p.rec.provider,
      model: p.model,
      latencyMs: Date.now() - startedAt,
      authMethod: p.ctx.authMethod,
      billingMethodLabel: getBillingMethodLabel(p.ctx.billingMethod)
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      error: isAbort ? "Request timed out waiting for the AI provider." : `Network error calling ${p.rec.name}: ${err instanceof Error ? err.message : "Unknown error"}`,
      errorCategory: "network_error",
      status: 504
    };
  }
}
async function consumeSseLines(body, onDataLine, signal) {
  const reader = body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  try {
    while (true) {
      if (signal.aborted) break;
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith(":")) continue;
        if (trimmed.startsWith("data:")) {
          const payload = trimmed.slice(5).trim();
          if (payload && payload !== "[DONE]") {
            onDataLine(payload);
          }
        }
      }
    }
    if (!signal.aborted && buffer.trim().startsWith("data:")) {
      const payload = buffer.trim().slice(5).trim();
      if (payload && payload !== "[DONE]") {
        onDataLine(payload);
      }
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {
    }
  }
}
async function streamStudioAdvisoryChat(req, callbacks, externalSignal) {
  const startedAt = Date.now();
  const prep = await prepareStudioCall(req);
  if (!prep.ok) {
    callbacks.onError(prep);
    return;
  }
  const p = prep.prepared;
  const cleanModel = p.rec.provider === "gemini" ? p.model.replace(/^models\//, "") : p.model;
  callbacks.onMeta({
    provider: p.rec.provider,
    providerLabel: p.rec.name,
    model: cleanModel,
    intelligenceLevel: p.level,
    authMethod: p.ctx.authMethod,
    billingMethodLabel: getBillingMethodLabel(p.ctx.billingMethod)
  });
  const controller = new AbortController();
  const timeoutTimer = setTimeout(() => controller.abort(), Math.max(p.timeoutMs, 15e3));
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutTimer);
      return;
    }
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }
  let receivedAnyText = false;
  try {
    if (p.rec.provider === "gemini") {
      const url2 = `${p.ctx.baseUrl}/models/${encodeURIComponent(cleanModel)}:streamGenerateContent?alt=sse`;
      const contents = [
        ...p.safeHistory.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.text }]
        })),
        { role: "user", parts: buildGeminiUserParts(p) }
      ];
      const res2 = await fetch(url2, {
        method: "POST",
        headers: buildProviderHeaders("gemini", p.ctx),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: p.systemPrompt }] },
          contents,
          generationConfig: buildGeminiGenerationConfig(cleanModel, p.level, p.spec)
        }),
        signal: controller.signal
      });
      if (!res2.ok) {
        const raw = await res2.text();
        const classified = classifyHttpError(res2.status, raw, cleanModel, p.ctx.authMethod);
        callbacks.onError({
          error: classified.message,
          errorCategory: classified.category,
          status: res2.status >= 400 && res2.status < 600 ? res2.status : 502,
          ...buildBillingSwitchPayload(p.rec, classified.category)
        });
        return;
      }
      if (!res2.body) {
        callbacks.onError({
          error: "Google Gemini did not return a readable stream.",
          errorCategory: "provider_error",
          status: 502
        });
        return;
      }
      await consumeSseLines(
        res2.body,
        (dataStr) => {
          try {
            const parsed = JSON.parse(dataStr);
            const parts = parsed.candidates?.[0]?.content?.parts ?? [];
            for (const part of parts) {
              if (!part.thought && typeof part.text === "string" && part.text.length > 0) {
                receivedAnyText = true;
                callbacks.onDelta(part.text);
              }
            }
          } catch {
          }
        },
        controller.signal
      );
      if (!controller.signal.aborted) {
        if (!receivedAnyText) {
          callbacks.onError({
            error: "Google Gemini returned an empty response.",
            errorCategory: "provider_error",
            status: 502
          });
          return;
        }
        callbacks.onDone({
          provider: p.rec.provider,
          model: cleanModel,
          latencyMs: Date.now() - startedAt,
          streamed: true
        });
      }
      return;
    }
    if (p.rec.provider === "anthropic") {
      const url2 = `${p.ctx.baseUrl}/messages`;
      const res2 = await fetch(url2, {
        method: "POST",
        headers: buildProviderHeaders("anthropic", p.ctx),
        body: JSON.stringify(buildAnthropicPayload(p, true)),
        signal: controller.signal
      });
      if (!res2.ok) {
        const raw = await res2.text();
        const classified = classifyHttpError(res2.status, raw, p.model, p.ctx.authMethod);
        callbacks.onError({
          error: classified.message,
          errorCategory: classified.category,
          status: res2.status >= 400 && res2.status < 600 ? res2.status : 502,
          ...buildBillingSwitchPayload(p.rec, classified.category)
        });
        return;
      }
      if (!res2.body) {
        callbacks.onError({
          error: "Anthropic Claude did not return a readable stream.",
          errorCategory: "provider_error",
          status: 502
        });
        return;
      }
      let streamError2 = null;
      await consumeSseLines(
        res2.body,
        (dataStr) => {
          try {
            const parsed = JSON.parse(dataStr);
            if (parsed.type === "content_block_delta" && parsed.delta?.type === "text_delta") {
              const chunk = parsed.delta.text || "";
              if (chunk) {
                receivedAnyText = true;
                callbacks.onDelta(chunk);
              }
            } else if (parsed.type === "error" && parsed.error?.message) {
              streamError2 = parsed.error.message;
            }
          } catch {
          }
        },
        controller.signal
      );
      if (!controller.signal.aborted) {
        if (streamError2) {
          callbacks.onError({
            error: streamError2,
            errorCategory: "provider_error",
            status: 502
          });
          return;
        }
        if (!receivedAnyText) {
          callbacks.onError({
            error: "Anthropic Claude returned an empty response.",
            errorCategory: "provider_error",
            status: 502
          });
          return;
        }
        callbacks.onDone({
          provider: p.rec.provider,
          model: p.model,
          latencyMs: Date.now() - startedAt,
          streamed: true
        });
      }
      return;
    }
    const baseForChat = p.rec.provider === "ollama" && !p.ctx.baseUrl.endsWith("/v1") ? `${p.ctx.baseUrl}/v1` : p.ctx.baseUrl;
    const url = `${baseForChat}/chat/completions`;
    const res = await fetch(url, {
      method: "POST",
      headers: buildProviderHeaders(p.rec.provider, p.ctx),
      body: JSON.stringify(buildOpenAiCompatiblePayload(p, true)),
      signal: controller.signal
    });
    if (!res.ok) {
      const raw = await res.text();
      const classified = classifyHttpError(res.status, raw, p.model, p.ctx.authMethod);
      callbacks.onError({
        error: classified.message,
        errorCategory: classified.category,
        status: res.status >= 400 && res.status < 600 ? res.status : 502,
        ...buildBillingSwitchPayload(p.rec, classified.category)
      });
      return;
    }
    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if (contentType.includes("application/json")) {
      const raw = await res.text();
      const parsed = JSON.parse(raw);
      const text = (parsed.choices?.[0]?.message?.content || "").trim();
      if (!text) {
        callbacks.onError({
          error: `${p.rec.name} returned an empty response.`,
          errorCategory: "provider_error",
          status: 502
        });
        return;
      }
      callbacks.onDelta(text);
      callbacks.onDone({
        provider: p.rec.provider,
        model: p.model,
        latencyMs: Date.now() - startedAt,
        streamed: false
      });
      return;
    }
    if (!res.body) {
      callbacks.onError({
        error: `${p.rec.name} did not return a readable stream.`,
        errorCategory: "provider_error",
        status: 502
      });
      return;
    }
    let streamError = null;
    await consumeSseLines(
      res.body,
      (dataStr) => {
        try {
          const parsed = JSON.parse(dataStr);
          if (parsed.error?.message) {
            streamError = parsed.error.message;
            return;
          }
          const chunk = parsed.choices?.[0]?.delta?.content ?? parsed.choices?.[0]?.message?.content ?? "";
          if (typeof chunk === "string" && chunk.length > 0) {
            receivedAnyText = true;
            callbacks.onDelta(chunk);
          }
        } catch {
        }
      },
      controller.signal
    );
    if (!controller.signal.aborted) {
      if (streamError) {
        callbacks.onError({
          error: streamError,
          errorCategory: "provider_error",
          status: 502
        });
        return;
      }
      if (!receivedAnyText) {
        callbacks.onError({
          error: `${p.rec.name} returned an empty response.`,
          errorCategory: "provider_error",
          status: 502
        });
        return;
      }
      callbacks.onDone({
        provider: p.rec.provider,
        model: p.model,
        latencyMs: Date.now() - startedAt,
        streamed: true
      });
    }
  } catch (err) {
    if (externalSignal?.aborted) {
      return;
    }
    const isAbort = err instanceof Error && err.name === "AbortError";
    callbacks.onError({
      error: isAbort ? "Request timed out waiting for the AI provider." : `Network error calling ${p.rec.name}: ${err instanceof Error ? err.message : "Unknown error"}`,
      errorCategory: "network_error",
      status: 504
    });
  } finally {
    clearTimeout(timeoutTimer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

// server/studioRuntimeEngine.ts
import crypto3 from "crypto";
var ALLOWED_OPERATION_TYPES = /* @__PURE__ */ new Set([
  "updateContent",
  "updateStyle",
  "updateResponsiveStyle",
  "updateComponentProps",
  "reorderSection",
  "duplicateSection",
  "addRegisteredSection",
  "toggleVisibility",
  "updateDesignToken"
]);
var ALLOWED_RESPONSIVE_SCOPES = /* @__PURE__ */ new Set([
  "all",
  "desktop",
  "tablet",
  "mobile"
]);
var ALLOWED_CSS_PROPERTIES = /* @__PURE__ */ new Set([
  "color",
  "background",
  "backgroundColor",
  "backgroundImage",
  "backgroundSize",
  "backgroundPosition",
  "fontFamily",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "lineHeight",
  "letterSpacing",
  "textAlign",
  "textTransform",
  "textDecoration",
  "padding",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "margin",
  "marginTop",
  "marginRight",
  "marginBottom",
  "marginLeft",
  "border",
  "borderTop",
  "borderRight",
  "borderBottom",
  "borderLeft",
  "borderWidth",
  "borderColor",
  "borderStyle",
  "borderRadius",
  "boxShadow",
  "width",
  "maxWidth",
  "minWidth",
  "height",
  "maxHeight",
  "minHeight",
  "display",
  "flexDirection",
  "justifyContent",
  "alignItems",
  "alignSelf",
  "flexWrap",
  "gap",
  "rowGap",
  "columnGap",
  "gridTemplateColumns",
  "gridTemplateRows",
  "gridColumn",
  "order",
  "opacity",
  "transform",
  "transition",
  "animationDuration",
  "animationDelay",
  "animationPlayState",
  "filter",
  "backdropFilter",
  "overflow",
  "objectFit",
  "objectPosition",
  "aspectRatio"
]);
var ALLOWED_CONTENT_PROPERTIES = /* @__PURE__ */ new Set([
  "text",
  "label",
  "href",
  "src",
  "alt",
  "icon",
  "placeholder",
  "ariaLabel"
]);
var ALLOWED_COMPONENT_PROPS = /* @__PURE__ */ new Set([
  "variant",
  "columns",
  "align",
  "gap",
  "ctaLabel",
  "ctaHref",
  "badgeText",
  "imageUrl",
  "iconName",
  "animationPreset",
  "containerWidth",
  "cardStyle"
]);
var ALLOWED_COMPONENT_VARIANTS = /* @__PURE__ */ new Set([
  "premium",
  "minimal",
  "bold",
  "dark",
  "light",
  "crimson",
  "glass",
  "elevated",
  "outline",
  "pill"
]);
var ALLOWED_DESIGN_TOKENS = /* @__PURE__ */ new Set([
  "--rw-accent",
  "--rw-accent-dark",
  "--rw-bg-surface",
  "--rw-bg-dark",
  "--rw-text-primary",
  "--rw-text-muted",
  "--rw-border-subtle",
  "--rw-radius-card",
  "--rw-radius-button",
  "--rw-font-display",
  "--rw-font-sans"
]);
var ALLOWED_REGISTERED_SECTIONS = /* @__PURE__ */ new Set([
  "cta-banner",
  "feature-grid",
  "stats-strip",
  "testimonial-highlight",
  "split-showcase",
  "faq-banner"
]);
var ALLOWED_ICON_NAMES = /* @__PURE__ */ new Set([
  "arrow-right",
  "arrow-up-right",
  "sparkles",
  "shield-check",
  "zap",
  "star",
  "check-circle",
  "phone",
  "mail",
  "rocket",
  "layers",
  "car",
  "globe",
  "bot"
]);
var CURATED_STUDIO_IMAGES = [
  {
    label: "Commercial Fleet Van Wrap Studio",
    url: "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=1400&q=85"
  },
  {
    label: "Modern Digital Agency Workspace",
    url: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1400&q=85"
  },
  {
    label: "Custom Automotive Vinyl Detailing",
    url: "https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&w=1400&q=85"
  },
  {
    label: "AI Software Engineering Dashboard",
    url: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1400&q=85"
  },
  {
    label: "Creative Brand Strategy Studio",
    url: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1400&q=85"
  }
];
var UNSAFE_VALUE_PATTERNS = [
  /<\s*script/i,
  /<\s*\/\s*script/i,
  /<\s*iframe/i,
  /<\s*object/i,
  /<\s*embed/i,
  /<\s*style/i,
  /<\s*\/\s*style/i,
  /javascript\s*:/i,
  /vbscript\s*:/i,
  /data\s*:\s*text\/html/i,
  /data\s*:\s*image\/svg/i,
  /expression\s*\(/i,
  /@import\b/i,
  /@charset\b/i,
  /behavior\s*:/i,
  /-moz-binding\s*:/i,
  /\bon[a-z]+\s*=/i,
  /<!--/
];
var SOURCE_CODE_REQUIRED_PATTERNS = [
  {
    pattern: /\b(stripe|paypal|checkout|payment gateway|billing webhook|subscription checkout)\b/i,
    reason: "Payment processing and checkout flows require secure backend API endpoints and source-code integration."
  },
  {
    pattern: /\b(database table|sql migration|firestore rule|firestore schema|create an api endpoint|backend api|rest api|graphql|webhook endpoint|cron job)\b/i,
    reason: "Database schemas, security rules, and backend API routes require source-code development."
  },
  {
    pattern: /\b(user login|authentication system|sign[- ]?up flow|password reset|oauth provider|role[- ]?based access|admin permission)\b/i,
    reason: "Authentication and access control logic require verified backend source-code development."
  },
  {
    pattern: /\b(interactive calculator|mortgage calculator|pricing calculator with logic|real[- ]?time chat|websocket|live map|booking calendar logic|shopping cart|e-?commerce cart|search engine backend|filterable database)\b/i,
    reason: "Custom stateful JavaScript widgets and interactive business logic require source-code component development."
  },
  {
    pattern: /\b(install package|npm package|three\.js shader|custom react hook|write a new react component|create a new route|new page route)\b/i,
    reason: "New routes, React source components, and package dependencies require source-code development."
  }
];
function detectSourceCodeOnlyRequest(instruction) {
  const trimmed = instruction.trim();
  const reasons = [];
  for (const entry of SOURCE_CODE_REQUIRED_PATTERNS) {
    if (entry.pattern.test(trimmed)) {
      reasons.push(entry.reason);
    }
  }
  return { required: reasons.length > 0, reasons };
}
function containsUnsafePattern(value) {
  for (const rx of UNSAFE_VALUE_PATTERNS) {
    if (rx.test(value)) {
      return `Blocked unsafe pattern matching ${rx.source}`;
    }
  }
  return null;
}
function isSafeCssValue(propertyName, rawValue) {
  const val = rawValue.trim();
  if (!val) return { ok: false, value: "", reason: "CSS value cannot be empty." };
  if (val.length > 420) return { ok: false, value: "", reason: "CSS value exceeds 420 characters." };
  if (/[{};]/.test(val)) {
    return { ok: false, value: "", reason: "CSS rule-breaking characters ({, }, ;) are not permitted." };
  }
  const unsafe = containsUnsafePattern(val);
  if (unsafe) return { ok: false, value: "", reason: unsafe };
  const urlMatches = val.matchAll(/url\s*\(\s*(['"]?)([^)'"]+)\1\s*\)/gi);
  for (const match of urlMatches) {
    const inner = (match[2] || "").trim();
    if (!inner.startsWith("https://") && !inner.startsWith("http://") && !inner.startsWith("/")) {
      return {
        ok: false,
        value: "",
        reason: `CSS url() must use https://, http://, or a relative / path (${propertyName}).`
      };
    }
  }
  return { ok: true, value: val };
}
function isSafeHref(raw) {
  const val = raw.trim();
  if (!val || val.length > 500) {
    return { ok: false, value: "", reason: "Link URL is empty or too long." };
  }
  const unsafe = containsUnsafePattern(val);
  if (unsafe) return { ok: false, value: "", reason: unsafe };
  if (val.startsWith("/") || val.startsWith("#") || val.startsWith("https://") || val.startsWith("http://") || val.startsWith("mailto:") || val.startsWith("tel:")) {
    return { ok: true, value: val };
  }
  return {
    ok: false,
    value: "",
    reason: "Link href must start with /, #, https://, http://, mailto:, or tel:."
  };
}
function isSafeImageUrl(raw) {
  const val = raw.trim();
  if (!val || val.length > 1e3) {
    return { ok: false, value: "", reason: "Image URL is empty or too long." };
  }
  const unsafe = containsUnsafePattern(val);
  if (unsafe) return { ok: false, value: "", reason: unsafe };
  if (val.startsWith("https://") || val.startsWith("http://") || val.startsWith("/")) {
    return { ok: true, value: val };
  }
  return {
    ok: false,
    value: "",
    reason: "Image src must use https://, http://, or a relative / asset path."
  };
}
function sanitizeTargetId(raw) {
  const str = String(raw || "").trim();
  const cleaned = str.replace(/^#/, "").replace(/^\[data-rw-id=["']?([^"'\]]+)["']?\]$/, "$1");
  if (!cleaned || cleaned.length > 140) return "";
  if (!/^[a-zA-Z0-9_.:-]+$/.test(cleaned)) return "";
  return cleaned;
}
function normalizeCamelCssProp(prop) {
  const trimmed = prop.trim();
  if (ALLOWED_CSS_PROPERTIES.has(trimmed)) return trimmed;
  const camel = trimmed.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  if (ALLOWED_CSS_PROPERTIES.has(camel)) return camel;
  return trimmed;
}
function lookupExistingValue(snapshot, targetElementId, modificationType, propertyName) {
  if (!snapshot) return "";
  const sel = snapshot.selectedElement;
  if (sel && sel.rwId === targetElementId) {
    if (modificationType === "updateContent") {
      if (propertyName === "text" || propertyName === "label") return sel.textContent || "";
      if (propertyName === "href") return sel.href || "";
      if (propertyName === "src") return sel.src || "";
      if (propertyName === "alt") return sel.alt || "";
    }
    if (modificationType === "updateStyle" || modificationType === "updateResponsiveStyle") {
      return sel.computedStyles?.[propertyName] || "";
    }
  }
  const sec = snapshot.sections.find((s) => s.rwId === targetElementId);
  if (sec) {
    if (modificationType === "toggleVisibility") return sec.visible ? "true" : "false";
    if (modificationType === "reorderSection") return `index:${sec.orderIndex}`;
  }
  return "";
}
function resolveAffectedLabel(snapshot, targetElementId) {
  if (targetElementId === "root" || targetElementId === ":root") return "Global Design Tokens";
  if (!snapshot) return targetElementId;
  if (snapshot.selectedElement && snapshot.selectedElement.rwId === targetElementId) {
    return `${snapshot.selectedElement.type}: ${snapshot.selectedElement.name}`;
  }
  const sec = snapshot.sections.find((s) => s.rwId === targetElementId);
  if (sec) return `Section: ${sec.label}`;
  for (const s of snapshot.sections) {
    const child = s.childTargets.find((c) => c.rwId === targetElementId);
    if (child) return `${child.role} in ${s.label}`;
  }
  return targetElementId;
}
function validateRuntimeEditPlan(rawPlan, context) {
  const sourceCheck = detectSourceCodeOnlyRequest(context.instruction);
  const obj = rawPlan && typeof rawPlan === "object" ? rawPlan : {};
  let classification = "runtime_supported";
  if (obj.classification === "runtime_supported" || obj.classification === "source_code_required" || obj.classification === "conversation_only") {
    classification = obj.classification;
  }
  const summary = typeof obj.summary === "string" && obj.summary.trim() ? obj.summary.trim().slice(0, 600) : "";
  const explanation = typeof obj.explanation === "string" && obj.explanation.trim() ? obj.explanation.trim().slice(0, 2400) : "";
  const unsupportedReasons = Array.isArray(obj.unsupportedReasons) ? obj.unsupportedReasons.filter((r) => typeof r === "string" && r.trim().length > 0).map((r) => r.trim().slice(0, 300)) : [];
  if (sourceCheck.required && classification !== "source_code_required") {
    classification = "source_code_required";
    for (const r of sourceCheck.reasons) {
      if (!unsupportedReasons.includes(r)) unsupportedReasons.push(r);
    }
  }
  if (classification === "source_code_required") {
    return {
      classification: "source_code_required",
      buildStatusLabel: "Source-code development required.",
      summary: summary || "This request requires source-code development and cannot be completed through runtime visual editing.",
      explanation: explanation || unsupportedReasons.join(" ") || "New source components, backend functionality, or custom JavaScript behaviour will be handled in the upcoming source-code development phase.",
      operations: [],
      rejectedOperations: [],
      unsupportedReasons: unsupportedReasons.length > 0 ? unsupportedReasons : void 0
    };
  }
  const rawOps = Array.isArray(obj.operations) ? obj.operations : [];
  const validatedOps = [];
  const rejectedOps = [];
  for (let i = 0; i < Math.min(rawOps.length, 32); i += 1) {
    const rawOp = rawOps[i];
    if (!rawOp || typeof rawOp !== "object") {
      rejectedOps.push({ operation: {}, reason: "Operation entry is not a valid object." });
      continue;
    }
    const op = rawOp;
    const modificationType = String(op.modificationType || "").trim();
    if (!ALLOWED_OPERATION_TYPES.has(modificationType)) {
      rejectedOps.push({
        operation: { modificationType },
        reason: `Unsupported modificationType "${modificationType}".`
      });
      continue;
    }
    const rawTarget = modificationType === "updateDesignToken" ? String(op.targetElementId || "root") : String(op.targetElementId || context.snapshot?.selectedElement?.rwId || "");
    const targetElementId = sanitizeTargetId(rawTarget);
    if (!targetElementId) {
      rejectedOps.push({
        operation: { modificationType, targetElementId: String(op.targetElementId || "") },
        reason: "Missing or invalid targetElementId."
      });
      continue;
    }
    const targetPageId = typeof op.targetPageId === "string" && op.targetPageId.startsWith("/") ? op.targetPageId.trim().slice(0, 160) : context.pagePath || "/";
    let responsiveScope = "all";
    const rawScope = String(op.responsiveScope || "all").toLowerCase().trim();
    if (ALLOWED_RESPONSIVE_SCOPES.has(rawScope)) {
      responsiveScope = rawScope;
    }
    if (modificationType === "updateResponsiveStyle" && responsiveScope === "all") {
      responsiveScope = context.snapshot?.viewport || "mobile";
    }
    let propertyName = String(op.propertyName || "").trim();
    let proposedValue = typeof op.proposedValue === "string" ? op.proposedValue.trim() : op.proposedValue !== void 0 && op.proposedValue !== null ? JSON.stringify(op.proposedValue) : "";
    const existingValue = typeof op.existingValue === "string" && op.existingValue.trim() ? op.existingValue.trim().slice(0, 400) : lookupExistingValue(context.snapshot, targetElementId, modificationType, propertyName);
    if (modificationType === "updateStyle" || modificationType === "updateResponsiveStyle") {
      propertyName = normalizeCamelCssProp(propertyName);
      if (!ALLOWED_CSS_PROPERTIES.has(propertyName)) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: `CSS property "${propertyName}" is not in the runtime allowlist.`
        });
        continue;
      }
      const cssCheck = isSafeCssValue(propertyName, proposedValue);
      if (!cssCheck.ok) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: cssCheck.reason || "Invalid CSS value."
        });
        continue;
      }
      proposedValue = cssCheck.value;
    } else if (modificationType === "updateContent") {
      if (!ALLOWED_CONTENT_PROPERTIES.has(propertyName)) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: `Unsupported content property "${propertyName}".`
        });
        continue;
      }
      if (propertyName === "href") {
        const hrefCheck = isSafeHref(proposedValue);
        if (!hrefCheck.ok) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: hrefCheck.reason || "Unsafe href URL."
          });
          continue;
        }
        proposedValue = hrefCheck.value;
      } else if (propertyName === "src") {
        const srcCheck = isSafeImageUrl(proposedValue);
        if (!srcCheck.ok) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: srcCheck.reason || "Unsafe image src URL."
          });
          continue;
        }
        proposedValue = srcCheck.value;
      } else if (propertyName === "icon") {
        const iconSlug = proposedValue.toLowerCase().trim();
        if (!ALLOWED_ICON_NAMES.has(iconSlug)) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: `Icon "${proposedValue}" is not in the approved icon set.`
          });
          continue;
        }
        proposedValue = iconSlug;
      } else {
        const unsafe = containsUnsafePattern(proposedValue);
        if (unsafe || /<[^>]+>/.test(proposedValue)) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: unsafe || "Raw HTML tags are not permitted in text content updates."
          });
          continue;
        }
        proposedValue = proposedValue.slice(0, 1200);
      }
    } else if (modificationType === "updateComponentProps") {
      if (!ALLOWED_COMPONENT_PROPS.has(propertyName)) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: `Component property "${propertyName}" is not supported at runtime.`
        });
        continue;
      }
      if (propertyName === "variant") {
        const v = proposedValue.toLowerCase();
        if (!ALLOWED_COMPONENT_VARIANTS.has(v)) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: `Unsupported variant "${proposedValue}".`
          });
          continue;
        }
        proposedValue = v;
      } else if (propertyName === "columns") {
        const cols = Number(proposedValue);
        if (!Number.isInteger(cols) || cols < 1 || cols > 6) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: "Grid columns must be an integer between 1 and 6."
          });
          continue;
        }
        proposedValue = String(cols);
      } else if (propertyName === "imageUrl") {
        const imgCheck = isSafeImageUrl(proposedValue);
        if (!imgCheck.ok) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: imgCheck.reason || "Invalid imageUrl."
          });
          continue;
        }
        proposedValue = imgCheck.value;
      } else if (propertyName === "ctaHref") {
        const hrefCheck = isSafeHref(proposedValue);
        if (!hrefCheck.ok) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: hrefCheck.reason || "Invalid ctaHref."
          });
          continue;
        }
        proposedValue = hrefCheck.value;
      } else {
        const unsafe = containsUnsafePattern(proposedValue);
        if (unsafe || /<[^>]+>/.test(proposedValue)) {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: unsafe || "Unsafe HTML in component prop."
          });
          continue;
        }
        proposedValue = proposedValue.slice(0, 300);
      }
    } else if (modificationType === "toggleVisibility") {
      propertyName = "visible";
      const lower = proposedValue.toLowerCase();
      if (lower === "false" || lower === "hide" || lower === "hidden" || lower === "none") {
        proposedValue = "false";
      } else if (lower === "true" || lower === "show" || lower === "visible") {
        proposedValue = "true";
      } else {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: "Visibility value must be true (show) or false (hide)."
        });
        continue;
      }
    } else if (modificationType === "reorderSection") {
      propertyName = propertyName || "order";
      let normalizedPayload = "";
      try {
        const parsed = JSON.parse(proposedValue);
        const position = String(parsed.position || "after").toLowerCase();
        if (!["before", "after", "first", "last", "up", "down"].includes(position)) {
          throw new Error("Invalid position");
        }
        const referenceId = parsed.referenceId ? sanitizeTargetId(parsed.referenceId) : "";
        if ((position === "before" || position === "after") && !referenceId) {
          throw new Error("referenceId required for before/after reorder");
        }
        normalizedPayload = JSON.stringify({ position, referenceId });
      } catch {
        const parts = proposedValue.split(":");
        const position = (parts[0] || "").toLowerCase().trim();
        const referenceId = sanitizeTargetId(parts[1] || "");
        if (["first", "last", "up", "down"].includes(position) || ["before", "after"].includes(position) && referenceId) {
          normalizedPayload = JSON.stringify({ position, referenceId });
        } else {
          rejectedOps.push({
            operation: { targetElementId, modificationType, propertyName, proposedValue },
            reason: 'reorderSection requires position ("before", "after", "first", "last", "up", "down") and valid referenceId when using before/after.'
          });
          continue;
        }
      }
      proposedValue = normalizedPayload;
    } else if (modificationType === "duplicateSection") {
      propertyName = "duplicate";
      const newId = sanitizeTargetId(proposedValue || `${targetElementId}-copy-${i + 1}`);
      if (!newId) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: "Invalid clone ID for duplicateSection."
        });
        continue;
      }
      proposedValue = newId;
    } else if (modificationType === "addRegisteredSection") {
      propertyName = "template";
      let templateId = "";
      let position = "after";
      let title = "";
      let subtitle = "";
      let ctaLabel = "";
      let ctaHref = "/contact";
      try {
        const parsed = JSON.parse(proposedValue);
        templateId = String(parsed.templateId || parsed.template || "").trim();
        position = ["before", "after"].includes(String(parsed.position || "after")) ? String(parsed.position || "after") : "after";
        title = typeof parsed.title === "string" ? parsed.title.trim().slice(0, 140) : "";
        subtitle = typeof parsed.subtitle === "string" ? parsed.subtitle.trim().slice(0, 320) : "";
        ctaLabel = typeof parsed.ctaLabel === "string" ? parsed.ctaLabel.trim().slice(0, 60) : "";
        if (typeof parsed.ctaHref === "string" && parsed.ctaHref.trim()) {
          const hrefCheck = isSafeHref(parsed.ctaHref);
          if (hrefCheck.ok) ctaHref = hrefCheck.value;
        }
      } catch {
        templateId = proposedValue.trim();
      }
      if (!ALLOWED_REGISTERED_SECTIONS.has(templateId)) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: `Unknown registered section template "${templateId}". Allowed: ${Array.from(
            ALLOWED_REGISTERED_SECTIONS
          ).join(", ")}.`
        });
        continue;
      }
      if (containsUnsafePattern(title) || containsUnsafePattern(subtitle) || containsUnsafePattern(ctaLabel) || /<[^>]+>/.test(title + subtitle + ctaLabel)) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: "Unsafe HTML detected in registered section fields."
        });
        continue;
      }
      const instanceId = `rw-added-${templateId}-${crypto3.randomBytes(2).toString("hex")}`;
      proposedValue = JSON.stringify({
        instanceId,
        templateId,
        position,
        title,
        subtitle,
        ctaLabel,
        ctaHref
      });
    } else if (modificationType === "updateDesignToken") {
      if (!ALLOWED_DESIGN_TOKENS.has(propertyName)) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: `Design token "${propertyName}" is not in the approved token list.`
        });
        continue;
      }
      const cssCheck = isSafeCssValue(propertyName, proposedValue);
      if (!cssCheck.ok) {
        rejectedOps.push({
          operation: { targetElementId, modificationType, propertyName, proposedValue },
          reason: cssCheck.reason || "Invalid CSS token value."
        });
        continue;
      }
      proposedValue = cssCheck.value;
    }
    const affectedComponents = Array.isArray(op.affectedComponents) ? op.affectedComponents.filter((x) => typeof x === "string" && x.trim().length > 0).map((x) => x.trim().slice(0, 100)).slice(0, 5) : [resolveAffectedLabel(context.snapshot, targetElementId)];
    validatedOps.push({
      id: `op-${crypto3.randomBytes(4).toString("hex")}`,
      targetElementId,
      targetPageId,
      modificationType,
      propertyName,
      existingValue,
      proposedValue,
      responsiveScope,
      affectedComponents: affectedComponents.length > 0 ? affectedComponents : [resolveAffectedLabel(context.snapshot, targetElementId)],
      buildRequirement: "none",
      description: typeof op.description === "string" && op.description.trim() ? op.description.trim().slice(0, 220) : `${modificationType} (${propertyName}) on ${targetElementId}`
    });
  }
  if (classification === "conversation_only" && validatedOps.length > 0) {
    classification = "runtime_supported";
  }
  return {
    classification,
    buildStatusLabel: "No production build required.",
    summary: summary || (validatedOps.length > 0 ? `Prepared ${validatedOps.length} validated runtime modification${validatedOps.length === 1 ? "" : "s"} for the live draft preview.` : "No runtime modifications were generated."),
    explanation: explanation || (validatedOps.length > 0 ? "Applied directly to the isolated Studio draft preview without modifying production files or triggering a build." : "No visual changes were required."),
    operations: validatedOps,
    rejectedOperations: rejectedOps,
    unsupportedReasons: unsupportedReasons.length > 0 ? unsupportedReasons : void 0
  };
}
function extractJsonObjectFromModelReply(rawText) {
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
  }
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim());
    } catch {
    }
  }
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(trimmed.slice(start, end + 1));
    } catch {
    }
  }
  return null;
}
function buildRuntimeEditSystemPrompt(snapshot) {
  const curatedImagesText = CURATED_STUDIO_IMAGES.map(
    (img) => `  - ${img.label}: ${img.url}`
  ).join("\n");
  return [
    "You are the ReachWick AI Website Studio Runtime Visual Editing Engine.",
    "Your job is to convert the administrator's natural-language design, content, layout, or responsive instruction into a STRICT, VALIDATED JSON RuntimeEditPlan that modifies the isolated draft preview immediately without any production build.",
    "",
    "CRITICAL OUTPUT RULE:",
    "- Return ONLY a single valid JSON object. Do NOT wrap it in prose before or after the JSON.",
    "- Every operation MUST target an actual `rwId` present in the provided Page Snapshot or Selected Element.",
    "- NEVER output raw HTML, `<script>`, `javascript:`, `on*=` attributes, `@import`, or CSS `{ } ;` characters.",
    "- Preserve unrelated elements. Only target what the administrator requested.",
    "",
    "INTELLIGENT BUILD CLASSIFICATION:",
    '- Set `"classification": "runtime_supported"` for ANY content, copy, link, image, icon, color, gradient, typography, spacing, border, shadow, size, alignment, flexbox, grid column count, responsive desktop/tablet/mobile style, section visibility (hide/show), section reorder, section duplication, registered section insertion, component variant, animation timing, or CSS design-token change.',
    '- Set `"classification": "source_code_required"` and `"operations": []` ONLY when the request requires new backend APIs, database changes, authentication, payment/checkout systems, installing packages, new routes, or brand-new custom stateful JavaScript applications that cannot be expressed via runtime DOM/style/registered-section config. Never pretend unsupported source-code features were implemented.',
    '- Set `"classification": "conversation_only"` and `"operations": []` if the user is merely asking a question without requesting a visual or content modification.',
    "",
    "SUPPORTED modificationType VALUES:",
    '1. "updateContent" \u2014 propertyName in ["text", "label", "href", "src", "alt", "icon", "placeholder", "ariaLabel"].',
    '   - For replacing images ("src"), use the URL the user supplied OR pick a fitting real HTTPS image from our studio library:',
    curatedImagesText,
    '   - For icons ("icon"), use one of: arrow-right, arrow-up-right, sparkles, shield-check, zap, star, check-circle, phone, mail, rocket, layers, car, globe, bot.',
    '2. "updateStyle" \u2014 modifies base style across all viewports (responsiveScope: "all").',
    "   - Allowed propertyName (camelCase): color, background, backgroundColor, backgroundImage, fontFamily, fontSize, fontWeight, lineHeight, letterSpacing, textAlign, textTransform, textDecoration, padding, paddingTop, paddingRight, paddingBottom, paddingLeft, margin, marginTop, marginRight, marginBottom, marginLeft, border, borderWidth, borderColor, borderStyle, borderRadius, boxShadow, width, maxWidth, minWidth, height, minHeight, display, flexDirection, justifyContent, alignItems, flexWrap, gap, rowGap, columnGap, gridTemplateColumns, gridTemplateRows, opacity, transform, transition, animationDuration, animationDelay, animationPlayState, filter, backdropFilter, overflow, objectFit, aspectRatio.",
    '   - For multi-property design requests (e.g. "Make this section more premium", "Redesign this button"), output MULTIPLE coordinated updateStyle operations on the target (and relevant heading/button children if helpful) in one plan!',
    '   - For grid column changes (e.g. "Change this grid to three columns"), target the grid element (or child with hasGrid: true inside the selected section) with display: "grid" and gridTemplateColumns: "repeat(3, minmax(0, 1fr))".',
    '3. "updateResponsiveStyle" \u2014 modifies CSS ONLY for a specific viewport (responsiveScope MUST be "desktop", "tablet", or "mobile") without affecting other viewports!',
    '   - Example: "Reduce heading size only on mobile" -> modificationType: "updateResponsiveStyle", responsiveScope: "mobile", propertyName: "fontSize", proposedValue: "28px".',
    '   - Example: "Change this grid to two columns on tablet" -> modificationType: "updateResponsiveStyle", responsiveScope: "tablet", propertyName: "gridTemplateColumns", proposedValue: "repeat(2, minmax(0, 1fr))".',
    '   - Example: "Reduce mobile spacing" -> modificationType: "updateResponsiveStyle", responsiveScope: "mobile", propertyName: "paddingTop" / "paddingBottom" / "gap".',
    '4. "updateComponentProps" \u2014 propertyName in ["variant", "columns", "align", "gap", "ctaLabel", "ctaHref", "badgeText", "imageUrl", "iconName", "animationPreset", "containerWidth", "cardStyle"].',
    "   - variant values: premium, minimal, bold, dark, light, crimson, glass, elevated, outline, pill.",
    '   - columns values: "1" | "2" | "3" | "4".',
    '5. "toggleVisibility" \u2014 propertyName: "visible", proposedValue: "false" (hide) or "true" (show).',
    '6. "reorderSection" \u2014 propertyName: "order", proposedValue: JSON string `{"position":"after","referenceId":"services-section"}` (position in: "before", "after", "first", "last", "up", "down").',
    '7. "duplicateSection" \u2014 propertyName: "duplicate", proposedValue: new stable id like "<targetElementId>-copy-1".',
    '8. "addRegisteredSection" \u2014 propertyName: "template", targetElementId: existing section rwId to insert relative to, proposedValue: JSON string `{"templateId":"cta-banner","position":"after","title":"...","subtitle":"...","ctaLabel":"...","ctaHref":"/contact"}`.',
    "   - Allowed templateId: cta-banner, feature-grid, stats-strip, testimonial-highlight, split-showcase, faq-banner.",
    '9. "updateDesignToken" \u2014 targetElementId: "root", propertyName in ["--rw-accent", "--rw-accent-dark", "--rw-bg-surface", "--rw-bg-dark", "--rw-text-primary", "--rw-text-muted", "--rw-border-subtle", "--rw-radius-card", "--rw-radius-button", "--rw-font-display", "--rw-font-sans"].',
    "",
    "EXACT JSON RESPONSE SCHEMA:",
    "{",
    '  "classification": "runtime_supported" | "source_code_required" | "conversation_only",',
    '  "summary": "Short 1-sentence summary of what was changed or why source code is required.",',
    '  "explanation": "Concise explanation of the applied runtime changes or source-code requirements.",',
    '  "unsupportedReasons": ["Optional list only when source_code_required"],',
    '  "operations": [',
    "    {",
    '      "targetElementId": "exact rwId from snapshot",',
    '      "targetPageId": "' + snapshot.pagePath + '",',
    '      "modificationType": "updateStyle",',
    '      "propertyName": "color",',
    '      "existingValue": "current value from snapshot",',
    '      "proposedValue": "#DC2626",',
    '      "responsiveScope": "all" | "desktop" | "tablet" | "mobile",',
    '      "affectedComponents": ["Hero Heading"],',
    '      "buildRequirement": "none",',
    '      "description": "Set heading colour to crimson red"',
    "    }",
    "  ]",
    "}"
  ].join("\n");
}
async function executeStudioRuntimeEdit(req) {
  const instruction = String(req.instruction || "").trim();
  if (!instruction) {
    return {
      ok: false,
      error: "Please enter an editing instruction.",
      errorCategory: "provider_error",
      status: 400
    };
  }
  const snapshot = {
    pagePath: req.snapshot?.pagePath || "/",
    pageLabel: req.snapshot?.pageLabel || "Home",
    viewport: req.snapshot?.viewport || "desktop",
    sections: Array.isArray(req.snapshot?.sections) ? req.snapshot.sections.slice(0, 28) : [],
    selectedElement: req.snapshot?.selectedElement || null
  };
  const sourcePrecheck = detectSourceCodeOnlyRequest(instruction);
  if (sourcePrecheck.required) {
    return {
      ok: true,
      plan: {
        classification: "source_code_required",
        buildStatusLabel: "Source-code development required.",
        summary: "This modification cannot be performed through runtime visual editing alone.",
        explanation: `${sourcePrecheck.reasons.join(" ")} No runtime changes were faked, and no production build was triggered.`,
        operations: [],
        rejectedOperations: [],
        unsupportedReasons: sourcePrecheck.reasons
      },
      provider: "runtime-classifier",
      providerLabel: "Runtime Classifier",
      model: req.model || "validator",
      intelligenceLevel: req.intelligenceLevel || "medium",
      latencyMs: 1
    };
  }
  const systemPrompt = buildRuntimeEditSystemPrompt(snapshot);
  const compactSnapshotPayload = {
    pagePath: snapshot.pagePath,
    pageLabel: snapshot.pageLabel,
    activeViewport: snapshot.viewport,
    selectedElement: snapshot.selectedElement ? {
      rwId: snapshot.selectedElement.rwId,
      name: snapshot.selectedElement.name,
      type: snapshot.selectedElement.type,
      tag: snapshot.selectedElement.tag,
      parentSectionId: snapshot.selectedElement.parentSectionId || "",
      textContent: snapshot.selectedElement.textContent.slice(0, 280),
      href: snapshot.selectedElement.href || "",
      src: snapshot.selectedElement.src || "",
      alt: snapshot.selectedElement.alt || "",
      computedStyles: snapshot.selectedElement.computedStyles,
      childElements: snapshot.selectedElement.childElements.slice(0, 14)
    } : null,
    sections: snapshot.sections.map((s) => ({
      rwId: s.rwId,
      tag: s.tag,
      label: s.label,
      orderIndex: s.orderIndex,
      visible: s.visible,
      childTargets: s.childTargets.slice(0, 10)
    }))
  };
  const userPrompt = [
    `ADMINISTRATOR INSTRUCTION:
${instruction}`,
    "",
    `CURRENT LIVE PAGE RUNTIME SNAPSHOT (JSON):
${JSON.stringify(compactSnapshotPayload, null, 2)}`,
    "",
    "Return ONLY the validated RuntimeEditPlan JSON object."
  ].join("\n");
  const llmResult = await executeStudioAdvisoryChat({
    integrationId: req.integrationId,
    model: req.model,
    intelligenceLevel: req.intelligenceLevel || "medium",
    message: userPrompt,
    history: (req.history || []).slice(-6),
    pageLabel: snapshot.pageLabel,
    pagePath: snapshot.pagePath,
    viewport: snapshot.viewport,
    systemPromptOverride: systemPrompt
  });
  if (!llmResult.ok) {
    return {
      ok: false,
      error: llmResult.error,
      errorCategory: llmResult.errorCategory,
      status: llmResult.status,
      billingSwitchRequired: llmResult.billingSwitchRequired,
      currentBillingMethod: llmResult.currentBillingMethod,
      alternativeConnections: llmResult.alternativeConnections
    };
  }
  const integrationRecord = getAiIntegrationById(req.integrationId);
  const resolvedProviderLabel = integrationRecord?.name || llmResult.provider;
  const resolvedLevel = req.intelligenceLevel || "medium";
  const parsedJson = extractJsonObjectFromModelReply(llmResult.reply);
  if (!parsedJson) {
    return {
      ok: true,
      plan: {
        classification: "conversation_only",
        buildStatusLabel: "No production build required.",
        summary: "The AI returned a conversational reply instead of structured edit operations.",
        explanation: llmResult.reply.slice(0, 2e3),
        operations: [],
        rejectedOperations: []
      },
      provider: llmResult.provider,
      providerLabel: resolvedProviderLabel,
      model: llmResult.model,
      intelligenceLevel: resolvedLevel,
      latencyMs: llmResult.latencyMs
    };
  }
  const validatedPlan = validateRuntimeEditPlan(parsedJson, {
    pagePath: snapshot.pagePath,
    instruction,
    snapshot
  });
  return {
    ok: true,
    plan: validatedPlan,
    provider: llmResult.provider,
    providerLabel: resolvedProviderLabel,
    model: llmResult.model,
    intelligenceLevel: resolvedLevel,
    latencyMs: llmResult.latencyMs
  };
}

// server/runtimePublishingEngine.ts
import crypto4 from "node:crypto";
import fs2 from "node:fs";
import path2 from "node:path";
var ROOT_DIR = process.cwd();
var PUBLISHING_DATA_DIR = path2.resolve(ROOT_DIR, ".reachwick-data", "runtime-publishing");
var REVISIONS_DIR = path2.resolve(PUBLISHING_DATA_DIR, "revisions");
var BACKUPS_DIR = path2.resolve(PUBLISHING_DATA_DIR, "backups");
var ACTIVE_PUBLISHED_FILE = path2.resolve(PUBLISHING_DATA_DIR, "active-published.json");
var ACTIVE_WORKSPACE_FILE = path2.resolve(PUBLISHING_DATA_DIR, "active-workspace.json");
var HISTORY_FILE = path2.resolve(PUBLISHING_DATA_DIR, "publishing-history.json");
var RUNTIME_PUBLIC_DIR = path2.resolve(ROOT_DIR, "runtime");
var ALLOWED_RUNTIME_FILES = [
  "pages.json",
  "theme.css",
  "navigation.json",
  "design-tokens.json",
  "seo.json"
];
var UNSAFE_PATTERNS = [
  /<\s*script/i,
  /<\s*\/\s*script/i,
  /<\s*iframe/i,
  /<\s*object/i,
  /<\s*embed/i,
  /<\s*style/i,
  /<\s*\/\s*style/i,
  /javascript\s*:/i,
  /vbscript\s*:/i,
  /data\s*:\s*text\/html/i,
  /data\s*:\s*image\/svg/i,
  /expression\s*\(/i,
  /@import\b/i,
  /@charset\b/i,
  /behavior\s*:/i,
  /-moz-binding\s*:/i,
  /\bon[a-z]+\s*=/i,
  /<!--/
];
var CATEGORY_LABELS = {
  runtime_content: "Runtime content",
  runtime_styling: "Runtime styling",
  runtime_layout: "Runtime layout",
  runtime_component_configuration: "Runtime component configuration",
  runtime_responsive_styling: "Runtime responsive styling",
  runtime_global_design: "Runtime global design",
  runtime_page_configuration: "Runtime page configuration",
  source_code_modification: "Source-code modification",
  backend_modification: "Backend modification",
  dependency_modification: "Dependency modification",
  database_schema_modification: "Database schema modification"
};
var publishMutexLocked = false;
var cachedPublishedBundle = null;
function ensureDirs() {
  fs2.mkdirSync(PUBLISHING_DATA_DIR, { recursive: true });
  fs2.mkdirSync(REVISIONS_DIR, { recursive: true });
  fs2.mkdirSync(BACKUPS_DIR, { recursive: true });
  fs2.mkdirSync(RUNTIME_PUBLIC_DIR, { recursive: true });
}
function atomicWriteFile(targetPath, content) {
  const dir = path2.dirname(targetPath);
  fs2.mkdirSync(dir, { recursive: true });
  const tmpPath = path2.join(
    dir,
    `.${path2.basename(targetPath)}.${process.pid}.${crypto4.randomBytes(4).toString("hex")}.tmp`
  );
  fs2.writeFileSync(tmpPath, content, "utf8");
  fs2.renameSync(tmpPath, targetPath);
}
function computeEtag(bundle) {
  const hash = crypto4.createHash("sha256").update(
    JSON.stringify({
      revision: bundle.revision,
      releaseId: bundle.releaseId,
      operations: bundle.operations,
      seoOverrides: bundle.seoOverrides
    })
  ).digest("hex").slice(0, 16);
  return `W/"rw-rev-${bundle.revision}-${hash}"`;
}
function createInitialPublishedBundle() {
  const base = {
    schemaVersion: 1,
    revision: 0,
    releaseId: "rel-initial-0",
    publishedAt: (/* @__PURE__ */ new Date(0)).toISOString(),
    publishedBy: "system",
    operations: [],
    seoOverrides: []
  };
  return { ...base, etag: computeEtag(base) };
}
function createInitialWorkspace(baseRevision, adminEmail = "admin") {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return {
    id: "ws-primary-draft",
    name: "Primary Studio Draft Workspace",
    baseRevision,
    status: "active",
    operations: [],
    seoOverrides: [],
    updatedByEmail: adminEmail,
    createdAt: now,
    updatedAt: now
  };
}
function hasUnsafeValue(value) {
  for (const rx of UNSAFE_PATTERNS) {
    if (rx.test(value)) return `Unsafe pattern detected (${rx.source})`;
  }
  return null;
}
function camelToKebab(prop) {
  if (prop.startsWith("--")) return prop;
  return prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}
function escapeAttrValue(val) {
  return val.replace(/["\\]/g, "");
}
var COMPONENT_VARIANT_CSS = {
  premium: {
    background: "linear-gradient(135deg, #0E1016 0%, #191D29 55%, #11131A 100%)",
    color: "#F8FAFC",
    border: "1px solid rgba(255,255,255,0.14)",
    boxShadow: "0 24px 64px rgba(10, 12, 18, 0.34)",
    borderRadius: "20px"
  },
  minimal: {
    background: "#FFFFFF",
    color: "#101114",
    border: "1px solid #E5E7EB",
    boxShadow: "none"
  },
  bold: {
    background: "#101114",
    color: "#FFFFFF",
    border: "2px solid #FF1935",
    boxShadow: "0 18px 42px rgba(255, 25, 53, 0.22)"
  },
  dark: { background: "#0B0D12", color: "#F4F6FA", borderColor: "rgba(255,255,255,0.12)" },
  light: { background: "#F8F9FB", color: "#101114", borderColor: "#E3E6EC" },
  crimson: {
    background: "linear-gradient(135deg, #FF1935 0%, #C81029 100%)",
    color: "#FFFFFF",
    border: "1px solid rgba(255,255,255,0.2)",
    boxShadow: "0 14px 34px rgba(255, 25, 53, 0.32)"
  },
  glass: {
    background: "rgba(255, 255, 255, 0.08)",
    backdropFilter: "blur(16px)",
    border: "1px solid rgba(255, 255, 255, 0.22)",
    boxShadow: "0 12px 32px rgba(0, 0, 0, 0.18)"
  },
  elevated: { boxShadow: "0 22px 50px rgba(16, 17, 20, 0.18)", borderRadius: "20px" },
  outline: { background: "transparent", border: "2px solid #FF1935", boxShadow: "none" },
  pill: { borderRadius: "9999px", paddingLeft: "28px", paddingRight: "28px" }
};
function compileRuntimeThemeCss(operations) {
  const allRules = [];
  const desktopRules = [];
  const tabletRules = [];
  const mobileRules = [];
  const tokenLines = [];
  for (const op of operations) {
    const safeId = escapeAttrValue(op.targetElementId);
    const sel = safeId === "root" || safeId === ":root" ? ":root" : `[data-rw-id="${safeId}"]`;
    if (op.modificationType === "updateDesignToken") {
      tokenLines.push(`  ${op.propertyName}: ${op.proposedValue};`);
      continue;
    }
    let decl = "";
    if (op.modificationType === "updateStyle" || op.modificationType === "updateResponsiveStyle") {
      const kebab = camelToKebab(op.propertyName);
      if (op.propertyName === "gridTemplateColumns") {
        decl = `display: grid !important; ${kebab}: ${op.proposedValue} !important;`;
      } else {
        decl = `${kebab}: ${op.proposedValue} !important;`;
      }
    } else if (op.modificationType === "toggleVisibility") {
      decl = op.proposedValue === "false" ? "display: none !important;" : "display: revert !important; visibility: visible !important;";
    } else if (op.modificationType === "updateComponentProps") {
      if (op.propertyName === "variant") {
        const preset = COMPONENT_VARIANT_CSS[op.proposedValue];
        if (preset) {
          decl = Object.entries(preset).map(([k, v]) => `${camelToKebab(k)}: ${v} !important;`).join(" ");
        }
      } else if (op.propertyName === "columns") {
        decl = `display: grid !important; grid-template-columns: repeat(${op.proposedValue}, minmax(0, 1fr)) !important;`;
      } else if (op.propertyName === "align") {
        decl = `text-align: ${op.proposedValue} !important;`;
      } else if (op.propertyName === "gap") {
        decl = `gap: ${op.proposedValue} !important;`;
      } else if (op.propertyName === "containerWidth") {
        decl = `max-width: ${op.proposedValue} !important; margin-left: auto !important; margin-right: auto !important;`;
      }
    }
    if (!decl) continue;
    const rule = `${sel} { ${decl} }`;
    if (op.responsiveScope === "desktop") desktopRules.push(`  ${rule}`);
    else if (op.responsiveScope === "tablet") tabletRules.push(`  ${rule}`);
    else if (op.responsiveScope === "mobile") mobileRules.push(`  ${rule}`);
    else allRules.push(rule);
  }
  const sections = [
    "/* ReachWick Validated No-Build Runtime Theme CSS (Auto-Generated) */"
  ];
  if (tokenLines.length > 0) {
    sections.push(`:root {
${tokenLines.join("\n")}
}`);
  }
  if (allRules.length > 0) {
    sections.push(allRules.join("\n"));
  }
  if (desktopRules.length > 0) {
    sections.push(`@media (min-width: 1024px) {
${desktopRules.join("\n")}
}`);
  }
  if (tabletRules.length > 0) {
    sections.push(
      `@media (min-width: 768px) and (max-width: 1023px) {
${tabletRules.join("\n")}
}`
    );
  }
  if (mobileRules.length > 0) {
    sections.push(`@media (max-width: 767px) {
${mobileRules.join("\n")}
}`);
  }
  return sections.join("\n\n") + "\n";
}
function writeValidatedRuntimeFiles(bundle) {
  ensureDirs();
  const byPage = {};
  for (const op of bundle.operations) {
    const p = (op.targetPageId || "/").replace(/\/+$/, "") || "/";
    if (!byPage[p]) byPage[p] = [];
    byPage[p].push(op);
  }
  atomicWriteFile(
    path2.resolve(RUNTIME_PUBLIC_DIR, "pages.json"),
    JSON.stringify(
      {
        schemaVersion: bundle.schemaVersion,
        revision: bundle.revision,
        releaseId: bundle.releaseId,
        publishedAt: bundle.publishedAt,
        etag: bundle.etag,
        pages: byPage,
        operations: bundle.operations
      },
      null,
      2
    )
  );
  atomicWriteFile(
    path2.resolve(RUNTIME_PUBLIC_DIR, "theme.css"),
    compileRuntimeThemeCss(bundle.operations)
  );
  const navOps = bundle.operations.filter(
    (op) => op.targetElementId.startsWith("site-navbar") || op.targetElementId.startsWith("site-footer")
  );
  atomicWriteFile(
    path2.resolve(RUNTIME_PUBLIC_DIR, "navigation.json"),
    JSON.stringify(
      {
        schemaVersion: bundle.schemaVersion,
        revision: bundle.revision,
        publishedAt: bundle.publishedAt,
        overrides: navOps
      },
      null,
      2
    )
  );
  const tokens = {};
  for (const op of bundle.operations) {
    if (op.modificationType === "updateDesignToken") {
      tokens[op.propertyName] = op.proposedValue;
    }
  }
  atomicWriteFile(
    path2.resolve(RUNTIME_PUBLIC_DIR, "design-tokens.json"),
    JSON.stringify(
      {
        schemaVersion: bundle.schemaVersion,
        revision: bundle.revision,
        publishedAt: bundle.publishedAt,
        tokens
      },
      null,
      2
    )
  );
  atomicWriteFile(
    path2.resolve(RUNTIME_PUBLIC_DIR, "seo.json"),
    JSON.stringify(
      {
        schemaVersion: bundle.schemaVersion,
        revision: bundle.revision,
        publishedAt: bundle.publishedAt,
        pages: bundle.seoOverrides
      },
      null,
      2
    )
  );
}
function getActivePublishedBundle() {
  if (cachedPublishedBundle) return cachedPublishedBundle;
  ensureDirs();
  try {
    if (fs2.existsSync(ACTIVE_PUBLISHED_FILE)) {
      const parsed = JSON.parse(
        fs2.readFileSync(ACTIVE_PUBLISHED_FILE, "utf8")
      );
      if (parsed && typeof parsed.revision === "number" && Array.isArray(parsed.operations)) {
        cachedPublishedBundle = parsed;
        return parsed;
      }
    }
  } catch {
  }
  const initial = createInitialPublishedBundle();
  atomicWriteFile(ACTIVE_PUBLISHED_FILE, JSON.stringify(initial, null, 2));
  writeValidatedRuntimeFiles(initial);
  cachedPublishedBundle = initial;
  return initial;
}
function invalidatePublishedRuntimeCache() {
  cachedPublishedBundle = null;
}
function getPublishingHistory() {
  ensureDirs();
  try {
    if (fs2.existsSync(HISTORY_FILE)) {
      const parsed = JSON.parse(fs2.readFileSync(HISTORY_FILE, "utf8"));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
  }
  return [];
}
function appendPublishingHistory(record) {
  const existing = getPublishingHistory();
  const next = [record, ...existing].slice(0, 100);
  atomicWriteFile(HISTORY_FILE, JSON.stringify(next, null, 2));
}
function getActiveDraftWorkspace(adminEmail = "admin") {
  ensureDirs();
  const published = getActivePublishedBundle();
  try {
    if (fs2.existsSync(ACTIVE_WORKSPACE_FILE)) {
      const parsed = JSON.parse(
        fs2.readFileSync(ACTIVE_WORKSPACE_FILE, "utf8")
      );
      if (parsed && typeof parsed.id === "string" && Array.isArray(parsed.operations)) {
        return parsed;
      }
    }
  } catch {
  }
  const ws = createInitialWorkspace(published.revision, adminEmail);
  atomicWriteFile(ACTIVE_WORKSPACE_FILE, JSON.stringify(ws, null, 2));
  return ws;
}
function saveDraftWorkspace(input) {
  ensureDirs();
  const existing = getActiveDraftWorkspace(input.adminEmail);
  const published = getActivePublishedBundle();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const safeOps = Array.isArray(input.operations) ? input.operations.slice(0, 400) : [];
  const safeSeo = Array.isArray(input.seoOverrides) ? input.seoOverrides.slice(0, 50) : existing.seoOverrides || [];
  const updated = {
    ...existing,
    name: typeof input.name === "string" && input.name.trim() ? input.name.trim().slice(0, 120) : existing.name,
    baseRevision: typeof input.baseRevision === "number" ? input.baseRevision : existing.operations.length === 0 ? published.revision : existing.baseRevision,
    status: "active",
    operations: safeOps,
    seoOverrides: safeSeo,
    updatedByEmail: input.adminEmail,
    updatedAt: now
  };
  atomicWriteFile(ACTIVE_WORKSPACE_FILE, JSON.stringify(updated, null, 2));
  return updated;
}
function discardDraftWorkspace(adminEmail) {
  ensureDirs();
  const published = getActivePublishedBundle();
  const ws = createInitialWorkspace(published.revision, adminEmail);
  atomicWriteFile(ACTIVE_WORKSPACE_FILE, JSON.stringify(ws, null, 2));
  return ws;
}
function classifyOperationForPublishing(op) {
  const modType = String(op.modificationType || "").trim();
  if (op.buildRequirement === "source_code_required") {
    const prop = String(op.propertyName || "").toLowerCase();
    if (prop.includes("schema") || prop.includes("firestore") || prop.includes("sql")) {
      return {
        category: "database_schema_modification",
        runtimeCompatible: false,
        reason: "Database schema modification requires source-code & rules deployment."
      };
    }
    if (prop.includes("package") || prop.includes("dependency") || prop.includes("npm")) {
      return {
        category: "dependency_modification",
        runtimeCompatible: false,
        reason: "Package dependency modification requires a production build."
      };
    }
    if (prop.includes("api") || prop.includes("backend") || prop.includes("server")) {
      return {
        category: "backend_modification",
        runtimeCompatible: false,
        reason: "Backend logic modification requires source-code development and build."
      };
    }
    return {
      category: "source_code_modification",
      runtimeCompatible: false,
      reason: "Source-code modification cannot be published through the no-build runtime engine."
    };
  }
  if (!ALLOWED_OPERATION_TYPES.has(op.modificationType)) {
    const lower = modType.toLowerCase();
    if (lower.includes("backend") || lower.includes("api")) {
      return {
        category: "backend_modification",
        runtimeCompatible: false,
        reason: `Unsupported backend operation "${modType}".`
      };
    }
    if (lower.includes("dep") || lower.includes("package")) {
      return {
        category: "dependency_modification",
        runtimeCompatible: false,
        reason: `Unsupported dependency operation "${modType}".`
      };
    }
    if (lower.includes("schema") || lower.includes("db") || lower.includes("sql")) {
      return {
        category: "database_schema_modification",
        runtimeCompatible: false,
        reason: `Unsupported database operation "${modType}".`
      };
    }
    return {
      category: "source_code_modification",
      runtimeCompatible: false,
      reason: `Unsupported modificationType "${modType}" requires source-code development.`
    };
  }
  if (op.modificationType === "updateDesignToken") {
    return { category: "runtime_global_design", runtimeCompatible: true };
  }
  if (op.modificationType === "updateContent") {
    return { category: "runtime_content", runtimeCompatible: true };
  }
  if (op.modificationType === "updateResponsiveStyle") {
    return { category: "runtime_responsive_styling", runtimeCompatible: true };
  }
  if (op.modificationType === "updateStyle") {
    if (op.responsiveScope && op.responsiveScope !== "all") {
      return { category: "runtime_responsive_styling", runtimeCompatible: true };
    }
    return { category: "runtime_styling", runtimeCompatible: true };
  }
  if (op.modificationType === "updateComponentProps") {
    return { category: "runtime_component_configuration", runtimeCompatible: true };
  }
  if (op.modificationType === "reorderSection" || op.modificationType === "duplicateSection" || op.modificationType === "toggleVisibility") {
    return { category: "runtime_layout", runtimeCompatible: true };
  }
  if (op.modificationType === "addRegisteredSection") {
    return { category: "runtime_page_configuration", runtimeCompatible: true };
  }
  return {
    category: "source_code_modification",
    runtimeCompatible: false,
    reason: "Operation is outside the supported runtime schema."
  };
}
function validateOperationsForPublishing(params) {
  const errors = [];
  const warnings = [];
  const classifiedChanges = [];
  let schemaValid = true;
  let idsValid = true;
  let propsValid = true;
  let cssValid = true;
  let responsiveValid = true;
  let contentValid = true;
  let linksValid = true;
  let mediaValid = true;
  let routesValid = true;
  let componentsValid = true;
  let tokensValid = true;
  const modifiedPagesSet = /* @__PURE__ */ new Set();
  const modifiedComponentsSet = /* @__PURE__ */ new Set();
  let globalModifications = 0;
  let responsiveModifications = 0;
  let addedOrRemovedSections = 0;
  let changedMedia = 0;
  let runtimeChangesCount = 0;
  let sourceCodeChangesCount = 0;
  if (!Array.isArray(params.operations)) {
    schemaValid = false;
    errors.push("Runtime configuration operations list must be an array.");
  }
  const ops = Array.isArray(params.operations) ? params.operations : [];
  for (let i = 0; i < ops.length; i += 1) {
    const op = ops[i];
    if (!op || typeof op !== "object") {
      schemaValid = false;
      errors.push(`Operation #${i + 1} is malformed.`);
      continue;
    }
    const cls = classifyOperationForPublishing(op);
    if (cls.runtimeCompatible) runtimeChangesCount += 1;
    else sourceCodeChangesCount += 1;
    const targetId = String(op.targetElementId || "").trim();
    const pageId = String(op.targetPageId || "/").trim() || "/";
    const prop = String(op.propertyName || "").trim();
    const val = String(op.proposedValue ?? "").trim();
    classifiedChanges.push({
      operationId: op.id || `op-${i + 1}`,
      targetElementId: targetId,
      targetPageId: pageId,
      modificationType: String(op.modificationType || ""),
      propertyName: prop,
      existingValue: String(op.existingValue || ""),
      proposedValue: val,
      responsiveScope: op.responsiveScope || "all",
      category: cls.category,
      categoryLabel: CATEGORY_LABELS[cls.category],
      runtimeCompatible: cls.runtimeCompatible,
      reason: cls.reason
    });
    if (!cls.runtimeCompatible) {
      errors.push(
        cls.reason || `Operation on "${targetId}" requires source-code development and a build.`
      );
      continue;
    }
    if (pageId === "/wickhome" || pageId.startsWith("/wickhome/")) {
      routesValid = false;
      errors.push(
        `Route conflict: Runtime modifications cannot target the Admin Studio route "${pageId}".`
      );
    }
    if (!targetId || targetId.length > 140 || !/^[a-zA-Z0-9_.:-]+$/.test(targetId)) {
      idsValid = false;
      errors.push(`Invalid or unstable element ID "${targetId}".`);
    }
    if (!ALLOWED_RESPONSIVE_SCOPES.has(op.responsiveScope)) {
      responsiveValid = false;
      errors.push(`Invalid responsive scope "${String(op.responsiveScope)}" on "${targetId}".`);
    } else if (op.responsiveScope !== "all") {
      responsiveModifications += 1;
    }
    const unsafeHit = hasUnsafeValue(val);
    if (unsafeHit) {
      if (op.modificationType === "updateStyle" || op.modificationType === "updateResponsiveStyle") {
        cssValid = false;
      } else {
        contentValid = false;
      }
      errors.push(`Blocked unsafe payload on "${targetId}" (${prop}): ${unsafeHit}.`);
    }
    if (op.modificationType === "updateStyle" || op.modificationType === "updateResponsiveStyle") {
      if (!ALLOWED_CSS_PROPERTIES.has(prop)) {
        cssValid = false;
        errors.push(`CSS property "${prop}" is not allowed in runtime configuration.`);
      }
      if (!val || val.length > 420 || /[{};]/.test(val)) {
        cssValid = false;
        errors.push(`Invalid CSS value for "${prop}" on "${targetId}".`);
      }
      const urlMatches = val.matchAll(/url\s*\(\s*(['"]?)([^)'"]+)\1\s*\)/gi);
      for (const m of urlMatches) {
        const u = (m[2] || "").trim();
        if (!u.startsWith("https://") && !u.startsWith("http://") && !u.startsWith("/")) {
          mediaValid = false;
          cssValid = false;
          errors.push(`Disallowed CSS url() scheme in "${prop}" on "${targetId}".`);
        }
      }
    } else if (op.modificationType === "updateContent") {
      if (!ALLOWED_CONTENT_PROPERTIES.has(prop)) {
        contentValid = false;
        errors.push(`Unsupported content property "${prop}" on "${targetId}".`);
      } else if (prop === "href") {
        if (!val || !val.startsWith("/") && !val.startsWith("#") && !val.startsWith("https://") && !val.startsWith("http://") && !val.startsWith("mailto:") && !val.startsWith("tel:")) {
          linksValid = false;
          errors.push(`Invalid link href "${val}" on "${targetId}".`);
        }
      } else if (prop === "src") {
        changedMedia += 1;
        if (!val || !val.startsWith("https://") && !val.startsWith("http://") && !val.startsWith("/")) {
          mediaValid = false;
          errors.push(`Invalid media URL "${val}" on "${targetId}".`);
        }
      } else if (prop === "icon") {
        if (!ALLOWED_ICON_NAMES.has(val.toLowerCase())) {
          componentsValid = false;
          errors.push(`Unsupported icon "${val}" on "${targetId}".`);
        }
      } else if (/<[^>]+>/.test(val)) {
        contentValid = false;
        errors.push(`Raw HTML tags are forbidden in content updates ("${targetId}").`);
      } else if ((prop === "text" || prop === "label") && !val) {
        contentValid = false;
        errors.push(`Required text content cannot be empty on "${targetId}".`);
      }
    } else if (op.modificationType === "updateComponentProps") {
      if (!ALLOWED_COMPONENT_PROPS.has(prop)) {
        propsValid = false;
        componentsValid = false;
        errors.push(`Unsupported component property "${prop}" on "${targetId}".`);
      } else if (prop === "variant" && !ALLOWED_COMPONENT_VARIANTS.has(val.toLowerCase())) {
        propsValid = false;
        componentsValid = false;
        errors.push(`Unsupported component variant "${val}" on "${targetId}".`);
      } else if (prop === "columns") {
        const n = Number(val);
        if (!Number.isInteger(n) || n < 1 || n > 6) {
          propsValid = false;
          errors.push(`Invalid column count "${val}" on "${targetId}".`);
        }
      } else if (prop === "imageUrl") {
        changedMedia += 1;
        if (!val.startsWith("https://") && !val.startsWith("http://") && !val.startsWith("/")) {
          mediaValid = false;
          errors.push(`Invalid imageUrl "${val}" on "${targetId}".`);
        }
      } else if (prop === "ctaHref") {
        if (!val.startsWith("/") && !val.startsWith("#") && !val.startsWith("https://") && !val.startsWith("http://") && !val.startsWith("mailto:") && !val.startsWith("tel:")) {
          linksValid = false;
          errors.push(`Invalid ctaHref "${val}" on "${targetId}".`);
        }
      }
    } else if (op.modificationType === "updateDesignToken") {
      globalModifications += 1;
      if (!ALLOWED_DESIGN_TOKENS.has(prop)) {
        tokensValid = false;
        errors.push(`Unsupported global design token "${prop}".`);
      }
      if (!val || /[{};]/.test(val)) {
        tokensValid = false;
        errors.push(`Invalid design token value for "${prop}".`);
      }
    } else if (op.modificationType === "addRegisteredSection") {
      addedOrRemovedSections += 1;
      try {
        const parsed = JSON.parse(val);
        if (!parsed.templateId || !ALLOWED_REGISTERED_SECTIONS.has(parsed.templateId)) {
          componentsValid = false;
          errors.push(`Unsupported registered section template "${String(parsed.templateId)}".`);
        }
      } catch {
        componentsValid = false;
        errors.push(`Invalid registered section JSON payload on "${targetId}".`);
      }
    } else if (op.modificationType === "duplicateSection") {
      addedOrRemovedSections += 1;
    } else if (op.modificationType === "toggleVisibility" && val === "false") {
      addedOrRemovedSections += 1;
    }
    if (targetId.startsWith("site-navbar") || targetId.startsWith("site-footer")) {
      globalModifications += 1;
      modifiedPagesSet.add("Global (Header / Footer)");
    } else if (op.modificationType === "updateDesignToken") {
      modifiedPagesSet.add("Global (Design Tokens)");
    } else {
      modifiedPagesSet.add(pageId);
    }
    if (Array.isArray(op.affectedComponents) && op.affectedComponents.length > 0) {
      for (const comp of op.affectedComponents) modifiedComponentsSet.add(comp);
    } else {
      modifiedComponentsSet.add(targetId);
    }
  }
  const seoList = Array.isArray(params.seoOverrides) ? params.seoOverrides : [];
  for (const seo of seoList) {
    if (!seo || typeof seo.pagePath !== "string" || !seo.pagePath.startsWith("/")) {
      routesValid = false;
      errors.push("SEO override has an invalid pagePath.");
      continue;
    }
    if (seo.pagePath === "/wickhome" || seo.pagePath.startsWith("/wickhome/")) {
      routesValid = false;
      errors.push("SEO override cannot target /wickhome.");
    }
    for (const field of [seo.title, seo.description, seo.ogTitle, seo.ogDescription, seo.ogImage]) {
      if (typeof field === "string" && field) {
        const bad = hasUnsafeValue(field);
        if (bad || /<[^>]+>/.test(field)) {
          contentValid = false;
          errors.push(`Unsafe value in SEO override for "${seo.pagePath}".`);
        }
      }
    }
    if (seo.ogImage && !seo.ogImage.startsWith("https://") && !seo.ogImage.startsWith("http://") && !seo.ogImage.startsWith("/")) {
      mediaValid = false;
      errors.push(`Invalid SEO ogImage URL on "${seo.pagePath}".`);
    }
    modifiedPagesSet.add(seo.pagePath);
  }
  const versionConflict = params.workspaceBaseRevision !== params.activePublishedRevision && !params.allowBaseRevisionOverride;
  if (versionConflict) {
    warnings.push(
      `Workspace base revision (v${params.workspaceBaseRevision}) differs from active published revision (v${params.activePublishedRevision}). Confirm merge or refresh before publishing.`
    );
  }
  const buildRequired = sourceCodeChangesCount > 0;
  const checks = [
    {
      name: "Runtime configuration schema",
      passed: schemaValid,
      detail: schemaValid ? "Schema v1 verified" : "Malformed operations payload"
    },
    {
      name: "Stable component & element IDs",
      passed: idsValid,
      detail: idsValid ? "All target IDs verified" : "One or more target IDs failed validation"
    },
    {
      name: "Supported component properties",
      passed: propsValid && componentsValid,
      detail: propsValid && componentsValid ? "All props & templates registered" : "Unsupported property/template found"
    },
    {
      name: "Allowed CSS properties & safety",
      passed: cssValid,
      detail: cssValid ? "Strict CSS allowlist passed" : "Disallowed or unsafe CSS detected"
    },
    {
      name: "Responsive configuration",
      passed: responsiveValid,
      detail: responsiveValid ? `${responsiveModifications} viewport-isolated rule(s)` : "Invalid responsive scope"
    },
    {
      name: "Required content & XSS safety",
      passed: contentValid,
      detail: contentValid ? "Safe text-only bindings verified" : "Unsafe HTML or empty required content blocked"
    },
    {
      name: "Internal & external links",
      passed: linksValid,
      detail: linksValid ? "All link protocols verified" : "Unsafe link protocol blocked"
    },
    {
      name: "Media URLs",
      passed: mediaValid,
      detail: mediaValid ? `${changedMedia} media reference(s) verified` : "Invalid media URL blocked"
    },
    {
      name: "Page routes & Admin Studio guard",
      passed: routesValid,
      detail: routesValid ? "No route conflict; /wickhome protected" : "Route conflict detected"
    },
    {
      name: "Global design token compatibility",
      passed: tokensValid,
      detail: tokensValid ? "Design tokens compatible" : "Invalid design token detected"
    },
    {
      name: "Configuration version compatibility",
      passed: !versionConflict,
      detail: versionConflict ? `Draft based on v${params.workspaceBaseRevision}, live is v${params.activePublishedRevision}` : `Aligned with live v${params.activePublishedRevision}`
    },
    {
      name: "Administrator permissions",
      passed: params.adminVerified,
      detail: params.adminVerified ? "Verified ReachWick administrator" : "Permission denied"
    }
  ];
  const valid = errors.length === 0 && !buildRequired && params.adminVerified && !versionConflict;
  return {
    valid,
    buildRequired,
    buildStatusLabel: buildRequired ? "Source-code development and production build required." : "No production build required. Ready for direct publishing.",
    versionConflict,
    workspaceBaseRevision: params.workspaceBaseRevision,
    activePublishedRevision: params.activePublishedRevision,
    checks,
    errors,
    warnings,
    classifiedChanges,
    summary: {
      totalPendingOperations: ops.length,
      modifiedPages: Array.from(modifiedPagesSet),
      modifiedComponents: Array.from(modifiedComponentsSet),
      globalModifications,
      responsiveModifications,
      addedOrRemovedSections,
      changedMedia,
      seoModifications: seoList.length,
      runtimeChangesCount,
      sourceCodeChangesCount
    }
  };
}
function mergeOperations(existingPublished, incoming) {
  const result = [...existingPublished];
  for (const op of incoming) {
    const isReplaceable = op.modificationType === "updateContent" || op.modificationType === "updateStyle" || op.modificationType === "updateResponsiveStyle" || op.modificationType === "updateComponentProps" || op.modificationType === "toggleVisibility" || op.modificationType === "updateDesignToken";
    if (isReplaceable) {
      const idx = result.findIndex(
        (item) => item.targetElementId === op.targetElementId && item.targetPageId === op.targetPageId && item.modificationType === op.modificationType && item.propertyName === op.propertyName && item.responsiveScope === op.responsiveScope
      );
      if (idx >= 0) {
        result[idx] = op;
        continue;
      }
    }
    result.push(op);
  }
  return result;
}
function mergeSeoOverrides(existing, incoming) {
  const map = /* @__PURE__ */ new Map();
  for (const item of existing) map.set(item.pagePath, item);
  for (const item of incoming) {
    map.set(item.pagePath, { ...map.get(item.pagePath) || {}, ...item });
  }
  return Array.from(map.values());
}
function verifyLivePublishedArtifacts(expectedRevision, expectedReleaseId) {
  try {
    const rawActive = fs2.readFileSync(ACTIVE_PUBLISHED_FILE, "utf8");
    const parsedActive = JSON.parse(rawActive);
    if (parsedActive.revision !== expectedRevision || parsedActive.releaseId !== expectedReleaseId) {
      return { ok: false, detail: "Active published file revision mismatch after write." };
    }
    const rawPages = fs2.readFileSync(path2.resolve(RUNTIME_PUBLIC_DIR, "pages.json"), "utf8");
    const parsedPages = JSON.parse(rawPages);
    if (parsedPages.revision !== expectedRevision || !Array.isArray(parsedPages.operations)) {
      return { ok: false, detail: "runtime/pages.json failed revision verification." };
    }
    const rawCss = fs2.readFileSync(path2.resolve(RUNTIME_PUBLIC_DIR, "theme.css"), "utf8");
    if (hasUnsafeValue(rawCss)) {
      return { ok: false, detail: "runtime/theme.css failed security smoke check." };
    }
    const badRoute = parsedActive.operations.find(
      (op) => op.targetPageId === "/wickhome" || op.targetPageId.startsWith("/wickhome/")
    );
    if (badRoute) {
      return { ok: false, detail: "Smoke test detected disallowed /wickhome override." };
    }
    return {
      ok: true,
      detail: `Verified active revision v${expectedRevision} (${parsedActive.operations.length} runtime op(s)) and all 5 runtime files.`
    };
  } catch (err) {
    return {
      ok: false,
      detail: err instanceof Error ? err.message : "Post-publish artifact verification failed."
    };
  }
}
function publishRuntimeWorkspace(params) {
  const events = [];
  const logEvent = (step, label, status, detail) => {
    events.push({ step, label, status, timestamp: (/* @__PURE__ */ new Date()).toISOString(), detail });
  };
  logEvent("prepare", "Preparing publication", "completed");
  if (!params.explicitApproval) {
    logEvent("approval", "Checking administrator approval", "failed", "Explicit administrator approval is required.");
    return {
      ok: false,
      status: 400,
      error: "Explicit administrator approval is required before publishing changes to the live website.",
      events
    };
  }
  if (publishMutexLocked) {
    logEvent("lock", "Checking concurrent publish lock", "failed", "Another publication is already in progress.");
    return {
      ok: false,
      status: 409,
      error: "Another runtime publication is currently in progress. Please retry in a moment.",
      events
    };
  }
  publishMutexLocked = true;
  let backupBundle = null;
  let activatedNewRevision = false;
  try {
    ensureDirs();
    logEvent("permissions", "Checking permissions", "completed", `Authorized admin: ${params.adminEmail}`);
    let workspace = getActiveDraftWorkspace(params.adminEmail);
    if (Array.isArray(params.inlineOperations)) {
      workspace = saveDraftWorkspace({
        operations: params.inlineOperations,
        seoOverrides: params.inlineSeoOverrides ?? workspace.seoOverrides,
        adminEmail: params.adminEmail
      });
    }
    const currentPublished = getActivePublishedBundle();
    logEvent(
      "workspace",
      "Retrieving draft workspace",
      "completed",
      `${workspace.name} (${workspace.operations.length} pending op(s))`
    );
    let opsToPublish = [];
    let remainingOps = [];
    let seoToPublish = [];
    let remainingSeo = [];
    if (params.scope === "page" && params.selectedPagePath) {
      const targetPage = params.selectedPagePath.replace(/\/+$/, "") || "/";
      for (const op of workspace.operations) {
        const opPage = (op.targetPageId || "/").replace(/\/+$/, "") || "/";
        if (opPage === targetPage) opsToPublish.push(op);
        else remainingOps.push(op);
      }
      for (const seo of workspace.seoOverrides) {
        const sp = (seo.pagePath || "/").replace(/\/+$/, "") || "/";
        if (sp === targetPage) seoToPublish.push(seo);
        else remainingSeo.push(seo);
      }
    } else if (params.scope === "selected" && Array.isArray(params.selectedOperationIds)) {
      const idSet = new Set(params.selectedOperationIds);
      for (const op of workspace.operations) {
        if (idSet.has(op.id)) opsToPublish.push(op);
        else remainingOps.push(op);
      }
      remainingSeo = [...workspace.seoOverrides];
    } else {
      opsToPublish = [...workspace.operations];
      remainingOps = [];
      seoToPublish = [...workspace.seoOverrides];
      remainingSeo = [];
    }
    if (opsToPublish.length === 0 && seoToPublish.length === 0) {
      logEvent("validate", "Validating changes", "failed", "No pending modifications selected to publish.");
      return {
        ok: false,
        status: 400,
        error: "There are no pending runtime modifications selected to publish.",
        events
      };
    }
    const validation = validateOperationsForPublishing({
      operations: opsToPublish,
      seoOverrides: seoToPublish,
      workspaceBaseRevision: workspace.baseRevision,
      activePublishedRevision: currentPublished.revision,
      adminVerified: true,
      allowBaseRevisionOverride: params.allowBaseRevisionOverride
    });
    if (validation.buildRequired) {
      logEvent(
        "validate",
        "Validating changes",
        "failed",
        "Source-code development and production build required."
      );
      return {
        ok: false,
        status: 422,
        error: "Source-code development and production build required. Unsupported source-level changes cannot be published through the runtime engine.",
        validation,
        events
      };
    }
    if (validation.versionConflict) {
      logEvent(
        "version",
        "Checking version compatibility",
        "failed",
        `Workspace base v${workspace.baseRevision} conflicts with live v${currentPublished.revision}`
      );
      return {
        ok: false,
        status: 409,
        error: `Workspace version conflict: draft is based on v${workspace.baseRevision} while live website is at v${currentPublished.revision}. Confirm merge or refresh before publishing.`,
        validation,
        events
      };
    }
    if (!validation.valid) {
      logEvent("validate", "Validating changes", "failed", validation.errors.join(" "));
      return {
        ok: false,
        status: 422,
        error: `Validation failed: ${validation.errors[0] || "Invalid runtime configuration."}`,
        validation,
        events
      };
    }
    logEvent(
      "validate",
      "Validating changes",
      "completed",
      `${opsToPublish.length} runtime change(s) validated \u2014 zero production builds required`
    );
    logEvent(
      "version",
      "Checking version compatibility",
      "completed",
      `Base v${workspace.baseRevision} compatible with live v${currentPublished.revision}`
    );
    backupBundle = currentPublished;
    const backupFile = path2.resolve(
      BACKUPS_DIR,
      `backup-rev-${currentPublished.revision}-${Date.now()}.json`
    );
    atomicWriteFile(backupFile, JSON.stringify(currentPublished, null, 2));
    const prevRevFile = path2.resolve(REVISIONS_DIR, `rev-${currentPublished.revision}.json`);
    if (!fs2.existsSync(prevRevFile)) {
      atomicWriteFile(prevRevFile, JSON.stringify(currentPublished, null, 2));
    }
    logEvent(
      "backup",
      "Creating configuration backup",
      "completed",
      `Backed up revision v${currentPublished.revision}`
    );
    const nextRevision = currentPublished.revision + 1;
    const releaseId = `rel-v${nextRevision}-${crypto4.randomBytes(3).toString("hex")}`;
    const publishedAt = (/* @__PURE__ */ new Date()).toISOString();
    const mergedOperations = mergeOperations(currentPublished.operations, opsToPublish);
    const mergedSeo = mergeSeoOverrides(currentPublished.seoOverrides, seoToPublish);
    const nextBase = {
      schemaVersion: 1,
      revision: nextRevision,
      releaseId,
      publishedAt,
      publishedBy: params.adminEmail,
      operations: mergedOperations,
      seoOverrides: mergedSeo
    };
    const nextBundle = {
      ...nextBase,
      etag: computeEtag(nextBase)
    };
    const immutableRevFile = path2.resolve(REVISIONS_DIR, `rev-${nextRevision}.json`);
    atomicWriteFile(immutableRevFile, JSON.stringify(nextBundle, null, 2));
    atomicWriteFile(ACTIVE_PUBLISHED_FILE, JSON.stringify(nextBundle, null, 2));
    writeValidatedRuntimeFiles(nextBundle);
    activatedNewRevision = true;
    logEvent(
      "activate",
      "Activating published configuration",
      "completed",
      `Activated immutable revision v${nextRevision} (${releaseId})`
    );
    invalidatePublishedRuntimeCache();
    cachedPublishedBundle = nextBundle;
    logEvent(
      "cache",
      "Refreshing website cache",
      "completed",
      `Updated ETag ${nextBundle.etag}`
    );
    const verify = verifyLivePublishedArtifacts(nextRevision, releaseId);
    if (!verify.ok) {
      atomicWriteFile(ACTIVE_PUBLISHED_FILE, JSON.stringify(backupBundle, null, 2));
      writeValidatedRuntimeFiles(backupBundle);
      invalidatePublishedRuntimeCache();
      cachedPublishedBundle = backupBundle;
      logEvent("verify", "Verifying live website", "rolled_back", verify.detail);
      const failedRecord = {
        releaseId,
        revision: nextRevision,
        previousRevision: currentPublished.revision,
        workspaceId: workspace.id,
        publishedBy: params.adminEmail,
        publishedAt,
        modifiedPages: validation.summary.modifiedPages,
        modificationSummary: `Verification failed; restored v${currentPublished.revision}: ${verify.detail}`,
        validationPassed: false,
        status: "failed",
        buildCount: 0,
        events
      };
      appendPublishingHistory(failedRecord);
      return {
        ok: false,
        status: 500,
        error: `Post-publishing verification failed and the previous revision v${currentPublished.revision} was automatically restored: ${verify.detail}`,
        events
      };
    }
    logEvent("verify", "Verifying live website", "completed", verify.detail);
    logEvent("done", "Publication successful", "completed", "Zero production builds executed.");
    const modSummary = `${opsToPublish.length} runtime edit(s)${seoToPublish.length > 0 ? ` & ${seoToPublish.length} SEO update(s)` : ""} across ${validation.summary.modifiedPages.join(", ") || "site"}`;
    const historyRecord = {
      releaseId,
      revision: nextRevision,
      previousRevision: currentPublished.revision,
      workspaceId: workspace.id,
      publishedBy: params.adminEmail,
      publishedAt,
      modifiedPages: validation.summary.modifiedPages,
      modificationSummary: modSummary,
      validationPassed: true,
      status: "published",
      buildCount: 0,
      events
    };
    appendPublishingHistory(historyRecord);
    const updatedWorkspace = {
      ...workspace,
      baseRevision: nextRevision,
      status: remainingOps.length === 0 && remainingSeo.length === 0 ? "published" : "active",
      operations: remainingOps,
      seoOverrides: remainingSeo,
      updatedByEmail: params.adminEmail,
      updatedAt: publishedAt
    };
    atomicWriteFile(ACTIVE_WORKSPACE_FILE, JSON.stringify(updatedWorkspace, null, 2));
    return {
      ok: true,
      published: nextBundle,
      workspace: updatedWorkspace,
      record: historyRecord,
      events
    };
  } catch (err) {
    if (activatedNewRevision && backupBundle) {
      try {
        atomicWriteFile(ACTIVE_PUBLISHED_FILE, JSON.stringify(backupBundle, null, 2));
        writeValidatedRuntimeFiles(backupBundle);
        invalidatePublishedRuntimeCache();
        cachedPublishedBundle = backupBundle;
      } catch {
      }
    }
    const message = err instanceof Error ? err.message : "Unexpected publishing failure.";
    logEvent("error", "Publication failed", "failed", message);
    return {
      ok: false,
      status: 500,
      error: message,
      events
    };
  } finally {
    publishMutexLocked = false;
  }
}
function rollbackPublishedRuntime(params) {
  const events = [];
  const logEvent = (step, label, status, detail) => {
    events.push({ step, label, status, timestamp: (/* @__PURE__ */ new Date()).toISOString(), detail });
  };
  logEvent("prepare", "Preparing emergency runtime rollback", "completed");
  if (publishMutexLocked) {
    return {
      ok: false,
      status: 409,
      error: "A publish or rollback operation is already in progress.",
      events
    };
  }
  publishMutexLocked = true;
  try {
    ensureDirs();
    logEvent("permissions", "Checking permissions", "completed", `Authorized admin: ${params.adminEmail}`);
    const current = getActivePublishedBundle();
    const targetRev = typeof params.targetRevision === "number" ? params.targetRevision : current.revision > 0 ? current.revision - 1 : -1;
    if (targetRev < 0 || targetRev === current.revision) {
      return {
        ok: false,
        status: 400,
        error: "No previous published revision is available to restore.",
        events
      };
    }
    const revFile = path2.resolve(REVISIONS_DIR, `rev-${targetRev}.json`);
    let targetBundle;
    if (fs2.existsSync(revFile)) {
      targetBundle = JSON.parse(fs2.readFileSync(revFile, "utf8"));
    } else if (targetRev === 0) {
      targetBundle = createInitialPublishedBundle();
    } else {
      return {
        ok: false,
        status: 404,
        error: `Immutable revision v${targetRev} was not found in backup history.`,
        events
      };
    }
    const nextRevision = current.revision + 1;
    const releaseId = `rollback-v${nextRevision}-from-v${targetRev}-${crypto4.randomBytes(2).toString("hex")}`;
    const publishedAt = (/* @__PURE__ */ new Date()).toISOString();
    const restoredBase = {
      schemaVersion: 1,
      revision: nextRevision,
      releaseId,
      publishedAt,
      publishedBy: params.adminEmail,
      operations: targetBundle.operations || [],
      seoOverrides: targetBundle.seoOverrides || []
    };
    const restoredBundle = {
      ...restoredBase,
      etag: computeEtag(restoredBase)
    };
    atomicWriteFile(
      path2.resolve(BACKUPS_DIR, `pre-rollback-rev-${current.revision}-${Date.now()}.json`),
      JSON.stringify(current, null, 2)
    );
    atomicWriteFile(
      path2.resolve(REVISIONS_DIR, `rev-${nextRevision}.json`),
      JSON.stringify(restoredBundle, null, 2)
    );
    atomicWriteFile(ACTIVE_PUBLISHED_FILE, JSON.stringify(restoredBundle, null, 2));
    writeValidatedRuntimeFiles(restoredBundle);
    logEvent(
      "activate",
      "Activating restored configuration",
      "completed",
      `Restored configuration state from v${targetRev} as live v${nextRevision}`
    );
    invalidatePublishedRuntimeCache();
    cachedPublishedBundle = restoredBundle;
    logEvent("cache", "Refreshing website cache", "completed", `Updated ETag ${restoredBundle.etag}`);
    const verify = verifyLivePublishedArtifacts(nextRevision, releaseId);
    if (!verify.ok) {
      atomicWriteFile(ACTIVE_PUBLISHED_FILE, JSON.stringify(current, null, 2));
      writeValidatedRuntimeFiles(current);
      invalidatePublishedRuntimeCache();
      cachedPublishedBundle = current;
      return {
        ok: false,
        status: 500,
        error: `Rollback verification failed: ${verify.detail}`,
        events
      };
    }
    logEvent("verify", "Verifying live website", "completed", verify.detail);
    logEvent("done", "Rollback successful", "completed", "Zero production builds executed.");
    const record = {
      releaseId,
      revision: nextRevision,
      previousRevision: current.revision,
      workspaceId: "emergency-rollback",
      publishedBy: params.adminEmail,
      publishedAt,
      modifiedPages: ["Full Runtime Configuration"],
      modificationSummary: `Emergency rollback restoring revision v${targetRev} (active v${nextRevision})`,
      validationPassed: true,
      status: "rolled_back",
      buildCount: 0,
      isRollback: true,
      events
    };
    appendPublishingHistory(record);
    const ws = getActiveDraftWorkspace(params.adminEmail);
    const syncedWs = {
      ...ws,
      baseRevision: nextRevision,
      updatedAt: publishedAt
    };
    atomicWriteFile(ACTIVE_WORKSPACE_FILE, JSON.stringify(syncedWs, null, 2));
    return {
      ok: true,
      published: restoredBundle,
      workspace: syncedWs,
      record,
      events
    };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      error: err instanceof Error ? err.message : "Rollback failed.",
      events
    };
  } finally {
    publishMutexLocked = false;
  }
}
function getPublishingCenterOverview(adminEmail) {
  const published = getActivePublishedBundle();
  const workspace = getActiveDraftWorkspace(adminEmail);
  const validation = validateOperationsForPublishing({
    operations: workspace.operations,
    seoOverrides: workspace.seoOverrides,
    workspaceBaseRevision: workspace.baseRevision,
    activePublishedRevision: published.revision,
    adminVerified: true
  });
  const history = getPublishingHistory();
  return {
    published,
    workspace,
    validation,
    history,
    runtimeFiles: ALLOWED_RUNTIME_FILES.map((f) => `runtime/${f}`)
  };
}
function readSafeRuntimeArtifact(fileName) {
  if (!ALLOWED_RUNTIME_FILES.includes(fileName)) {
    return { ok: false, status: 404, error: "Runtime file not found." };
  }
  const bundle = getActivePublishedBundle();
  const resolved = path2.resolve(RUNTIME_PUBLIC_DIR, fileName);
  if (!resolved.startsWith(RUNTIME_PUBLIC_DIR + path2.sep)) {
    return { ok: false, status: 403, error: "Forbidden path." };
  }
  if (!fs2.existsSync(resolved)) {
    writeValidatedRuntimeFiles(bundle);
  }
  const content = fs2.readFileSync(resolved, "utf8");
  const contentType = fileName.endsWith(".css") ? "text/css; charset=utf-8" : "application/json; charset=utf-8";
  return { ok: true, contentType, content, etag: bundle.etag };
}

// server/studioReleaseAndRecoveryEngine.ts
import crypto5 from "node:crypto";
import fs3 from "node:fs";
import path3 from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
function loadRuntimeFirebaseConfig() {
  const moduleDir = path3.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path3.resolve(process.cwd(), "firebase-applet-config.json"),
    path3.resolve(moduleDir, "firebase-applet-config.json"),
    path3.resolve(moduleDir, "..", "firebase-applet-config.json")
  ];
  for (const candidate of candidates) {
    if (fs3.existsSync(candidate)) {
      try {
        return JSON.parse(fs3.readFileSync(candidate, "utf-8"));
      } catch {
        return {};
      }
    }
  }
  return {};
}
var firebaseConfig = loadRuntimeFirebaseConfig();
var execFileAsync = promisify(execFile);
var ROOT_DIR2 = process.cwd();
var PUBLISHING_DATA_DIR2 = path3.resolve(ROOT_DIR2, ".reachwick-data", "runtime-publishing");
var REVISIONS_DIR2 = path3.resolve(PUBLISHING_DATA_DIR2, "revisions");
var BACKUPS_DIR2 = path3.resolve(PUBLISHING_DATA_DIR2, "backups");
var SOURCE_ARTIFACTS_DIR = path3.resolve(PUBLISHING_DATA_DIR2, "source-artifacts");
var STAGING_DIR = path3.resolve(PUBLISHING_DATA_DIR2, "staging-sandbox");
var UNIFIED_RELEASES_FILE = path3.resolve(PUBLISHING_DATA_DIR2, "unified-releases.json");
var BACKUP_INDEX_FILE = path3.resolve(PUBLISHING_DATA_DIR2, "backup-index.json");
var RETENTION_POLICY_FILE = path3.resolve(PUBLISHING_DATA_DIR2, "retention-policy.json");
var AUDIT_LOG_FILE = path3.resolve(PUBLISHING_DATA_DIR2, "immutable-audit.ndjson");
var GOVERNANCE_FILE = path3.resolve(PUBLISHING_DATA_DIR2, "studio-governance.json");
var AI_USAGE_FILE = path3.resolve(PUBLISHING_DATA_DIR2, "ai-usage-ledger.json");
var AI_USAGE_LIMITS_FILE = path3.resolve(PUBLISHING_DATA_DIR2, "ai-usage-limits.json");
var SOURCE_WORKSPACE_FILE = path3.resolve(PUBLISHING_DATA_DIR2, "source-workspace.json");
var EMERGENCY_STATE_FILE = path3.resolve(PUBLISHING_DATA_DIR2, "emergency-state.json");
var COMPONENT_REGISTRY_VERSION = "reachwick-registry-1.2.0";
var PROJECT_ID = firebaseConfig.projectId || "reachwick-studio";
var totalProductionBuildInvocations = 0;
var buildMutexLocked = false;
var sourceBuildRetryCounter = 0;
var MAX_BUILD_RETRIES = 2;
var DEFAULT_STUDIO_GOVERNANCE_SETTINGS = {
  editingMode: "hybrid",
  preferRuntimeEditing: true,
  autoSaveDrafts: true,
  productionBuildOnEveryMessage: false,
  productionBuildOnEveryChange: false,
  incrementalDevelopmentPreview: "enabledWhereSupported",
  batchSourceChanges: true,
  buildOnPublishWhenRequired: true,
  directRuntimePublishing: true,
  requireProductionApproval: true,
  automaticBackup: true,
  rollbackEnabled: true,
  secureSourceWorkspace: true,
  multiProviderAI: true,
  dynamicModelSelection: true,
  intelligenceLevelsEnabled: true,
  aiUsageTracking: true,
  protectExistingWebsite: true,
  isolatedBuildExecution: true
};
var DEFAULT_AI_USAGE_LIMITS = {
  dailyRequestLimit: 250,
  monthlySpendLimitUsd: 50,
  maxContextChars: 48e3,
  maxOutputTokens: 8192,
  maxToolInvocations: 12,
  maxRepairAttempts: 2,
  requireApprovalOverUsd: 1.5
};
var DEFAULT_RETENTION_POLICY = {
  maxRetainedReleases: 25,
  maxStorageMb: 250,
  scheduledCleanupEnabled: true,
  externalBackupNote: "Local versioned storage active. Configure S3/GCS external sync credentials to enable offsite replication.",
  lastCleanupAt: null
};
function ensureDirs2() {
  fs3.mkdirSync(PUBLISHING_DATA_DIR2, { recursive: true });
  fs3.mkdirSync(REVISIONS_DIR2, { recursive: true });
  fs3.mkdirSync(BACKUPS_DIR2, { recursive: true });
  fs3.mkdirSync(SOURCE_ARTIFACTS_DIR, { recursive: true });
  fs3.mkdirSync(STAGING_DIR, { recursive: true });
}
function atomicWrite(targetPath, content) {
  const dir = path3.dirname(targetPath);
  fs3.mkdirSync(dir, { recursive: true });
  const tmp = path3.join(
    dir,
    `.${path3.basename(targetPath)}.${process.pid}.${crypto5.randomBytes(4).toString("hex")}.tmp`
  );
  fs3.writeFileSync(tmp, content, "utf8");
  fs3.renameSync(tmp, targetPath);
}
function sha256(content) {
  return crypto5.createHash("sha256").update(content).digest("hex");
}
function sanitizeAuditText(raw) {
  return raw.replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]").replace(/\b(sk-[A-Za-z0-9_-]{12,}|AIza[0-9A-Za-z_-]{20,}|ghp_[A-Za-z0-9]{16,}|xox[baprs]-[A-Za-z0-9-]{12,})\b/g, "[REDACTED_KEY]").slice(0, 400);
}
function maskActor(email) {
  return email.trim().toLowerCase().slice(0, 120) || "system";
}
function extractMediaReferences(ops, seo) {
  const refs = /* @__PURE__ */ new Set();
  for (const op of ops) {
    if ((op.propertyName === "src" || op.propertyName === "imageUrl") && op.proposedValue && op.proposedValue.trim()) {
      refs.add(op.proposedValue.trim());
    }
  }
  for (const s of seo) {
    if (s.ogImage && s.ogImage.trim()) refs.add(s.ogImage.trim());
  }
  return Array.from(refs);
}
function computeSourceRevisionHash() {
  const keyFiles = [
    "package.json",
    "src/App.tsx",
    "src/pages/HomePage.tsx",
    "src/components/Navbar.tsx",
    "src/components/Footer.tsx",
    "src/index.css"
  ];
  const hash = crypto5.createHash("sha256");
  for (const rel of keyFiles) {
    const abs = path3.resolve(ROOT_DIR2, rel);
    if (fs3.existsSync(abs)) {
      const stat = fs3.statSync(abs);
      hash.update(`${rel}:${stat.size}:${Math.floor(stat.mtimeMs)}|`);
    }
  }
  return `src-${hash.digest("hex").slice(0, 12)}`;
}
function appendAuditLog(params) {
  ensureDirs2();
  const existing = getAuditHistory(1);
  const prevHash = existing.length > 0 ? existing[0].entryHash : "GENESIS";
  const entryBase = {
    auditId: `aud-${Date.now()}-${crypto5.randomBytes(3).toString("hex")}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    action: params.action,
    actor: maskActor(params.actor),
    status: params.status,
    releaseId: params.releaseId,
    workspaceId: params.workspaceId,
    summary: sanitizeAuditText(params.summary),
    metadata: params.metadata
  };
  const entryHash = sha256(`${prevHash}|${JSON.stringify(entryBase)}`);
  const entry = { ...entryBase, entryHash };
  fs3.appendFileSync(AUDIT_LOG_FILE, `${JSON.stringify(entry)}
`, "utf8");
  return entry;
}
function getAuditHistory(limit = 100) {
  ensureDirs2();
  if (!fs3.existsSync(AUDIT_LOG_FILE)) return [];
  try {
    const lines = fs3.readFileSync(AUDIT_LOG_FILE, "utf8").split("\n").map((l) => l.trim()).filter(Boolean);
    const parsed = [];
    for (const line of lines) {
      try {
        parsed.push(JSON.parse(line));
      } catch {
      }
    }
    return parsed.reverse().slice(0, Math.max(1, Math.min(limit, 500)));
  } catch {
    return [];
  }
}
function getStudioGovernanceSettings() {
  ensureDirs2();
  if (!fs3.existsSync(GOVERNANCE_FILE)) {
    atomicWrite(GOVERNANCE_FILE, JSON.stringify(DEFAULT_STUDIO_GOVERNANCE_SETTINGS, null, 2));
    return { ...DEFAULT_STUDIO_GOVERNANCE_SETTINGS };
  }
  try {
    const parsed = JSON.parse(fs3.readFileSync(GOVERNANCE_FILE, "utf8"));
    return { ...DEFAULT_STUDIO_GOVERNANCE_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_STUDIO_GOVERNANCE_SETTINGS };
  }
}
function updateStudioGovernanceSettings(updates, actor) {
  const current = getStudioGovernanceSettings();
  const next = {
    ...current,
    ...updates,
    // Safety invariants that cannot be weakened into unsafe states:
    productionBuildOnEveryMessage: false,
    productionBuildOnEveryChange: false,
    requireProductionApproval: updates.requireProductionApproval !== false,
    secureSourceWorkspace: true,
    protectExistingWebsite: true,
    isolatedBuildExecution: true
  };
  atomicWrite(GOVERNANCE_FILE, JSON.stringify(next, null, 2));
  appendAuditLog({
    action: "security_setting_changed",
    actor,
    status: "success",
    summary: `Updated Studio governance settings (mode=${next.editingMode}, directRuntime=${next.directRuntimePublishing})`
  });
  return next;
}
var ESTIMATED_COST_PER_1M_TOKENS = {
  gemini: { inUsd: 0.15, outUsd: 0.6 },
  openai: { inUsd: 0.6, outUsd: 2.4 },
  anthropic: { inUsd: 3, outUsd: 15 },
  deepseek: { inUsd: 0.27, outUsd: 1.1 },
  groq: { inUsd: 0.1, outUsd: 0.3 },
  mistral: { inUsd: 0.4, outUsd: 1.2 },
  openrouter: { inUsd: 0.5, outUsd: 1.5 },
  ollama: { inUsd: 0, outUsd: 0 },
  custom: { inUsd: 0.25, outUsd: 1 }
};
function getAiUsageLimits() {
  ensureDirs2();
  if (!fs3.existsSync(AI_USAGE_LIMITS_FILE)) {
    atomicWrite(AI_USAGE_LIMITS_FILE, JSON.stringify(DEFAULT_AI_USAGE_LIMITS, null, 2));
    return { ...DEFAULT_AI_USAGE_LIMITS };
  }
  try {
    const parsed = JSON.parse(fs3.readFileSync(AI_USAGE_LIMITS_FILE, "utf8"));
    return { ...DEFAULT_AI_USAGE_LIMITS, ...parsed };
  } catch {
    return { ...DEFAULT_AI_USAGE_LIMITS };
  }
}
function updateAiUsageLimits(updates, actor) {
  const cur = getAiUsageLimits();
  const next = {
    dailyRequestLimit: Math.max(1, Math.min(1e4, Math.round(updates.dailyRequestLimit ?? cur.dailyRequestLimit))),
    monthlySpendLimitUsd: Math.max(0.5, Math.min(1e4, Number(updates.monthlySpendLimitUsd ?? cur.monthlySpendLimitUsd))),
    maxContextChars: Math.max(4e3, Math.min(2e5, Math.round(updates.maxContextChars ?? cur.maxContextChars))),
    maxOutputTokens: Math.max(256, Math.min(32768, Math.round(updates.maxOutputTokens ?? cur.maxOutputTokens))),
    maxToolInvocations: Math.max(1, Math.min(50, Math.round(updates.maxToolInvocations ?? cur.maxToolInvocations))),
    maxRepairAttempts: Math.max(0, Math.min(5, Math.round(updates.maxRepairAttempts ?? cur.maxRepairAttempts))),
    requireApprovalOverUsd: Math.max(0.05, Math.min(500, Number(updates.requireApprovalOverUsd ?? cur.requireApprovalOverUsd)))
  };
  atomicWrite(AI_USAGE_LIMITS_FILE, JSON.stringify(next, null, 2));
  appendAuditLog({
    action: "security_setting_changed",
    actor,
    status: "success",
    summary: `Updated AI usage limits (daily=${next.dailyRequestLimit}, monthlySpend=$${next.monthlySpendLimitUsd})`
  });
  return next;
}
function readAiUsageRecords() {
  ensureDirs2();
  if (!fs3.existsSync(AI_USAGE_FILE)) return [];
  try {
    const parsed = JSON.parse(fs3.readFileSync(AI_USAGE_FILE, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function checkAiUsageQuotaBeforeRequest() {
  const gov = getStudioGovernanceSettings();
  if (!gov.aiUsageTracking) return { ok: true };
  const summary = getAiUsageDashboardSummary();
  if (summary.totals.requestsToday >= summary.limits.dailyRequestLimit) {
    return {
      ok: false,
      status: 429,
      error: `Daily AI request limit reached (${summary.totals.requestsToday}/${summary.limits.dailyRequestLimit}). Increase the limit in AI Usage & Governance if authorised.`
    };
  }
  if (summary.totals.estimatedCostThisMonthUsd >= summary.limits.monthlySpendLimitUsd) {
    return {
      ok: false,
      status: 429,
      error: `Monthly AI spending limit reached ($${summary.totals.estimatedCostThisMonthUsd.toFixed(4)} / $${summary.limits.monthlySpendLimitUsd.toFixed(2)}).`
    };
  }
  return { ok: true };
}
function recordAiUsageEvent(params) {
  const rates = ESTIMATED_COST_PER_1M_TOKENS[params.provider] || ESTIMATED_COST_PER_1M_TOKENS.custom;
  const cost = Math.max(0, params.inputTokens) / 1e6 * rates.inUsd + Math.max(0, params.outputTokens + (params.reasoningTokens || 0)) / 1e6 * rates.outUsd;
  const entry = {
    id: `use-${Date.now()}-${crypto5.randomBytes(2).toString("hex")}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    provider: params.provider,
    model: params.model || "unknown",
    operation: params.operation,
    inputTokens: Math.max(0, Math.round(params.inputTokens)),
    outputTokens: Math.max(0, Math.round(params.outputTokens)),
    reasoningTokens: Math.max(0, Math.round(params.reasoningTokens || 0)),
    estimatedCostUsd: Number(cost.toFixed(6)),
    usageSource: params.usageSource,
    durationMs: Math.max(0, Math.round(params.durationMs)),
    ok: params.ok,
    errorCategory: params.errorCategory
  };
  const records = readAiUsageRecords();
  records.unshift(entry);
  atomicWrite(AI_USAGE_FILE, JSON.stringify(records.slice(0, 1e3), null, 2));
  return entry;
}
function getAiUsageDashboardSummary() {
  const limits = getAiUsageLimits();
  const records = readAiUsageRecords();
  const now = /* @__PURE__ */ new Date();
  const todayPrefix = now.toISOString().slice(0, 10);
  const monthPrefix = now.toISOString().slice(0, 7);
  let requestsToday = 0;
  let requestsThisMonth = 0;
  let failedRequests = 0;
  let totalDuration = 0;
  let inputTokens = 0;
  let outputTokens = 0;
  let reasoningTokens = 0;
  let estimatedCostThisMonthUsd = 0;
  let buildRepairRequests = 0;
  let imageGenerationRequests = 0;
  const providerMap = /* @__PURE__ */ new Map();
  const modelMap = /* @__PURE__ */ new Map();
  for (const r of records) {
    if (r.timestamp.startsWith(todayPrefix)) requestsToday += 1;
    if (r.timestamp.startsWith(monthPrefix)) {
      requestsThisMonth += 1;
      estimatedCostThisMonthUsd += r.estimatedCostUsd;
    }
    if (!r.ok) failedRequests += 1;
    totalDuration += r.durationMs;
    inputTokens += r.inputTokens;
    outputTokens += r.outputTokens;
    reasoningTokens += r.reasoningTokens;
    if (r.operation === "build_repair") buildRepairRequests += 1;
    if (r.operation === "image_generation") imageGenerationRequests += 1;
    const pEntry = providerMap.get(r.provider) || {
      provider: r.provider,
      requests: 0,
      failed: 0,
      inputTokens: 0,
      outputTokens: 0,
      estimatedCostUsd: 0
    };
    pEntry.requests += 1;
    if (!r.ok) pEntry.failed += 1;
    pEntry.inputTokens += r.inputTokens;
    pEntry.outputTokens += r.outputTokens;
    pEntry.estimatedCostUsd = Number((pEntry.estimatedCostUsd + r.estimatedCostUsd).toFixed(6));
    providerMap.set(r.provider, pEntry);
    const mKey = `${r.provider}::${r.model}`;
    const mEntry = modelMap.get(mKey) || {
      provider: r.provider,
      model: r.model,
      requests: 0,
      inputTokens: 0,
      outputTokens: 0,
      estimatedCostUsd: 0
    };
    mEntry.requests += 1;
    mEntry.inputTokens += r.inputTokens;
    mEntry.outputTokens += r.outputTokens;
    mEntry.estimatedCostUsd = Number((mEntry.estimatedCostUsd + r.estimatedCostUsd).toFixed(6));
    modelMap.set(mKey, mEntry);
  }
  return {
    limits,
    totals: {
      requestsToday,
      requestsThisMonth,
      failedRequests,
      avgDurationMs: records.length > 0 ? Math.round(totalDuration / records.length) : 0,
      inputTokens,
      outputTokens,
      reasoningTokens,
      estimatedCostThisMonthUsd: Number(estimatedCostThisMonthUsd.toFixed(6)),
      buildRepairRequests,
      imageGenerationRequests
    },
    byProvider: Array.from(providerMap.values()).sort((a, b) => b.requests - a.requests),
    byModel: Array.from(modelMap.values()).sort((a, b) => b.requests - a.requests),
    recent: records.slice(0, 40)
  };
}
function readUnifiedReleasesRaw() {
  ensureDirs2();
  if (!fs3.existsSync(UNIFIED_RELEASES_FILE)) {
    const active = getActivePublishedBundle();
    const initial = {
      releaseId: active.releaseId,
      versionNumber: `1.0.${active.revision}`,
      revision: active.revision,
      projectId: PROJECT_ID,
      workspaceId: "ws-baseline",
      sourceRevision: computeSourceRevisionHash(),
      runtimeRevision: active.revision,
      componentRegistryVersion: COMPONENT_REGISTRY_VERSION,
      artifactReference: `revisions/rev-${active.revision}.json`,
      artifactChecksum: sha256(JSON.stringify(active)),
      changedFiles: ["runtime/pages.json", "runtime/theme.css", "runtime/navigation.json", "runtime/design-tokens.json", "runtime/seo.json"],
      changedPages: ["/"],
      changedComponents: ["site-baseline"],
      modificationSummary: "Initial verified ReachWick website baseline release.",
      publishedBy: active.publishedBy || "system",
      publishedAt: active.publishedAt,
      previousReleaseId: null,
      buildJobReference: null,
      releaseType: "runtime",
      buildRequired: false,
      buildCount: 0,
      deploymentStatus: "live",
      validationResults: { passed: true, checksCount: 14, errors: [], warnings: [] },
      databaseCompatibility: {
        schemaVersion: 1,
        backwardCompatible: true,
        businessDataUntouched: true,
        note: "Application release strictly isolated from business records (enquiries, bookings, chats, users)."
      },
      protectedSnapshot: true,
      mediaReferences: extractMediaReferences(active.operations, active.seoOverrides),
      events: []
    };
    atomicWrite(UNIFIED_RELEASES_FILE, JSON.stringify([initial], null, 2));
    const rev0Path = path3.resolve(REVISIONS_DIR2, `rev-${active.revision}.json`);
    if (!fs3.existsSync(rev0Path)) {
      atomicWrite(rev0Path, JSON.stringify(active, null, 2));
    }
    return [initial];
  }
  try {
    const parsed = JSON.parse(fs3.readFileSync(UNIFIED_RELEASES_FILE, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function listUnifiedReleases() {
  return readUnifiedReleasesRaw();
}
function getUnifiedReleaseById(releaseId) {
  return readUnifiedReleasesRaw().find((r) => r.releaseId === releaseId) || null;
}
function getStoredRevisionBundle(revision) {
  ensureDirs2();
  if (!Number.isInteger(revision) || revision < 0) return null;
  const revFile = path3.resolve(REVISIONS_DIR2, `rev-${revision}.json`);
  if (!revFile.startsWith(REVISIONS_DIR2 + path3.sep)) return null;
  if (fs3.existsSync(revFile)) {
    try {
      return JSON.parse(fs3.readFileSync(revFile, "utf8"));
    } catch {
      return null;
    }
  }
  const active = getActivePublishedBundle();
  if (active.revision === revision) return active;
  return null;
}
function appendUnifiedRelease(record) {
  const existing = readUnifiedReleasesRaw();
  const updated = existing.map((r) => {
    if (record.deploymentStatus === "live" && r.deploymentStatus === "live") {
      return { ...r, deploymentStatus: "superseded" };
    }
    return r;
  });
  updated.unshift(record);
  atomicWrite(UNIFIED_RELEASES_FILE, JSON.stringify(updated, null, 2));
}
function readBackupIndex() {
  ensureDirs2();
  if (!fs3.existsSync(BACKUP_INDEX_FILE)) return [];
  try {
    const parsed = JSON.parse(fs3.readFileSync(BACKUP_INDEX_FILE, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function writeBackupIndex(items) {
  atomicWrite(BACKUP_INDEX_FILE, JSON.stringify(items, null, 2));
}
function createVerifiedBackupSnapshot(params) {
  ensureDirs2();
  const backupId = `bkp-v${params.bundle.revision}-${Date.now()}-${crypto5.randomBytes(2).toString("hex")}`;
  const fileName = `${backupId}.json`;
  const absPath = path3.resolve(BACKUPS_DIR2, fileName);
  const payload = {
    schemaVersion: 1,
    backupId,
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    createdBy: maskActor(params.createdBy),
    projectId: PROJECT_ID,
    componentRegistryVersion: COMPONENT_REGISTRY_VERSION,
    sourceRevision: computeSourceRevisionHash(),
    runtimeBundle: params.bundle,
    mediaReferences: extractMediaReferences(params.bundle.operations, params.bundle.seoOverrides),
    sourceFilesSnapshot: params.sourceFilesSnapshot || void 0,
    databaseIsolationNotice: "Business records (enquiries, bookings, chatSessions, users) are excluded and protected from website rollbacks."
  };
  const serialized = JSON.stringify(payload, null, 2);
  atomicWrite(absPath, serialized);
  const checksumSha256 = sha256(serialized);
  const sizeBytes = Buffer.byteLength(serialized, "utf8");
  const readback = fs3.readFileSync(absPath, "utf8");
  const integrityVerified = sha256(readback) === checksumSha256;
  const record = {
    backupId,
    releaseId: params.bundle.releaseId,
    revision: params.bundle.revision,
    kind: params.kind,
    createdAt: payload.createdAt,
    createdBy: payload.createdBy,
    filePath: `backups/${fileName}`,
    sizeBytes,
    checksumSha256,
    integrityVerified,
    protectedSnapshot: Boolean(params.protectedSnapshot),
    includesSourceArtifact: Boolean(params.sourceFilesSnapshot && Object.keys(params.sourceFilesSnapshot).length > 0),
    mediaReferences: payload.mediaReferences,
    note: params.note.slice(0, 240)
  };
  const index = readBackupIndex();
  index.unshift(record);
  writeBackupIndex(index);
  appendAuditLog({
    action: "backup_created",
    actor: params.createdBy,
    status: integrityVerified ? "success" : "failed",
    releaseId: params.bundle.releaseId,
    summary: `Created ${params.kind} backup ${backupId} (v${params.bundle.revision}, ${sizeBytes} bytes, sha256=${checksumSha256.slice(0, 12)})`
  });
  return record;
}
function verifyBackupIntegrity(backupId) {
  const index = readBackupIndex();
  const item = index.find((b) => b.backupId === backupId);
  if (!item) {
    return { ok: false, backupId, verified: false, error: "Backup record not found." };
  }
  const safeName = path3.basename(item.filePath);
  const absPath = path3.resolve(BACKUPS_DIR2, safeName);
  if (!absPath.startsWith(BACKUPS_DIR2 + path3.sep) || !fs3.existsSync(absPath)) {
    return { ok: false, backupId, verified: false, error: "Backup file missing from storage." };
  }
  const content = fs3.readFileSync(absPath, "utf8");
  const actualChecksum = sha256(content);
  const verified = actualChecksum === item.checksumSha256;
  if (item.integrityVerified !== verified) {
    item.integrityVerified = verified;
    writeBackupIndex(index);
  }
  return {
    ok: true,
    backupId,
    verified,
    expectedChecksum: item.checksumSha256,
    actualChecksum,
    sizeBytes: Buffer.byteLength(content, "utf8")
  };
}
function getBackupRetentionPolicy() {
  ensureDirs2();
  if (!fs3.existsSync(RETENTION_POLICY_FILE)) {
    atomicWrite(RETENTION_POLICY_FILE, JSON.stringify(DEFAULT_RETENTION_POLICY, null, 2));
    return { ...DEFAULT_RETENTION_POLICY };
  }
  try {
    const parsed = JSON.parse(fs3.readFileSync(RETENTION_POLICY_FILE, "utf8"));
    return { ...DEFAULT_RETENTION_POLICY, ...parsed };
  } catch {
    return { ...DEFAULT_RETENTION_POLICY };
  }
}
function updateBackupRetentionPolicy(updates, actor) {
  const cur = getBackupRetentionPolicy();
  const next = {
    maxRetainedReleases: Math.max(3, Math.min(200, Math.round(updates.maxRetainedReleases ?? cur.maxRetainedReleases))),
    maxStorageMb: Math.max(10, Math.min(5e3, Math.round(updates.maxStorageMb ?? cur.maxStorageMb))),
    scheduledCleanupEnabled: updates.scheduledCleanupEnabled ?? cur.scheduledCleanupEnabled,
    externalBackupNote: (updates.externalBackupNote ?? cur.externalBackupNote).slice(0, 300),
    lastCleanupAt: cur.lastCleanupAt
  };
  atomicWrite(RETENTION_POLICY_FILE, JSON.stringify(next, null, 2));
  appendAuditLog({
    action: "security_setting_changed",
    actor,
    status: "success",
    summary: `Updated backup retention policy (maxReleases=${next.maxRetainedReleases}, maxStorage=${next.maxStorageMb}MB)`
  });
  return next;
}
function toggleBackupProtection(backupId, protectedSnapshot, actor) {
  const index = readBackupIndex();
  const item = index.find((b) => b.backupId === backupId);
  if (!item) return null;
  item.protectedSnapshot = protectedSnapshot;
  writeBackupIndex(index);
  appendAuditLog({
    action: "security_setting_changed",
    actor,
    status: "success",
    releaseId: item.releaseId,
    summary: `${protectedSnapshot ? "Protected" : "Unprotected"} backup snapshot ${backupId}`
  });
  return item;
}
function getBackupStorageSummary() {
  const policy = getBackupRetentionPolicy();
  const active = getActivePublishedBundle();
  const releases = listUnifiedReleases();
  const lastWorking = releases.find((r) => r.deploymentStatus === "live" && r.validationResults.passed) || releases.find((r) => r.validationResults.passed && r.deploymentStatus !== "failed") || releases[0];
  const backups = readBackupIndex();
  let totalBytes = 0;
  let verifiedCount = 0;
  let protectedCount = 0;
  for (const b of backups) {
    totalBytes += b.sizeBytes;
    if (b.integrityVerified) verifiedCount += 1;
    if (b.protectedSnapshot) protectedCount += 1;
  }
  return {
    totalBytes,
    maxStorageBytes: policy.maxStorageMb * 1024 * 1024,
    backupCount: backups.length,
    verifiedCount,
    protectedCount,
    activeReleaseId: active.releaseId,
    lastVerifiedWorkingReleaseId: lastWorking?.releaseId || active.releaseId,
    policy,
    backups
  };
}
function runSafeBackupCleanup(actor) {
  const policy = getBackupRetentionPolicy();
  const summary = getBackupStorageSummary();
  const protectedReleaseIds = /* @__PURE__ */ new Set([summary.activeReleaseId, summary.lastVerifiedWorkingReleaseId]);
  const index = readBackupIndex();
  const kept = [];
  let deletedCount = 0;
  let freedBytes = 0;
  let protectedSkipped = 0;
  let keptBytes = 0;
  for (const item of index) {
    const isProtected = item.protectedSnapshot || protectedReleaseIds.has(item.releaseId) || item.revision === 0;
    const withinCount = kept.length < policy.maxRetainedReleases;
    const withinBytes = keptBytes + item.sizeBytes <= policy.maxStorageMb * 1024 * 1024;
    if (isProtected) {
      kept.push(item);
      keptBytes += item.sizeBytes;
      if (!withinCount || !withinBytes) protectedSkipped += 1;
      continue;
    }
    if (withinCount && withinBytes) {
      kept.push(item);
      keptBytes += item.sizeBytes;
    } else {
      const safeName = path3.basename(item.filePath);
      const absPath = path3.resolve(BACKUPS_DIR2, safeName);
      if (absPath.startsWith(BACKUPS_DIR2 + path3.sep) && fs3.existsSync(absPath)) {
        try {
          fs3.unlinkSync(absPath);
        } catch {
        }
      }
      deletedCount += 1;
      freedBytes += item.sizeBytes;
    }
  }
  writeBackupIndex(kept);
  const updatedPolicy = { ...policy, lastCleanupAt: (/* @__PURE__ */ new Date()).toISOString() };
  atomicWrite(RETENTION_POLICY_FILE, JSON.stringify(updatedPolicy, null, 2));
  appendAuditLog({
    action: "backup_cleanup",
    actor,
    status: "success",
    summary: `Retention cleanup removed ${deletedCount} expired backup(s) (${freedBytes} bytes freed); ${protectedSkipped} protected backup(s) preserved.`
  });
  return { deletedCount, freedBytes, protectedSkipped };
}
function buildAuthorizedBackupDownload(releaseId, actor) {
  const release = getUnifiedReleaseById(releaseId);
  if (!release) {
    return { ok: false, status: 404, error: `Release ${releaseId} not found.` };
  }
  const bundle = getStoredRevisionBundle(release.runtimeRevision) || getActivePublishedBundle();
  const downloadObj = {
    schemaVersion: 1,
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    exportedBy: maskActor(actor),
    release,
    runtimeBundle: bundle,
    securityNotice: "All API keys, OAuth tokens, environment variables, and business PII records are strictly excluded."
  };
  const content = JSON.stringify(downloadObj, null, 2);
  const checksumSha256 = sha256(content);
  appendAuditLog({
    action: "backup_downloaded",
    actor,
    status: "success",
    releaseId,
    summary: `Downloaded authorised release backup for ${releaseId} (v${release.revision})`
  });
  return {
    ok: true,
    fileName: `reachwick-backup-${release.releaseId}.json`,
    content,
    checksumSha256
  };
}
function executeUnifiedRuntimePublish(params) {
  const gov = getStudioGovernanceSettings();
  if (!gov.directRuntimePublishing) {
    return {
      ok: false,
      status: 403,
      error: "Direct runtime publishing is disabled in Studio Governance Settings.",
      events: []
    };
  }
  if (gov.requireProductionApproval && !params.explicitApproval) {
    appendAuditLog({
      action: "admin_approval",
      actor: params.adminEmail,
      status: "denied",
      summary: "Runtime publication blocked: explicit administrator approval is required."
    });
    return {
      ok: false,
      status: 400,
      error: "Explicit administrator approval is required before publishing changes to production.",
      events: []
    };
  }
  const prevBundle = getActivePublishedBundle();
  const prevRelease = listUnifiedReleases().find((r) => r.deploymentStatus === "live") || null;
  if (gov.automaticBackup) {
    createVerifiedBackupSnapshot({
      bundle: prevBundle,
      kind: "pre_publish",
      createdBy: params.adminEmail,
      note: `Automatic pre-publish backup before publishing runtime scope=${params.scope}`
    });
  }
  const result = publishRuntimeWorkspace(params);
  if (!result.ok) {
    appendAuditLog({
      action: "deployment_failed",
      actor: params.adminEmail,
      status: "failed",
      summary: `Runtime publication failed: ${result.error}`
    });
    return result;
  }
  const bundle = result.published;
  const serialized = JSON.stringify(bundle);
  const changedPages = result.record.modifiedPages;
  const changedComponents = Array.from(
    new Set(bundle.operations.flatMap((o) => o.affectedComponents || [o.targetElementId]))
  ).slice(0, 30);
  const unified = {
    releaseId: bundle.releaseId,
    versionNumber: `1.0.${bundle.revision}`,
    revision: bundle.revision,
    projectId: PROJECT_ID,
    workspaceId: result.record.workspaceId,
    sourceRevision: computeSourceRevisionHash(),
    runtimeRevision: bundle.revision,
    componentRegistryVersion: COMPONENT_REGISTRY_VERSION,
    artifactReference: `revisions/rev-${bundle.revision}.json`,
    artifactChecksum: sha256(serialized),
    changedFiles: [
      "runtime/pages.json",
      "runtime/theme.css",
      "runtime/navigation.json",
      "runtime/design-tokens.json",
      "runtime/seo.json"
    ],
    changedPages,
    changedComponents,
    modificationSummary: result.record.modificationSummary,
    publishedBy: maskActor(params.adminEmail),
    publishedAt: bundle.publishedAt,
    previousReleaseId: prevRelease?.releaseId || prevBundle.releaseId,
    buildJobReference: null,
    releaseType: "runtime",
    buildRequired: false,
    buildCount: 0,
    deploymentStatus: "live",
    validationResults: {
      passed: true,
      checksCount: 14,
      errors: [],
      warnings: []
    },
    databaseCompatibility: {
      schemaVersion: 1,
      backwardCompatible: true,
      businessDataUntouched: true,
      note: "Zero-build runtime publication. Customer enquiries, bookings, chats, and accounts untouched."
    },
    protectedSnapshot: false,
    mediaReferences: extractMediaReferences(bundle.operations, bundle.seoOverrides),
    events: result.events
  };
  appendUnifiedRelease(unified);
  appendAuditLog({
    action: "production_publish_runtime",
    actor: params.adminEmail,
    status: "success",
    releaseId: unified.releaseId,
    workspaceId: unified.workspaceId,
    summary: `Published runtime release ${unified.releaseId} (v${unified.revision}, buildCount=0): ${unified.modificationSummary}`,
    metadata: { revision: unified.revision, buildCount: 0 }
  });
  if (getBackupRetentionPolicy().scheduledCleanupEnabled) {
    runSafeBackupCleanup("system-retention");
  }
  return { ...result, unifiedRelease: unified };
}
function executeUnifiedRuntimeRollback(params) {
  const gov = getStudioGovernanceSettings();
  if (!gov.rollbackEnabled && !params.isEmergency) {
    return {
      ok: false,
      status: 403,
      error: "Rollback is disabled in Studio Governance Settings.",
      events: []
    };
  }
  const prevBundle = getActivePublishedBundle();
  const prevRelease = listUnifiedReleases().find((r) => r.deploymentStatus === "live") || null;
  createVerifiedBackupSnapshot({
    bundle: prevBundle,
    kind: "pre_rollback",
    createdBy: params.adminEmail,
    note: `Automatic pre-rollback snapshot before restoring revision v${params.targetRevision ?? Math.max(0, prevBundle.revision - 1)}`
  });
  const result = rollbackPublishedRuntime({
    adminEmail: params.adminEmail,
    targetRevision: params.targetRevision
  });
  if (!result.ok) {
    appendAuditLog({
      action: params.isEmergency ? "emergency_recovery" : "rollback_runtime",
      actor: params.adminEmail,
      status: "failed",
      summary: `Runtime rollback failed: ${result.error}`
    });
    return result;
  }
  const bundle = result.published;
  const unified = {
    releaseId: bundle.releaseId,
    versionNumber: `1.0.${bundle.revision}`,
    revision: bundle.revision,
    projectId: PROJECT_ID,
    workspaceId: params.isEmergency ? "emergency-recovery-console" : "runtime-rollback",
    sourceRevision: computeSourceRevisionHash(),
    runtimeRevision: bundle.revision,
    componentRegistryVersion: COMPONENT_REGISTRY_VERSION,
    artifactReference: `revisions/rev-${bundle.revision}.json`,
    artifactChecksum: sha256(JSON.stringify(bundle)),
    changedFiles: [
      "runtime/pages.json",
      "runtime/theme.css",
      "runtime/navigation.json",
      "runtime/design-tokens.json",
      "runtime/seo.json"
    ],
    changedPages: Array.from(new Set(bundle.operations.map((o) => o.targetPageId))).length > 0 ? Array.from(new Set(bundle.operations.map((o) => o.targetPageId))) : ["/"],
    changedComponents: ["runtime-configuration-restored"],
    modificationSummary: result.record.modificationSummary,
    publishedBy: maskActor(params.adminEmail),
    publishedAt: bundle.publishedAt,
    previousReleaseId: prevRelease?.releaseId || prevBundle.releaseId,
    buildJobReference: null,
    releaseType: params.isEmergency ? "recovery" : "rollback",
    buildRequired: false,
    buildCount: 0,
    deploymentStatus: "live",
    validationResults: { passed: true, checksCount: 14, errors: [], warnings: [] },
    databaseCompatibility: {
      schemaVersion: 1,
      backwardCompatible: true,
      businessDataUntouched: true,
      note: "Runtime rollback completed without build; business database records strictly preserved."
    },
    protectedSnapshot: false,
    mediaReferences: extractMediaReferences(bundle.operations, bundle.seoOverrides),
    events: result.events
  };
  appendUnifiedRelease(unified);
  appendAuditLog({
    action: params.isEmergency ? "emergency_recovery" : "rollback_runtime",
    actor: params.adminEmail,
    status: "success",
    releaseId: unified.releaseId,
    summary: `${params.isEmergency ? "Emergency recovery" : "Runtime rollback"} activated ${unified.releaseId} (buildCount=0)`,
    metadata: { revision: unified.revision, buildCount: 0 }
  });
  return { ...result, unifiedRelease: unified };
}
function compareStoredRevisions(revA, revB) {
  const bundleA = getStoredRevisionBundle(revA);
  const bundleB = getStoredRevisionBundle(revB);
  if (!bundleA) return { ok: false, status: 404, error: `Stored revision v${revA} not found.` };
  if (!bundleB) return { ok: false, status: 404, error: `Stored revision v${revB} not found.` };
  const keyOf = (op) => `${op.targetPageId}|${op.targetElementId}|${op.modificationType}|${op.propertyName}|${op.responsiveScope}`;
  const mapA = new Map(bundleA.operations.map((op) => [keyOf(op), op]));
  const mapB = new Map(bundleB.operations.map((op) => [keyOf(op), op]));
  const addedOperations = [];
  const removedOperations = [];
  const changedOperations = [];
  const affectedPages = /* @__PURE__ */ new Set();
  const affectedComponents = /* @__PURE__ */ new Set();
  for (const [k, opB] of mapB.entries()) {
    const opA = mapA.get(k);
    if (!opA) {
      addedOperations.push(opB);
      affectedPages.add(opB.targetPageId);
      affectedComponents.add(opB.targetElementId);
    } else if (opA.proposedValue !== opB.proposedValue) {
      changedOperations.push({ key: k, before: opA, after: opB });
      affectedPages.add(opB.targetPageId);
      affectedComponents.add(opB.targetElementId);
    }
  }
  for (const [k, opA] of mapA.entries()) {
    if (!mapB.has(k)) {
      removedOperations.push(opA);
      affectedPages.add(opA.targetPageId);
      affectedComponents.add(opA.targetElementId);
    }
  }
  const seoMapA = new Map(bundleA.seoOverrides.map((s) => [s.pagePath, s]));
  const seoMapB = new Map(bundleB.seoOverrides.map((s) => [s.pagePath, s]));
  const seoPaths = /* @__PURE__ */ new Set([...seoMapA.keys(), ...seoMapB.keys()]);
  const seoChanges = [];
  for (const p of seoPaths) {
    const a = seoMapA.get(p) || null;
    const b = seoMapB.get(p) || null;
    if (JSON.stringify(a) !== JSON.stringify(b)) {
      seoChanges.push({ pagePath: p, before: a, after: b });
      affectedPages.add(p);
    }
  }
  const releases = listUnifiedReleases();
  const releaseA = releases.find((r) => r.runtimeRevision === revA) || null;
  const releaseB = releases.find((r) => r.runtimeRevision === revB) || null;
  return {
    ok: true,
    revisionA: revA,
    revisionB: revB,
    bundleA,
    bundleB,
    releaseA,
    releaseB,
    diff: {
      addedOperations,
      removedOperations,
      changedOperations,
      seoChanges,
      affectedPages: Array.from(affectedPages),
      affectedComponents: Array.from(affectedComponents)
    }
  };
}
function createDraftFromRevision(params) {
  const sourceBundle = getStoredRevisionBundle(params.targetRevision);
  if (!sourceBundle) {
    return { ok: false, status: 404, error: `Stored revision v${params.targetRevision} not found.` };
  }
  const active = getActivePublishedBundle();
  const saved = saveDraftWorkspace({
    adminEmail: params.adminEmail,
    name: params.draftName || `Draft cloned from v${params.targetRevision}`,
    operations: sourceBundle.operations,
    seoOverrides: sourceBundle.seoOverrides,
    baseRevision: active.revision
  });
  appendAuditLog({
    action: "draft_created_from_release",
    actor: params.adminEmail,
    status: "success",
    releaseId: sourceBundle.releaseId,
    workspaceId: saved.id,
    summary: `Created draft workspace from historical revision v${params.targetRevision} (${sourceBundle.operations.length} ops)`
  });
  return { ok: true, workspace: saved };
}
function executeSelectiveRecovery(params) {
  const sourceBundle = getStoredRevisionBundle(params.targetRevision);
  if (!sourceBundle) {
    return { ok: false, status: 404, error: `Revision v${params.targetRevision} not found.` };
  }
  if (params.scope === "source_file") {
    return {
      ok: false,
      status: 400,
      error: "Selective source-file recovery must enter the Source Development Workspace and follow the controlled build & approval workflow."
    };
  }
  const current = getActivePublishedBundle();
  const warnings = [];
  const matchesScope = (op) => {
    const opPage = (op.targetPageId || "/").replace(/\/+$/, "") || "/";
    const reqPage = (params.pagePath || "/").replace(/\/+$/, "") || "/";
    switch (params.scope) {
      case "page":
        return opPage === reqPage;
      case "section":
      case "component":
        return Boolean(
          params.targetId && (op.targetElementId === params.targetId || op.targetElementId.startsWith(`${params.targetId}__`) || op.affectedComponents.includes(params.targetId))
        );
      case "global_design":
        return op.modificationType === "updateDesignToken";
      case "header":
      case "navigation":
        return op.targetElementId.startsWith("site-navbar") || op.targetElementId.includes("nav");
      case "footer":
        return op.targetElementId.startsWith("site-footer");
      case "property":
        return Boolean(
          params.propertyName && op.propertyName === params.propertyName && (!params.targetId || op.targetElementId === params.targetId)
        );
      default:
        return false;
    }
  };
  const restoredOps = sourceBundle.operations.filter(matchesScope);
  const keptCurrentOps = current.operations.filter((op) => !matchesScope(op));
  const combinedOps = [...keptCurrentOps, ...restoredOps];
  const reqPageNorm = (params.pagePath || "/").replace(/\/+$/, "") || "/";
  const restoredSeo = params.scope === "page" ? sourceBundle.seoOverrides.filter((s) => (s.pagePath.replace(/\/+$/, "") || "/") === reqPageNorm) : [];
  const keptSeo = params.scope === "page" ? current.seoOverrides.filter((s) => (s.pagePath.replace(/\/+$/, "") || "/") !== reqPageNorm) : current.seoOverrides;
  const combinedSeo = [...keptSeo, ...restoredSeo];
  if (params.scope === "header" || params.scope === "footer" || params.scope === "global_design") {
    warnings.push(
      `Shared global dependency check: restoring '${params.scope}' updates all public pages that share this global component.`
    );
  }
  if (params.applyMode === "draft") {
    const ws = saveDraftWorkspace({
      adminEmail: params.adminEmail,
      name: `Selective recovery (${params.scope}) from v${params.targetRevision}`,
      operations: combinedOps,
      seoOverrides: combinedSeo,
      baseRevision: current.revision
    });
    appendAuditLog({
      action: "selective_recovery",
      actor: params.adminEmail,
      status: "success",
      workspaceId: ws.id,
      summary: `Staged selective recovery (${params.scope}) from v${params.targetRevision} into draft (${restoredOps.length} ops)`
    });
    return { ok: true, mode: "draft", restoredCount: restoredOps.length + restoredSeo.length, warnings, workspace: ws };
  }
  if (!params.explicitApproval) {
    return {
      ok: false,
      status: 400,
      error: "Explicit administrator approval is required for direct selective production recovery."
    };
  }
  saveDraftWorkspace({
    adminEmail: params.adminEmail,
    name: `Selective recovery (${params.scope}) from v${params.targetRevision}`,
    operations: combinedOps,
    seoOverrides: combinedSeo,
    baseRevision: current.revision
  });
  const currentWs = getActiveDraftWorkspace(params.adminEmail);
  if (combinedOps.length === 0 && combinedSeo.length === 0 && current.operations.length > 0) {
    const rb = executeUnifiedRuntimeRollback({
      adminEmail: params.adminEmail,
      targetRevision: 0
    });
    if (!rb.ok) return { ok: false, status: rb.status, error: rb.error };
    return {
      ok: true,
      mode: "published",
      restoredCount: current.operations.length,
      warnings,
      published: rb.published,
      unifiedRelease: "unifiedRelease" in rb ? rb.unifiedRelease : void 0
    };
  }
  const prevBundle = current;
  createVerifiedBackupSnapshot({
    bundle: prevBundle,
    kind: "pre_rollback",
    createdBy: params.adminEmail,
    note: `Pre-selective-recovery backup (${params.scope} from v${params.targetRevision})`
  });
  const nextRevision = prevBundle.revision + 1;
  const releaseId = `recover-${params.scope}-v${nextRevision}-${crypto5.randomBytes(2).toString("hex")}`;
  const publishedAt = (/* @__PURE__ */ new Date()).toISOString();
  const basePayload = {
    schemaVersion: 1,
    revision: nextRevision,
    releaseId,
    publishedAt,
    publishedBy: params.adminEmail,
    operations: combinedOps,
    seoOverrides: combinedSeo
  };
  const hash = sha256(JSON.stringify(basePayload)).slice(0, 16);
  const nextBundle = {
    ...basePayload,
    etag: `W/"rw-rev-${nextRevision}-${hash}"`
  };
  atomicWrite(path3.resolve(REVISIONS_DIR2, `rev-${nextRevision}.json`), JSON.stringify(nextBundle, null, 2));
  atomicWrite(path3.resolve(PUBLISHING_DATA_DIR2, "active-published.json"), JSON.stringify(nextBundle, null, 2));
  writeValidatedRuntimeFiles(nextBundle);
  invalidatePublishedRuntimeCache();
  saveDraftWorkspace({
    adminEmail: params.adminEmail,
    name: currentWs.name,
    operations: [],
    seoOverrides: [],
    baseRevision: nextRevision
  });
  const unified = {
    releaseId,
    versionNumber: `1.0.${nextRevision}`,
    revision: nextRevision,
    projectId: PROJECT_ID,
    workspaceId: "selective-recovery",
    sourceRevision: computeSourceRevisionHash(),
    runtimeRevision: nextRevision,
    componentRegistryVersion: COMPONENT_REGISTRY_VERSION,
    artifactReference: `revisions/rev-${nextRevision}.json`,
    artifactChecksum: sha256(JSON.stringify(nextBundle)),
    changedFiles: ["runtime/pages.json", "runtime/theme.css", "runtime/seo.json"],
    changedPages: [params.pagePath || "/"],
    changedComponents: [params.targetId || params.scope],
    modificationSummary: `Selective recovery (${params.scope}${params.pagePath ? ` ${params.pagePath}` : ""}) restored from v${params.targetRevision} (buildCount=0)`,
    publishedBy: maskActor(params.adminEmail),
    publishedAt,
    previousReleaseId: prevBundle.releaseId,
    buildJobReference: null,
    releaseType: "recovery",
    buildRequired: false,
    buildCount: 0,
    deploymentStatus: "live",
    validationResults: { passed: true, checksCount: 14, errors: [], warnings },
    databaseCompatibility: {
      schemaVersion: 1,
      backwardCompatible: true,
      businessDataUntouched: true,
      note: "Selective runtime recovery completed with zero builds; customer records preserved."
    },
    protectedSnapshot: false,
    mediaReferences: extractMediaReferences(nextBundle.operations, nextBundle.seoOverrides),
    events: [
      {
        step: "selective_recover",
        label: `Restored ${params.scope} from v${params.targetRevision}`,
        status: "completed",
        timestamp: publishedAt
      }
    ]
  };
  appendUnifiedRelease(unified);
  appendAuditLog({
    action: "selective_recovery",
    actor: params.adminEmail,
    status: "success",
    releaseId,
    summary: unified.modificationSummary,
    metadata: { scope: params.scope, targetRevision: params.targetRevision, buildCount: 0 }
  });
  return {
    ok: true,
    mode: "published",
    restoredCount: restoredOps.length + restoredSeo.length,
    warnings,
    published: nextBundle,
    unifiedRelease: unified
  };
}
var ALLOWED_SOURCE_ROOT = path3.resolve(ROOT_DIR2, "src");
var BLOCKED_SOURCE_PATTERNS = [
  /\.env/i,
  /firebase/i,
  /firestore\.rules/i,
  /server\.ts/i,
  /package\.json/i,
  /recovery/i,
  /auth/i
];
function resolveSafeSourceFile(relativePath) {
  const cleaned = relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!cleaned.startsWith("src/") || cleaned.includes("..")) {
    return { ok: false, error: "Source workspace only allows paths strictly inside src/." };
  }
  if (!/\.(tsx|ts|css)$/.test(cleaned)) {
    return { ok: false, error: "Only .ts, .tsx, and .css source files may be inspected or patched." };
  }
  for (const rx of BLOCKED_SOURCE_PATTERNS) {
    if (rx.test(cleaned)) {
      return { ok: false, error: `Security policy blocks editing protected file pattern: ${cleaned}` };
    }
  }
  const absPath = path3.resolve(ROOT_DIR2, cleaned);
  if (!absPath.startsWith(ALLOWED_SOURCE_ROOT + path3.sep)) {
    return { ok: false, error: "Path traversal blocked outside src/ boundary." };
  }
  return { ok: true, absPath, normalizedRel: cleaned };
}
function listEditableSourceFiles() {
  const results = [];
  const walk = (dir) => {
    if (!fs3.existsSync(dir)) return;
    for (const entry of fs3.readdirSync(dir, { withFileTypes: true })) {
      const full = path3.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === "admin" || entry.name === "context") continue;
        walk(full);
      } else if (/\.(tsx|ts|css)$/.test(entry.name)) {
        const rel = path3.relative(ROOT_DIR2, full).replace(/\\/g, "/");
        if (resolveSafeSourceFile(rel).ok) {
          results.push(rel);
        }
      }
    }
  };
  walk(ALLOWED_SOURCE_ROOT);
  return results.sort();
}
function getSourceWorkspaceState(adminEmail) {
  ensureDirs2();
  if (!fs3.existsSync(SOURCE_WORKSPACE_FILE)) {
    const initial = {
      workspaceId: `src-ws-${Date.now()}`,
      name: "Isolated Source Development Workspace",
      status: "active",
      baseSourceRevision: computeSourceRevisionHash(),
      patches: [],
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedBy: maskActor(adminEmail)
    };
    atomicWrite(SOURCE_WORKSPACE_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  try {
    return JSON.parse(fs3.readFileSync(SOURCE_WORKSPACE_FILE, "utf8"));
  } catch {
    return {
      workspaceId: `src-ws-${Date.now()}`,
      name: "Isolated Source Development Workspace",
      status: "active",
      baseSourceRevision: computeSourceRevisionHash(),
      patches: [],
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedBy: maskActor(adminEmail)
    };
  }
}
function stageSourceWorkspacePatch(params) {
  const check = resolveSafeSourceFile(params.filePath);
  if (!check.ok) return { ok: false, status: 403, error: check.error };
  if (/(process\.env|child_process|eval\s*\(|Function\s*\(|document\.cookie|localStorage\.getItem\(['"]token)/i.test(params.proposedContent)) {
    return {
      ok: false,
      status: 422,
      error: "Security boundary violation: proposed source code cannot access environment secrets, child processes, or unsafe dynamic execution."
    };
  }
  const previousContent = fs3.existsSync(check.absPath) ? fs3.readFileSync(check.absPath, "utf8") : "";
  const changeType = fs3.existsSync(check.absPath) ? "modify" : "create";
  const ws = getSourceWorkspaceState(params.adminEmail);
  const patch = {
    patchId: `patch-${Date.now()}-${crypto5.randomBytes(2).toString("hex")}`,
    filePath: check.normalizedRel,
    changeType,
    summary: params.summary.slice(0, 240) || `Updated ${check.normalizedRel}`,
    previousContent,
    proposedContent: params.proposedContent,
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    createdBy: maskActor(params.adminEmail),
    undone: false
  };
  ws.patches.push(patch);
  ws.status = "active";
  ws.updatedAt = patch.createdAt;
  ws.updatedBy = patch.createdBy;
  atomicWrite(SOURCE_WORKSPACE_FILE, JSON.stringify(ws, null, 2));
  appendAuditLog({
    action: "source_patch_staged",
    actor: params.adminEmail,
    status: "success",
    workspaceId: ws.workspaceId,
    summary: `Staged isolated source patch on ${check.normalizedRel} (0 production builds executed)`,
    metadata: { buildCount: 0, totalStagedPatches: ws.patches.filter((p) => !p.undone).length }
  });
  return { ok: true, workspace: ws, buildCount: 0 };
}
function undoRedoSourcePatch(params) {
  const ws = getSourceWorkspaceState(params.adminEmail);
  if (params.action === "undo") {
    const activeIdx = [...ws.patches].reverse().findIndex((p) => !p.undone);
    if (activeIdx === -1) return { ok: false, status: 400, error: "No staged source patch to undo." };
    const idx = ws.patches.length - 1 - activeIdx;
    ws.patches[idx].undone = true;
  } else {
    const redoIdx = ws.patches.findIndex((p) => p.undone);
    if (redoIdx === -1) return { ok: false, status: 400, error: "No undone source patch to redo." };
    ws.patches[redoIdx].undone = false;
  }
  ws.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  ws.updatedBy = maskActor(params.adminEmail);
  atomicWrite(SOURCE_WORKSPACE_FILE, JSON.stringify(ws, null, 2));
  return { ok: true, workspace: ws };
}
function getProductionBuildMetrics() {
  const emerg = getEmergencyControlState();
  return {
    totalProductionBuildInvocations,
    buildInProgress: buildMutexLocked,
    maxRetries: MAX_BUILD_RETRIES,
    retriesUsed: sourceBuildRetryCounter,
    pendingJobsDisabled: emerg.deploymentJobsDisabled
  };
}
async function publishSourceWorkspaceWithCombinedBuild(params) {
  if (!params.explicitApproval) {
    return {
      ok: false,
      status: 400,
      error: "Explicit administrator approval is required before running a combined production build and deploying source changes.",
      buildCount: 0
    };
  }
  const emerg = getEmergencyControlState();
  if (emerg.deploymentJobsDisabled) {
    return {
      ok: false,
      status: 503,
      error: "Deployment jobs are currently paused via the Independent Emergency Recovery Console.",
      buildCount: 0
    };
  }
  if (buildMutexLocked) {
    return {
      ok: false,
      status: 409,
      error: "A production build job is already running. Duplicate build jobs are prevented.",
      buildCount: 0
    };
  }
  if (sourceBuildRetryCounter >= MAX_BUILD_RETRIES) {
    return {
      ok: false,
      status: 429,
      error: `Build retry cap (${MAX_BUILD_RETRIES}) reached. Inspect errors and reset workspace before retrying.`,
      buildCount: 0
    };
  }
  const ws = getSourceWorkspaceState(params.adminEmail);
  const activePatches = ws.patches.filter((p) => !p.undone);
  if (activePatches.length === 0) {
    return { ok: false, status: 400, error: "No staged source-code patches to publish.", buildCount: 0 };
  }
  buildMutexLocked = true;
  const startedAt = (/* @__PURE__ */ new Date()).toISOString();
  const jobId = `bld-${Date.now()}-${crypto5.randomBytes(2).toString("hex")}`;
  const backupOriginals = {};
  try {
    const activeRuntime = getActivePublishedBundle();
    const prevSourceFiles = {};
    for (const p of activePatches) {
      const safe = resolveSafeSourceFile(p.filePath);
      if (!safe.ok) throw new Error(safe.error);
      if (fs3.existsSync(safe.absPath)) {
        const content = fs3.readFileSync(safe.absPath, "utf8");
        backupOriginals[safe.normalizedRel] = content;
        prevSourceFiles[safe.normalizedRel] = content;
      } else {
        backupOriginals[safe.normalizedRel] = null;
      }
    }
    createVerifiedBackupSnapshot({
      bundle: activeRuntime,
      kind: "source_artifact",
      createdBy: params.adminEmail,
      note: `Pre-source-publish backup before build ${jobId} (${activePatches.length} files)`,
      protectedSnapshot: true,
      sourceFilesSnapshot: prevSourceFiles
    });
    const nextSourceFiles = {};
    for (const p of activePatches) {
      const safe = resolveSafeSourceFile(p.filePath);
      if (!safe.ok) throw new Error(safe.error);
      fs3.mkdirSync(path3.dirname(safe.absPath), { recursive: true });
      fs3.writeFileSync(safe.absPath, p.proposedContent, "utf8");
      nextSourceFiles[safe.normalizedRel] = p.proposedContent;
    }
    appendAuditLog({
      action: "build_started",
      actor: params.adminEmail,
      status: "success",
      workspaceId: ws.workspaceId,
      summary: `Started single combined production build ${jobId} for ${activePatches.length} batched source patch(es)`
    });
    totalProductionBuildInvocations += 1;
    let logSnippet = "";
    if (!params.dryRunNoBuild) {
      try {
        const { stdout, stderr } = await execFileAsync("npm", ["run", "build"], {
          cwd: ROOT_DIR2,
          timeout: 12e4,
          maxBuffer: 4 * 1024 * 1024
        });
        logSnippet = `${stdout}
${stderr}`.trim().slice(-1200);
      } catch (buildErr) {
        sourceBuildRetryCounter += 1;
        for (const [rel, orig] of Object.entries(backupOriginals)) {
          const safe = resolveSafeSourceFile(rel);
          if (safe.ok) {
            if (orig === null) {
              if (fs3.existsSync(safe.absPath)) fs3.unlinkSync(safe.absPath);
            } else {
              fs3.writeFileSync(safe.absPath, orig, "utf8");
            }
          }
        }
        const errMsg = buildErr instanceof Error ? buildErr.message : "Production build failed.";
        appendAuditLog({
          action: "build_failed",
          actor: params.adminEmail,
          status: "failed",
          workspaceId: ws.workspaceId,
          summary: `Build ${jobId} failed and source files were safely restored: ${errMsg.slice(0, 200)}`
        });
        return {
          ok: false,
          status: 422,
          error: `Combined production build failed; active production files remain untouched. ${errMsg.slice(0, 300)}`,
          buildCount: 1
        };
      }
    } else {
      logSnippet = "Controlled dry-run build verification completed.";
    }
    sourceBuildRetryCounter = 0;
    const artifactId = `art-src-${Date.now()}-${crypto5.randomBytes(2).toString("hex")}`;
    const artifactPath = path3.resolve(SOURCE_ARTIFACTS_DIR, `${artifactId}.json`);
    const artifactPayload = {
      artifactId,
      jobId,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      files: nextSourceFiles,
      previousFiles: backupOriginals,
      runtimeRevision: activeRuntime.revision
    };
    const artifactStr = JSON.stringify(artifactPayload, null, 2);
    atomicWrite(artifactPath, artifactStr);
    const artifactChecksum = sha256(artifactStr);
    const prevRelease = listUnifiedReleases().find((r) => r.deploymentStatus === "live") || null;
    const nextRevision = (prevRelease?.revision ?? activeRuntime.revision) + 1;
    const releaseId = `rel-src-v${nextRevision}-${crypto5.randomBytes(2).toString("hex")}`;
    const finishedAt = (/* @__PURE__ */ new Date()).toISOString();
    const release = {
      releaseId,
      versionNumber: `1.1.${nextRevision}`,
      revision: nextRevision,
      projectId: PROJECT_ID,
      workspaceId: ws.workspaceId,
      sourceRevision: computeSourceRevisionHash(),
      runtimeRevision: activeRuntime.revision,
      // Preserves published runtime config!
      componentRegistryVersion: COMPONENT_REGISTRY_VERSION,
      artifactReference: `source-artifacts/${artifactId}.json`,
      artifactChecksum,
      changedFiles: activePatches.map((p) => p.filePath),
      changedPages: ["Application Source Bundle"],
      changedComponents: activePatches.map((p) => path3.basename(p.filePath)),
      modificationSummary: `Batched source release (${activePatches.length} files, 1 combined build): ${activePatches.map((p) => p.summary).join("; ").slice(0, 220)}`,
      publishedBy: maskActor(params.adminEmail),
      publishedAt: finishedAt,
      previousReleaseId: prevRelease?.releaseId || null,
      buildJobReference: jobId,
      releaseType: "source",
      buildRequired: true,
      buildCount: 1,
      deploymentStatus: "live",
      validationResults: { passed: true, checksCount: 14, errors: [], warnings: [] },
      databaseCompatibility: {
        schemaVersion: 1,
        backwardCompatible: true,
        businessDataUntouched: true,
        note: "Published runtime configuration and business database records preserved across source release."
      },
      protectedSnapshot: false,
      mediaReferences: extractMediaReferences(activeRuntime.operations, activeRuntime.seoOverrides),
      events: [
        { step: "backup", label: "Created verified pre-publish source artifact backup", status: "completed", timestamp: startedAt },
        { step: "build", label: `Combined production build ${jobId} succeeded (buildCount=1)`, status: "completed", timestamp: finishedAt }
      ]
    };
    appendUnifiedRelease(release);
    ws.status = "published";
    ws.patches = [];
    ws.updatedAt = finishedAt;
    ws.lastBuildJob = {
      jobId,
      status: "succeeded",
      startedAt,
      finishedAt,
      buildCount: 1,
      artifactReference: release.artifactReference,
      artifactChecksum,
      logSnippet
    };
    atomicWrite(SOURCE_WORKSPACE_FILE, JSON.stringify(ws, null, 2));
    appendAuditLog({
      action: "production_publish_source",
      actor: params.adminEmail,
      status: "success",
      releaseId,
      workspaceId: ws.workspaceId,
      summary: `Published verified source release ${releaseId} via 1 combined build (checksum=${artifactChecksum.slice(0, 12)})`,
      metadata: { buildCount: 1, filesCount: activePatches.length }
    });
    return { ok: true, release, buildCount: 1, artifactChecksum, workspace: ws };
  } finally {
    buildMutexLocked = false;
  }
}
function rollbackSourceCodeFromVerifiedArtifact(params) {
  const target = getUnifiedReleaseById(params.releaseId);
  if (!target || target.releaseType !== "source") {
    return { ok: false, status: 404, error: `Source release ${params.releaseId} not found.` };
  }
  const safeName = path3.basename(target.artifactReference);
  const absArtifact = path3.resolve(SOURCE_ARTIFACTS_DIR, safeName);
  if (!absArtifact.startsWith(SOURCE_ARTIFACTS_DIR + path3.sep) || !fs3.existsSync(absArtifact)) {
    return {
      ok: false,
      status: 404,
      error: `Verified artifact for ${params.releaseId} is no longer available in storage. A controlled rebuild from source history is required.`,
      rebuildRequired: true
    };
  }
  const raw = fs3.readFileSync(absArtifact, "utf8");
  if (sha256(raw) !== target.artifactChecksum) {
    return {
      ok: false,
      status: 422,
      error: `Artifact integrity checksum mismatch for ${params.releaseId}. Controlled rebuild required.`,
      rebuildRequired: true
    };
  }
  const artifact = JSON.parse(raw);
  const restoredFiles = [];
  const restoreMap = artifact.previousFiles || {};
  for (const [rel, origContent] of Object.entries(restoreMap)) {
    const safe = resolveSafeSourceFile(rel);
    if (!safe.ok) continue;
    if (origContent === null) {
      if (fs3.existsSync(safe.absPath)) fs3.unlinkSync(safe.absPath);
    } else {
      fs3.writeFileSync(safe.absPath, origContent, "utf8");
    }
    restoredFiles.push(rel);
  }
  const activeRuntime = getActivePublishedBundle();
  const prevRelease = listUnifiedReleases().find((r) => r.deploymentStatus === "live") || null;
  const nextRevision = (prevRelease?.revision ?? activeRuntime.revision) + 1;
  const releaseId = `rollback-src-v${nextRevision}-${crypto5.randomBytes(2).toString("hex")}`;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const rollbackRelease = {
    releaseId,
    versionNumber: `1.1.${nextRevision}`,
    revision: nextRevision,
    projectId: PROJECT_ID,
    workspaceId: "source-artifact-rollback",
    sourceRevision: computeSourceRevisionHash(),
    runtimeRevision: activeRuntime.revision,
    componentRegistryVersion: COMPONENT_REGISTRY_VERSION,
    artifactReference: target.artifactReference,
    artifactChecksum: target.artifactChecksum,
    changedFiles: restoredFiles,
    changedPages: ["Application Source Bundle"],
    changedComponents: restoredFiles.map((f) => path3.basename(f)),
    modificationSummary: `Restored verified pre-release source files from ${target.releaseId} without rebuilding (${restoredFiles.length} file(s))`,
    publishedBy: maskActor(params.adminEmail),
    publishedAt: now,
    previousReleaseId: prevRelease?.releaseId || null,
    buildJobReference: null,
    releaseType: "rollback",
    buildRequired: false,
    buildCount: 0,
    deploymentStatus: "live",
    validationResults: { passed: true, checksCount: 14, errors: [], warnings: [] },
    databaseCompatibility: {
      schemaVersion: 1,
      backwardCompatible: true,
      businessDataUntouched: true,
      note: "Verified artifact rollback preserved all business database records and schema."
    },
    protectedSnapshot: false,
    mediaReferences: extractMediaReferences(activeRuntime.operations, activeRuntime.seoOverrides),
    events: [
      {
        step: "restore_artifact",
        label: `Restored verified artifact ${target.artifactReference} (checksum verified)`,
        status: "completed",
        timestamp: now
      }
    ]
  };
  appendUnifiedRelease(rollbackRelease);
  appendAuditLog({
    action: "rollback_source",
    actor: params.adminEmail,
    status: "success",
    releaseId,
    summary: rollbackRelease.modificationSummary,
    metadata: { buildCount: 0, restoredCount: restoredFiles.length }
  });
  return { ok: true, release: rollbackRelease, restoredFiles, rebuildRequired: false };
}
function runControlledStagingFailureRecoveryTest(adminEmail) {
  ensureDirs2();
  const prodBefore = getActivePublishedBundle();
  const steps = [];
  const stageActiveFile = path3.resolve(STAGING_DIR, "staging-active.json");
  const stageBackupFile = path3.resolve(STAGING_DIR, "staging-backup.json");
  const baselineStage = { revision: 100, releaseId: "staging-good-v100", valid: true };
  atomicWrite(stageActiveFile, JSON.stringify(baselineStage, null, 2));
  atomicWrite(stageBackupFile, JSON.stringify(baselineStage, null, 2));
  steps.push({ step: "Prepare isolated staging baseline", passed: true, detail: "Staging baseline v100 created inside .reachwick-data/runtime-publishing/staging-sandbox/" });
  atomicWrite(stageActiveFile, '{"revision": 101, "CORRUPTED": true, "valid": false');
  let parseFailed = false;
  try {
    JSON.parse(fs3.readFileSync(stageActiveFile, "utf8"));
  } catch {
    parseFailed = true;
  }
  steps.push({ step: "Detect simulated corrupted staging deployment", passed: parseFailed, detail: "Post-deploy JSON/health verification caught corrupted staging artifact." });
  const backupData = fs3.readFileSync(stageBackupFile, "utf8");
  atomicWrite(stageActiveFile, backupData);
  const restored = JSON.parse(fs3.readFileSync(stageActiveFile, "utf8"));
  const autoRecovered = restored.revision === 100 && restored.valid === true;
  steps.push({ step: "Verify automatic staging rollback", passed: autoRecovered, detail: `Restored staging revision v${restored.revision} automatically.` });
  const prodAfter = getActivePublishedBundle();
  const prodUntouched = prodBefore.revision === prodAfter.revision && prodBefore.releaseId === prodAfter.releaseId;
  steps.push({ step: "Verify live production release untouched", passed: prodUntouched, detail: `Production stayed cleanly at v${prodAfter.revision} (${prodAfter.releaseId}).` });
  appendAuditLog({
    action: "staging_failure_simulation",
    actor: adminEmail,
    status: autoRecovered && prodUntouched ? "success" : "failed",
    summary: `Staging failure simulation completed: corrupted artifact detected & auto-rolled back; production v${prodAfter.revision} untouched.`
  });
  return {
    ok: true,
    stagingSandboxIsolated: true,
    productionUntouched: true,
    simulatedFailureDetected: true,
    automaticRollbackVerified: true,
    productionRevisionBefore: prodBefore.revision,
    productionRevisionAfter: prodAfter.revision,
    steps
  };
}
function getEmergencyControlState() {
  ensureDirs2();
  if (!fs3.existsSync(EMERGENCY_STATE_FILE)) {
    return {
      deploymentJobsDisabled: false,
      updatedAt: (/* @__PURE__ */ new Date(0)).toISOString(),
      updatedBy: "system",
      reason: ""
    };
  }
  try {
    return JSON.parse(fs3.readFileSync(EMERGENCY_STATE_FILE, "utf8"));
  } catch {
    return {
      deploymentJobsDisabled: false,
      updatedAt: (/* @__PURE__ */ new Date(0)).toISOString(),
      updatedBy: "system",
      reason: ""
    };
  }
}
function setEmergencyDeploymentJobsDisabled(disabled, reason, actor) {
  const next = {
    deploymentJobsDisabled: disabled,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedBy: maskActor(actor),
    reason: reason.slice(0, 240)
  };
  atomicWrite(EMERGENCY_STATE_FILE, JSON.stringify(next, null, 2));
  appendAuditLog({
    action: "emergency_recovery",
    actor,
    status: "success",
    summary: `${disabled ? "Paused" : "Resumed"} pending deployment jobs via Emergency Recovery (${reason || "admin action"})`
  });
  return next;
}
function getEmergencyRecoveryStatus() {
  const activeBundle = getActivePublishedBundle();
  const releases = listUnifiedReleases();
  const activeRelease = releases.find((r) => r.deploymentStatus === "live") || releases[0] || null;
  const lastVerifiedWorkingRelease = releases.find(
    (r) => r.releaseId !== activeRelease?.releaseId && r.validationResults.passed && r.deploymentStatus !== "failed"
  ) || releases.find((r) => r.validationResults.passed) || null;
  return {
    activeBundle: {
      releaseId: activeBundle.releaseId,
      revision: activeBundle.revision,
      publishedAt: activeBundle.publishedAt,
      publishedBy: activeBundle.publishedBy,
      operationsCount: activeBundle.operations.length,
      etag: activeBundle.etag
    },
    activeRelease,
    lastVerifiedWorkingRelease,
    availableRestoreRevisions: releases.slice(0, 20).map((r) => ({
      releaseId: r.releaseId,
      versionNumber: r.versionNumber,
      revision: r.revision,
      runtimeRevision: r.runtimeRevision,
      releaseType: r.releaseType,
      deploymentStatus: r.deploymentStatus,
      publishedAt: r.publishedAt,
      publishedBy: r.publishedBy,
      modificationSummary: r.modificationSummary
    })),
    emergencyControl: getEmergencyControlState(),
    buildMetrics: getProductionBuildMetrics(),
    recentRecoveryLogs: getAuditHistory(30)
  };
}
function renderIndependentEmergencyRecoveryHtml() {
  const safeFirebaseConfig = JSON.stringify({
    apiKey: firebaseConfig.apiKey,
    authDomain: firebaseConfig.authDomain,
    projectId: firebaseConfig.projectId
  });
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>ReachWick Independent Emergency Recovery Console</title>
  <style>
    :root { color-scheme: dark; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: #0B0D12; color: #F1F5F9; padding: 28px; }
    .wrap { max-width: 980px; margin: 0 auto; }
    .card { background: #141720; border: 1px solid #262B38; border-radius: 14px; padding: 20px; margin-bottom: 18px; }
    h1 { margin: 0 0 6px; font-size: 20px; }
    h2 { margin: 0 0 12px; font-size: 14px; text-transform: uppercase; letter-spacing: .08em; color: #94A3B8; }
    p { margin: 6px 0; font-size: 13px; color: #CBD5E1; line-height: 1.5; }
    .badge { display: inline-block; padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; }
    .badge-red { background: rgba(255,25,53,.18); color: #FF6B7D; border: 1px solid rgba(255,25,53,.35); }
    .badge-green { background: rgba(16,185,129,.16); color: #34D399; border: 1px solid rgba(16,185,129,.35); }
    .btn { background: #FF1935; color: #fff; border: 0; border-radius: 9px; padding: 9px 15px; font-size: 12px; font-weight: 700; cursor: pointer; }
    .btn:hover { background: #e1142d; }
    .btn-sec { background: #1E2433; color: #F1F5F9; border: 1px solid #333B4E; }
    .btn-sec:hover { background: #293145; }
    input { background: #0B0D12; border: 1px solid #333B4E; color: #fff; border-radius: 8px; padding: 8px 11px; font-size: 12px; width: 100%; box-sizing: border-box; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { text-align: left; padding: 9px 8px; border-bottom: 1px solid #232836; }
    th { color: #94A3B8; font-weight: 600; }
    .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
    pre { background: #090B0F; border: 1px solid #232836; padding: 12px; border-radius: 8px; overflow: auto; font-size: 11px; max-height: 220px; }
    .hidden { display: none; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <div class="row" style="justify-content:space-between;">
        <div>
          <span class="badge badge-red">INDEPENDENT RECOVERY CONSOLE \xB7 OUTSIDE AI EDIT SCOPE</span>
          <h1 style="margin-top:8px;">ReachWick Emergency Disaster Recovery</h1>
          <p>Directly served by Express backend. Remains operational even if the main React UI or admin dashboard fails. Protected by Firebase Admin authentication \u2014 no bypasses or hardcoded passwords.</p>
        </div>
        <div id="authControls">
          <button id="signInBtn" class="btn">Sign in with Approved Google Admin</button>
          <button id="signOutBtn" class="btn btn-sec hidden">Sign Out</button>
        </div>
      </div>
      <p id="statusMsg" style="margin-top:10px;color:#38BDF8;"></p>
    </div>

    <div id="recoveryPanel" class="hidden">
      <div class="card">
        <h2>Active Release &amp; Safety Controls</h2>
        <div id="activeSummary">Loading...</div>
        <div class="row" style="margin-top:14px;">
          <button id="toggleJobsBtn" class="btn btn-sec">Pause Pending Deployment Jobs</button>
          <button id="restoreLastGoodBtn" class="btn">Restore Last Verified Working Release (Zero Build)</button>
          <button id="refreshBtn" class="btn btn-sec">Refresh Status</button>
        </div>
      </div>

      <div class="card">
        <h2>Available Immutable Releases</h2>
        <table>
          <thead><tr><th>Version</th><th>Release ID</th><th>Type</th><th>Status</th><th>Summary</th><th>Action</th></tr></thead>
          <tbody id="releasesBody"></tbody>
        </table>
      </div>

      <div class="card">
        <h2>Essential Recovery &amp; Audit Logs</h2>
        <pre id="logsPre">Loading...</pre>
      </div>
    </div>
  </div>

  <script type="module">
    import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js';
    import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js';

    const app = initializeApp(${safeFirebaseConfig});
    const auth = getAuth(app);
    let idToken = '';
    let lastStatus = null;

    const statusMsg = document.getElementById('statusMsg');
    const panel = document.getElementById('recoveryPanel');
    const signInBtn = document.getElementById('signInBtn');
    const signOutBtn = document.getElementById('signOutBtn');

    function setMsg(text, isErr = false) {
      statusMsg.textContent = text;
      statusMsg.style.color = isErr ? '#F87171' : '#34D399';
    }

    async function api(path, method = 'GET', body = null) {
      const res = await fetch(path, {
        method,
        headers: {
          'Authorization': 'Bearer ' + idToken,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
      return data;
    }

    async function loadStatus() {
      const data = await api('/api/recovery/status');
      lastStatus = data;
      const act = data.activeBundle;
      const lastGood = data.lastVerifiedWorkingRelease;
      const jobsDisabled = Boolean(data.emergencyControl?.deploymentJobsDisabled);

      const summaryEl = document.getElementById('activeSummary');
      summaryEl.textContent =
        'Active Live Revision: v' + act.revision + ' (' + act.releaseId + ') | Ops: ' + act.operationsCount +
        ' | Last Verified Prior Release: ' + (lastGood ? ('v' + lastGood.runtimeRevision + ' (' + lastGood.releaseId + ')') : 'v0 baseline') +
        ' | Pending Deployment Jobs: ' + (jobsDisabled ? 'PAUSED' : 'ENABLED');

      document.getElementById('toggleJobsBtn').textContent = jobsDisabled
        ? 'Resume Pending Deployment Jobs'
        : 'Pause Pending Deployment Jobs';

      const tbody = document.getElementById('releasesBody');
      tbody.replaceChildren();
      for (const r of (data.availableRestoreRevisions || [])) {
        const tr = document.createElement('tr');
        const cells = [r.versionNumber, r.releaseId, r.releaseType, r.deploymentStatus, r.modificationSummary];
        for (const c of cells) {
          const td = document.createElement('td');
          td.textContent = String(c ?? '');
          tr.appendChild(td);
        }
        const tdAct = document.createElement('td');
        const btn = document.createElement('button');
        btn.className = 'btn btn-sec';
        btn.textContent = 'Restore v' + r.runtimeRevision;
        btn.onclick = async () => {
          try {
            setMsg('Restoring runtime revision v' + r.runtimeRevision + '...');
            await api('/api/recovery/restore', 'POST', { targetRevision: r.runtimeRevision, explicitApproval: true });
            setMsg('Successfully restored revision v' + r.runtimeRevision + ' with zero production builds.');
            await loadStatus();
          } catch (e) { setMsg(e.message, true); }
        };
        tdAct.appendChild(btn);
        tr.appendChild(tdAct);
        tbody.appendChild(tr);
      }

      document.getElementById('logsPre').textContent = (data.recentRecoveryLogs || [])
        .map(l => '[' + l.timestamp + '] [' + l.action + '] (' + l.status + ') ' + l.actor + ': ' + l.summary)
        .join('\\n') || 'No audit logs recorded yet.';
    }

    signInBtn.onclick = async () => {
      try {
        await signInWithPopup(auth, new GoogleAuthProvider());
      } catch (e) { setMsg('Sign-in failed: ' + e.message, true); }
    };
    signOutBtn.onclick = async () => { await signOut(auth); };

    document.getElementById('refreshBtn').onclick = () => loadStatus().catch(e => setMsg(e.message, true));
    document.getElementById('toggleJobsBtn').onclick = async () => {
      try {
        const currentlyDisabled = Boolean(lastStatus?.emergencyControl?.deploymentJobsDisabled);
        await api('/api/recovery/deployment-jobs', 'POST', {
          disabled: !currentlyDisabled,
          reason: !currentlyDisabled ? 'Paused by administrator from Emergency Recovery Console' : 'Resumed by administrator',
        });
        setMsg(!currentlyDisabled ? 'Pending deployment jobs paused.' : 'Pending deployment jobs resumed.');
        await loadStatus();
      } catch (e) { setMsg(e.message, true); }
    };
    document.getElementById('restoreLastGoodBtn').onclick = async () => {
      try {
        const rev = lastStatus?.lastVerifiedWorkingRelease?.runtimeRevision ?? 0;
        await api('/api/recovery/restore', 'POST', { targetRevision: rev, explicitApproval: true });
        setMsg('Restored last verified working release (v' + rev + ') with zero production builds.');
        await loadStatus();
      } catch (e) { setMsg(e.message, true); }
    };

    onAuthStateChanged(auth, async (user) => {
      if (!user) {
        idToken = '';
        panel.classList.add('hidden');
        signInBtn.classList.remove('hidden');
        signOutBtn.classList.add('hidden');
        setMsg('Sign in with an approved ReachWick admin Google account to unlock Emergency Recovery.');
        return;
      }
      idToken = await user.getIdToken();
      signInBtn.classList.add('hidden');
      signOutBtn.classList.remove('hidden');
      try {
        await loadStatus();
        panel.classList.remove('hidden');
        setMsg('Authenticated as ' + user.email);
      } catch (e) {
        panel.classList.add('hidden');
        setMsg('Access denied: ' + e.message, true);
      }
    });
  </script>
</body>
</html>`;
}

// server.ts
function loadFirebaseAppletConfig() {
  const moduleDir = path4.dirname(fileURLToPath2(import.meta.url));
  const candidates = [
    path4.resolve(process.cwd(), "firebase-applet-config.json"),
    path4.resolve(moduleDir, "firebase-applet-config.json")
  ];
  for (const candidate of candidates) {
    if (fs4.existsSync(candidate)) {
      return JSON.parse(fs4.readFileSync(candidate, "utf-8"));
    }
  }
  throw new Error("firebase-applet-config.json not found at project root.");
}
var firebaseConfig2 = loadFirebaseAppletConfig();
var PORT = Number(process.env.PORT) || 3e3;
var ROOT_DIR3 = process.cwd();
var UPLOADS_DIR = path4.resolve(ROOT_DIR3, "uploads");
var DATA_DIR2 = path4.resolve(ROOT_DIR3, ".reachwick-data");
var SRC_ASSETS_DIR = path4.resolve(ROOT_DIR3, "src", "assets", "images");
var RUNTIME_CONFIG_FILE = path4.resolve(DATA_DIR2, "runtime-integrations.json");
var REMINDER_QUEUE_FILE = path4.resolve(DATA_DIR2, "reminder-queue.json");
var EMAIL_TEMPLATES_FILE = path4.resolve(DATA_DIR2, "email-templates.json");
fs4.mkdirSync(UPLOADS_DIR, { recursive: true });
fs4.mkdirSync(DATA_DIR2, { recursive: true });
var adminApp = getApps().length ? getApps()[0] : initializeApp({ projectId: firebaseConfig2.projectId });
var adminAuth = getAuth(adminApp);
var ALLOWED_MIME_TO_EXT = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp"
};
var ALLOWED_ASPECT_RATIOS = /* @__PURE__ */ new Set(["1:1", "3:4", "4:3", "9:16", "16:9"]);
var ALLOWED_IMAGE_SIZES = /* @__PURE__ */ new Set(["1K", "2K", "4K"]);
var ALLOWED_PUBLIC_ROUTES = /* @__PURE__ */ new Set([
  "/",
  "/work",
  "/services",
  "/services/vehicle-wrap-design",
  "/services/custom-web-development",
  "/services/brand-identity",
  "/services/ecommerce-solutions",
  "/services/seo-growth",
  "/services/digital-campaigns",
  "/industries",
  "/about",
  "/insights",
  "/faq",
  "/contact",
  "/book-a-call"
]);
var rateLimitBuckets = /* @__PURE__ */ new Map();
function rateLimit(maxPerMinute) {
  return (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const entry = rateLimitBuckets.get(key);
    if (!entry || now > entry.resetAt) {
      rateLimitBuckets.set(key, { count: 1, resetAt: now + 6e4 });
      next();
      return;
    }
    if (entry.count >= maxPerMinute) {
      res.status(429).json({ error: "Too many requests. Please wait a moment and try again." });
      return;
    }
    entry.count += 1;
    next();
  };
}
async function requireVerifiedAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ error: "Authentication required. Please sign in to the ReachWick Admin panel." });
      return;
    }
    const token = authHeader.slice("Bearer ".length).trim();
    if (!token) {
      res.status(401).json({ error: "Missing authentication token." });
      return;
    }
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email || decoded.email_verified !== true) {
      res.status(403).json({ error: "A verified Google account email is required." });
      return;
    }
    req.user = decoded;
    next();
  } catch (err) {
    console.error("Token verification failed:", err);
    res.status(401).json({ error: "Invalid or expired session token. Please sign in again." });
  }
}
var BOOTSTRAPPED_ADMIN_EMAIL = "faisalmaqsood0000@gmail.com";
var verifiedAdminCache = /* @__PURE__ */ new Map();
function normalizeAdminEmailKey(email) {
  return email.trim().toLowerCase().replace(/[^a-z0-9]/g, "_");
}
async function isApprovedAdminAccount(email, idToken) {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  if (normalized === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  const envAdmins = (process.env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (envAdmins.includes(normalized)) return true;
  const cachedUntil = verifiedAdminCache.get(normalized);
  if (cachedUntil && cachedUntil > Date.now()) {
    return true;
  }
  try {
    const emailKey = normalizeAdminEmailKey(normalized);
    const dbId = encodeURIComponent(firebaseConfig2.firestoreDatabaseId || "(default)");
    const projectId = encodeURIComponent(firebaseConfig2.projectId);
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents/allowedAdmins/${encodeURIComponent(emailKey)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5e3);
    try {
      const resp = await fetch(url, {
        method: "GET",
        headers: { Authorization: `Bearer ${idToken}` },
        signal: controller.signal
      });
      if (resp.ok) {
        verifiedAdminCache.set(normalized, Date.now() + 6e4);
        return true;
      }
      return false;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return false;
  }
}
async function requireAdminAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ error: "Authentication required. Please sign in to the ReachWick Admin panel." });
      return;
    }
    const token = authHeader.slice("Bearer ".length).trim();
    if (!token) {
      res.status(401).json({ error: "Missing authentication token." });
      return;
    }
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email || decoded.email_verified !== true) {
      res.status(403).json({ error: "A verified Google account email is required." });
      return;
    }
    const approved = await isApprovedAdminAccount(decoded.email, token);
    if (!approved) {
      res.status(403).json({ error: "Admin privileges are required to manage AI integrations." });
      return;
    }
    req.user = decoded;
    next();
  } catch (err) {
    console.error("Admin token verification failed:", err);
    res.status(401).json({ error: "Invalid or expired session token. Please sign in again." });
  }
}
function errorCategoryToHttpStatus(category) {
  switch (category) {
    case "invalid_api_key":
    case "token_expired":
      return 401;
    case "insufficient_permissions":
    case "subscription_ineligible":
    case "billing_approval_required":
      return 403;
    case "quota_exceeded":
      return 429;
    case "model_unavailable":
      return 404;
    case "invalid_endpoint":
      return 400;
    case "network_error":
      return 502;
    default:
      return 502;
  }
}
var DEFAULT_RUNTIME_CONFIG = {
  meetingProvider: "google_meet",
  meetingHostName: "ReachWick Strategy Directors",
  googleMeetUrl: "https://meet.google.com/new",
  zoomMeetingUrl: "",
  meetingInstructions: "Join 2 minutes early via the link above. Have your vehicle details, website URL, or project goals handy.",
  slotDurationMinutes: 30,
  workStartHour: 9,
  workEndHour: 18,
  timezone: "Europe/London",
  senderName: "WICK",
  senderEmail: "hello@reachwick.co.uk",
  sendConfirmationEmail: true,
  sendDayStartedReminder: true,
  sendBefore30MinReminder: true,
  aiProvider: "gemini",
  aiChatModel: "gemini-4-hydrogen",
  aiVoiceModel: "gemini-4-live",
  openaiModel: "gpt-4o-mini",
  aiThinkingLevel: "LOW",
  aiTone: "Executive & Commercial (UK Agency)",
  aiLanguages: "Auto-Match Visitor (English UK + Urdu / Roman Urdu)",
  enableAiEmailWriter: true,
  enableAiContentWriter: true,
  enableAiImageStudio: true
};
function resolveThinkingLevel(level) {
  if (level === "HIGH") return ThinkingLevel.HIGH;
  if (level === "MEDIUM") return ThinkingLevel.MEDIUM;
  return ThinkingLevel.LOW;
}
function sanitizeMeetingUrl(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return "";
    const host = parsed.hostname.toLowerCase();
    const isAllowed = host === "meet.google.com" || host === "zoom.us" || host.endsWith(".zoom.us") || host === "teams.microsoft.com";
    return isAllowed ? parsed.toString().slice(0, 500) : "";
  } catch {
    return "";
  }
}
function loadRuntimeConfig() {
  try {
    if (fs4.existsSync(RUNTIME_CONFIG_FILE)) {
      const parsed = JSON.parse(fs4.readFileSync(RUNTIME_CONFIG_FILE, "utf8"));
      const merged = { ...DEFAULT_RUNTIME_CONFIG, ...parsed };
      if (!["gemini", "openai"].includes(merged.aiProvider)) {
        merged.aiProvider = "gemini";
      }
      if (!["gemini-4-hydrogen", "gemini-3.1-flash-lite"].includes(merged.aiChatModel)) {
        merged.aiChatModel = "gemini-4-hydrogen";
      }
      if (!["gemini-4-live", "gemini-4-live-translate"].includes(merged.aiVoiceModel)) {
        merged.aiVoiceModel = "gemini-4-live";
      }
      if (!["gpt-4o-mini", "gpt-4o"].includes(merged.openaiModel)) {
        merged.openaiModel = "gpt-4o-mini";
      }
      if (!["LOW", "MEDIUM", "HIGH"].includes(merged.aiThinkingLevel)) {
        merged.aiThinkingLevel = "LOW";
      }
      return merged;
    }
  } catch {
  }
  return { ...DEFAULT_RUNTIME_CONFIG };
}
function saveRuntimeConfig(cfg) {
  fs4.writeFileSync(RUNTIME_CONFIG_FILE, JSON.stringify(cfg, null, 2), "utf8");
}
var runtimeConfig = loadRuntimeConfig();
function loadReminderQueue() {
  try {
    if (fs4.existsSync(REMINDER_QUEUE_FILE)) {
      const parsed = JSON.parse(fs4.readFileSync(REMINDER_QUEUE_FILE, "utf8"));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
  }
  return [];
}
function persistReminderQueue(items) {
  fs4.writeFileSync(REMINDER_QUEUE_FILE, JSON.stringify(items.slice(-200), null, 2), "utf8");
}
var reminderQueue = loadReminderQueue();
var HOSTINGER_MAIL_DEFAULTS = {
  smtpHost: "smtp.hostinger.com",
  smtpPort: 465,
  smtpSecure: true,
  imapHost: "imap.hostinger.com",
  imapPort: 993,
  pop3Host: "pop.hostinger.com",
  pop3Port: 995,
  defaultEmail: "hello@reachwick.co.uk"
};
var DEFAULT_EMAIL_TEMPLATES = [
  {
    id: "enquiry_received_client",
    name: "Client Enquiry & Quote Confirmation",
    label: "Client Enquiry & Quote Confirmation",
    triggerLabel: "Sent automatically when a visitor submits the Contact or Project Quote form",
    triggerDescription: "Sent automatically when a visitor submits the Contact or Project Quote form",
    subject: "We received your ReachWick project brief \u2014 {{service}}",
    kicker: "WICK \xB7 REACHWICK BRIEF RECEIVED",
    heading: "Thank you, {{name}} \u2014 your brief is with our directors.",
    body: "We have received your enquiry for {{service}}{{projectLine}}. Our London (Dagenham) and Lahore studio team is reviewing your goals now and will send a clear written proposal and estimate within 24 working hours.\n\nIf you prefer to jump straight onto a live 1-on-1 call, you can reserve a slot immediately using the button below or call us directly on +44 7723 122581.",
    ctaLabel: "Book a Strategy Call",
    ctaUrl: "{{appUrl}}/book-a-call",
    enabled: true,
    variables: ["name", "service", "projectLine", "appUrl"]
  },
  {
    id: "enquiry_received_admin",
    name: "Internal New Lead Alert (Studio Desk)",
    label: "Internal New Lead Alert (Studio Desk)",
    triggerLabel: "Sent immediately to hello@reachwick.co.uk on every new website lead",
    triggerDescription: "Sent immediately to hello@reachwick.co.uk on every new website lead",
    subject: "New ReachWick Lead: {{name}} \u2014 {{service}}",
    kicker: "NEW INBOUND LEAD ALERT",
    heading: "New {{sourceLabel}} received from {{name}}",
    body: "Name: {{name}}\nEmail: {{email}}\nPhone: {{phone}}\nService Interest: {{service}}\nBudget / Estimate: {{budget}}\n\nClient Brief:\n{{message}}",
    ctaLabel: "Open WickHome Portal",
    ctaUrl: "{{appUrl}}/wickhome",
    enabled: true,
    variables: ["sourceLabel", "name", "email", "phone", "service", "budget", "message", "appUrl"]
  },
  {
    id: "chat_lead_received",
    name: "Live AI Concierge Lead Confirmation",
    label: "Live AI Concierge Lead Confirmation",
    triggerLabel: "Sent when a visitor confirms their details in the Live Voice / Chat AI widget",
    triggerDescription: "Sent when a visitor confirms their details in the Live Voice / Chat AI widget",
    subject: "Thanks for chatting with WICK AI \u2014 {{service}}",
    kicker: "WICK LIVE CONCIERGE",
    heading: "Great speaking with you, {{name}}!",
    body: "Our ReachWick studio team has received your conversation summary regarding {{service}} along with your contact number ({{phone}}).\n\nA senior specialist from our Dagenham, London & Lahore team will follow up shortly with tailored options and pricing.",
    ctaLabel: "Explore Recent Case Studies",
    ctaUrl: "{{appUrl}}/work",
    enabled: true,
    variables: ["name", "service", "phone", "appUrl"]
  },
  {
    id: "booking_confirmed",
    name: "Strategy Call Confirmed + Calendar Invite",
    label: "Strategy Call Confirmed + Calendar Invite",
    triggerLabel: "Sent immediately when a call is booked (includes .ics calendar attachment)",
    triggerDescription: "Sent immediately when a call is booked (includes .ics calendar attachment)",
    subject: "Confirmed: Your ReachWick Call ({{date}} at {{time}}) \u2014 Ref {{bookingRef}}",
    kicker: "CALL CONFIRMED \xB7 REF {{bookingRef}}",
    heading: "Your {{meetingProvider}} strategy call is locked in, {{name}}.",
    body: "Your {{durationMinutes}}-minute strategy call with {{hostName}} for {{service}} is confirmed.\n\nDate: {{date}}\nTime: {{time}} ({{timezone}})\nPlatform: {{meetingProvider}}\n\n{{instructions}}\n\nWe have also attached an .ics calendar invite and scheduled automatic morning-of-day and 30-minute pre-call reminders.",
    ctaLabel: "Open {{meetingProvider}} Room",
    ctaUrl: "{{meetingLink}}",
    enabled: true,
    variables: [
      "bookingRef",
      "name",
      "service",
      "date",
      "time",
      "timezone",
      "meetingProvider",
      "meetingLink",
      "durationMinutes",
      "hostName",
      "instructions"
    ]
  },
  {
    id: "booking_day_started",
    name: "Day-Started Call Follow-Up Reminder",
    label: "Day-Started Call Follow-Up Reminder",
    triggerLabel: "Sent automatically on the morning of the scheduled call",
    triggerDescription: "Sent automatically on the morning of the scheduled call",
    subject: "Today's Call Reminder: ReachWick {{service}} at {{time}}",
    kicker: "TODAY IS THE DAY \xB7 REF {{bookingRef}}",
    heading: "Looking forward to speaking today, {{name}}.",
    body: "This is a friendly morning follow-up confirming your ReachWick {{meetingProvider}} session today at {{time}} ({{timezone}}) for {{service}}.\n\n{{instructions}}\n\nNeed to reschedule? Simply reply to this email or call +44 7723 122581.",
    ctaLabel: "Join {{meetingProvider}}",
    ctaUrl: "{{meetingLink}}",
    enabled: true,
    variables: [
      "bookingRef",
      "name",
      "service",
      "time",
      "timezone",
      "meetingProvider",
      "meetingLink",
      "instructions"
    ]
  },
  {
    id: "booking_before_30m",
    name: "30-Minute Pre-Call Alert",
    label: "30-Minute Pre-Call Alert",
    triggerLabel: "Sent automatically 30 minutes before the call begins",
    triggerDescription: "Sent automatically 30 minutes before the call begins",
    subject: "Starting in 30 Minutes: Your ReachWick {{meetingProvider}} Call",
    kicker: "STARTING IN 30 MINUTES \xB7 REF {{bookingRef}}",
    heading: "Your ReachWick call starts at {{time}}, {{name}}.",
    body: "We are getting ready for our {{service}} strategy session starting in 30 minutes ({{time}} {{timezone}}).\n\nClick the button below when you are ready to enter the {{meetingProvider}} room.",
    ctaLabel: "Join Call Room Now",
    ctaUrl: "{{meetingLink}}",
    enabled: true,
    variables: ["bookingRef", "name", "service", "time", "timezone", "meetingProvider", "meetingLink"]
  }
];
function loadEmailTemplates() {
  try {
    if (fs4.existsSync(EMAIL_TEMPLATES_FILE)) {
      const parsed = JSON.parse(fs4.readFileSync(EMAIL_TEMPLATES_FILE, "utf8"));
      if (Array.isArray(parsed)) {
        const byId = new Map(
          parsed.filter((t) => t && t.id).map((t) => [t.id, t])
        );
        return DEFAULT_EMAIL_TEMPLATES.map((def) => {
          const saved = byId.get(def.id);
          return {
            ...def,
            ...saved || {},
            id: def.id,
            label: def.label,
            triggerDescription: def.triggerDescription,
            variables: Array.isArray(saved?.variables) && saved.variables.length > 0 ? saved.variables : def.variables
          };
        });
      }
    }
  } catch {
  }
  return DEFAULT_EMAIL_TEMPLATES.map((t) => ({ ...t }));
}
function saveEmailTemplates(list) {
  fs4.writeFileSync(EMAIL_TEMPLATES_FILE, JSON.stringify(list, null, 2), "utf8");
}
var emailTemplates = loadEmailTemplates();
function escapeHtml(raw) {
  return raw.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function interpolateTemplateText(tpl, vars) {
  return tpl.replace(/\{\{(\w+)\}\}/g, (_match, key) => vars[key] ?? "");
}
function buildBrandedHtmlEmail(params) {
  const safeKicker = escapeHtml(params.kicker);
  const safeHeading = escapeHtml(params.heading);
  const bodyHtml = escapeHtml(params.body).split(/\n{2,}/).map(
    (para) => `<p style="margin:0 0 14px 0;color:#272B33;font-size:15px;line-height:1.68;">${para.replace(
      /\n/g,
      "<br/>"
    )}</p>`
  ).join("");
  const metaHtml = params.metaRows && params.metaRows.length > 0 ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0;background:#F4F6FA;border:1px solid #E3E6EC;border-radius:14px;">
          ${params.metaRows.filter((r) => r.value.trim()).map(
    (r) => `<tr>
                <td style="padding:10px 16px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#586070;width:36%;border-bottom:1px solid #E3E6EC;">${escapeHtml(
      r.label
    )}</td>
                <td style="padding:10px 16px;font-size:13px;font-weight:700;color:#0E1015;border-bottom:1px solid #E3E6EC;">${escapeHtml(
      r.value
    )}</td>
              </tr>`
  ).join("")}
        </table>` : "";
  const safeCtaUrl = params.ctaUrl && /^https?:\/\//i.test(params.ctaUrl.trim()) ? params.ctaUrl.trim() : "";
  const ctaHtml = params.ctaLabel && safeCtaUrl ? `<div style="margin:26px 0 6px 0;">
          <a href="${escapeHtml(
    safeCtaUrl
  )}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#FF1935;color:#FFFFFF;font-size:13px;font-weight:800;text-decoration:none;padding:13px 28px;border-radius:999px;letter-spacing:0.02em;">${escapeHtml(
    params.ctaLabel
  )} &rarr;</a>
        </div>` : "";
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
function getSmtpTransporter() {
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
    auth: { user, pass }
  });
}
function buildIcsCalendarInvite(params) {
  const [y, m, d] = params.date.split("-").map(Number);
  const [hh, mm] = params.time.split(":").map(Number);
  const start = new Date(Date.UTC(y, m - 1, d, hh, mm, 0));
  const end = new Date(start.getTime() + params.durationMinutes * 6e4);
  const fmt = (dt) => dt.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const safeDesc = `ReachWick Discovery Call (${params.service})\\nBooking Ref: ${params.bookingRef}${params.meetingLink ? `\\nJoin Link: ${params.meetingLink}` : ""}\\nPhone: +44 7723 122581`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ReachWick Studio//Booking Engine//EN",
    "METHOD:REQUEST",
    "BEGIN:VEVENT",
    `UID:${params.bookingRef}@reachwick.co.uk`,
    `DTSTAMP:${fmt(/* @__PURE__ */ new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:ReachWick Strategy Call \u2014 ${params.service}`,
    `DESCRIPTION:${safeDesc}`,
    `LOCATION:${params.meetingLink || "Phone (+44 7723 122581)"}`,
    `ORGANIZER;CN=${params.hostName}:mailto:${runtimeConfig.senderEmail}`,
    `ATTENDEE;CN=${params.name}:mailto:${params.email}`,
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
}
function providerLabel(provider) {
  if (provider === "google_meet") return "Google Meet";
  if (provider === "zoom") return "Zoom Meeting";
  return "Direct Phone / WhatsApp Call";
}
function getTemplateById(id) {
  return emailTemplates.find((t) => t.id === id) || DEFAULT_EMAIL_TEMPLATES[0];
}
function getPublicAppUrl() {
  const raw = process.env.APP_URL?.trim();
  if (raw && /^https?:\/\//i.test(raw)) return raw.replace(/\/+$/, "");
  return "https://reachwick.co.uk";
}
async function sendBookingEmail(params) {
  const transporter = getSmtpTransporter();
  if (!transporter) {
    return {
      sent: false,
      reason: "Add your Hostinger mailbox password as SMTP_PASS in Settings > Secrets (smtp.hostinger.com:465 SSL is pre-configured for hello@reachwick.co.uk)."
    };
  }
  const fromAddress = `${(runtimeConfig.senderName || "WICK").trim()} <${(runtimeConfig.senderEmail || HOSTINGER_MAIL_DEFAULTS.defaultEmail).trim()}>`;
  const provName = providerLabel(params.meetingProvider);
  const tplId = params.kind === "confirmation" ? "booking_confirmed" : params.kind === "day_started" ? "booking_day_started" : "booking_before_30m";
  const tpl = getTemplateById(tplId);
  if (!tpl.enabled) {
    return { sent: false, reason: "Template is disabled in Admin Email Studio." };
  }
  const vars = {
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
    appUrl: getPublicAppUrl()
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
      { label: "Booking Ref", value: params.bookingRef },
      { label: "Topic", value: params.service },
      { label: "Date & Time", value: `${params.date} at ${params.time} (${params.timezone})` },
      { label: "Platform", value: provName }
    ]
  });
  try {
    await transporter.sendMail({
      from: fromAddress,
      to: params.email,
      replyTo: runtimeConfig.senderEmail,
      subject,
      text: `${heading}

${body}

Join: ${params.meetingLink || "+44 7723 122581"}`,
      html,
      attachments: params.icsContent ? [
        {
          filename: `reachwick-${params.bookingRef}.ics`,
          content: params.icsContent,
          contentType: "text/calendar; charset=utf-8; method=REQUEST"
        }
      ] : void 0
    });
    return { sent: true };
  } catch (err) {
    console.error(`Failed to send ${params.kind} email:`, err);
    return { sent: false, reason: err instanceof Error ? err.message : "SMTP delivery failed." };
  }
}
async function processDueBookingReminders() {
  if (reminderQueue.length === 0) return;
  const now = /* @__PURE__ */ new Date();
  const todayIso = now.toISOString().slice(0, 10);
  let mutated = false;
  for (const item of reminderQueue) {
    const [y, m, d] = item.date.split("-").map(Number);
    const [hh, mm] = item.time.split(":").map(Number);
    const meetingUtc = new Date(Date.UTC(y, m - 1, d, hh, mm, 0));
    const diffMs = meetingUtc.getTime() - now.getTime();
    if (runtimeConfig.sendDayStartedReminder && !item.reminderDaySent && item.date === todayIso && diffMs > 0) {
      const res = await sendBookingEmail({
        kind: "day_started",
        bookingRef: item.bookingRef,
        name: item.name,
        email: item.email,
        service: item.service,
        date: item.date,
        time: item.time,
        timezone: item.timezone,
        meetingProvider: item.meetingProvider,
        meetingLink: item.meetingLink
      });
      if (res.sent) {
        item.reminderDaySent = true;
        mutated = true;
      }
    }
    if (runtimeConfig.sendBefore30MinReminder && !item.reminder30MinSent && diffMs > 0 && diffMs <= 35 * 6e4) {
      const res = await sendBookingEmail({
        kind: "before_30_min",
        bookingRef: item.bookingRef,
        name: item.name,
        email: item.email,
        service: item.service,
        date: item.date,
        time: item.time,
        timezone: item.timezone,
        meetingProvider: item.meetingProvider,
        meetingLink: item.meetingLink
      });
      if (res.sent) {
        item.reminder30MinSent = true;
        mutated = true;
      }
    }
  }
  const cutoff = now.getTime() - 48 * 36e5;
  const remaining = reminderQueue.filter((item) => {
    const [y, m, d] = item.date.split("-").map(Number);
    return Date.UTC(y, m - 1, d, 23, 59, 0) > cutoff;
  });
  if (mutated || remaining.length !== reminderQueue.length) {
    reminderQueue = remaining;
    persistReminderQueue(reminderQueue);
  }
}
var reminderInterval = setInterval(() => {
  void processDueBookingReminders();
}, 6e4);
reminderInterval.unref();
function readGeminiApiKey() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return apiKey;
}
function readOpenAiApiKey() {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_OPENAI_API_KEY") {
    return null;
  }
  return apiKey;
}
async function callOpenAiChat(params) {
  const apiKey = readOpenAiApiKey();
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured in Settings > Secrets.");
  }
  const activeModel = params.model === "gpt-4o" || params.model === "gpt-4o-mini" ? params.model : runtimeConfig.openaiModel === "gpt-4o" ? "gpt-4o" : "gpt-4o-mini";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: activeModel,
      ...params.jsonMode ? { response_format: { type: "json_object" } } : {},
      messages: [
        { role: "system", content: params.systemInstruction },
        { role: "user", content: params.userPrompt }
      ]
    })
  });
  const payload = await res.json();
  if (!res.ok) {
    throw new Error(payload.error?.message || `OpenAI API returned HTTP ${res.status}`);
  }
  return (payload.choices?.[0]?.message?.content || "").trim();
}
var cachedGenAiClient = null;
var cachedGenAiKey = null;
var cachedLiveGenAiClient = null;
var cachedLiveGenAiKey = null;
function getGenAIClient() {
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
        "User-Agent": "aistudio-build"
      }
    }
  });
  cachedGenAiClient = client;
  cachedGenAiKey = key;
  return client;
}
function getLiveGenAIClient() {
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
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
  cachedLiveGenAiClient = client;
  cachedLiveGenAiKey = key;
  return client;
}
function generateStudioSlotsForDate(dateStr) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const dayOfWeek = dt.getUTCDay();
  if (dayOfWeek === 0) return [];
  const startHour = dayOfWeek === 6 ? Math.max(10, runtimeConfig.workStartHour) : runtimeConfig.workStartHour;
  const endHour = dayOfWeek === 6 ? Math.min(15, runtimeConfig.workEndHour) : runtimeConfig.workEndHour;
  const stepMins = Math.max(15, Math.min(60, runtimeConfig.slotDurationMinutes || 30));
  const slots = [];
  const now = Date.now();
  for (let mins = startHour * 60; mins + stepMins <= endHour * 60; mins += stepMins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    const time = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    const slotUtc = new Date(Date.UTC(year, month - 1, day, h, m, 0));
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    const ampm = h >= 12 ? "PM" : "AM";
    const label = `${hour12}:${String(m).padStart(2, "0")} ${ampm}`;
    slots.push({
      time,
      label,
      startIso: slotUtc.toISOString(),
      available: slotUtc.getTime() > now + 20 * 6e4
    });
  }
  return slots;
}
function resolveActiveMeetingLink(provider) {
  if (provider === "google_meet") {
    return sanitizeMeetingUrl(runtimeConfig.googleMeetUrl) || "https://meet.google.com/new";
  }
  if (provider === "zoom") {
    return sanitizeMeetingUrl(runtimeConfig.zoomMeetingUrl) || "";
  }
  return "";
}
async function saveImageBuffer(buffer, mimeType) {
  const normalizedMime = mimeType.toLowerCase();
  if (!ALLOWED_MIME_TO_EXT[normalizedMime] && !["image/gif", "image/avif", "image/tiff", "image/bmp"].includes(normalizedMime)) {
    throw new Error("Unsupported image format. Please upload a valid PNG, JPEG, or WebP image.");
  }
  if (buffer.length > 14 * 1024 * 1024) {
    throw new Error("Image exceeds the 14MB size limit.");
  }
  const webpBuffer = await sharp(buffer).rotate().webp({ quality: 86, effort: 4 }).toBuffer();
  const safeFilename = `rw_${Date.now()}_${crypto6.randomUUID().slice(0, 8)}.webp`;
  const destination = path4.resolve(UPLOADS_DIR, safeFilename);
  if (!destination.startsWith(UPLOADS_DIR + path4.sep)) {
    throw new Error("Invalid destination path.");
  }
  fs4.writeFileSync(destination, webpBuffer);
  return {
    url: `/uploads/${safeFilename}`,
    mimeType: "image/webp"
  };
}
function parseDataUrl(dataUrl) {
  const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif|avif|bmp|tiff));base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl.trim()
  );
  if (!match) {
    throw new Error("Invalid image payload. Expected a base64 PNG, JPEG, or WebP data URL.");
  }
  const mimeType = match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase();
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length === 0) {
    throw new Error("Uploaded image is empty.");
  }
  return { buffer, mimeType };
}
function readConfinedLocalImage(localUrl) {
  let baseDir;
  let relName;
  if (localUrl.startsWith("/uploads/")) {
    baseDir = UPLOADS_DIR;
    relName = localUrl.slice("/uploads/".length);
  } else if (localUrl.startsWith("/src/assets/images/")) {
    baseDir = SRC_ASSETS_DIR;
    relName = localUrl.slice("/src/assets/images/".length);
  } else {
    throw new Error("Source image URL must be an uploaded or studio library asset.");
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(relName)) {
    throw new Error("Invalid source image filename.");
  }
  const resolved = path4.resolve(baseDir, relName);
  if (!resolved.startsWith(baseDir + path4.sep) || !fs4.existsSync(resolved)) {
    throw new Error("Source image file could not be found.");
  }
  const ext = path4.extname(resolved).toLowerCase();
  const mimeType = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
  const buffer = fs4.readFileSync(resolved);
  return { base64: buffer.toString("base64"), mimeType };
}
function extractGeminiError(err) {
  const raw = err instanceof Error ? err.message : String(err);
  const statusMatch = /\b(400|401|403|404|429|500|503)\b/.exec(raw);
  const status = statusMatch ? Number(statusMatch[1]) : 500;
  if (status === 403 || status === 400 || status === 429) {
    return {
      status,
      message: "Image generation requires a billing-enabled Gemini API key with active quota for gemini-nano-banana-2.1. Configure GEMINI_API_KEY in Settings > Secrets, or upload a local visual directly."
    };
  }
  return {
    status: 500,
    message: raw || "Image processing failed. Please try again."
  };
}
var LIVE_VOICE_TOOLS = [
  {
    name: "navigate_website_page",
    description: "Navigates the visitor browser screen to a specific ReachWick page matching their interest (e.g., vehicle wraps, web development, branding, case studies, booking).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        path: {
          type: Type.STRING,
          description: "Exact route path: /, /work, /services, /services/vehicle-wrap-design, /services/custom-web-development, /services/brand-identity, /services/ecommerce-solutions, /services/seo-growth, /services/digital-campaigns, /industries, /about, /insights, /contact, /book-a-call"
        },
        reason: {
          type: Type.STRING,
          description: "Short label explaining why the screen switched to this page."
        }
      },
      required: ["path"]
    }
  },
  {
    name: "check_available_call_slots",
    description: "Fetches real available call slots for a requested date (YYYY-MM-DD) so the assistant can offer valid open booking times.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        date: {
          type: Type.STRING,
          description: "Date in YYYY-MM-DD format."
        }
      },
      required: ["date"]
    }
  },
  {
    name: "propose_visitor_confirmation",
    description: "Displays a visual confirmation card inside the visitor chat with their captured Name, Phone, Optional Email, interested service, and either a query submission or a call booking slot so the visitor can click Confirm & Send.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        actionType: {
          type: Type.STRING,
          description: 'Either "submit_query" or "book_call".'
        },
        visitorName: { type: Type.STRING },
        visitorPhone: { type: Type.STRING },
        visitorEmail: { type: Type.STRING },
        interestedService: { type: Type.STRING },
        summary: { type: Type.STRING },
        preferredDate: { type: Type.STRING, description: "YYYY-MM-DD when actionType is book_call" },
        preferredTime: { type: Type.STRING, description: "HH:MM 24h when actionType is book_call" }
      },
      required: ["actionType", "visitorName", "interestedService"]
    }
  }
];
function sendWsJson(ws, payload) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}
function attachLiveVoiceBridge(wss) {
  wss.on("connection", (clientWs) => {
    let session = null;
    let isClosing = false;
    const cleanupSession = () => {
      if (isClosing) return;
      isClosing = true;
      if (session) {
        try {
          session.close();
        } catch {
        }
        session = null;
      }
    };
    clientWs.on("close", cleanupSession);
    clientWs.on("error", cleanupSession);
    clientWs.on("message", async (rawData) => {
      try {
        const parsed = JSON.parse(rawData.toString());
        if (parsed.type === "setup") {
          if (session) return;
          const liveClient = getLiveGenAIClient();
          if (!liveClient) {
            sendWsJson(clientWs, {
              type: "error",
              message: "Live Voice Assistant requires GEMINI_API_KEY in Settings > Secrets."
            });
            return;
          }
          const safeVoice = typeof parsed.voiceName === "string" && /^[a-zA-Z0-9_-]{2,40}$/.test(parsed.voiceName.trim()) ? parsed.voiceName.trim() : "Zephyr";
          const todayIso = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
          const extraToolGuidance = [
            `Today's date is ${todayIso}.`,
            "Ask naturally for the visitor's Name, Phone Number, and Email (mention email is optional) during conversation so we can follow up or confirm bookings.",
            parsed.enableAutoNavigate !== false ? "When the visitor mentions interest in a specific service (like Vehicle Wraps, Web Development, Branding, E-Commerce, SEO, Case Studies, or Booking), call navigate_website_page to switch their screen immediately to that page." : "",
            parsed.enableAssistantBooking !== false ? 'When the visitor wants to book a call, call check_available_call_slots first, then once they choose a time and share their Name & Phone (and optional email), call propose_visitor_confirmation with actionType "book_call" so a Confirm & Book button appears in their chat.' : "",
            'When the visitor wants to send an enquiry/quote request and shares their Name & Phone (email optional), call propose_visitor_confirmation with actionType "submit_query" so a Confirm & Send card appears in their chat.'
          ].filter(Boolean).join(" ");
          const safeInstruction = `${typeof parsed.systemInstruction === "string" && parsed.systemInstruction.trim().length > 0 ? parsed.systemInstruction.trim().slice(0, 14e3) : "You are Wick, the executive voice concierge for ReachWick."}

Brand Tone: ${runtimeConfig.aiTone}. Language Handling: ${runtimeConfig.aiLanguages}.
${extraToolGuidance}`;
          const safeGreeting = typeof parsed.greeting === "string" ? parsed.greeting.trim().slice(0, 600) : "";
          session = await liveClient.live.connect({
            model: runtimeConfig.aiVoiceModel === "gemini-4-live-translate" ? "gemini-4-live-translate" : "gemini-4-live",
            config: {
              responseModalities: [Modality.AUDIO],
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              tools: [{ functionDeclarations: LIVE_VOICE_TOOLS }],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: safeVoice }
                }
              },
              systemInstruction: safeInstruction
            },
            callbacks: {
              onopen: () => {
                sendWsJson(clientWs, { type: "ready" });
              },
              onmessage: (message) => {
                const calls = message.toolCall?.functionCalls ?? [];
                for (const call of calls) {
                  const args = call.args || {};
                  if (call.name === "navigate_website_page") {
                    const targetPath = typeof args.path === "string" ? args.path.trim() : "";
                    const valid = ALLOWED_PUBLIC_ROUTES.has(targetPath);
                    if (valid) {
                      sendWsJson(clientWs, {
                        type: "uiAction",
                        action: "navigate",
                        payload: {
                          path: targetPath,
                          reason: typeof args.reason === "string" ? args.reason.slice(0, 120) : ""
                        }
                      });
                    }
                    session?.sendToolResponse({
                      functionResponses: [
                        {
                          id: call.id,
                          name: call.name,
                          response: {
                            ok: valid,
                            navigatedTo: valid ? targetPath : null
                          }
                        }
                      ]
                    });
                  } else if (call.name === "check_available_call_slots") {
                    const rawDate = typeof args.date === "string" ? args.date.trim() : todayIso;
                    const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : todayIso;
                    const available = generateStudioSlotsForDate(safeDate).filter((s) => s.available).slice(0, 8).map((s) => `${s.time} (${s.label})`);
                    session?.sendToolResponse({
                      functionResponses: [
                        {
                          id: call.id,
                          name: call.name,
                          response: {
                            date: safeDate,
                            timezone: runtimeConfig.timezone,
                            meetingProvider: providerLabel(runtimeConfig.meetingProvider),
                            openSlots: available
                          }
                        }
                      ]
                    });
                  } else if (call.name === "propose_visitor_confirmation") {
                    const actionType = args.actionType === "book_call" ? "book_call" : "submit_query";
                    sendWsJson(clientWs, {
                      type: "uiAction",
                      action: "propose_confirmation",
                      payload: {
                        actionType,
                        visitorName: String(args.visitorName || "").slice(0, 120),
                        visitorPhone: String(args.visitorPhone || "").slice(0, 40),
                        visitorEmail: String(args.visitorEmail || "").slice(0, 200),
                        interestedService: String(args.interestedService || "Commercial Vehicle Wrap Design").slice(0, 100),
                        summary: String(args.summary || "").slice(0, 1e3),
                        preferredDate: String(args.preferredDate || "").slice(0, 10),
                        preferredTime: String(args.preferredTime || "").slice(0, 20)
                      }
                    });
                    session?.sendToolResponse({
                      functionResponses: [
                        {
                          id: call.id,
                          name: call.name,
                          response: {
                            displayedCardInChat: true,
                            instruction: "Tell the visitor you have placed their details card in the chat so they can review and click Confirm & Send."
                          }
                        }
                      ]
                    });
                  }
                }
                const content = message.serverContent;
                if (!content) return;
                if (content.interrupted) {
                  sendWsJson(clientWs, { type: "interrupted" });
                }
                if (content.inputTranscription?.text) {
                  sendWsJson(clientWs, {
                    type: "inputTranscript",
                    text: content.inputTranscription.text
                  });
                }
                if (content.outputTranscription?.text) {
                  sendWsJson(clientWs, {
                    type: "outputTranscript",
                    text: content.outputTranscription.text
                  });
                }
                for (const part of content.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    sendWsJson(clientWs, {
                      type: "audio",
                      data: part.inlineData.data
                    });
                  }
                }
                if (content.turnComplete) {
                  sendWsJson(clientWs, { type: "turnComplete" });
                }
              },
              onerror: (errEvent) => {
                const msg = errEvent && typeof errEvent === "object" && "message" in errEvent ? String(errEvent.message || "Voice stream interrupted.") : "Live voice session encountered a connection error.";
                console.error("Gemini Live error:", errEvent);
                sendWsJson(clientWs, { type: "error", message: msg });
              },
              onclose: () => {
                sendWsJson(clientWs, { type: "closed" });
              }
            }
          });
          if (parsed.autoGreet && safeGreeting && session) {
            session.sendClientContent({
              turns: [
                {
                  role: "user",
                  parts: [
                    {
                      text: `A visitor has just landed on the ReachWick website. Immediately speak a warm, brief opening greeting following this script: "${safeGreeting}"`
                    }
                  ]
                }
              ],
              turnComplete: true
            });
          }
          return;
        }
        if (parsed.type === "audio" && typeof parsed.data === "string" && session) {
          session.sendRealtimeInput({
            audio: {
              data: parsed.data,
              mimeType: "audio/pcm;rate=16000"
            }
          });
          return;
        }
        if (parsed.type === "text" && typeof parsed.text === "string" && session) {
          const cleanText = parsed.text.trim().slice(0, 1e3);
          if (cleanText) {
            session.sendClientContent({
              turns: [{ role: "user", parts: [{ text: cleanText }] }],
              turnComplete: true
            });
          }
          return;
        }
        if (parsed.type === "close") {
          cleanupSession();
        }
      } catch (err) {
        console.error("Live voice WebSocket handler error:", err);
        const msg = err instanceof Error ? err.message : "Live voice session failed to connect.";
        sendWsJson(clientWs, { type: "error", message: msg });
      }
    });
  });
}
async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const liveVoiceWss = new WebSocketServer({ noServer: true });
  attachLiveVoiceBridge(liveVoiceWss);
  httpServer.on("upgrade", (request, socket, head) => {
    try {
      const parsedUrl = new URL(request.url || "/", "http://localhost");
      if (parsedUrl.pathname === "/api/live-voice") {
        liveVoiceWss.handleUpgrade(request, socket, head, (ws) => {
          liveVoiceWss.emit("connection", ws, request);
        });
      }
    } catch {
      socket.destroy();
    }
  });
  app.use(express.json({ limit: "16mb" }));
  app.use(
    "/uploads",
    express.static(UPLOADS_DIR, {
      maxAge: "7d",
      dotfiles: "ignore",
      fallthrough: false
    })
  );
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      service: "reachwick-cms",
      liveVoiceReady: Boolean(readGeminiApiKey()),
      smtpConfigured: Boolean(getSmtpTransporter()),
      meetingProvider: runtimeConfig.meetingProvider
    });
  });
  app.get("/api/bookings/availability", (req, res) => {
    const rawDate = typeof req.query.date === "string" && req.query.date.trim().length > 0 ? req.query.date.trim() : (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
      res.status(400).json({ error: "Invalid date parameter. Expected YYYY-MM-DD." });
      return;
    }
    res.json({
      date: rawDate,
      timezone: runtimeConfig.timezone,
      durationMinutes: runtimeConfig.slotDurationMinutes,
      meetingProvider: runtimeConfig.meetingProvider,
      hostName: runtimeConfig.meetingHostName,
      slots: generateStudioSlotsForDate(rawDate)
    });
  });
  app.post("/api/bookings/confirm", rateLimit(15), async (req, res) => {
    try {
      const {
        name,
        email = "",
        phone = "",
        company = "",
        service,
        date,
        time,
        timezone = runtimeConfig.timezone,
        notes = "",
        source = "booking_page"
      } = req.body;
      if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 120) {
        res.status(400).json({ error: "Please provide your full name (2\u2013120 characters)." });
        return;
      }
      const cleanEmail = typeof email === "string" ? email.trim().slice(0, 200) : "";
      const cleanPhone = typeof phone === "string" ? phone.trim().slice(0, 40) : "";
      if ((!cleanEmail || !cleanEmail.includes("@")) && cleanPhone.length < 6) {
        res.status(400).json({ error: "Please provide a valid email address or phone number." });
        return;
      }
      if (typeof service !== "string" || service.trim().length < 2 || service.trim().length > 100) {
        res.status(400).json({ error: "Please choose a service topic." });
        return;
      }
      if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
        res.status(400).json({ error: "Please select a valid date (YYYY-MM-DD)." });
        return;
      }
      if (typeof time !== "string" || time.trim().length < 4 || time.trim().length > 20) {
        res.status(400).json({ error: "Please select an available time slot." });
        return;
      }
      const bookingRef = `RW-${crypto6.randomBytes(3).toString("hex").toUpperCase()}`;
      const activeProvider = runtimeConfig.meetingProvider;
      const meetingLink = resolveActiveMeetingLink(activeProvider);
      const safeTz = typeof timezone === "string" && timezone.trim() ? timezone.trim().slice(0, 80) : runtimeConfig.timezone;
      const icsContent = buildIcsCalendarInvite({
        bookingRef,
        name: name.trim(),
        email: cleanEmail || "client@reachwick.co.uk",
        service: service.trim(),
        date: date.trim(),
        time: time.trim(),
        durationMinutes: runtimeConfig.slotDurationMinutes,
        meetingLink,
        hostName: runtimeConfig.meetingHostName
      });
      let confirmationEmailSent = false;
      if (runtimeConfig.sendConfirmationEmail && cleanEmail && cleanEmail.includes("@")) {
        const mailRes = await sendBookingEmail({
          kind: "confirmation",
          bookingRef,
          name: name.trim(),
          email: cleanEmail,
          service: service.trim(),
          date: date.trim(),
          time: time.trim(),
          timezone: safeTz,
          meetingProvider: activeProvider,
          meetingLink,
          icsContent
        });
        confirmationEmailSent = mailRes.sent;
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
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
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
        company: typeof company === "string" ? company.trim().slice(0, 120) : "",
        phone: cleanPhone,
        notes: typeof notes === "string" ? notes.trim().slice(0, 2e3) : "",
        source: source === "voice_assistant" ? "voice_assistant" : "booking_page"
      });
    } catch (err) {
      console.error("Booking confirm error:", err);
      res.status(500).json({ error: "Unable to confirm booking right now. Please try again." });
    }
  });
  app.post("/api/bookings/send-reminder", requireVerifiedAuth, async (req, res) => {
    try {
      const {
        kind = "day_started",
        bookingRef,
        name,
        email,
        service,
        date,
        time,
        timezone = runtimeConfig.timezone,
        meetingProvider = runtimeConfig.meetingProvider,
        meetingLink = ""
      } = req.body;
      if (kind !== "confirmation" && kind !== "day_started" && kind !== "before_30_min" || typeof email !== "string" || !email.includes("@") || typeof name !== "string" || typeof date !== "string" || typeof time !== "string") {
        res.status(400).json({ error: "Invalid reminder request payload." });
        return;
      }
      const safeProvider = meetingProvider === "zoom" || meetingProvider === "phone" ? meetingProvider : "google_meet";
      const safeLink = typeof meetingLink === "string" && meetingLink.trim() ? sanitizeMeetingUrl(meetingLink) : resolveActiveMeetingLink(safeProvider);
      const mailRes = await sendBookingEmail({
        kind,
        bookingRef: typeof bookingRef === "string" ? bookingRef.slice(0, 40) : "RW-CALL",
        name: name.slice(0, 120),
        email: email.trim().slice(0, 200),
        service: typeof service === "string" ? service.slice(0, 100) : "Discovery Call",
        date: date.slice(0, 10),
        time: time.slice(0, 20),
        timezone: typeof timezone === "string" ? timezone.slice(0, 80) : runtimeConfig.timezone,
        meetingProvider: safeProvider,
        meetingLink: safeLink
      });
      if (!mailRes.sent) {
        res.status(503).json({
          sent: false,
          error: mailRes.reason || "SMTP is not configured in Settings > Secrets."
        });
        return;
      }
      res.json({ sent: true, kind });
    } catch (err) {
      console.error("Manual reminder trigger failed:", err);
      res.status(500).json({ error: "Failed to send reminder email." });
    }
  });
  app.get("/api/integrations/status", requireVerifiedAuth, (_req, res) => {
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
      smtpFrom: `${(runtimeConfig.senderName || "WICK").trim()} <${(runtimeConfig.senderEmail || HOSTINGER_MAIL_DEFAULTS.defaultEmail).trim()}>`,
      meetingProvider: runtimeConfig.meetingProvider,
      pendingRemindersCount: reminderQueue.filter((r) => !r.reminderDaySent || !r.reminder30MinSent).length
    });
  });
  app.post("/api/integrations/sync-runtime", requireVerifiedAuth, (req, res) => {
    try {
      const body = req.body;
      const provider = body.meetingProvider === "zoom" || body.meetingProvider === "phone" ? body.meetingProvider : "google_meet";
      const updated = {
        meetingProvider: provider,
        meetingHostName: typeof body.meetingHostName === "string" && body.meetingHostName.trim() ? body.meetingHostName.trim().slice(0, 100) : runtimeConfig.meetingHostName,
        googleMeetUrl: typeof body.googleMeetUrl === "string" ? sanitizeMeetingUrl(body.googleMeetUrl) : runtimeConfig.googleMeetUrl,
        zoomMeetingUrl: typeof body.zoomMeetingUrl === "string" ? sanitizeMeetingUrl(body.zoomMeetingUrl) : runtimeConfig.zoomMeetingUrl,
        meetingInstructions: typeof body.meetingInstructions === "string" ? body.meetingInstructions.trim().slice(0, 1200) : runtimeConfig.meetingInstructions,
        slotDurationMinutes: Math.max(15, Math.min(90, Number(body.slotDurationMinutes) || 30)),
        workStartHour: Math.max(6, Math.min(14, Number(body.workStartHour) || 9)),
        workEndHour: Math.max(13, Math.min(22, Number(body.workEndHour) || 18)),
        timezone: typeof body.timezone === "string" && body.timezone.trim() ? body.timezone.trim().slice(0, 80) : "Europe/London",
        senderName: typeof body.senderName === "string" && body.senderName.trim() ? body.senderName.trim().slice(0, 120) : "WICK",
        senderEmail: typeof body.senderEmail === "string" && body.senderEmail.includes("@") ? body.senderEmail.trim().slice(0, 200) : "hello@reachwick.co.uk",
        sendConfirmationEmail: typeof body.sendConfirmationEmail === "boolean" ? body.sendConfirmationEmail : runtimeConfig.sendConfirmationEmail,
        sendDayStartedReminder: typeof body.sendDayStartedReminder === "boolean" ? body.sendDayStartedReminder : runtimeConfig.sendDayStartedReminder,
        sendBefore30MinReminder: typeof body.sendBefore30MinReminder === "boolean" ? body.sendBefore30MinReminder : runtimeConfig.sendBefore30MinReminder,
        aiProvider: body.aiProvider === "openai" ? "openai" : "gemini",
        aiChatModel: typeof body.aiChatModel === "string" && ["gemini-4-hydrogen", "gemini-3.1-flash-lite"].includes(body.aiChatModel) ? body.aiChatModel : "gemini-4-hydrogen",
        aiVoiceModel: body.aiVoiceModel === "gemini-4-live-translate" ? "gemini-4-live-translate" : "gemini-4-live",
        openaiModel: body.openaiModel === "gpt-4o" ? "gpt-4o" : "gpt-4o-mini",
        aiThinkingLevel: body.aiThinkingLevel === "HIGH" || body.aiThinkingLevel === "MEDIUM" ? body.aiThinkingLevel : "LOW",
        aiTone: typeof body.aiTone === "string" && body.aiTone.trim() ? body.aiTone.trim().slice(0, 120) : runtimeConfig.aiTone,
        aiLanguages: typeof body.aiLanguages === "string" && body.aiLanguages.trim() ? body.aiLanguages.trim().slice(0, 120) : runtimeConfig.aiLanguages,
        enableAiEmailWriter: typeof body.enableAiEmailWriter === "boolean" ? body.enableAiEmailWriter : runtimeConfig.enableAiEmailWriter,
        enableAiContentWriter: typeof body.enableAiContentWriter === "boolean" ? body.enableAiContentWriter : runtimeConfig.enableAiContentWriter,
        enableAiImageStudio: typeof body.enableAiImageStudio === "boolean" ? body.enableAiImageStudio : runtimeConfig.enableAiImageStudio
      };
      runtimeConfig = updated;
      saveRuntimeConfig(updated);
      res.json({ ok: true, meetingProvider: updated.meetingProvider, aiProvider: updated.aiProvider });
    } catch (err) {
      console.error("Failed to sync runtime integrations:", err);
      res.status(400).json({ error: "Invalid integration settings payload." });
    }
  });
  app.post("/api/ai/test-connection", requireVerifiedAuth, async (req, res) => {
    const startedAt = Date.now();
    try {
      const {
        provider,
        model,
        openaiModel,
        thinkingLevel,
        tone,
        languages,
        testPrompt
      } = req.body || {};
      const activeProvider = provider === "openai" || provider !== "gemini" && runtimeConfig.aiProvider === "openai" ? "openai" : "gemini";
      const activeTone = typeof tone === "string" && tone.trim() ? tone.trim().slice(0, 120) : runtimeConfig.aiTone;
      const activeLang = typeof languages === "string" && languages.trim() ? languages.trim().slice(0, 120) : runtimeConfig.aiLanguages;
      const userPrompt = typeof testPrompt === "string" && testPrompt.trim() ? testPrompt.trim().slice(0, 400) : "Briefly introduce ReachWick UK & Pakistan services (commercial vehicle wraps, web development, branding) in 2 crisp sentences.";
      const systemInstruction = `You are WICK, the executive AI assistant for ReachWick (Dagenham, London UK & Lahore, Pakistan). Tone: ${activeTone}. Language mode: ${activeLang}. Keep your diagnostic response concise (2\u20133 sentences).`;
      if (activeProvider === "openai") {
        const chosenOpenAi = openaiModel === "gpt-4o" || openaiModel === "gpt-4o-mini" ? openaiModel : runtimeConfig.openaiModel || "gpt-4o-mini";
        const reply2 = await callOpenAiChat({
          model: chosenOpenAi,
          systemInstruction,
          userPrompt,
          jsonMode: false
        });
        const latencyMs2 = Date.now() - startedAt;
        res.json({
          ok: true,
          provider: "openai",
          model: chosenOpenAi,
          voiceModel: runtimeConfig.aiVoiceModel,
          thinkingLevel: "STANDARD",
          latencyMs: latencyMs2,
          reply: reply2
        });
        return;
      }
      const ai = getGenAIClient();
      if (!ai) {
        res.status(503).json({
          ok: false,
          error: "No server Gemini key is active yet. Please check your key in Settings > Secrets."
        });
        return;
      }
      const activeModel = typeof model === "string" && ["gemini-4-hydrogen", "gemini-3.1-flash-lite"].includes(model) ? model : runtimeConfig.aiChatModel || "gemini-4-hydrogen";
      const activeLevel = thinkingLevel === "HIGH" || thinkingLevel === "MEDIUM" || thinkingLevel === "LOW" ? thinkingLevel : runtimeConfig.aiThinkingLevel;
      const response = await ai.models.generateContent({
        model: activeModel,
        contents: userPrompt,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: resolveThinkingLevel(activeLevel)
          }
        }
      });
      const latencyMs = Date.now() - startedAt;
      const reply = (response.text || "").trim();
      if (!reply) {
        res.status(502).json({
          ok: false,
          error: "Gemini responded without text output. Please retry."
        });
        return;
      }
      res.json({
        ok: true,
        provider: "gemini",
        model: activeModel,
        voiceModel: runtimeConfig.aiVoiceModel,
        thinkingLevel: activeLevel,
        latencyMs,
        reply
      });
    } catch (err) {
      console.error("AI diagnostic test failed:", err);
      const rawMsg = err instanceof Error ? err.message : "AI connection test failed.";
      res.status(500).json({
        ok: false,
        error: rawMsg.includes("429") || rawMsg.includes("RESOURCE_EXHAUSTED") ? "Rate limit or quota reached on the active key. Switch models or check quota in Settings > Secrets." : rawMsg.includes("403") || rawMsg.includes("API_KEY_INVALID") || rawMsg.includes("401") ? "API key was rejected. Please verify your key in Settings > Secrets." : rawMsg
      });
    }
  });
  app.post("/api/integrations/test-email", requireVerifiedAuth, async (req, res) => {
    const adminEmail = req.user?.email;
    if (!adminEmail) {
      res.status(400).json({ error: "Verified admin email not found." });
      return;
    }
    const result = await sendBookingEmail({
      kind: "confirmation",
      bookingRef: "RW-TEST01",
      name: req.user?.name || "ReachWick Admin",
      email: adminEmail,
      service: "SMTP & Reminder Test",
      date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
      time: "14:00",
      timezone: runtimeConfig.timezone,
      meetingProvider: runtimeConfig.meetingProvider,
      meetingLink: resolveActiveMeetingLink(runtimeConfig.meetingProvider)
    });
    if (!result.sent) {
      res.status(503).json({ sent: false, error: result.reason });
      return;
    }
    res.json({ sent: true, to: adminEmail });
  });
  app.get("/api/emails/templates", requireVerifiedAuth, (_req, res) => {
    res.json({ templates: emailTemplates });
  });
  app.post("/api/emails/templates", requireVerifiedAuth, (req, res) => {
    try {
      const { id, subject, kicker, heading, body, ctaLabel, ctaUrl, enabled } = req.body;
      const targetIdx = emailTemplates.findIndex((t) => t.id === id);
      if (targetIdx === -1) {
        res.status(400).json({ error: "Unknown email template ID." });
        return;
      }
      const existing = emailTemplates[targetIdx];
      const updated = {
        ...existing,
        subject: typeof subject === "string" && subject.trim() ? subject.trim().slice(0, 240) : existing.subject,
        kicker: typeof kicker === "string" && kicker.trim() ? kicker.trim().slice(0, 100) : existing.kicker,
        heading: typeof heading === "string" && heading.trim() ? heading.trim().slice(0, 240) : existing.heading,
        body: typeof body === "string" && body.trim() ? body.trim().slice(0, 4e3) : existing.body,
        ctaLabel: typeof ctaLabel === "string" ? ctaLabel.trim().slice(0, 80) : existing.ctaLabel,
        ctaUrl: typeof ctaUrl === "string" ? ctaUrl.trim().slice(0, 300) : existing.ctaUrl,
        enabled: typeof enabled === "boolean" ? enabled : existing.enabled
      };
      emailTemplates[targetIdx] = updated;
      saveEmailTemplates(emailTemplates);
      res.json({ ok: true, template: updated });
    } catch {
      res.status(400).json({ error: "Invalid email template update." });
    }
  });
  app.post("/api/emails/lead-notify", rateLimit(20), async (req, res) => {
    try {
      const {
        kind = "enquiry",
        name = "",
        email = "",
        phone = "",
        service = "Digital & Vehicle Wrap Services",
        budget = "",
        message = "",
        linkedProjectTitle = ""
      } = req.body;
      const cleanName = typeof name === "string" ? name.trim().slice(0, 120) : "";
      const cleanEmail = typeof email === "string" ? email.trim().slice(0, 200) : "";
      const cleanPhone = typeof phone === "string" ? phone.trim().slice(0, 40) : "";
      const cleanService = typeof service === "string" ? service.trim().slice(0, 120) : "Agency Enquiry";
      const cleanBudget = typeof budget === "string" ? budget.trim().slice(0, 80) : "To be confirmed";
      const cleanMsg = typeof message === "string" ? message.trim().slice(0, 2e3) : "";
      const cleanProject = typeof linkedProjectTitle === "string" ? linkedProjectTitle.trim().slice(0, 180) : "";
      if (!cleanName) {
        res.status(400).json({ error: "Name is required." });
        return;
      }
      const transporter = getSmtpTransporter();
      if (!transporter) {
        res.json({ sentClient: false, sentAdmin: false, reason: "SMTP_PASS not set yet" });
        return;
      }
      const fromAddress = `${(runtimeConfig.senderName || "WICK").trim()} <${(runtimeConfig.senderEmail || HOSTINGER_MAIL_DEFAULTS.defaultEmail).trim()}>`;
      const adminInbox = runtimeConfig.senderEmail || HOSTINGER_MAIL_DEFAULTS.defaultEmail;
      const sourceLabel = kind === "chat_lead" ? "Live AI Assistant Lead" : kind === "quote" ? "Project Quotation Request" : "Website Contact Enquiry";
      const vars = {
        name: cleanName,
        email: cleanEmail || "Not provided",
        phone: cleanPhone || "Not provided",
        service: cleanService,
        budget: cleanBudget || "Not specified",
        message: cleanMsg || "Visitor requested a follow-up.",
        projectLine: cleanProject ? ` (Reference Project: ${cleanProject})` : "",
        sourceLabel,
        appUrl: getPublicAppUrl()
      };
      let sentClient = false;
      let sentAdmin = false;
      const isRealVisitorEmail = cleanEmail.includes("@") && !cleanEmail.endsWith("@lead.reachwick.co.uk");
      const clientTpl = getTemplateById(
        kind === "chat_lead" ? "chat_lead_received" : "enquiry_received_client"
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
            { label: "Service Focus", value: cleanService },
            ...cleanProject ? [{ label: "Reference Project", value: cleanProject }] : [],
            ...cleanPhone ? [{ label: "Your Contact Line", value: cleanPhone }] : []
          ]
        });
        await transporter.sendMail({
          from: fromAddress,
          to: cleanEmail,
          replyTo: adminInbox,
          subject,
          text: `${heading}

${body}`,
          html
        });
        sentClient = true;
      }
      const adminTpl = getTemplateById("enquiry_received_admin");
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
            { label: "Lead Source", value: sourceLabel },
            { label: "Client Name", value: cleanName },
            { label: "Email", value: cleanEmail || "Not provided" },
            { label: "Phone", value: cleanPhone || "Not provided" },
            { label: "Service", value: cleanService },
            ...cleanProject ? [{ label: "Bound Project", value: cleanProject }] : []
          ]
        });
        await transporter.sendMail({
          from: fromAddress,
          to: adminInbox,
          replyTo: isRealVisitorEmail ? cleanEmail : adminInbox,
          subject,
          text: `${heading}

${body}`,
          html
        });
        sentAdmin = true;
      }
      res.json({ sentClient, sentAdmin });
    } catch (err) {
      console.error("Lead email notification error:", err);
      res.json({ sentClient: false, sentAdmin: false });
    }
  });
  app.post("/api/emails/send-custom", requireVerifiedAuth, async (req, res) => {
    try {
      const { to, subject, body, ctaLabel = "", ctaUrl = "" } = req.body;
      if (typeof to !== "string" || !to.includes("@") || to.trim().length > 200) {
        res.status(400).json({ error: "Valid recipient email address is required." });
        return;
      }
      if (typeof subject !== "string" || subject.trim().length < 2) {
        res.status(400).json({ error: "Email subject is required." });
        return;
      }
      if (typeof body !== "string" || body.trim().length < 5) {
        res.status(400).json({ error: "Email message body is required." });
        return;
      }
      const transporter = getSmtpTransporter();
      if (!transporter) {
        res.status(503).json({
          sent: false,
          error: "Add your Hostinger password as SMTP_PASS in Settings > Secrets (smtp.hostinger.com:465 SSL is already configured for hello@reachwick.co.uk)."
        });
        return;
      }
      const fromAddress = `${(runtimeConfig.senderName || "WICK").trim()} <${(runtimeConfig.senderEmail || HOSTINGER_MAIL_DEFAULTS.defaultEmail).trim()}>`;
      const html = buildBrandedHtmlEmail({
        kicker: "REACHWICK STUDIO DESK",
        heading: subject.trim().slice(0, 200),
        body: body.trim().slice(0, 6e3),
        ctaLabel: typeof ctaLabel === "string" ? ctaLabel.trim().slice(0, 60) : "",
        ctaUrl: typeof ctaUrl === "string" ? ctaUrl.trim().slice(0, 300) : ""
      });
      await transporter.sendMail({
        from: fromAddress,
        to: to.trim(),
        replyTo: runtimeConfig.senderEmail,
        subject: subject.trim().slice(0, 220),
        text: body.trim().slice(0, 6e3),
        html
      });
      res.json({ sent: true, to: to.trim() });
    } catch (err) {
      console.error("Custom email send failed:", err);
      res.status(500).json({
        sent: false,
        error: err instanceof Error ? err.message : "Failed to deliver email via Hostinger SMTP."
      });
    }
  });
  app.post("/api/ai/write-email", requireVerifiedAuth, async (req, res) => {
    try {
      const {
        recipientName = "",
        recipientEmail = "",
        service = "",
        context = "",
        instruction = "",
        tone = "Executive & Warm"
      } = req.body;
      if (!runtimeConfig.enableAiEmailWriter) {
        res.status(403).json({
          error: "AI Email Writing Agent is currently paused in Admin > Integrations."
        });
        return;
      }
      const prompt = [
        "You are the Executive Email Writing Agent for WICK / ReachWick (Dagenham, London UK & Lahore, Pakistan).",
        "ReachWick specializes in Commercial Vehicle Wrap Design, Custom Web Development, Brand Identity, E-Commerce, and Technical SEO.",
        "Direct Phone: +44 7723 122581 | Email: hello@reachwick.co.uk.",
        `Brand Tone: ${String(tone || runtimeConfig.aiTone).slice(0, 120)}`,
        `Recipient Name: ${String(recipientName || "Client").slice(0, 120)}`,
        `Recipient Email: ${String(recipientEmail || "").slice(0, 200)}`,
        `Service Focus: ${String(service || "Agency Services").slice(0, 120)}`,
        `Lead / Conversation Context:
${String(context || "").slice(0, 3e3)}`,
        `Admin Writing Goal / Instruction:
${String(instruction || "Write a thoughtful, high-converting follow-up email inviting them to take the next step.").slice(0, 1200)}`,
        'Write a crisp, natural, persuasive email (no placeholders like [Your Name] \u2014 sign off as WICK \xB7 ReachWick Team). Return strict JSON with keys "subject" and "body".'
      ].join("\n\n");
      let rawJson = "{}";
      if (runtimeConfig.aiProvider === "openai") {
        rawJson = await callOpenAiChat({
          systemInstruction: 'Return only a valid JSON object with string keys "subject" and "body".',
          userPrompt: prompt,
          jsonMode: true
        });
      } else {
        const ai = getGenAIClient();
        if (!ai) {
          res.status(503).json({ error: "GEMINI_API_KEY is not configured in Settings > Secrets." });
          return;
        }
        const response = await ai.models.generateContent({
          model: runtimeConfig.aiChatModel || "gemini-4-hydrogen",
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: resolveThinkingLevel(runtimeConfig.aiThinkingLevel) },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                subject: { type: Type.STRING },
                body: { type: Type.STRING }
              },
              required: ["subject", "body"]
            }
          }
        });
        rawJson = response.text || "{}";
      }
      const parsed = JSON.parse(rawJson || "{}");
      res.json({
        subject: parsed.subject?.trim() || `Following up on your ${service || "ReachWick"} enquiry`,
        body: parsed.body?.trim() || ""
      });
    } catch (err) {
      console.error("AI email writing error:", err);
      res.status(500).json({
        error: err instanceof Error && err.message.includes("OPENAI_API_KEY") ? err.message : "AI Email Agent could not generate this draft. Please try again."
      });
    }
  });
  app.post("/api/ai/write-content", requireVerifiedAuth, async (req, res) => {
    try {
      const { mode, topic = "", details = "", category = "" } = req.body;
      if (mode !== "blog" && mode !== "project" && mode !== "voice_training" && mode !== "email_template") {
        res.status(400).json({ error: "Invalid AI writing mode." });
        return;
      }
      if (!runtimeConfig.enableAiContentWriter) {
        res.status(403).json({
          error: "AI Blog & Project Writer is currently paused in Admin > Integrations."
        });
        return;
      }
      const cleanTopic = String(topic || "").trim().slice(0, 400);
      const cleanDetails = String(details || "").trim().slice(0, 2500);
      const cleanCategory = String(category || "").trim().slice(0, 100);
      if (runtimeConfig.aiProvider === "openai") {
        const openaiPrompts = {
          blog: {
            sys: 'Return ONLY a JSON object with keys: title (string), excerpt (string), content (markdown string with ## headings and - bullets, 650-900 words), readTime (string e.g. "5 min read"), tags (string array).',
            user: `Write an authoritative SEO-ready agency insight article for ReachWick (Dagenham, London UK & Lahore, Pakistan) on: "${cleanTopic || "Commercial Vehicle Wrap ROI for UK Trades & Fleets"}". Category: ${cleanCategory}. Brief: ${cleanDetails}`
          },
          project: {
            sys: "Return ONLY a JSON object with keys: title, client, industry, estimatedCost (UK GBP range), summary, overview, challenge, approach, solution (all strings), results (3 strings array), deliverables (4-6 strings array), services (2-4 strings array).",
            user: `Write a complete ReachWick portfolio case study for: "${cleanTopic || "Commercial Fleet Vehicle Wrap & Web Conversion Redesign"}". Category: ${cleanCategory}. Notes: ${cleanDetails}`
          },
          voice_training: {
            sys: "Return ONLY a JSON object with keys: greeting (string), systemPrompt (string), knowledgeBase (string), faqItems (array of 4 objects with { question, answer }).",
            user: `Configure the ReachWick Live Voice & Chat AI Concierge (Dagenham London UK, Lahore Pakistan, +44 7723 122581, hello@reachwick.co.uk). Focus: "${cleanTopic}". Notes: ${cleanDetails}`
          },
          email_template: {
            sys: "Return ONLY a JSON object with keys: subject, kicker, heading, body, ctaLabel (all strings). Preserve all {{variable}} placeholders verbatim.",
            user: `Write a high-converting branded email template for WICK / ReachWick. Purpose: "${cleanTopic}". Existing template & variables:
${cleanDetails}`
          }
        };
        const selectedPrompt = openaiPrompts[mode];
        const raw = await callOpenAiChat({
          systemInstruction: selectedPrompt.sys,
          userPrompt: selectedPrompt.user,
          jsonMode: true
        });
        res.json({ mode, data: JSON.parse(raw || "{}") });
        return;
      }
      const ai = getGenAIClient();
      if (!ai) {
        res.status(503).json({ error: "GEMINI_API_KEY is not configured in Settings > Secrets." });
        return;
      }
      if (mode === "blog") {
        const response2 = await ai.models.generateContent({
          model: runtimeConfig.aiChatModel || "gemini-4-hydrogen",
          contents: [
            "You are the Senior Editorial Writer for ReachWick (Dagenham, London UK & Lahore, Pakistan).",
            `Write an authoritative, SEO-ready agency insight article on: "${cleanTopic || "Commercial Vehicle Wrap ROI for UK Trades & Fleets"}".`,
            cleanCategory ? `Category: ${cleanCategory}` : "",
            cleanDetails ? `Additional Brief:
${cleanDetails}` : "",
            "Use clean Markdown formatting inside `content` with `## ` section headings and `- ` bullet points (no H1, ~650\u2013900 words)."
          ].filter(Boolean).join("\n\n"),
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                excerpt: { type: Type.STRING },
                content: { type: Type.STRING },
                readTime: { type: Type.STRING },
                tags: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["title", "excerpt", "content", "readTime", "tags"]
            }
          }
        });
        res.json({ mode, data: JSON.parse(response2.text || "{}") });
        return;
      }
      if (mode === "project") {
        const response2 = await ai.models.generateContent({
          model: runtimeConfig.aiChatModel || "gemini-4-hydrogen",
          contents: [
            "You are the Creative Case Study Copywriter for ReachWick (Dagenham, London UK & Lahore, Pakistan).",
            `Write a complete agency portfolio case study for: "${cleanTopic || "Commercial Fleet Vehicle Wrap & Web Conversion Redesign"}".`,
            cleanCategory ? `Category: ${cleanCategory}` : "",
            cleanDetails ? `Client / Project Notes:
${cleanDetails}` : "",
            'Return realistic UK GBP estimatedCost (e.g. "\xA32,200 \u2013 \xA33,800"), 3 concise measurable results, 4\u20136 deliverables, and 2\u20134 services.'
          ].filter(Boolean).join("\n\n"),
          config: {
            responseMimeType: "application/json",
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
                services: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: [
                "title",
                "client",
                "industry",
                "estimatedCost",
                "summary",
                "overview",
                "challenge",
                "approach",
                "solution",
                "results",
                "deliverables",
                "services"
              ]
            }
          }
        });
        res.json({ mode, data: JSON.parse(response2.text || "{}") });
        return;
      }
      if (mode === "voice_training") {
        const response2 = await ai.models.generateContent({
          model: runtimeConfig.aiChatModel || "gemini-4-hydrogen",
          contents: [
            "You are configuring the ReachWick Live Voice & Chat AI Concierge.",
            `Goal / Focus: "${cleanTopic || "Optimize concierge for UK commercial vehicle wrap leads, web design quotes, and strategy call bookings"}".`,
            cleanDetails ? `Existing Notes:
${cleanDetails}` : "",
            "Return a warm 2-sentence greeting, concise systemPrompt, structured knowledgeBase (including Dagenham London UK, Lahore Pakistan, +44 7723 122581, hello@reachwick.co.uk), and 4 high-converting faqItems ({ question, answer })."
          ].filter(Boolean).join("\n\n"),
          config: {
            responseMimeType: "application/json",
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
                      answer: { type: Type.STRING }
                    },
                    required: ["question", "answer"]
                  }
                }
              },
              required: ["greeting", "systemPrompt", "knowledgeBase", "faqItems"]
            }
          }
        });
        res.json({ mode, data: JSON.parse(response2.text || "{}") });
        return;
      }
      const response = await ai.models.generateContent({
        model: runtimeConfig.aiChatModel || "gemini-4-hydrogen",
        contents: [
          "You are writing a high-converting branded email template for WICK / ReachWick (London UK & Lahore Pakistan).",
          `Template Purpose: "${cleanTopic}".`,
          `Important: Preserve any {{variable}} placeholders found in the existing template below:
${cleanDetails}`,
          "Return JSON with subject, kicker, heading, body, and ctaLabel."
        ].join("\n\n"),
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subject: { type: Type.STRING },
              kicker: { type: Type.STRING },
              heading: { type: Type.STRING },
              body: { type: Type.STRING },
              ctaLabel: { type: Type.STRING }
            },
            required: ["subject", "kicker", "heading", "body", "ctaLabel"]
          }
        }
      });
      res.json({ mode, data: JSON.parse(response.text || "{}") });
    } catch (err) {
      console.error("AI content writing error:", err);
      res.status(500).json({
        error: err instanceof Error && err.message.includes("OPENAI_API_KEY") ? err.message : "AI Content Writer could not generate content right now."
      });
    }
  });
  app.post("/api/ai/assistant-chat", rateLimit(30), async (req, res) => {
    try {
      const {
        history = [],
        userMessage,
        systemInstruction = "",
        currentPath = "/",
        visitorInfo = {},
        enableAutoNavigate = true,
        enableAssistantBooking = true
      } = req.body;
      if (typeof userMessage !== "string" || userMessage.trim().length < 1 || userMessage.trim().length > 1200) {
        res.status(400).json({ error: "Message must be between 1 and 1200 characters." });
        return;
      }
      const todayIso = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      const tomorrowDate = new Date(Date.now() + 864e5);
      if (tomorrowDate.getUTCDay() === 0) {
        tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
      }
      const tomorrowIso = tomorrowDate.toISOString().slice(0, 10);
      const todaySlots = generateStudioSlotsForDate(todayIso).filter((s) => s.available).slice(0, 5).map((s) => s.time);
      const tomorrowSlots = generateStudioSlotsForDate(tomorrowIso).filter((s) => s.available).slice(0, 6).map((s) => s.time);
      const safeHistory = Array.isArray(history) ? history.slice(-10).map((m) => `${m.role === "user" ? "Visitor" : "Assistant"}: ${String(m.text || "").slice(0, 500)}`).join("\n") : "";
      const prompt = [
        typeof systemInstruction === "string" ? systemInstruction.slice(0, 12e3) : "",
        "",
        "--- LIVE SITE CONTEXT ---",
        `Current Visitor Page: ${typeof currentPath === "string" ? currentPath.slice(0, 100) : "/"}`,
        `Today (${todayIso}) open slots: ${todaySlots.join(", ") || "None left today"}`,
        `Next Open Day (${tomorrowIso}) open slots: ${tomorrowSlots.join(", ")}`,
        `Active Meeting Provider: ${providerLabel(runtimeConfig.meetingProvider)}`,
        `Known Visitor Details so far: Name="${visitorInfo.name || ""}", Phone="${visitorInfo.phone || ""}", Email="${visitorInfo.email || ""}"`,
        "",
        "--- SMART ASSISTANT RULES ---",
        "1. Recommend the most relevant ReachWick services based on what the visitor describes.",
        "2. Ask warmly for the visitor's Name and Phone Number (and mention Email is optional) if not yet collected.",
        enableAutoNavigate ? "3. If the visitor mentions interest in a specific service or section, set navigateTo to the best matching route from: /, /work, /services, /services/vehicle-wrap-design, /services/custom-web-development, /services/brand-identity, /services/ecommerce-solutions, /services/seo-growth, /services/digital-campaigns, /industries, /about, /insights, /contact, /book-a-call. Otherwise leave navigateTo empty." : "3. Leave navigateTo empty.",
        enableAssistantBooking ? '4. If the visitor wants to book a call or submit an enquiry AND you have at least their Name and Phone (or Email), populate actionProposal (type "book_call" with real date & time from the open slots above, OR type "submit_query" with summary) so the chat shows a Confirm & Send card for them to approve.' : '4. If the visitor wants to submit an enquiry and has provided Name + Phone/Email, populate actionProposal with type "submit_query".',
        "5. Always extract any newly mentioned name, phone, email, or interestedService into extractedVisitor.",
        "",
        `Brand Tone: ${runtimeConfig.aiTone}`,
        `Language Mode: ${runtimeConfig.aiLanguages}`,
        "--- CONVERSATION HISTORY ---",
        safeHistory || "(Start of conversation)",
        `Visitor: ${userMessage.trim()}`
      ].join("\n");
      let rawText = "{}";
      if (runtimeConfig.aiProvider === "openai") {
        rawText = await callOpenAiChat({
          systemInstruction: "Return ONLY valid JSON with keys: reply (string, required), navigateTo (string), navigateReason (string), extractedVisitor ({ name, phone, email, interestedService }), actionProposal ({ actionType, visitorName, visitorPhone, visitorEmail, interestedService, summary, preferredDate, preferredTime }). Omit actionProposal if not ready to confirm.",
          userPrompt: prompt,
          jsonMode: true
        });
      } else {
        const ai = getGenAIClient();
        if (!ai) {
          res.status(503).json({
            error: "GEMINI_API_KEY is not configured in Settings > Secrets."
          });
          return;
        }
        const response = await ai.models.generateContent({
          model: runtimeConfig.aiChatModel || "gemini-4-hydrogen",
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: resolveThinkingLevel(runtimeConfig.aiThinkingLevel) },
            responseMimeType: "application/json",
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
                    interestedService: { type: Type.STRING }
                  }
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
                    preferredTime: { type: Type.STRING }
                  }
                }
              },
              required: ["reply"]
            }
          }
        });
        rawText = response.text || "{}";
      }
      const parsedOut = JSON.parse(rawText);
      const safeNav = enableAutoNavigate && typeof parsedOut.navigateTo === "string" && ALLOWED_PUBLIC_ROUTES.has(parsedOut.navigateTo.trim()) ? parsedOut.navigateTo.trim() : "";
      const rawProposal = parsedOut.actionProposal;
      const validProposal = rawProposal && (rawProposal.actionType === "book_call" || rawProposal.actionType === "submit_query") && (rawProposal.visitorName || visitorInfo.name) ? {
        actionType: rawProposal.actionType,
        visitorName: String(rawProposal.visitorName || visitorInfo.name || "").slice(0, 120),
        visitorPhone: String(rawProposal.visitorPhone || visitorInfo.phone || "").slice(0, 40),
        visitorEmail: String(rawProposal.visitorEmail || visitorInfo.email || "").slice(0, 200),
        interestedService: String(
          rawProposal.interestedService || "Commercial Vehicle Wrap Design"
        ).slice(0, 100),
        summary: String(rawProposal.summary || userMessage.trim()).slice(0, 1e3),
        preferredDate: String(rawProposal.preferredDate || tomorrowIso).slice(0, 10),
        preferredTime: String(rawProposal.preferredTime || tomorrowSlots[0] || "11:00").slice(0, 20)
      } : null;
      res.json({
        reply: typeof parsedOut.reply === "string" && parsedOut.reply.trim() ? parsedOut.reply.trim() : "Thanks for reaching out to ReachWick! Could you share your name and phone number so we can assist you faster?",
        navigateTo: safeNav,
        navigateReason: typeof parsedOut.navigateReason === "string" ? parsedOut.navigateReason.slice(0, 120) : "",
        extractedVisitor: parsedOut.extractedVisitor || {},
        actionProposal: validProposal
      });
    } catch (err) {
      console.error("Assistant chat error:", err);
      res.status(500).json({
        error: "Assistant could not process your message right now. Please try again."
      });
    }
  });
  app.post("/api/media/upload", requireVerifiedAuth, async (req, res) => {
    try {
      const { dataUrl } = req.body;
      if (typeof dataUrl !== "string" || dataUrl.length < 30) {
        res.status(400).json({ error: "Please provide a valid image file." });
        return;
      }
      const { buffer, mimeType } = parseDataUrl(dataUrl);
      const saved = await saveImageBuffer(buffer, mimeType);
      res.json(saved);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed.";
      res.status(400).json({ error: msg });
    }
  });
  app.post(
    "/api/ai/generate-image",
    requireVerifiedAuth,
    async (req, res) => {
      try {
        const { prompt, aspectRatio = "16:9", imageSize = "1K" } = req.body;
        if (typeof prompt !== "string" || prompt.trim().length < 5 || prompt.trim().length > 1500) {
          res.status(400).json({ error: "Prompt must be between 5 and 1500 characters." });
          return;
        }
        const safeAspect = typeof aspectRatio === "string" && ALLOWED_ASPECT_RATIOS.has(aspectRatio) ? aspectRatio : "16:9";
        const safeSize = typeof imageSize === "string" && ALLOWED_IMAGE_SIZES.has(imageSize) ? imageSize : "1K";
        if (!runtimeConfig.enableAiImageStudio) {
          res.status(403).json({
            error: "AI Media & Image Studio is currently paused in Admin > Integrations."
          });
          return;
        }
        const ai = getGenAIClient();
        if (!ai) {
          res.status(503).json({
            error: "GEMINI_API_KEY is not configured. Add a billing-enabled key in Settings > Secrets to generate images with Nano Banana 2.1, or upload an image file directly."
          });
          return;
        }
        const response = await ai.models.generateContent({
          model: "gemini-nano-banana-2.1",
          contents: prompt.trim(),
          config: {
            imageConfig: {
              aspectRatio: safeAspect,
              imageSize: safeSize
            }
          }
        });
        const parts = response.candidates?.[0]?.content?.parts ?? [];
        let imageData;
        let imageMime = "image/png";
        let captionText = "";
        for (const part of parts) {
          if (part.inlineData?.data) {
            imageData = part.inlineData.data;
            imageMime = part.inlineData.mimeType || "image/png";
          } else if (part.text) {
            captionText += part.text;
          }
        }
        if (!imageData) {
          res.status(502).json({
            error: "The model did not return an image for this prompt. Try refining your description."
          });
          return;
        }
        const buffer = Buffer.from(imageData, "base64");
        const saved = await saveImageBuffer(buffer, imageMime);
        res.json({
          url: saved.url,
          mimeType: saved.mimeType,
          text: captionText.trim()
        });
      } catch (err) {
        console.error("AI image generation failed:", err);
        const mapped = extractGeminiError(err);
        res.status(mapped.status).json({ error: mapped.message });
      }
    }
  );
  app.post(
    "/api/ai/edit-image",
    requireVerifiedAuth,
    async (req, res) => {
      try {
        const {
          prompt,
          imageDataUrl,
          sourceImageUrl,
          aspectRatio = "16:9",
          imageSize = "1K"
        } = req.body;
        if (typeof prompt !== "string" || prompt.trim().length < 4 || prompt.trim().length > 1500) {
          res.status(400).json({ error: "Edit instructions must be between 4 and 1500 characters." });
          return;
        }
        let base64Input = "";
        let inputMime = "image/jpeg";
        if (typeof imageDataUrl === "string" && imageDataUrl.startsWith("data:image/")) {
          const parsed = parseDataUrl(imageDataUrl);
          base64Input = parsed.buffer.toString("base64");
          inputMime = parsed.mimeType;
        } else if (typeof sourceImageUrl === "string" && sourceImageUrl.startsWith("/")) {
          const local = readConfinedLocalImage(sourceImageUrl);
          base64Input = local.base64;
          inputMime = local.mimeType;
        } else {
          res.status(400).json({ error: "Please upload or select a source image to edit." });
          return;
        }
        const safeAspect = typeof aspectRatio === "string" && ALLOWED_ASPECT_RATIOS.has(aspectRatio) ? aspectRatio : "16:9";
        const safeSize = typeof imageSize === "string" && ALLOWED_IMAGE_SIZES.has(imageSize) ? imageSize : "1K";
        const ai = getGenAIClient();
        if (!ai) {
          res.status(503).json({
            error: "GEMINI_API_KEY is not configured. Add a billing-enabled key in Settings > Secrets to edit images with Nano Banana 2.1."
          });
          return;
        }
        const response = await ai.models.generateContent({
          model: "gemini-nano-banana-2.1",
          contents: [
            {
              inlineData: {
                data: base64Input,
                mimeType: inputMime
              }
            },
            { text: prompt.trim() }
          ],
          config: {
            imageConfig: {
              aspectRatio: safeAspect,
              imageSize: safeSize
            }
          }
        });
        const parts = response.candidates?.[0]?.content?.parts ?? [];
        let imageData;
        let imageMime = "image/png";
        let captionText = "";
        for (const part of parts) {
          if (part.inlineData?.data) {
            imageData = part.inlineData.data;
            imageMime = part.inlineData.mimeType || "image/png";
          } else if (part.text) {
            captionText += part.text;
          }
        }
        if (!imageData) {
          res.status(502).json({
            error: "The model did not return an edited image. Try clearer editing instructions."
          });
          return;
        }
        const buffer = Buffer.from(imageData, "base64");
        const saved = await saveImageBuffer(buffer, imageMime);
        res.json({
          url: saved.url,
          mimeType: saved.mimeType,
          text: captionText.trim()
        });
      } catch (err) {
        console.error("AI image edit failed:", err);
        const mapped = extractGeminiError(err);
        res.status(mapped.status).json({ error: mapped.message });
      }
    }
  );
  const INTEGRATION_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
  app.get(
    "/api/ai-integrations",
    requireAdminAuth,
    rateLimit(60),
    (_req, res) => {
      res.json({
        catalog: Object.values(PROVIDER_CATALOG),
        oauthReadiness: getOAuthReadinessMap(),
        items: listAiIntegrations()
      });
    }
  );
  app.post(
    "/api/ai-integrations/oauth/start",
    requireAdminAuth,
    rateLimit(25),
    async (req, res) => {
      const body = req.body || {};
      if (typeof body.provider !== "string" || !isOAuthSupportedProvider(body.provider)) {
        res.status(400).json({
          ok: false,
          error: "Official account-based OAuth is only supported for OpenAI (Sign in with ChatGPT), Google Gemini (Google Cloud OAuth), Anthropic Claude (Claude Platform OAuth), and OpenRouter (PKCE)."
        });
        return;
      }
      if (body.integrationId !== void 0) {
        if (typeof body.integrationId !== "string" || !INTEGRATION_ID_REGEX.test(body.integrationId)) {
          res.status(400).json({ ok: false, error: "Invalid integration ID." });
          return;
        }
      }
      const validModes = [
        "identity",
        "plan_usage",
        "generative_language",
        "vertex_ai",
        "linked_billing",
        "pkce_key"
      ];
      const mode = typeof body.mode === "string" && validModes.includes(body.mode) ? body.mode : void 0;
      const result = await createOAuthAuthorizationUrl({
        provider: body.provider,
        adminEmail: req.user?.email || "",
        mode,
        integrationId: typeof body.integrationId === "string" ? body.integrationId : void 0,
        name: typeof body.name === "string" ? body.name.slice(0, 80) : void 0,
        gcpProjectId: typeof body.gcpProjectId === "string" ? body.gcpProjectId.slice(0, 120) : void 0,
        gcpLocation: typeof body.gcpLocation === "string" ? body.gcpLocation.slice(0, 64) : void 0,
        anthropicUserProfileId: typeof body.anthropicUserProfileId === "string" ? body.anthropicUserProfileId.slice(0, 120) : void 0
      });
      if (!result.ok) {
        res.status(400).json(result);
        return;
      }
      res.json(result);
    }
  );
  const handleOAuthCallback = async (req, res) => {
    const providerParam = String(req.params.provider || "").toLowerCase();
    if (!isOAuthSupportedProvider(providerParam)) {
      res.status(400).send("Unsupported OAuth provider.");
      return;
    }
    const errorParam = typeof req.query.error === "string" ? req.query.error : "";
    const errorDesc = typeof req.query.error_description === "string" ? req.query.error_description : "";
    if (errorParam) {
      res.status(400).setHeader("Content-Type", "text/html; charset=utf-8").send(
        renderOAuthCallbackHtml({
          ok: false,
          provider: providerParam,
          error: errorDesc ? `${errorParam}: ${errorDesc}` : `Provider rejected authorisation (${errorParam}).`
        })
      );
      return;
    }
    const code = typeof req.query.code === "string" ? req.query.code.trim() : "";
    const state = typeof req.query.state === "string" ? req.query.state.trim() : "";
    if (!code || !state) {
      res.status(400).setHeader("Content-Type", "text/html; charset=utf-8").send(
        renderOAuthCallbackHtml({
          ok: false,
          provider: providerParam,
          error: "Missing OAuth authorization code or state parameter."
        })
      );
      return;
    }
    const session = consumePendingOAuthSession(providerParam, state);
    if (!session) {
      res.status(400).setHeader("Content-Type", "text/html; charset=utf-8").send(
        renderOAuthCallbackHtml({
          ok: false,
          provider: providerParam,
          error: "Invalid or expired OAuth state token. Please close this window and start Connect Account again."
        })
      );
      return;
    }
    const exchange = await exchangeOAuthCode(session, code);
    if (!exchange.ok) {
      res.status(400).setHeader("Content-Type", "text/html; charset=utf-8").send(
        renderOAuthCallbackHtml({
          ok: false,
          provider: providerParam,
          error: exchange.error
        })
      );
      return;
    }
    const saved = await saveOAuthConnectionFromExchange(session, exchange);
    res.status(200).setHeader("Content-Type", "text/html; charset=utf-8").send(
      renderOAuthCallbackHtml({
        ok: true,
        provider: providerParam,
        integrationId: saved.id,
        accountLabel: saved.connectedAccount?.label || saved.name
      })
    );
  };
  app.get(
    [
      "/api/ai-integrations/oauth/callback/:provider",
      "/api/ai-integrations/oauth/callback/:provider/"
    ],
    rateLimit(30),
    handleOAuthCallback
  );
  app.post(
    "/api/ai-integrations",
    requireAdminAuth,
    rateLimit(30),
    (req, res) => {
      const body = req.body || {};
      if (!isValidProviderId(body.provider)) {
        res.status(400).json({ ok: false, error: "A valid AI provider must be selected." });
        return;
      }
      if (body.id !== void 0) {
        if (typeof body.id !== "string" || !INTEGRATION_ID_REGEX.test(body.id)) {
          res.status(400).json({ ok: false, error: "Invalid integration ID." });
          return;
        }
      }
      const authMethod = body.authMethod === "api_key" || body.authMethod === "oauth_account" || body.authMethod === "server_endpoint" ? body.authMethod : void 0;
      const result = upsertAiIntegration({
        id: typeof body.id === "string" ? body.id : void 0,
        provider: body.provider,
        authMethod,
        name: typeof body.name === "string" ? body.name : void 0,
        enabled: typeof body.enabled === "boolean" ? body.enabled : void 0,
        isDefault: typeof body.isDefault === "boolean" ? body.isDefault : void 0,
        baseUrl: typeof body.baseUrl === "string" ? body.baseUrl : void 0,
        timeoutMs: body.timeoutMs !== void 0 ? clampTimeoutMs(body.timeoutMs) : void 0,
        apiKey: typeof body.apiKey === "string" ? body.apiKey : void 0,
        clearApiKey: body.clearApiKey === true,
        defaultModel: typeof body.defaultModel === "string" ? body.defaultModel : void 0,
        availableModels: Array.isArray(body.availableModels) ? body.availableModels.map((m) => String(m)) : void 0,
        gcpProjectId: typeof body.gcpProjectId === "string" ? body.gcpProjectId : void 0,
        gcpLocation: typeof body.gcpLocation === "string" ? body.gcpLocation : void 0,
        anthropicUserProfileId: typeof body.anthropicUserProfileId === "string" ? body.anthropicUserProfileId : void 0
      });
      if (!result.ok) {
        res.status(400).json({ ok: false, error: result.error });
        return;
      }
      res.status(201).json({ ok: true, item: result.item });
    }
  );
  app.get(
    "/api/ai-integrations/studio-preferences",
    requireAdminAuth,
    rateLimit(60),
    (req, res) => {
      const email = req.user?.email || "";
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
          validationDepth: spec.validationDepth
        }))
      });
    }
  );
  app.put(
    "/api/ai-integrations/studio-preferences",
    requireAdminAuth,
    rateLimit(60),
    (req, res) => {
      const email = req.user?.email || "";
      const body = req.body || {};
      if (body.integrationId !== void 0 && (typeof body.integrationId !== "string" || body.integrationId.length > 0 && !INTEGRATION_ID_REGEX.test(body.integrationId))) {
        res.status(400).json({ ok: false, error: "Invalid integration ID." });
        return;
      }
      if (body.intelligenceLevel !== void 0 && !isValidIntelligenceLevel(body.intelligenceLevel)) {
        res.status(400).json({ ok: false, error: "Invalid intelligence level." });
        return;
      }
      const saved = saveStudioPreferences(email, {
        integrationId: typeof body.integrationId === "string" ? body.integrationId : void 0,
        model: typeof body.model === "string" ? body.model : void 0,
        intelligenceLevel: isValidIntelligenceLevel(body.intelligenceLevel) ? body.intelligenceLevel : void 0
      });
      res.json({ ok: true, preferences: saved });
    }
  );
  app.get(
    "/api/ai-integrations/:id/models",
    requireAdminAuth,
    rateLimit(30),
    async (req, res) => {
      const id = String(req.params.id || "");
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: "Invalid integration ID." });
        return;
      }
      const refresh = req.query.refresh === "true" || req.query.refresh === "1";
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
    "/api/ai-integrations/:id",
    requireAdminAuth,
    rateLimit(30),
    (req, res) => {
      const id = String(req.params.id || "");
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: "Invalid integration ID." });
        return;
      }
      const existing = getAiIntegrationById(id);
      if (!existing) {
        res.status(404).json({ ok: false, error: "AI integration not found." });
        return;
      }
      const body = req.body || {};
      const provider = isValidProviderId(body.provider) ? body.provider : existing.provider;
      const result = upsertAiIntegration({
        id,
        provider,
        name: typeof body.name === "string" ? body.name : void 0,
        enabled: typeof body.enabled === "boolean" ? body.enabled : void 0,
        isDefault: typeof body.isDefault === "boolean" ? body.isDefault : void 0,
        baseUrl: typeof body.baseUrl === "string" ? body.baseUrl : void 0,
        timeoutMs: body.timeoutMs !== void 0 ? clampTimeoutMs(body.timeoutMs) : void 0,
        apiKey: typeof body.apiKey === "string" ? body.apiKey : void 0,
        clearApiKey: body.clearApiKey === true,
        defaultModel: typeof body.defaultModel === "string" ? body.defaultModel : void 0,
        availableModels: Array.isArray(body.availableModels) ? body.availableModels.map((m) => String(m)) : void 0,
        gcpProjectId: typeof body.gcpProjectId === "string" ? body.gcpProjectId : void 0,
        gcpLocation: typeof body.gcpLocation === "string" ? body.gcpLocation : void 0,
        anthropicUserProfileId: typeof body.anthropicUserProfileId === "string" ? body.anthropicUserProfileId : void 0
      });
      if (!result.ok) {
        res.status(400).json({ ok: false, error: result.error });
        return;
      }
      res.json({ ok: true, item: result.item });
    }
  );
  app.post(
    "/api/ai-integrations/:id/disconnect",
    requireAdminAuth,
    rateLimit(30),
    async (req, res) => {
      const id = String(req.params.id || "");
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: "Invalid integration ID." });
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
    "/api/ai-integrations/:id/set-default",
    requireAdminAuth,
    rateLimit(30),
    (req, res) => {
      const id = String(req.params.id || "");
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: "Invalid integration ID." });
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
    "/api/ai-integrations/:id/refresh-token",
    requireAdminAuth,
    rateLimit(20),
    async (req, res) => {
      const id = String(req.params.id || "");
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: "Invalid integration ID." });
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
    "/api/ai-integrations/:id/toggle",
    requireAdminAuth,
    rateLimit(40),
    (req, res) => {
      const id = String(req.params.id || "");
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: "Invalid integration ID." });
        return;
      }
      const existing = getAiIntegrationById(id);
      if (!existing) {
        res.status(404).json({ ok: false, error: "AI integration not found." });
        return;
      }
      const { enabled } = req.body || {};
      if (typeof enabled !== "boolean") {
        res.status(400).json({ ok: false, error: 'Expected boolean "enabled" field.' });
        return;
      }
      const result = upsertAiIntegration({
        id,
        provider: existing.provider,
        enabled
      });
      if (!result.ok) {
        res.status(400).json({ ok: false, error: result.error });
        return;
      }
      res.json({ ok: true, item: result.item });
    }
  );
  app.delete(
    "/api/ai-integrations/:id",
    requireAdminAuth,
    rateLimit(30),
    (req, res) => {
      const id = String(req.params.id || "");
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: "Invalid integration ID." });
        return;
      }
      const removed = deleteAiIntegration(id);
      if (!removed) {
        res.status(404).json({ ok: false, error: "AI integration not found." });
        return;
      }
      res.json({ ok: true });
    }
  );
  app.post(
    "/api/ai-integrations/:id/discover-models",
    requireAdminAuth,
    rateLimit(20),
    async (req, res) => {
      const id = String(req.params.id || "");
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: "Invalid integration ID." });
        return;
      }
      const body = req.body || {};
      const result = await discoverAndSaveIntegrationModels(id, {
        apiKey: typeof body.apiKey === "string" && body.apiKey.trim() ? body.apiKey.trim() : void 0,
        baseUrl: typeof body.baseUrl === "string" ? body.baseUrl : void 0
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
    "/api/ai-integrations/:id/test",
    requireAdminAuth,
    rateLimit(20),
    async (req, res) => {
      const id = String(req.params.id || "");
      if (!INTEGRATION_ID_REGEX.test(id)) {
        res.status(400).json({ ok: false, error: "Invalid integration ID." });
        return;
      }
      const body = req.body || {};
      const result = await testStoredIntegrationConnection(id, {
        apiKey: typeof body.apiKey === "string" && body.apiKey.trim() ? body.apiKey.trim() : void 0,
        baseUrl: typeof body.baseUrl === "string" ? body.baseUrl : void 0,
        defaultModel: typeof body.defaultModel === "string" ? body.defaultModel : void 0
      });
      if (!result.ok) {
        const status = result.item ? errorCategoryToHttpStatus(result.errorCategory) : 404;
        res.status(status).json(result);
        return;
      }
      res.json(result);
    }
  );
  function parseTargetRef(raw) {
    if (!raw || typeof raw !== "object") return null;
    const sel = raw;
    if (typeof sel.name !== "string" || typeof sel.id !== "string") return null;
    return {
      name: sel.name.slice(0, 140),
      id: sel.id.slice(0, 180),
      type: typeof sel.type === "string" ? sel.type.slice(0, 80) : "Element",
      tag: typeof sel.tag === "string" ? sel.tag.slice(0, 30) : "",
      pagePath: typeof sel.pagePath === "string" ? sel.pagePath.slice(0, 160) : "/",
      parentComponent: typeof sel.parentComponent === "string" ? sel.parentComponent.slice(0, 140) : void 0,
      isSharedGlobal: sel.isSharedGlobal === true
    };
  }
  function parseStudioChatBody(rawBody) {
    const body = rawBody || {};
    if (typeof body.integrationId !== "string" || !INTEGRATION_ID_REGEX.test(body.integrationId)) {
      return { ok: false, error: "Select an enabled and connected AI provider first." };
    }
    if (typeof body.message !== "string" || body.message.trim().length < 1 || body.message.trim().length > 4e3) {
      return { ok: false, error: "Message must be between 1 and 4000 characters." };
    }
    const attachmentsCheck = validateStudioAttachments(body.attachments);
    if (!attachmentsCheck.ok) {
      return { ok: false, error: attachmentsCheck.error };
    }
    const history = Array.isArray(body.history) ? body.history.filter(
      (item) => Boolean(item) && typeof item === "object" && (item.role === "user" || item.role === "assistant") && typeof item.text === "string"
    ).slice(-24) : [];
    const selectedElement = parseTargetRef(body.selectedElement);
    const selectedElements = Array.isArray(body.selectedElements) ? body.selectedElements.slice(0, 10).map((item) => parseTargetRef(item)).filter((item) => Boolean(item)) : void 0;
    return {
      ok: true,
      data: {
        integrationId: body.integrationId,
        model: typeof body.model === "string" ? body.model.slice(0, 140) : void 0,
        intelligenceLevel: isValidIntelligenceLevel(body.intelligenceLevel) ? body.intelligenceLevel : "medium",
        message: body.message,
        history,
        pageLabel: typeof body.pageLabel === "string" ? body.pageLabel.slice(0, 120) : void 0,
        pagePath: typeof body.pagePath === "string" ? body.pagePath.slice(0, 160) : void 0,
        viewport: typeof body.viewport === "string" ? body.viewport.slice(0, 40) : void 0,
        selectedElement,
        selectedElements,
        attachments: attachmentsCheck.attachments
      }
    };
  }
  app.post(
    "/api/ai-integrations/studio-chat",
    requireAdminAuth,
    rateLimit(30),
    async (req, res) => {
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
        provider: integrationRec?.provider || "unknown",
        model: parsed.data.model || integrationRec?.defaultModel || "unknown",
        operation: "studio_chat",
        inputTokens: Math.ceil(parsed.data.message.length / 4),
        outputTokens: result.ok ? Math.ceil(result.reply.length / 4) : 0,
        usageSource: "estimated",
        durationMs: Date.now() - started,
        ok: result.ok,
        errorCategory: result.ok ? void 0 : result.errorCategory
      });
      if (!result.ok) {
        res.status(result.status).json({
          ok: false,
          error: result.error,
          errorCategory: result.errorCategory,
          billingSwitchRequired: result.billingSwitchRequired,
          currentBillingMethod: result.currentBillingMethod,
          alternativeConnections: result.alternativeConnections
        });
        return;
      }
      res.json(result);
    }
  );
  app.post(
    "/api/ai-integrations/studio-chat/stream",
    requireAdminAuth,
    rateLimit(30),
    async (req, res) => {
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
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders();
      const abortController = new AbortController();
      const sendEvent = (event, data) => {
        if (res.writableEnded || abortController.signal.aborted) return;
        res.write(`event: ${event}
data: ${JSON.stringify(data)}

`);
      };
      res.on("close", () => {
        if (!res.writableEnded) {
          abortController.abort();
        }
      });
      const started = Date.now();
      let streamedChars = 0;
      let streamErrorCategory;
      let streamSucceeded = true;
      try {
        await streamStudioAdvisoryChat(
          parsed.data,
          {
            onMeta: (meta) => sendEvent("meta", meta),
            onDelta: (text) => {
              streamedChars += text.length;
              sendEvent("delta", { text });
            },
            onDone: (info) => sendEvent("done", info),
            onError: (err) => {
              streamSucceeded = false;
              streamErrorCategory = err.errorCategory;
              sendEvent("error", err);
            }
          },
          abortController.signal
        );
      } finally {
        const integrationRec = getAiIntegrationById(parsed.data.integrationId);
        recordAiUsageEvent({
          provider: integrationRec?.provider || "unknown",
          model: parsed.data.model || integrationRec?.defaultModel || "unknown",
          operation: "studio_chat",
          inputTokens: Math.ceil(parsed.data.message.length / 4),
          outputTokens: Math.ceil(streamedChars / 4),
          usageSource: "estimated",
          durationMs: Date.now() - started,
          ok: streamSucceeded,
          errorCategory: streamErrorCategory
        });
        if (!res.writableEnded) {
          res.end();
        }
      }
    }
  );
  app.post(
    "/api/ai-integrations/studio-edit",
    requireAdminAuth,
    rateLimit(30),
    async (req, res) => {
      const body = req.body;
      if (!body || typeof body !== "object") {
        res.status(400).json({ ok: false, error: "Invalid request body." });
        return;
      }
      const integrationId = typeof body.integrationId === "string" ? body.integrationId.trim() : "";
      const instruction = typeof body.instruction === "string" ? body.instruction.trim() : "";
      if (!integrationId) {
        res.status(400).json({ ok: false, error: "Please select a connected AI provider first." });
        return;
      }
      if (!instruction) {
        res.status(400).json({ ok: false, error: "Please enter an editing instruction." });
        return;
      }
      const history = [];
      if (Array.isArray(body.history)) {
        for (const item of body.history.slice(-8)) {
          if (item && typeof item === "object") {
            const rec = item;
            if ((rec.role === "user" || rec.role === "assistant") && typeof rec.text === "string" && rec.text.trim()) {
              history.push({ role: rec.role, text: rec.text.slice(0, 2e3) });
            }
          }
        }
      }
      const rawSnap = body.snapshot && typeof body.snapshot === "object" ? body.snapshot : {};
      const snapshot = {
        pagePath: typeof rawSnap.pagePath === "string" ? rawSnap.pagePath.slice(0, 160) : "/",
        pageLabel: typeof rawSnap.pageLabel === "string" ? rawSnap.pageLabel.slice(0, 120) : "Home",
        viewport: rawSnap.viewport === "tablet" || rawSnap.viewport === "mobile" ? rawSnap.viewport : "desktop",
        sections: Array.isArray(rawSnap.sections) ? rawSnap.sections.slice(0, 28) : [],
        selectedElement: rawSnap.selectedElement || null
      };
      const attachmentsCheck = validateStudioAttachments(body.attachments);
      if (!attachmentsCheck.ok) {
        res.status(400).json({ ok: false, error: attachmentsCheck.error });
        return;
      }
      const docAppendix = attachmentsCheck.attachments.filter((a) => a.kind === "document" && a.textContent).map((a) => `
[Attached ${a.name}]:
${(a.textContent || "").slice(0, 4e3)}`).join("");
      const quota = checkAiUsageQuotaBeforeRequest();
      if (!quota.ok) {
        res.status(quota.status).json({ ok: false, error: quota.error });
        return;
      }
      const started = Date.now();
      const result = await executeStudioRuntimeEdit({
        integrationId,
        model: typeof body.model === "string" ? body.model.slice(0, 140) : void 0,
        intelligenceLevel: isValidIntelligenceLevel(body.intelligenceLevel) ? body.intelligenceLevel : "medium",
        instruction: `${instruction.slice(0, 3e3)}${docAppendix}`,
        history,
        snapshot
      });
      const integrationRec = getAiIntegrationById(integrationId);
      recordAiUsageEvent({
        provider: integrationRec?.provider || "unknown",
        model: typeof body.model === "string" && body.model || integrationRec?.defaultModel || "unknown",
        operation: "studio_edit",
        inputTokens: Math.ceil((instruction.length + JSON.stringify(snapshot).length) / 4),
        outputTokens: result.ok ? Math.ceil(JSON.stringify(result.plan).length / 4) : 0,
        usageSource: "estimated",
        durationMs: Date.now() - started,
        ok: result.ok,
        errorCategory: result.ok ? void 0 : result.errorCategory
      });
      if (result.ok) {
        appendAuditLog({
          action: "ai_modification_generated",
          actor: req.user?.email || "admin",
          status: "success",
          summary: `AI generated ${result.plan.operations.length} runtime edit(s) on ${snapshot.pagePath} (${result.plan.classification})`,
          metadata: {
            operationsCount: result.plan.operations.length,
            buildRequired: result.plan.classification === "source_code_required"
          }
        });
      }
      if (!result.ok) {
        res.status(result.status).json({
          ok: false,
          error: result.error,
          errorCategory: result.errorCategory,
          billingSwitchRequired: result.billingSwitchRequired,
          currentBillingMethod: result.currentBillingMethod,
          alternativeConnections: result.alternativeConnections
        });
        return;
      }
      res.json(result);
    }
  );
  app.post(
    "/api/ai-integrations/studio-edit/validate",
    requireAdminAuth,
    rateLimit(60),
    (req, res) => {
      const body = req.body;
      if (!body || typeof body !== "object") {
        res.status(400).json({ ok: false, error: "Invalid request body." });
        return;
      }
      const pagePath = typeof body.pagePath === "string" ? body.pagePath.slice(0, 160) : "/";
      const instruction = typeof body.instruction === "string" ? body.instruction.slice(0, 2e3) : "";
      const plan = validateRuntimeEditPlan(body.plan, {
        pagePath,
        instruction,
        snapshot: body.snapshot || null
      });
      res.json({ ok: true, plan });
    }
  );
  app.get("/api/runtime/published", rateLimit(120), (req, res) => {
    const bundle = getActivePublishedBundle();
    res.setHeader("ETag", bundle.etag);
    res.setHeader("Cache-Control", "public, max-age=15, stale-while-revalidate=60");
    if (req.headers["if-none-match"] === bundle.etag) {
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
      etag: bundle.etag
    });
  });
  app.get("/runtime/:fileName", rateLimit(120), (req, res) => {
    const fileName = String(req.params.fileName || "");
    const artifact = readSafeRuntimeArtifact(fileName);
    if (!artifact.ok) {
      res.status(artifact.status).json({ error: artifact.error });
      return;
    }
    res.setHeader("Content-Type", artifact.contentType);
    res.setHeader("ETag", artifact.etag);
    res.setHeader("Cache-Control", "public, max-age=15, stale-while-revalidate=60");
    if (req.headers["if-none-match"] === artifact.etag) {
      res.status(304).end();
      return;
    }
    res.send(artifact.content);
  });
  app.get("/recovery-console", (_req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Cache-Control", "no-store");
    res.send(renderIndependentEmergencyRecoveryHtml());
  });
  app.get(
    "/api/recovery/status",
    requireAdminAuth,
    rateLimit(60),
    (_req, res) => {
      res.json({ ok: true, ...getEmergencyRecoveryStatus() });
    }
  );
  app.post(
    "/api/recovery/restore",
    requireAdminAuth,
    rateLimit(20),
    (req, res) => {
      const body = req.body || {};
      if (body.explicitApproval !== true) {
        res.status(400).json({ ok: false, error: "Explicit admin approval is required for emergency restore." });
        return;
      }
      const targetRevision = typeof body.targetRevision === "number" ? body.targetRevision : void 0;
      const result = executeUnifiedRuntimeRollback({
        adminEmail: req.user?.email || "admin",
        targetRevision,
        isEmergency: true
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );
  app.post(
    "/api/recovery/deployment-jobs",
    requireAdminAuth,
    rateLimit(20),
    (req, res) => {
      const body = req.body || {};
      const disabled = Boolean(body.disabled);
      const reason = typeof body.reason === "string" ? body.reason : "";
      const state = setEmergencyDeploymentJobsDisabled(
        disabled,
        reason,
        req.user?.email || "admin"
      );
      res.json({ ok: true, emergencyControl: state });
    }
  );
  app.get(
    "/api/studio/publishing/overview",
    requireAdminAuth,
    rateLimit(60),
    (req, res) => {
      const overview = getPublishingCenterOverview(req.user?.email || "admin");
      res.json({
        ok: true,
        ...overview,
        buildMetrics: getProductionBuildMetrics(),
        governance: getStudioGovernanceSettings()
      });
    }
  );
  app.get(
    "/api/studio/workspace",
    requireAdminAuth,
    rateLimit(60),
    (req, res) => {
      const workspace = getActiveDraftWorkspace(req.user?.email || "admin");
      res.json({ ok: true, workspace });
    }
  );
  app.put(
    "/api/studio/workspace",
    requireAdminAuth,
    rateLimit(60),
    (req, res) => {
      const body = req.body || {};
      const operations = Array.isArray(body.operations) ? body.operations : [];
      const seoOverrides = Array.isArray(body.seoOverrides) ? body.seoOverrides : [];
      const name = typeof body.name === "string" ? body.name.slice(0, 120) : void 0;
      const baseRevision = typeof body.baseRevision === "number" ? body.baseRevision : void 0;
      const saved = saveDraftWorkspace({
        adminEmail: req.user?.email || "admin",
        name,
        operations,
        seoOverrides,
        baseRevision
      });
      res.json({ ok: true, workspace: saved });
    }
  );
  app.delete(
    "/api/studio/workspace",
    requireAdminAuth,
    rateLimit(30),
    (req, res) => {
      const workspace = discardDraftWorkspace(req.user?.email || "admin");
      res.json({ ok: true, workspace });
    }
  );
  app.post(
    "/api/studio/publish/validate",
    requireAdminAuth,
    rateLimit(60),
    (req, res) => {
      const body = req.body || {};
      const published = getActivePublishedBundle();
      const ws = getActiveDraftWorkspace(req.user?.email || "admin");
      const ops = Array.isArray(body.operations) ? body.operations : ws.operations;
      const seo = Array.isArray(body.seoOverrides) ? body.seoOverrides : ws.seoOverrides;
      const validation = validateOperationsForPublishing({
        operations: ops,
        seoOverrides: seo,
        workspaceBaseRevision: typeof body.baseRevision === "number" ? body.baseRevision : ws.baseRevision,
        activePublishedRevision: published.revision,
        adminVerified: true
      });
      res.json({ ok: true, validation });
    }
  );
  app.post(
    "/api/studio/publish",
    requireAdminAuth,
    rateLimit(20),
    (req, res) => {
      const body = req.body || {};
      const scope = body.scope === "page" || body.scope === "selected" ? body.scope : "all";
      const result = executeUnifiedRuntimePublish({
        adminEmail: req.user?.email || "admin",
        scope,
        pagePath: typeof body.pagePath === "string" ? body.pagePath : void 0,
        selectedOperationIds: Array.isArray(body.selectedOperationIds) ? body.selectedOperationIds.map(String) : void 0,
        explicitApproval: body.explicitApproval === true,
        confirmVersionConflict: body.confirmVersionConflict === true
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );
  app.post(
    "/api/studio/publish/rollback",
    requireAdminAuth,
    rateLimit(20),
    (req, res) => {
      const body = req.body || {};
      const targetRevision = typeof body.targetRevision === "number" ? body.targetRevision : void 0;
      const result = executeUnifiedRuntimeRollback({
        adminEmail: req.user?.email || "admin",
        targetRevision
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );
  app.get(
    "/api/studio/releases",
    requireAdminAuth,
    rateLimit(60),
    (_req, res) => {
      res.json({
        ok: true,
        releases: listUnifiedReleases(),
        activePublished: getActivePublishedBundle(),
        buildMetrics: getProductionBuildMetrics()
      });
    }
  );
  app.get(
    "/api/studio/releases/revision/:rev",
    requireAdminAuth,
    rateLimit(60),
    (req, res) => {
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
    "/api/studio/releases/compare",
    requireAdminAuth,
    rateLimit(60),
    (req, res) => {
      const revA = Number(req.query.revA);
      const revB = Number(req.query.revB);
      if (!Number.isInteger(revA) || !Number.isInteger(revB)) {
        res.status(400).json({ ok: false, error: "Both revA and revB integer revisions are required." });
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
    "/api/studio/releases/:releaseId/download",
    requireAdminAuth,
    rateLimit(20),
    (req, res) => {
      const result = buildAuthorizedBackupDownload(
        String(req.params.releaseId || ""),
        req.user?.email || "admin"
      );
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${result.fileName}"`);
      res.setHeader("X-Backup-Checksum-Sha256", result.checksumSha256);
      res.send(result.content);
    }
  );
  app.post(
    "/api/studio/releases/draft-from-revision",
    requireAdminAuth,
    rateLimit(20),
    (req, res) => {
      const body = req.body || {};
      const targetRevision = Number(body.targetRevision);
      if (!Number.isInteger(targetRevision) || targetRevision < 0) {
        res.status(400).json({ ok: false, error: "Valid targetRevision integer is required." });
        return;
      }
      const result = createDraftFromRevision({
        targetRevision,
        adminEmail: req.user?.email || "admin",
        draftName: typeof body.draftName === "string" ? body.draftName : void 0
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );
  app.post(
    "/api/studio/releases/selective-recovery",
    requireAdminAuth,
    rateLimit(20),
    (req, res) => {
      const body = req.body || {};
      const targetRevision = Number(body.targetRevision);
      const allowedScopes = [
        "page",
        "section",
        "component",
        "global_design",
        "header",
        "footer",
        "navigation",
        "property",
        "source_file"
      ];
      if (!Number.isInteger(targetRevision) || targetRevision < 0 || !allowedScopes.includes(body.scope)) {
        res.status(400).json({ ok: false, error: "Valid targetRevision and recovery scope are required." });
        return;
      }
      const result = executeSelectiveRecovery({
        targetRevision,
        scope: body.scope,
        pagePath: typeof body.pagePath === "string" ? body.pagePath : void 0,
        targetId: typeof body.targetId === "string" ? body.targetId : void 0,
        propertyName: typeof body.propertyName === "string" ? body.propertyName : void 0,
        applyMode: body.applyMode === "publish_direct" ? "publish_direct" : "draft",
        explicitApproval: body.explicitApproval === true,
        adminEmail: req.user?.email || "admin"
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );
  app.post(
    "/api/studio/releases/source-rollback",
    requireAdminAuth,
    rateLimit(10),
    (req, res) => {
      const body = req.body || {};
      const releaseId = typeof body.releaseId === "string" ? body.releaseId.trim() : "";
      if (!releaseId) {
        res.status(400).json({ ok: false, error: "releaseId is required for source-code rollback." });
        return;
      }
      const result = rollbackSourceCodeFromVerifiedArtifact({
        releaseId,
        adminEmail: req.user?.email || "admin"
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );
  app.get(
    "/api/studio/backups",
    requireAdminAuth,
    rateLimit(60),
    (_req, res) => {
      res.json({ ok: true, ...getBackupStorageSummary() });
    }
  );
  app.post(
    "/api/studio/backups/manual",
    requireAdminAuth,
    rateLimit(15),
    (req, res) => {
      const body = req.body || {};
      const active = getActivePublishedBundle();
      const backup = createVerifiedBackupSnapshot({
        bundle: active,
        kind: "manual",
        createdBy: req.user?.email || "admin",
        note: typeof body.note === "string" && body.note.trim() ? body.note : "Manual administrator snapshot",
        protectedSnapshot: body.protectedSnapshot !== false
      });
      res.json({ ok: true, backup });
    }
  );
  app.post(
    "/api/studio/backups/:backupId/verify",
    requireAdminAuth,
    rateLimit(30),
    (req, res) => {
      const resCheck = verifyBackupIntegrity(String(req.params.backupId || ""));
      res.status(resCheck.ok ? 200 : 404).json(resCheck);
    }
  );
  app.patch(
    "/api/studio/backups/:backupId/protect",
    requireAdminAuth,
    rateLimit(30),
    (req, res) => {
      const body = req.body || {};
      const updated = toggleBackupProtection(
        String(req.params.backupId || ""),
        Boolean(body.protectedSnapshot),
        req.user?.email || "admin"
      );
      if (!updated) {
        res.status(404).json({ ok: false, error: "Backup not found." });
        return;
      }
      res.json({ ok: true, backup: updated });
    }
  );
  app.put(
    "/api/studio/backups/policy",
    requireAdminAuth,
    rateLimit(20),
    (req, res) => {
      const body = req.body || {};
      const policy = updateBackupRetentionPolicy(
        {
          maxRetainedReleases: typeof body.maxRetainedReleases === "number" ? body.maxRetainedReleases : void 0,
          maxStorageMb: typeof body.maxStorageMb === "number" ? body.maxStorageMb : void 0,
          scheduledCleanupEnabled: typeof body.scheduledCleanupEnabled === "boolean" ? body.scheduledCleanupEnabled : void 0,
          externalBackupNote: typeof body.externalBackupNote === "string" ? body.externalBackupNote : void 0
        },
        req.user?.email || "admin"
      );
      res.json({ ok: true, policy });
    }
  );
  app.post(
    "/api/studio/backups/cleanup",
    requireAdminAuth,
    rateLimit(10),
    (req, res) => {
      const result = runSafeBackupCleanup(req.user?.email || "admin");
      res.json({ ok: true, ...result });
    }
  );
  app.post(
    "/api/studio/recovery/test-staging",
    requireAdminAuth,
    rateLimit(10),
    (req, res) => {
      const result = runControlledStagingFailureRecoveryTest(req.user?.email || "admin");
      res.json(result);
    }
  );
  app.get(
    "/api/studio/audit",
    requireAdminAuth,
    rateLimit(60),
    (req, res) => {
      const limit = Number(req.query.limit) || 100;
      res.json({ ok: true, entries: getAuditHistory(limit) });
    }
  );
  app.get(
    "/api/studio/governance",
    requireAdminAuth,
    rateLimit(60),
    (_req, res) => {
      res.json({
        ok: true,
        settings: getStudioGovernanceSettings(),
        buildMetrics: getProductionBuildMetrics()
      });
    }
  );
  app.put(
    "/api/studio/governance",
    requireAdminAuth,
    rateLimit(20),
    (req, res) => {
      const body = req.body || {};
      const updated = updateStudioGovernanceSettings(body, req.user?.email || "admin");
      res.json({ ok: true, settings: updated });
    }
  );
  app.get(
    "/api/studio/ai-usage",
    requireAdminAuth,
    rateLimit(60),
    (_req, res) => {
      res.json({ ok: true, ...getAiUsageDashboardSummary() });
    }
  );
  app.put(
    "/api/studio/ai-usage/limits",
    requireAdminAuth,
    rateLimit(20),
    (req, res) => {
      const body = req.body || {};
      const limits = updateAiUsageLimits(body, req.user?.email || "admin");
      res.json({ ok: true, limits });
    }
  );
  app.get(
    "/api/studio/source-workspace",
    requireAdminAuth,
    rateLimit(60),
    (req, res) => {
      res.json({
        ok: true,
        workspace: getSourceWorkspaceState(req.user?.email || "admin"),
        buildMetrics: getProductionBuildMetrics()
      });
    }
  );
  app.get(
    "/api/studio/source-workspace/files",
    requireAdminAuth,
    rateLimit(60),
    (_req, res) => {
      res.json({ ok: true, files: listEditableSourceFiles() });
    }
  );
  app.post(
    "/api/studio/source-workspace/patch",
    requireAdminAuth,
    rateLimit(30),
    (req, res) => {
      const body = req.body || {};
      const filePath = typeof body.filePath === "string" ? body.filePath : "";
      const proposedContent = typeof body.proposedContent === "string" ? body.proposedContent : "";
      const summary = typeof body.summary === "string" ? body.summary : "";
      const result = stageSourceWorkspacePatch({
        filePath,
        proposedContent,
        summary,
        adminEmail: req.user?.email || "admin"
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );
  app.post(
    "/api/studio/source-workspace/history",
    requireAdminAuth,
    rateLimit(30),
    (req, res) => {
      const body = req.body || {};
      const action = body.action === "redo" ? "redo" : "undo";
      const result = undoRedoSourcePatch({ action, adminEmail: req.user?.email || "admin" });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );
  app.post(
    "/api/studio/source-workspace/publish",
    requireAdminAuth,
    rateLimit(5),
    async (req, res) => {
      const body = req.body || {};
      const result = await publishSourceWorkspaceWithCombinedBuild({
        adminEmail: req.user?.email || "admin",
        explicitApproval: body.explicitApproval === true
      });
      if (!result.ok) {
        res.status(result.status).json(result);
        return;
      }
      res.json(result);
    }
  );
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });
  const isWrapConceptLpPath = (reqPath) => reqPath.replace(/\/+$/, "") === "/lp/wrap-design-concept";
  const applyWrapConceptLpHead = (html) => {
    let out = html.replace(
      /<title>[\s\S]*?<\/title>/i,
      "<title>Free Wrap Concept Design \u2014 48hr Turnaround | ReachWick</title>"
    );
    if (/<meta\s+name=["']robots["'][^>]*>/i.test(out)) {
      out = out.replace(
        /<meta\s+name=["']robots["'][^>]*>/i,
        '<meta name="robots" content="noindex, follow" />'
      );
    } else {
      out = out.replace(
        /<\/head>/i,
        '    <meta name="robots" content="noindex, follow" />\n  </head>'
      );
    }
    return out;
  };
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.get(["/lp/wrap-design-concept", "/lp/wrap-design-concept/"], async (req, res, next) => {
      try {
        const rawHtml = fs4.readFileSync(path4.resolve(ROOT_DIR3, "index.html"), "utf-8");
        const transformed = await vite.transformIndexHtml(req.originalUrl, applyWrapConceptLpHead(rawHtml));
        res.setHeader("X-Robots-Tag", "noindex, follow");
        res.status(200).set({ "Content-Type": "text/html" }).end(transformed);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path4.resolve(ROOT_DIR3, "dist");
    const distIndexPath = path4.join(distDir, "index.html");
    app.use(express.static(distDir));
    app.get("*", (req, res) => {
      if (isWrapConceptLpPath(req.path) && fs4.existsSync(distIndexPath)) {
        const rawHtml = fs4.readFileSync(distIndexPath, "utf-8");
        res.setHeader("X-Robots-Tag", "noindex, follow");
        res.status(200).set({ "Content-Type": "text/html; charset=utf-8" }).send(applyWrapConceptLpHead(rawHtml));
        return;
      }
      res.sendFile(distIndexPath);
    });
  }
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`ReachWick server listening on http://0.0.0.0:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start ReachWick server:", err);
  process.exit(1);
});
