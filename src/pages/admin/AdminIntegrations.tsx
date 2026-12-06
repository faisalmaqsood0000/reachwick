import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Bot,
  CheckCircle2,
  Clock,
  Cpu,
  FileText,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Languages,
  Loader2,
  LogIn,
  Mail,
  Mic,
  Play,
  RefreshCw,
  Save,
  Send,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Video,
  Zap,
} from 'lucide-react';
import { auth } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import {
  DEFAULT_SITE_SETTINGS_PRIVATE,
  DEFAULT_SITE_SETTINGS_PUBLIC,
  fetchSiteSettingsPrivateAdmin,
  fetchSiteSettingsPublic,
  saveSiteSettingsPrivateAdmin,
  saveSiteSettingsPublic,
} from '../../lib/cmsService';
import type {
  AiProvider,
  AiThinkingDepth,
  MeetingProvider,
  SiteSettingsPrivate,
  SiteSettingsPublic,
} from '../../types/cms';
import { ThemeSelect } from '../../components/ThemeSelect';

interface AdminIntegrationsProps {
  onSettingsSaved: () => Promise<void>;
}

interface ServerStatus {
  geminiConfigured: boolean;
  openaiConfigured: boolean;
  aiProvider?: AiProvider;
  aiChatModel: string;
  aiVoiceModel: string;
  openaiModel?: string;
  aiThinkingLevel?: AiThinkingDepth;
  aiTone?: string;
  aiLanguages?: string;
  enableAiEmailWriter?: boolean;
  enableAiContentWriter?: boolean;
  enableAiImageStudio?: boolean;
  smtpConfigured: boolean;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  imapHost?: string;
  imapPort?: number;
  pop3Host?: string;
  pop3Port?: number;
  smtpFrom: string;
  meetingProvider: MeetingProvider;
  pendingRemindersCount: number;
}

interface AiTestResult {
  ok: boolean;
  provider?: AiProvider;
  model?: string;
  voiceModel?: string;
  thinkingLevel?: string;
  latencyMs?: number;
  reply?: string;
  error?: string;
}

export function AdminIntegrations({ onSettingsSaved }: AdminIntegrationsProps) {
  const { user, signInWithGoogle } = useAuth();
  const [pub, setPub] = useState<
    Omit<SiteSettingsPublic, 'updatedByUid' | 'updatedByEmail' | 'updatedAt'>
  >(DEFAULT_SITE_SETTINGS_PUBLIC);
  const [priv, setPriv] = useState<
    Omit<SiteSettingsPrivate, 'updatedByUid' | 'updatedByEmail' | 'updatedAt'>
  >(DEFAULT_SITE_SETTINGS_PRIVATE);
  const [connectingGoogle, setConnectingGoogle] = useState(false);

  const [serverStatus, setServerStatus] = useState<ServerStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [testingAi, setTestingAi] = useState(false);
  const [aiTestPrompt, setAiTestPrompt] = useState(
    'Suggest a commercial vehicle wrap & website package for 5 Ford Transit vans in London.'
  );
  const [aiTestResult, setAiTestResult] = useState<AiTestResult | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pubCfg, privCfg] = await Promise.all([
        fetchSiteSettingsPublic(),
        fetchSiteSettingsPrivateAdmin(),
      ]);
      setPub({
        socialFacebook: pubCfg.socialFacebook,
        socialInstagram: pubCfg.socialInstagram,
        socialLinkedin: pubCfg.socialLinkedin,
        socialYoutube: pubCfg.socialYoutube,
        socialTiktok: pubCfg.socialTiktok,
        socialX: pubCfg.socialX,
        socialWhatsapp: pubCfg.socialWhatsapp,
        meetingProvider: pubCfg.meetingProvider,
        meetingHostName: pubCfg.meetingHostName,
        slotDurationMinutes: pubCfg.slotDurationMinutes,
        workStartHour: pubCfg.workStartHour,
        workEndHour: pubCfg.workEndHour,
        timezone: pubCfg.timezone,
        enableAutoNavigate: pubCfg.enableAutoNavigate,
        enableAssistantBooking: pubCfg.enableAssistantBooking,
        enableAssistantLeadCapture: pubCfg.enableAssistantLeadCapture,
      });
      setPriv({
        googleMeetUrl: privCfg.googleMeetUrl,
        zoomMeetingUrl: privCfg.zoomMeetingUrl,
        meetingInstructions: privCfg.meetingInstructions,
        senderName: privCfg.senderName,
        senderEmail: privCfg.senderEmail,
        sendConfirmationEmail: privCfg.sendConfirmationEmail,
        sendDayStartedReminder: privCfg.sendDayStartedReminder,
        sendBefore30MinReminder: privCfg.sendBefore30MinReminder,
        aiProvider: privCfg.aiProvider === 'openai' ? 'openai' : 'gemini',
        aiChatModel:
          privCfg.aiChatModel === 'gemini-3.1-flash-lite'
            ? 'gemini-3.1-flash-lite'
            : 'gemini-4-hydrogen',
        aiVoiceModel:
          privCfg.aiVoiceModel === 'gemini-4-live-translate'
            ? 'gemini-4-live-translate'
            : 'gemini-4-live',
        openaiModel: privCfg.openaiModel === 'gpt-4o' ? 'gpt-4o' : 'gpt-4o-mini',
        aiThinkingLevel: privCfg.aiThinkingLevel || 'LOW',
        aiTone: privCfg.aiTone || DEFAULT_SITE_SETTINGS_PRIVATE.aiTone,
        aiLanguages: privCfg.aiLanguages || DEFAULT_SITE_SETTINGS_PRIVATE.aiLanguages,
        enableAiEmailWriter: privCfg.enableAiEmailWriter ?? true,
        enableAiContentWriter: privCfg.enableAiContentWriter ?? true,
        enableAiImageStudio: privCfg.enableAiImageStudio ?? true,
      });

      const token = await auth.currentUser?.getIdToken();
      if (token) {
        const fetchStatusWithRetry = async (attempt = 0): Promise<ServerStatus | null> => {
          try {
            const res = await fetch('/api/integrations/status', {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
              return (await res.json()) as ServerStatus;
            }
            return null;
          } catch {
            if (attempt < 2) {
              await new Promise((r) => window.setTimeout(r, 600 * (attempt + 1)));
              return fetchStatusWithRetry(attempt + 1);
            }
            return null;
          }
        };
        const status = await fetchStatusWithRetry();
        if (status) {
          setServerStatus(status);
        }
      }
    } catch {
      setFeedback({
        kind: 'err',
        text: 'Could not load some integration settings right now. Please refresh in a moment.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      // 1. Persist split Public (socials/hours/toggles) & Private (Meet/Zoom URLs/email rules) to Firestore
      await Promise.all([
        saveSiteSettingsPublic(pub),
        saveSiteSettingsPrivateAdmin(priv),
      ]);

      // 2. Sync non-secret runtime settings to Express server booking/reminder/AI engine
      const token = await auth.currentUser?.getIdToken();
      if (token) {
        const res = await fetch('/api/integrations/sync-runtime', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            meetingProvider: pub.meetingProvider,
            meetingHostName: pub.meetingHostName,
            googleMeetUrl: priv.googleMeetUrl,
            zoomMeetingUrl: priv.zoomMeetingUrl,
            meetingInstructions: priv.meetingInstructions,
            slotDurationMinutes: pub.slotDurationMinutes,
            workStartHour: pub.workStartHour,
            workEndHour: pub.workEndHour,
            timezone: pub.timezone,
            senderName: priv.senderName,
            senderEmail: priv.senderEmail,
            sendConfirmationEmail: priv.sendConfirmationEmail,
            sendDayStartedReminder: priv.sendDayStartedReminder,
            sendBefore30MinReminder: priv.sendBefore30MinReminder,
            aiProvider: priv.aiProvider,
            aiChatModel: priv.aiChatModel,
            aiVoiceModel: priv.aiVoiceModel,
            openaiModel: priv.openaiModel,
            aiThinkingLevel: priv.aiThinkingLevel,
            aiTone: priv.aiTone,
            aiLanguages: priv.aiLanguages,
            enableAiEmailWriter: priv.enableAiEmailWriter,
            enableAiContentWriter: priv.enableAiContentWriter,
            enableAiImageStudio: priv.enableAiImageStudio,
          }),
        });
        if (!res.ok) {
          const data = (await res.json()) as { error?: string };
          throw new Error(data.error || 'Could not sync runtime config to server.');
        }
      }

      await onSettingsSaved();
      await loadAll();
      setFeedback({
        kind: 'ok',
        text: 'All integrations, meeting links, email reminders, AI controls, and footer socials are now live.',
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to save integration settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestEmail = async () => {
    setTestingEmail(true);
    setFeedback(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin login required.');
      const res = await fetch('/api/integrations/test-email', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as { sent?: boolean; to?: string; error?: string };
      if (!res.ok || !data.sent) {
        throw new Error(
          data.error ||
            'SMTP credentials are not configured yet. Set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS in Settings > Secrets.'
        );
      }
      setFeedback({
        kind: 'ok',
        text: `Test meeting confirmation email sent successfully to ${data.to}.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Test email failed.',
      });
    } finally {
      setTestingEmail(false);
    }
  };

  const handleConnectGoogleAccount = async () => {
    setConnectingGoogle(true);
    setFeedback(null);
    try {
      await signInWithGoogle();
      await loadAll();
      setFeedback({
        kind: 'ok',
        text: 'Google account verified and connected for Gemini AI & ReachWick Admin.',
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Could not complete Google Sign-In. Please allow popups and try again.',
      });
    } finally {
      setConnectingGoogle(false);
    }
  };

  const handleTestAi = async (customPrompt?: string) => {
    setTestingAi(true);
    setAiTestResult(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin login required.');
      const res = await fetch('/api/ai/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          provider: priv.aiProvider,
          model: priv.aiChatModel,
          openaiModel: priv.openaiModel,
          thinkingLevel: priv.aiThinkingLevel,
          tone: priv.aiTone,
          languages: priv.aiLanguages,
          testPrompt: customPrompt ?? aiTestPrompt,
        }),
      });
      const data = (await res.json()) as AiTestResult;
      if (!res.ok || !data.ok) {
        setAiTestResult({
          ok: false,
          provider: priv.aiProvider,
          error:
            data.error ||
            (priv.aiProvider === 'openai'
              ? 'OpenAI ChatGPT test failed. Check OPENAI_API_KEY in Settings > Secrets.'
              : 'Gemini AI test failed. Check GEMINI_API_KEY in Settings > Secrets.'),
        });
      } else {
        setAiTestResult(data);
      }
    } catch (err) {
      setAiTestResult({
        ok: false,
        provider: priv.aiProvider,
        error: err instanceof Error ? err.message : 'Could not reach AI server endpoint.',
      });
    } finally {
      setTestingAi(false);
    }
  };

  const isActiveProviderReady =
    priv.aiProvider === 'openai'
      ? Boolean(serverStatus?.openaiConfigured)
      : Boolean(serverStatus?.geminiConfigured);

  const activeProviderLabel =
    priv.aiProvider === 'openai' ? 'OpenAI ChatGPT' : 'Google Gemini';

  const activeModelSummary =
    priv.aiProvider === 'openai'
      ? `${priv.openaiModel} (ChatGPT)`
      : `${priv.aiChatModel} + ${priv.aiVoiceModel}`;

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-sm text-[#555B66]">
        <Loader2 className="w-5 h-5 text-[#FF1935] animate-spin" />
        Loading ReachWick integrations...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-8">
      {/* Live Runtime Security & Connectivity Banner */}
      <div className="bg-[#101114] text-white rounded-2xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isActiveProviderReady ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            Active AI Engine · {activeProviderLabel}
          </div>
          <p className="text-[11px] text-white/65">
            {isActiveProviderReady
              ? `Live via server API (${activeModelSummary})`
              : priv.aiProvider === 'openai'
                ? 'Add OPENAI_API_KEY in Settings > Secrets (server-only)'
                : 'Add GEMINI_API_KEY in Settings > Secrets (server-only)'}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                serverStatus?.smtpConfigured ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            Automated Email &amp; Reminders
          </div>
          <p className="text-[11px] text-white/65">
            {serverStatus?.smtpConfigured
              ? `SMTP Connected · ${serverStatus.pendingRemindersCount} scheduled follow-ups`
              : 'Configure SMTP_HOST, SMTP_USER, SMTP_PASS in Settings > Secrets'}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Zero-Secret Browser Security
          </div>
          <p className="text-[11px] text-white/65">
            Meet/Zoom URLs are domain-allowlisted; API keys &amp; SMTP passwords stay strictly on
            server.
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-center gap-2.5 ${
            feedback.kind === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 1. Custom Call Booking & Google Meet / Zoom Integration */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF1935]/10 text-[#FF1935] flex items-center justify-center">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#101114]">
                Google Meet &amp; Zoom Call Integration
              </h2>
              <p className="text-xs text-[#555B66]">
                100% native ReachWick call booking engine — choose your live video room and studio
                working hours.
              </p>
            </div>
          </div>
        </div>

        {/* Active Meeting Provider Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#555B66]">
            Active Meeting Platform
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(
              [
                {
                  id: 'google_meet',
                  label: 'Google Meet',
                  desc: 'Instant Google Meet room + .ics invite',
                },
                {
                  id: 'zoom',
                  label: 'Zoom Meeting',
                  desc: 'Dedicated Zoom meeting room link',
                },
                {
                  id: 'phone',
                  label: 'Direct Phone / WhatsApp',
                  desc: 'Call directly via +44 7723 122581',
                },
              ] as const
            ).map((opt) => {
              const active = pub.meetingProvider === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPub((p) => ({ ...p, meetingProvider: opt.id }))}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-[#101114] text-white border-[#101114]'
                      : 'bg-[#F8F9FB] text-[#101114] border-[#E5E7EB] hover:border-[#FF1935]/40'
                  }`}
                >
                  <p className="text-sm font-extrabold">{opt.label}</p>
                  <p className={`text-[11px] mt-0.5 ${active ? 'text-white/65' : 'text-[#555B66]'}`}>
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
              Google Meet Room URL (https://meet.google.com/...)
            </label>
            <input
              type="url"
              value={priv.googleMeetUrl}
              onChange={(e) => setPriv((p) => ({ ...p, googleMeetUrl: e.target.value }))}
              placeholder="https://meet.google.com/abc-defg-hij"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs font-mono focus:outline-none focus:border-[#FF1935]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
              Zoom Meeting Room URL (https://zoom.us/j/...)
            </label>
            <input
              type="url"
              value={priv.zoomMeetingUrl}
              onChange={(e) => setPriv((p) => ({ ...p, zoomMeetingUrl: e.target.value }))}
              placeholder="https://us05web.zoom.us/j/1234567890"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs font-mono focus:outline-none focus:border-[#FF1935]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
              Host Name
            </label>
            <input
              type="text"
              value={pub.meetingHostName}
              onChange={(e) => setPub((p) => ({ ...p, meetingHostName: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs focus:outline-none focus:border-[#FF1935]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
              Slot Duration
            </label>
            <ThemeSelect
              variant="light"
              ariaLabel="Slot Duration"
              value={String(pub.slotDurationMinutes)}
              onChange={(val) =>
                setPub((p) => ({ ...p, slotDurationMinutes: Number(val) }))
              }
              options={[
                { value: '15', label: '15 Minutes' },
                { value: '25', label: '25 Minutes' },
                { value: '30', label: '30 Minutes' },
                { value: '45', label: '45 Minutes' },
                { value: '60', label: '60 Minutes' },
              ]}
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5 flex items-center gap-1">
              <Clock className="w-3 h-3" /> Working Hours (24h)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={6}
                max={14}
                value={pub.workStartHour}
                onChange={(e) => setPub((p) => ({ ...p, workStartHour: Number(e.target.value) }))}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs font-mono"
              />
              <span className="text-xs text-[#555B66]">to</span>
              <input
                type="number"
                min={13}
                max={22}
                value={pub.workEndHour}
                onChange={(e) => setPub((p) => ({ ...p, workEndHour: Number(e.target.value) }))}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5 flex items-center gap-1">
              <Globe className="w-3 h-3" /> Studio Timezone
            </label>
            <input
              type="text"
              value={pub.timezone}
              onChange={(e) => setPub((p) => ({ ...p, timezone: e.target.value }))}
              placeholder="Europe/London"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
            Join Instructions Included in Client Emails
          </label>
          <textarea
            rows={2}
            value={priv.meetingInstructions}
            onChange={(e) => setPriv((p) => ({ ...p, meetingInstructions: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs focus:outline-none focus:border-[#FF1935]"
          />
        </div>
      </section>

      {/* 2. Automated Meeting Emails & Follow-Up Reminders */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF1935]/10 text-[#FF1935] flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#101114]">
                Automated Meeting Schedule &amp; Follow-Up Emails
              </h2>
              <p className="text-xs text-[#555B66]">
                Sends instant booking confirmation + `.ics` calendar invite, morning-of-day
                follow-up, and 30-minute pre-call reminder.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={testingEmail}
            onClick={() => void handleSendTestEmail()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#E5E7EB] hover:border-[#101114] text-xs font-bold text-[#101114] transition-colors cursor-pointer"
          >
            {testingEmail ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF1935]" />
            ) : (
              <Send className="w-3.5 h-3.5 text-[#FF1935]" />
            )}
            Send Test Email to Me
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
              Email Sender Name
            </label>
            <input
              type="text"
              value={priv.senderName}
              onChange={(e) => setPriv((p) => ({ ...p, senderName: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5 flex items-center gap-1">
              <Mail className="w-3 h-3" /> Sender / Reply-To Email
            </label>
            <input
              type="email"
              value={priv.senderEmail}
              onChange={(e) => setPriv((p) => ({ ...p, senderEmail: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              key: 'sendConfirmationEmail' as const,
              title: 'Instant Schedule Confirmation',
              desc: 'Email immediately with Meet/Zoom link & .ics invite.',
            },
            {
              key: 'sendDayStartedReminder' as const,
              title: 'Day-Started Follow-Up Email',
              desc: 'Automated morning reminder on the day of the call.',
            },
            {
              key: 'sendBefore30MinReminder' as const,
              title: '30-Minute Before Call Reminder',
              desc: 'Final alert 30 mins prior with direct join link.',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] flex items-start gap-3 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={priv[item.key]}
                onChange={(e) => setPriv((p) => ({ ...p, [item.key]: e.target.checked }))}
                className="mt-1 accent-[#FF1935]"
              />
              <div>
                <p className="text-xs font-extrabold text-[#101114]">{item.title}</p>
                <p className="text-[11px] text-[#555B66] mt-0.5">{item.desc}</p>
              </div>
            </label>
          ))}
        </div>
        {/* Hostinger Mail Server Integration & Gmail Mobile IMAP Guide */}
        <div className="pt-4 border-t border-[#E5E7EB] grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 p-5 rounded-2xl bg-[#0B0D14] text-white space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                  Pre-Configured Hostinger Mail Integration
                </p>
                <h3 className="text-sm font-extrabold mt-0.5">
                  {serverStatus?.smtpUser || 'hello@reachwick.co.uk'}
                </h3>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                  serverStatus?.smtpConfigured
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}
              >
                {serverStatus?.smtpConfigured ? 'SMTP Live (SSL 465)' : 'Set SMTP_PASS in Secrets'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.12em] text-white/50">
                    <th className="py-2 pr-3">Protocol</th>
                    <th className="py-2 pr-3">Hostname</th>
                    <th className="py-2 pr-3">Port</th>
                    <th className="py-2">Security</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 font-mono text-[11px]">
                  <tr>
                    <td className="py-2.5 pr-3 font-sans font-semibold text-white">
                      Incoming (IMAP)
                    </td>
                    <td className="py-2.5 pr-3 text-white/85">
                      {serverStatus?.imapHost || 'imap.hostinger.com'}
                    </td>
                    <td className="py-2.5 pr-3 text-emerald-400 font-bold">
                      {serverStatus?.imapPort || 993}
                    </td>
                    <td className="py-2.5 text-white/75">TLS / SSL</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans font-semibold text-white">
                      Outgoing (SMTP)
                    </td>
                    <td className="py-2.5 pr-3 text-white/85">
                      {serverStatus?.smtpHost || 'smtp.hostinger.com'}
                    </td>
                    <td className="py-2.5 pr-3 text-emerald-400 font-bold">
                      {serverStatus?.smtpPort || 465}
                    </td>
                    <td className="py-2.5 text-white/75">TLS / SSL</td>
                  </tr>
                  <tr className="opacity-65">
                    <td className="py-2.5 pr-3 font-sans text-white/80">
                      Incoming (POP3){' '}
                      <span className="text-[10px] text-amber-300 font-semibold">
                        · Not recommended
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-white/75">
                      {serverStatus?.pop3Host || 'pop.hostinger.com'}
                    </td>
                    <td className="py-2.5 pr-3 text-white/75">
                      {serverStatus?.pop3Port || 995}
                    </td>
                    <td className="py-2.5 text-white/65">TLS / SSL</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p className="text-[11px] text-white/65 leading-relaxed">
              Outgoing SMTP for <span className="font-mono text-white">hello@reachwick.co.uk</span>{' '}
              is pre-wired to <span className="font-mono text-white">smtp.hostinger.com:465</span>{' '}
              (SSL). For security, keep your mailbox password strictly in{' '}
              <span className="font-semibold text-white">Settings &gt; Secrets</span> as{' '}
              <span className="font-mono text-[#FF1935]">SMTP_PASS</span> — never enter passwords
              in browser forms.
            </p>
          </div>

          <div className="lg:col-span-5 p-5 rounded-2xl bg-[#F8F9FB] border border-[#E5E7EB] space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#101114]">
              <Smartphone className="w-4 h-4 text-[#FF1935]" />
              Mobile Gmail App Setup (IMAP Sync)
            </div>
            <ol className="space-y-1.5 text-[11px] text-[#374151] list-decimal list-inside leading-relaxed">
              <li>Open the Gmail app on your phone and tap your profile photo.</li>
              <li>
                Tap <strong className="text-[#101114]">Add another account</strong> → choose{' '}
                <strong className="text-[#101114]">Other (IMAP)</strong>.
              </li>
              <li>
                Enter your email: <span className="font-mono font-bold text-[#101114]">hello@reachwick.co.uk</span>
              </li>
              <li>
                Enter your password &amp; Incoming server (IMAP):{' '}
                <span className="font-mono font-bold text-[#101114]">imap.hostinger.com</span> (Port 993 SSL)
              </li>
              <li>
                Enter Outgoing server (SMTP):{' '}
                <span className="font-mono font-bold text-[#101114]">smtp.hostinger.com</span> (Port 465 SSL)
              </li>
              <li>Once added, your ReachWick inbox syncs automatically on mobile.</li>
            </ol>
          </div>
        </div>
      </section>

      {/* 3. Multi-Provider AI Assistant & Platform Intelligence Hub (Gemini + ChatGPT) */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF1935]/10 text-[#FF1935] flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-[#101114]">
                  AI Assistant &amp; Platform Intelligence Hub
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                    isActiveProviderReady
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isActiveProviderReady ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                  {isActiveProviderReady
                    ? `${activeProviderLabel} Connected`
                    : `${activeProviderLabel} Setup Needed`}
                </span>
              </div>
              <p className="text-xs text-[#555B66] mt-0.5">
                Choose Google Gemini (with Google Account sign-in + Live Voice) or OpenAI ChatGPT
                API to power Visitor Chat, Email Agent, Blog &amp; Case Study Writers.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={testingAi}
            onClick={() => void handleTestAi()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#101114] text-white hover:bg-[#FF1935] text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
          >
            {testingAi ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Zap className="w-3.5 h-3.5 text-[#FF1935]" />
            )}
            {testingAi
              ? `Testing ${priv.aiProvider === 'openai' ? 'ChatGPT' : 'Gemini'}...`
              : `Test ${priv.aiProvider === 'openai' ? 'ChatGPT' : 'Gemini'} AI Now`}
          </button>
        </div>

        {/* Active AI Provider Switcher (Google Gemini vs OpenAI ChatGPT) */}
        <div className="space-y-2.5">
          <label className="block text-xs font-bold uppercase tracking-[0.1em] text-[#555B66]">
            Select Active AI Assistant Provider
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {(
              [
                {
                  id: 'gemini' as const,
                  title: 'Google Gemini AI',
                  subtitle: 'Google Account + Gemini 4 Flash & Live Voice',
                  desc: 'Powers Visitor Chat, Email Writer, Blog/Project AI, WebP Media Studio & Real-Time Voice Concierge.',
                  ready: Boolean(serverStatus?.geminiConfigured),
                  readyLabel: 'Gemini API Active',
                  missingLabel: 'Add GEMINI_API_KEY in Secrets',
                },
                {
                  id: 'openai' as const,
                  title: 'OpenAI ChatGPT API',
                  subtitle: 'GPT-4o / GPT-4o Mini Server Integration',
                  desc: 'Routes Visitor Chat, AI Email Writing Agent, Blog Writer & Case Study Generator through OpenAI ChatGPT.',
                  ready: Boolean(serverStatus?.openaiConfigured),
                  readyLabel: 'OpenAI API Active',
                  missingLabel: 'Add OPENAI_API_KEY in Secrets',
                },
              ] as const
            ).map((opt) => {
              const active = priv.aiProvider === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setPriv((p) => ({ ...p, aiProvider: opt.id }));
                    setAiTestResult(null);
                  }}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer space-y-2 ${
                    active
                      ? 'bg-[#101114] text-white border-[#101114] shadow-sm'
                      : 'bg-[#F8F9FB] text-[#101114] border-[#E5E7EB] hover:border-[#FF1935]/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold">{opt.title}</p>
                      <p
                        className={`text-[11px] font-semibold ${
                          active ? 'text-[#FF1935]' : 'text-[#555B66]'
                        }`}
                      >
                        {opt.subtitle}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        opt.ready
                          ? active
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : active
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          opt.ready ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                      />
                      {opt.ready ? opt.readyLabel : opt.missingLabel}
                    </span>
                  </div>
                  <p
                    className={`text-[11px] leading-relaxed ${
                      active ? 'text-white/70' : 'text-[#555B66]'
                    }`}
                  >
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dual Connection Bar: Google Sign-In for Gemini + Server API Key Status (Zero-Secret UI) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Google Sign-In Account Link for Gemini */}
          <div className="lg:col-span-6 p-4 rounded-2xl bg-[#F8F9FB] border border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-white border border-[#E5E7EB] flex items-center justify-center shrink-0">
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3a7.17 7.17 0 0 1-10.67-3.77H1.4v3.1A12 12 0 0 0 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.39 14.33a7.2 7.2 0 0 1 0-4.66V6.57H1.4a12 12 0 0 0 0 10.86l3.99-3.1z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.76 0 3.35.61 4.6 1.8l3.45-3.45C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.4 6.57l3.99 3.1A7.16 7.16 0 0 1 12 4.75z"
                  />
                </svg>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#101114]">
                  Google Account for Gemini AI
                </p>
                <p className="text-[11px] text-[#555B66] truncate mt-0.5">
                  {user?.email ? (
                    <>
                      Connected as{' '}
                      <span className="font-mono font-bold text-[#101114]">{user.email}</span>
                    </>
                  ) : (
                    'Sign in with Google to link your Gemini workspace account.'
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={connectingGoogle}
              onClick={() => void handleConnectGoogleAccount()}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#D1D5DB] hover:border-[#101114] text-xs font-bold text-[#101114] transition-colors shrink-0 disabled:opacity-60 cursor-pointer"
            >
              {connectingGoogle ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF1935]" />
              ) : user?.email ? (
                <RefreshCw className="w-3.5 h-3.5 text-[#FF1935]" />
              ) : (
                <LogIn className="w-3.5 h-3.5 text-[#FF1935]" />
              )}
              {user?.email ? 'Switch Google Account' : 'Sign in with Google'}
            </button>
          </div>

          {/* Server API Keys Readiness Panel (Zero-Secret Browser Security) */}
          <div className="lg:col-span-6 p-4 rounded-2xl bg-[#F8F9FB] border border-[#E5E7EB] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#101114]">
                <KeyRound className="w-3.5 h-3.5 text-[#FF1935]" />
                Server API Integrations (Settings &gt; Secrets)
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-[10px] font-bold border ${
                  serverStatus?.geminiConfigured
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    serverStatus?.geminiConfigured ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                GEMINI_API_KEY: {serverStatus?.geminiConfigured ? 'Connected' : 'Missing'}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-[10px] font-bold border ${
                  serverStatus?.openaiConfigured
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    serverStatus?.openaiConfigured ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                OPENAI_API_KEY: {serverStatus?.openaiConfigured ? 'Connected' : 'Missing'}
              </span>
            </div>
            <p className="text-[11px] text-[#555B66] leading-relaxed">
              Add or rotate <span className="font-mono text-[#101114]">GEMINI_API_KEY</span> or{' '}
              <span className="font-mono text-[#101114]">OPENAI_API_KEY</span> securely inside{' '}
              <strong className="text-[#101114]">Settings &gt; Secrets</strong> — keys are never
              entered or stored in the browser.
            </p>
          </div>
        </div>

        {/* Provider-Specific Model Controls + Shared Brand Tone */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {priv.aiProvider === 'openai' ? (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-[#FF1935]" />
                OpenAI ChatGPT Model (Chat, Emails &amp; Content)
              </label>
              <ThemeSelect
                variant="light"
                ariaLabel="OpenAI ChatGPT Model"
                value={priv.openaiModel}
                onChange={(val) =>
                  setPriv((p) => ({
                    ...p,
                    openaiModel: val === 'gpt-4o' ? 'gpt-4o' : 'gpt-4o-mini',
                  }))
                }
                options={[
                  {
                    value: 'gpt-4o-mini',
                    label: 'gpt-4o-mini (Fast & Economical · Recommended)',
                    sublabel:
                      'Low-latency, cost-efficient ChatGPT engine for live chat, replies & daily drafts',
                  },
                  {
                    value: 'gpt-4o',
                    label: 'gpt-4o (Flagship Executive Reasoning)',
                    sublabel:
                      'Highest copywriting quality for commercial proposals, long-form blogs & audits',
                  },
                ]}
              />
            </div>
          ) : (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-[#FF1935]" />
                Gemini Chat, Email &amp; Content Model
              </label>
              <ThemeSelect
                variant="light"
                ariaLabel="Smart Chat & Writing Model"
                value={priv.aiChatModel}
                onChange={(val) => setPriv((p) => ({ ...p, aiChatModel: val }))}
                options={[
                  {
                    value: 'gemini-4-hydrogen',
                    label: 'gemini-4-hydrogen (Gemini 4 Flash · Recommended)',
                    sublabel:
                      'Best balance of intelligence & speed for Chat, Emails, Blogs & Projects',
                  },
                  {
                    value: 'gemini-3.1-flash-lite',
                    label: 'gemini-3.1-flash-lite (Ultra-Fast Free-Tier Lite)',
                    sublabel:
                      'Fastest lightweight responses for high-volume chat & free-tier quotas',
                  },
                ]}
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5 flex items-center gap-1.5">
              <Mic className="w-3.5 h-3.5 text-[#FF1935]" />
              Real-Time Voice Concierge Model
            </label>
            <ThemeSelect
              variant="light"
              ariaLabel="Real-Time Voice Concierge Model"
              value={priv.aiVoiceModel}
              onChange={(val) => setPriv((p) => ({ ...p, aiVoiceModel: val }))}
              options={[
                {
                  value: 'gemini-4-live',
                  label: 'gemini-4-live (Native Real-Time Voice · Recommended)',
                  sublabel: 'Low-latency bidirectional voice + live tool calling & screen control',
                },
                {
                  value: 'gemini-4-live-translate',
                  label: 'gemini-4-live-translate (Live Speech Translation)',
                  sublabel:
                    'Optimized for cross-language voice conversations (UK / Pakistan / Global)',
                },
              ]}
            />
            {priv.aiProvider === 'openai' && (
              <p className="text-[11px] text-[#555B66] mt-1.5">
                Text chat, email agent &amp; content writers run on OpenAI ChatGPT; real-time
                bidirectional voice stays powered by Gemini Live when active.
              </p>
            )}
          </div>

          {priv.aiProvider === 'gemini' && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FF1935]" />
                Gemini Reasoning Depth &amp; Response Speed
              </label>
              <ThemeSelect
                variant="light"
                ariaLabel="Reasoning Depth"
                value={priv.aiThinkingLevel}
                onChange={(val) =>
                  setPriv((p) => ({
                    ...p,
                    aiThinkingLevel: val === 'HIGH' || val === 'MEDIUM' ? val : 'LOW',
                  }))
                }
                options={[
                  {
                    value: 'LOW',
                    label: 'Fast & Snappy (LOW Thinking · Recommended)',
                    sublabel: 'Lowest latency for live visitor chat & instant studio drafts',
                  },
                  {
                    value: 'MEDIUM',
                    label: 'Balanced Precision (MEDIUM Thinking)',
                    sublabel: 'Stronger commercial reasoning for emails, proposals & SEO blogs',
                  },
                  {
                    value: 'HIGH',
                    label: 'Deep Executive Analysis (HIGH Thinking)',
                    sublabel: 'Maximum reasoning depth for complex case studies & audits',
                  },
                ]}
              />
            </div>
          )}

          <div className={priv.aiProvider === 'openai' ? 'md:col-span-2' : ''}>
            <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#FF1935]" />
              Agency Brand Voice &amp; Tone
            </label>
            <ThemeSelect
              variant="light"
              ariaLabel="Agency Brand Voice"
              value={priv.aiTone}
              onChange={(val) => setPriv((p) => ({ ...p, aiTone: val }))}
              options={[
                {
                  value: 'Executive & Commercial (UK Agency)',
                  label: 'Executive & Commercial (UK Agency)',
                  sublabel:
                    'Confident, ROI-focused studio tone tailored for UK fleet & web clients',
                },
                {
                  value: 'Warm & Consultative',
                  label: 'Warm & Consultative',
                  sublabel: 'Friendly, advisory approach that builds trust quickly with visitors',
                },
                {
                  value: 'Direct & High-Conversion',
                  label: 'Direct & High-Conversion',
                  sublabel: 'Short, action-driven answers focused on booking strategy calls',
                },
                {
                  value: 'Technical & Precision',
                  label: 'Technical & Precision',
                  sublabel: 'Detailed specs for wrap prepress, RIP files, React & technical SEO',
                },
              ]}
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5 flex items-center gap-1.5">
            <Languages className="w-3.5 h-3.5 text-[#FF1935]" />
            Visitor Language Handling (Voice &amp; Chat)
          </label>
          <ThemeSelect
            variant="light"
            ariaLabel="Visitor Language Handling"
            value={priv.aiLanguages}
            onChange={(val) => setPriv((p) => ({ ...p, aiLanguages: val }))}
            options={[
              {
                value: 'Auto-Match Visitor (English UK + Urdu / Roman Urdu)',
                label: 'Auto-Match Visitor (English UK + Urdu / Roman Urdu)',
                sublabel:
                  'Automatically replies in British English or Urdu/Roman Urdu to match the visitor',
              },
              {
                value: 'British English (UK) Only',
                label: 'British English (UK) Only',
                sublabel:
                  'Strictly UK English spelling & commercial terminology across all replies',
              },
              {
                value: 'Multilingual Global Auto-Detect',
                label: 'Multilingual Global Auto-Detect',
                sublabel: 'Detects and converses seamlessly in any language the visitor uses',
              },
            ]}
          />
        </div>

        {/* Connected AI Modules Matrix + Live Diagnostic Sandbox (Dark Executive Card) */}
        <div className="pt-4 border-t border-[#E5E7EB] grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Connected Modules & Feature Switches */}
          <div className="lg:col-span-7 p-5 rounded-2xl bg-[#0B0D14] text-white space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                  Unified AI Architecture · 6 Connected Modules
                </p>
                <h3 className="text-sm font-extrabold mt-0.5">
                  Active Platform AI Capabilities
                </h3>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-white/[0.06] text-white/80 border border-white/10">
                {activeModelSummary}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Always-connected Live Voice & Chat status cards */}
              <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5">
                  <Mic className="w-4 h-4 text-[#FF1935] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-white">Live Voice Concierge</p>
                    <p className="text-[11px] text-white/60 mt-0.5">
                      Bidirectional audio + tool calling via Gemini Live
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 shrink-0">
                  Live
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5">
                  <Bot className="w-4 h-4 text-[#FF1935] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-white">Smart Visitor Chat</p>
                    <p className="text-[11px] text-white/60 mt-0.5">
                      Powered by {activeProviderLabel} · service routing &amp; call booking
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 shrink-0">
                  Live
                </span>
              </div>

              {/* Toggleable Studio AI Agents */}
              <label className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#FF1935]/40 flex items-start justify-between gap-2.5 cursor-pointer transition-colors">
                <div className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-[#FF1935] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-white">AI Email Writing Agent</p>
                    <p className="text-[11px] text-white/60 mt-0.5">
                      Drafts client replies &amp; WICK templates via {activeProviderLabel}
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={priv.enableAiEmailWriter}
                  onChange={(e) =>
                    setPriv((p) => ({ ...p, enableAiEmailWriter: e.target.checked }))
                  }
                  className="mt-1 accent-[#FF1935] shrink-0"
                />
              </label>

              <label className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#FF1935]/40 flex items-start justify-between gap-2.5 cursor-pointer transition-colors">
                <div className="flex items-start gap-2.5">
                  <FileText className="w-4 h-4 text-[#FF1935] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-white">Blog &amp; Project AI Writer</p>
                    <p className="text-[11px] text-white/60 mt-0.5">
                      Generates SEO articles, case studies &amp; FAQs via {activeProviderLabel}
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={priv.enableAiContentWriter}
                  onChange={(e) =>
                    setPriv((p) => ({ ...p, enableAiContentWriter: e.target.checked }))
                  }
                  className="mt-1 accent-[#FF1935] shrink-0"
                />
              </label>

              <label className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#FF1935]/40 flex items-start justify-between gap-2.5 cursor-pointer transition-colors sm:col-span-2">
                <div className="flex items-start gap-2.5">
                  <ImageIcon className="w-4 h-4 text-[#FF1935] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-white">
                      AI Media &amp; WebP Studio Generator
                    </p>
                    <p className="text-[11px] text-white/60 mt-0.5">
                      Generates &amp; edits bespoke studio visuals automatically saved as optimized
                      WebP assets
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={priv.enableAiImageStudio}
                  onChange={(e) =>
                    setPriv((p) => ({ ...p, enableAiImageStudio: e.target.checked }))
                  }
                  className="mt-1 accent-[#FF1935] shrink-0"
                />
              </label>
            </div>
          </div>

          {/* Right: Interactive Live AI Diagnostic Sandbox */}
          <div className="lg:col-span-5 p-5 rounded-2xl bg-[#F8F9FB] border border-[#E5E7EB] flex flex-col justify-between gap-3">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#101114]">
                  <Play className="w-3.5 h-3.5 text-[#FF1935]" />
                  Live AI Diagnostic Console
                </div>
                {aiTestResult?.ok && typeof aiTestResult.latencyMs === 'number' && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-mono text-[10px] font-bold">
                    {aiTestResult.latencyMs} ms
                  </span>
                )}
              </div>

              <p className="text-[11px] text-[#555B66] leading-relaxed">
                Verify your selected <strong className="text-[#101114]">{activeProviderLabel}</strong>{' '}
                model, brand tone, and language configuration live against the server before saving.
              </p>

              <textarea
                rows={2}
                value={aiTestPrompt}
                onChange={(e) => setAiTestPrompt(e.target.value)}
                placeholder={`Type any test prompt to verify ${activeProviderLabel}...`}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#101114] focus:outline-none focus:border-[#FF1935]"
              />

              <button
                type="button"
                disabled={testingAi}
                onClick={() => void handleTestAi(aiTestPrompt)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF1935] text-white text-xs font-bold hover:bg-[#101114] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {testingAi ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                {testingAi
                  ? `Running Live ${priv.aiProvider === 'openai' ? 'ChatGPT' : 'Gemini'} Test...`
                  : `Run Live ${priv.aiProvider === 'openai' ? 'ChatGPT' : 'Gemini'} Diagnostic`}
              </button>
            </div>

            {aiTestResult && (
              <div
                className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                  aiTestResult.ok
                    ? 'bg-white border-emerald-200 text-[#101114]'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {aiTestResult.ok ? (
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono font-bold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {aiTestResult.provider === 'openai' ? 'OpenAI ChatGPT' : 'Google Gemini'}
                      </span>
                      <span>·</span>
                      <span>{aiTestResult.model}</span>
                      {aiTestResult.provider !== 'openai' && aiTestResult.thinkingLevel && (
                        <>
                          <span>·</span>
                          <span>Thinking: {aiTestResult.thinkingLevel}</span>
                        </>
                      )}
                    </div>
                    <p className="text-[11px] text-[#374151] whitespace-pre-wrap">
                      {aiTestResult.reply}
                    </p>
                  </div>
                ) : (
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="text-[11px]">{aiTestResult.error}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Visitor Concierge Behavior Switches */}
        <div className="pt-2 space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66]">
            Visitor Concierge Automation Rules
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              {
                key: 'enableAutoNavigate' as const,
                title: 'Auto-Switch Visitor Screens',
                desc: 'Suggest services and navigate pages live based on visitor interest.',
              },
              {
                key: 'enableAssistantBooking' as const,
                title: 'Assistant Call Booking',
                desc: 'Let visitors confirm & book open strategy slots directly inside chat.',
              },
              {
                key: 'enableAssistantLeadCapture' as const,
                title: 'Capture Name, Phone & Optional Email',
                desc: 'Display confirmation cards with Confirm & Send inside chat history.',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] flex items-start gap-3 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={pub[item.key]}
                  onChange={(e) => setPub((p) => ({ ...p, [item.key]: e.target.checked }))}
                  className="mt-1 accent-[#FF1935]"
                />
                <div>
                  <p className="text-xs font-extrabold text-[#101114]">{item.title}</p>
                  <p className="text-[11px] text-[#555B66] mt-0.5">{item.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Footer Social Media Links Manager */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-3 border-b border-[#E5E7EB] pb-4">
          <div className="w-10 h-10 rounded-xl bg-[#FF1935]/10 text-[#FF1935] flex items-center justify-center">
            <Share2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#101114]">
              Footer Social Media Links
            </h2>
            <p className="text-xs text-[#555B66]">
              Any populated link automatically appears in your public website footer. Leave blank to
              hide a channel.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(
            [
              { key: 'socialFacebook', label: 'Facebook URL', ph: 'https://facebook.com/reachwick' },
              {
                key: 'socialInstagram',
                label: 'Instagram URL',
                ph: 'https://instagram.com/reachwick',
              },
              {
                key: 'socialLinkedin',
                label: 'LinkedIn URL',
                ph: 'https://linkedin.com/company/reachwick',
              },
              { key: 'socialYoutube', label: 'YouTube URL', ph: 'https://youtube.com/@reachwick' },
              { key: 'socialTiktok', label: 'TikTok URL', ph: 'https://tiktok.com/@reachwick' },
              { key: 'socialX', label: 'X (Twitter) URL', ph: 'https://x.com/reachwick' },
              {
                key: 'socialWhatsapp',
                label: 'WhatsApp Direct Link',
                ph: 'https://wa.me/447723122581',
              },
            ] as const
          ).map((field) => (
            <div key={field.key}>
              <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                {field.label}
              </label>
              <input
                type="url"
                value={pub[field.key]}
                onChange={(e) => setPub((p) => ({ ...p, [field.key]: e.target.value }))}
                placeholder={field.ph}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs font-mono focus:outline-none focus:border-[#FF1935]"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Save Bar */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#FF1935] text-white text-xs font-extrabold hover:bg-[#101114] transition-colors disabled:opacity-60 cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Saving & Syncing...' : 'Save All Integrations & Social Links'}
        </button>
      </div>
    </form>
  );
}
