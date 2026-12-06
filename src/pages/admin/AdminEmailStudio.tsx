import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Loader2,
  Mail,
  Save,
  Send,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { auth } from '../../lib/firebase';
import { ThemeSelect } from '../../components/ThemeSelect';

interface BrandedEmailTemplate {
  id: string;
  label: string;
  triggerDescription: string;
  enabled: boolean;
  subject: string;
  kicker: string;
  heading: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  variables: string[];
}

interface RawServerTemplate {
  id: string;
  label?: string;
  name?: string;
  triggerDescription?: string;
  triggerLabel?: string;
  enabled?: boolean;
  subject?: string;
  kicker?: string;
  heading?: string;
  body?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  variables?: string[];
}

function extractVariablesFromTemplate(tpl: RawServerTemplate): string[] {
  const combined = `${tpl.subject || ''} ${tpl.kicker || ''} ${tpl.heading || ''} ${tpl.body || ''} ${tpl.ctaLabel || ''} ${tpl.ctaUrl || ''}`;
  const matches = new Set<string>();
  const regex = /\{\{(\w+)\}\}/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(combined)) !== null) {
    matches.add(m[1]);
  }
  return Array.from(matches);
}

function normalizeTemplate(raw: RawServerTemplate): BrandedEmailTemplate {
  const vars =
    Array.isArray(raw.variables) && raw.variables.length > 0
      ? raw.variables.filter((v): v is string => typeof v === 'string')
      : extractVariablesFromTemplate(raw);
  return {
    id: String(raw.id || ''),
    label: String(raw.label || raw.name || raw.id || 'Email Template'),
    triggerDescription: String(raw.triggerDescription || raw.triggerLabel || ''),
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : true,
    subject: String(raw.subject || ''),
    kicker: String(raw.kicker || ''),
    heading: String(raw.heading || ''),
    body: String(raw.body || ''),
    ctaLabel: String(raw.ctaLabel || ''),
    ctaUrl: String(raw.ctaUrl || ''),
    variables: vars,
  };
}

const SAMPLE_VARS: Record<string, string> = {
  name: 'Alex Henderson',
  email: 'alex@hendersonfleet.co.uk',
  phone: '+44 7700 900123',
  service: 'Commercial Vehicle Wrap Design',
  budget: '£2,400 – £4,500',
  message: 'Looking to wrap 4 Ford Transit Custom vans in matte obsidian & racing red with matching website.',
  projectLine: ' (Reference Project: Apex Fleet Ford Transit Commercial Wrap)',
  sourceLabel: 'Website Contact Enquiry',
  bookingRef: 'RW-8A4F2C',
  date: '2026-12-10',
  time: '14:00',
  timezone: 'Europe/London',
  provider: 'Google Meet',
  meetingProvider: 'Google Meet',
  durationMinutes: '30',
  instructions: 'Join 2 minutes early via the link above. Have your vehicle specs or website URL handy.',
  meetingLink: 'https://meet.google.com/reachwick-studio',
  hostName: 'ReachWick Strategy Directors',
  appUrl: 'https://reachwick.co.uk',
};

function interpolatePreview(text: string): string {
  return String(text || '').replace(/\{\{(\w+)\}\}/g, (_m, key: string) => SAMPLE_VARS[key] ?? `{{${key}}}`);
}

const TONE_OPTIONS = [
  { value: 'Executive & Warm', label: 'Executive & Warm', sublabel: 'Polished ReachWick agency tone' },
  { value: 'Concise Quote Follow-Up', label: 'Concise Quote Follow-Up', sublabel: 'Pricing, timeline & CTA' },
  { value: 'Friendly Check-In', label: 'Friendly Check-In', sublabel: 'Warm & approachable' },
  { value: 'Technical Proposal', label: 'Technical Proposal', sublabel: 'Deliverables & prepress specs' },
];

export function AdminEmailStudio() {
  const [subTab, setSubTab] = useState<'templates' | 'composer'>('templates');
  const [templates, setTemplates] = useState<BrandedEmailTemplate[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rewriting, setRewriting] = useState(false);
  const [aiTemplateHint, setAiTemplateHint] = useState('');
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Composer state
  const [compTo, setCompTo] = useState('');
  const [compName, setCompName] = useState('');
  const [compService, setCompService] = useState('Commercial Vehicle Wrap Design');
  const [compTone, setCompTone] = useState('Executive & Warm');
  const [compInstruction, setCompInstruction] = useState('');
  const [compSubject, setCompSubject] = useState('');
  const [compBody, setCompBody] = useState('');
  const [compCtaLabel, setCompCtaLabel] = useState('Book a Discovery Call');
  const [compCtaUrl, setCompCtaUrl] = useState(
    typeof window !== 'undefined' ? `${window.location.origin}/book-a-call` : ''
  );
  const [drafting, setDrafting] = useState(false);
  const [sending, setSending] = useState(false);

  const loadTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) return;
      const fetchWithRetry = async (attempt = 0): Promise<Response | null> => {
        try {
          return await fetch('/api/emails/templates', {
            headers: { Authorization: `Bearer ${token}` },
          });
        } catch {
          if (attempt < 2) {
            await new Promise((r) => window.setTimeout(r, 600 * (attempt + 1)));
            return fetchWithRetry(attempt + 1);
          }
          return null;
        }
      };

      const res = await fetchWithRetry();
      if (res && res.ok) {
        const data = (await res.json()) as { templates?: RawServerTemplate[] };
        const list = Array.isArray(data.templates)
          ? data.templates.filter(Boolean).map(normalizeTemplate)
          : [];
        setTemplates(list);
        if (list.length > 0) {
          setSelectedId((prev) => prev || list[0].id);
        }
      } else {
        setBanner({
          kind: 'err',
          text: 'Could not reach the email template server right now. Please reload in a moment.',
        });
      }
    } catch {
      setBanner({
        kind: 'err',
        text: 'Could not load email templates right now. Please reload in a moment.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === selectedId) || templates[0] || null,
    [templates, selectedId]
  );

  const updateActiveField = <K extends keyof BrandedEmailTemplate>(
    key: K,
    value: BrandedEmailTemplate[K]
  ) => {
    if (!activeTemplate) return;
    setTemplates((prev) =>
      prev.map((t) => (t.id === activeTemplate.id ? { ...t, [key]: value } : t))
    );
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTemplate) return;
    setSaving(true);
    setBanner(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin login required.');
      const res = await fetch('/api/emails/templates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(activeTemplate),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not save template.');
      }
      setBanner({
        kind: 'ok',
        text: `Saved "${activeTemplate.label}" template — live immediately for all outgoing emails.`,
      });
    } catch (err) {
      setBanner({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to save email template.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAiRewriteTemplate = async () => {
    if (!activeTemplate) return;
    setRewriting(true);
    setBanner(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin login required.');
      const res = await fetch('/api/ai/write-content', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mode: 'email_template',
          topic: `${activeTemplate.label} — ${aiTemplateHint.trim() || activeTemplate.triggerDescription}`,
          details: `Subject: ${activeTemplate.subject}\nHeading: ${activeTemplate.heading}\nBody:\n${activeTemplate.body}\nAllowed variables: ${(activeTemplate.variables ?? []).map((v) => `{{${v}}}`).join(', ')}`,
        }),
      });
      const payload = (await res.json()) as {
        data?: {
          subject?: string;
          kicker?: string;
          heading?: string;
          body?: string;
          ctaLabel?: string;
        };
        error?: string;
      };
      if (!res.ok || !payload.data) {
        throw new Error(payload.error || 'Gemini AI could not rewrite this template.');
      }
      const d = payload.data;
      setTemplates((prev) =>
        prev.map((t) =>
          t.id === activeTemplate.id
            ? {
                ...t,
                subject: d.subject || t.subject,
                kicker: d.kicker || t.kicker,
                heading: d.heading || t.heading,
                body: d.body || t.body,
                ctaLabel: d.ctaLabel || t.ctaLabel,
              }
            : t
        )
      );
      setBanner({
        kind: 'ok',
        text: 'Gemini AI rewrote this email template while preserving dynamic variables — click Save Template to publish!',
      });
    } catch (err) {
      setBanner({
        kind: 'err',
        text: err instanceof Error ? err.message : 'AI rewrite failed.',
      });
    } finally {
      setRewriting(false);
    }
  };

  const handleDraftCustomEmail = async () => {
    setDrafting(true);
    setBanner(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin login required.');
      const res = await fetch('/api/ai/write-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          recipientName: compName.trim() || 'Client',
          recipientEmail: compTo.trim(),
          service: compService,
          instruction:
            compInstruction.trim() ||
            `Write a persuasive ReachWick email introducing our ${compService} service and inviting them to book a call.`,
          tone: compTone,
        }),
      });
      const data = (await res.json()) as { subject?: string; body?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Gemini AI Email Agent could not draft right now.');
      }
      if (data.subject) setCompSubject(data.subject);
      if (data.body) setCompBody(data.body);
      setBanner({ kind: 'ok', text: 'Gemini AI Email Agent generated your draft!' });
    } catch (err) {
      setBanner({
        kind: 'err',
        text: err instanceof Error ? err.message : 'AI drafting failed.',
      });
    } finally {
      setDrafting(false);
    }
  };

  const handleSendCustomEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    if (!compTo.trim() || !compTo.includes('@')) {
      setBanner({ kind: 'err', text: 'Please enter a valid recipient email address.' });
      return;
    }
    if (compSubject.trim().length < 2 || compBody.trim().length < 5) {
      setBanner({ kind: 'err', text: 'Please enter both a subject and message body.' });
      return;
    }

    setSending(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin login required.');
      const res = await fetch('/api/emails/send-custom', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          to: compTo.trim(),
          subject: compSubject.trim(),
          body: compBody.trim(),
          ctaLabel: compCtaLabel.trim(),
          ctaUrl: compCtaUrl.trim(),
        }),
      });
      const data = (await res.json()) as { sent?: boolean; to?: string; error?: string };
      if (!res.ok || !data.sent) {
        throw new Error(
          data.error ||
            'Add SMTP_PASS in Settings > Secrets for hello@reachwick.co.uk (smtp.hostinger.com:465).'
        );
      }
      setBanner({
        kind: 'ok',
        text: `Branded ReachWick email dispatched to ${data.to} via hello@reachwick.co.uk.`,
      });
    } catch (err) {
      setBanner({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Email send failed.',
      });
    } finally {
      setSending(false);
    }
  };

  const previewKicker =
    subTab === 'templates' && activeTemplate
      ? interpolatePreview(activeTemplate.kicker)
      : 'REACHWICK STUDIO DESK';
  const previewHeading =
    subTab === 'templates' && activeTemplate
      ? interpolatePreview(activeTemplate.heading)
      : compSubject.trim() || 'Your Tailored ReachWick Proposal';
  const previewBody =
    subTab === 'templates' && activeTemplate
      ? interpolatePreview(activeTemplate.body)
      : compBody.trim() ||
        'Draft a message with our Gemini AI Email Agent on the left to preview how your client will see it inside the ReachWick branded HTML email shell.';
  const previewCtaLabel =
    subTab === 'templates' && activeTemplate
      ? interpolatePreview(activeTemplate.ctaLabel)
      : compCtaLabel.trim();

  if (loading) {
    return (
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-12 flex items-center justify-center gap-3 text-sm text-[#555B66]">
        <Loader2 className="w-5 h-5 text-[#FF1935] animate-spin" />
        Loading ReachWick Email Studio &amp; Templates...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Studio Header + Mode Switch */}
      <div className="bg-[#0B0D14] text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FF1935] flex items-center justify-center shrink-0">
            <Mail className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#FF1935]">
              Hostinger SSL · smtp.hostinger.com:465 · hello@reachwick.co.uk
            </p>
            <h2 className="text-lg font-extrabold">
              Branded Email Templates &amp; Gemini AI Email Agent
            </h2>
            <p className="text-xs text-white/65 mt-0.5">
              Customize automatic lead &amp; booking templates or compose personalized branded emails
              with the same Gemini AI engine powering your live concierge.
            </p>
          </div>
        </div>

        <div className="inline-flex bg-white/10 p-1 rounded-full">
          <button
            type="button"
            onClick={() => {
              setSubTab('templates');
              setBanner(null);
            }}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
              subTab === 'templates' ? 'bg-[#FF1935] text-white' : 'text-white/75 hover:text-white'
            }`}
          >
            Automated Templates ({templates.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab('composer');
              setBanner(null);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
              subTab === 'composer' ? 'bg-[#FF1935] text-white' : 'text-white/75 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI Email Writer &amp; Send
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
            banner.kind === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {banner.kind === 'ok' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Main Split: Editor Left / Live Branded HTML Preview Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 space-y-5">
          {subTab === 'templates' && activeTemplate ? (
            <form
              onSubmit={handleSaveTemplate}
              className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-5"
            >
              {/* Template Picker Pills */}
              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#555B66]">
                  Select Automated Trigger Template
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {templates.map((tpl) => {
                    const active = tpl.id === activeTemplate.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(tpl.id);
                          setBanner(null);
                        }}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-[#101114] text-white border-[#101114]'
                            : 'bg-[#F8F9FB] text-[#101114] border-[#E5E7EB] hover:border-[#FF1935]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold truncate">{tpl.label}</span>
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              tpl.enabled ? 'bg-emerald-400' : 'bg-gray-400'
                            }`}
                          />
                        </div>
                        <p
                          className={`text-[10px] mt-0.5 truncate ${
                            active ? 'text-white/65' : 'text-[#555B66]'
                          }`}
                        >
                          {tpl.triggerDescription}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* AI Template Rewrite Strip */}
              <div className="p-4 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] space-y-2.5">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#101114] flex items-center gap-1.5">
                  <Wand2 className="w-3.5 h-3.5 text-[#FF1935]" />
                  Rewrite This Template with Gemini AI
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={aiTemplateHint}
                    onChange={(e) => setAiTemplateHint(e.target.value)}
                    placeholder="Optional direction e.g. Make it punchier, highlight 48-hour wrap proofs..."
                    className="flex-1 px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#101114] focus:outline-none focus:border-[#FF1935]"
                  />
                  <button
                    type="button"
                    disabled={rewriting}
                    onClick={() => void handleAiRewriteTemplate()}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#101114] text-white text-xs font-bold hover:bg-[#FF1935] transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    {rewriting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-[#FF1935]" />
                    )}
                    {rewriting ? 'Rewriting...' : 'AI Rewrite'}
                  </button>
                </div>
              </div>

              {/* Enable Toggle + Variables */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeTemplate.enabled}
                    onChange={(e) => updateActiveField('enabled', e.target.checked)}
                    className="w-4 h-4 accent-[#FF1935]"
                  />
                  <span className="text-xs font-bold text-[#101114]">
                    Active — Automatically send on this trigger
                  </span>
                </label>

                <div className="flex flex-wrap items-center gap-1">
                  {(activeTemplate.variables ?? []).map((v) => (
                    <span
                      key={v}
                      className="px-2 py-0.5 rounded-md bg-[#F3F4F6] border border-[#E5E7EB] font-mono text-[10px] text-[#374151]"
                    >
                      {`{{${v}}}`}
                    </span>
                  ))}
                </div>
              </div>

              {/* Editable Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                    Email Subject Line *
                  </label>
                  <input
                    type="text"
                    required
                    value={activeTemplate.subject}
                    onChange={(e) => updateActiveField('subject', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs font-semibold text-[#101114] focus:outline-none focus:border-[#FF1935]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                    Header Kicker Tag
                  </label>
                  <input
                    type="text"
                    value={activeTemplate.kicker}
                    onChange={(e) => updateActiveField('kicker', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs font-mono text-[#101114]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                  Hero Heading *
                </label>
                <input
                  type="text"
                  required
                  value={activeTemplate.heading}
                  onChange={(e) => updateActiveField('heading', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-sm font-bold text-[#101114]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                  Message Body *
                </label>
                <textarea
                  rows={7}
                  required
                  value={activeTemplate.body}
                  onChange={(e) => updateActiveField('body', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-white text-xs leading-relaxed text-[#101114] focus:outline-none focus:border-[#FF1935]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                    CTA Button Label
                  </label>
                  <input
                    type="text"
                    value={activeTemplate.ctaLabel}
                    onChange={(e) => updateActiveField('ctaLabel', e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                    CTA Button URL
                  </label>
                  <input
                    type="text"
                    value={activeTemplate.ctaUrl}
                    onChange={(e) => updateActiveField('ctaUrl', e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-[#E5E7EB]">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#101114] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  {saving ? 'Saving Template...' : 'Save Branded Template'}
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={handleSendCustomEmail}
              className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-5"
            >
              {/* AI Email Writing Agent Panel */}
              <div className="p-4 rounded-2xl bg-[#0B0D14] text-white space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#FF1935]" />
                    Gemini AI Email Writing Agent
                  </span>
                  <div className="w-56">
                    <ThemeSelect
                      variant="dark"
                      size="sm"
                      ariaLabel="Email Tone"
                      value={compTone}
                      onChange={setCompTone}
                      options={TONE_OPTIONS}
                    />
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={compInstruction}
                  onChange={(e) => setCompInstruction(e.target.value)}
                  placeholder="Describe the email you want Gemini to write (e.g. Quote £3,200 for a full fleet wrap + landing page, highlight 48-hour proof turnaround)..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#FF1935]"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={drafting}
                    onClick={() => void handleDraftCustomEmail()}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-white hover:text-[#101114] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {drafting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    {drafting ? 'Writing Email...' : 'Write Email with Gemini AI'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                    Client Name
                  </label>
                  <input
                    type="text"
                    value={compName}
                    onChange={(e) => setCompName(e.target.value)}
                    placeholder="Alex Henderson"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                    Recipient Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={compTo}
                    onChange={(e) => setCompTo(e.target.value)}
                    placeholder="client@company.co.uk"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                    Service Focus
                  </label>
                  <ThemeSelect
                    variant="light"
                    size="sm"
                    value={compService}
                    onChange={setCompService}
                    options={[
                      { value: 'Commercial Vehicle Wrap Design', label: 'Vehicle Wrap Design' },
                      { value: 'Custom Web Development', label: 'Custom Web Development' },
                      { value: 'Brand Identity & Graphic Design', label: 'Brand & Graphic Design' },
                      { value: 'E-Commerce Solutions', label: 'E-Commerce Solutions' },
                      { value: 'SEO & Growth Strategy', label: 'SEO & Growth' },
                    ]}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                  Subject *
                </label>
                <input
                  type="text"
                  required
                  value={compSubject}
                  onChange={(e) => setCompSubject(e.target.value)}
                  placeholder="Tailored Fleet Wrap & Digital Proposal — ReachWick"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                  Email Body *
                </label>
                <textarea
                  rows={8}
                  required
                  value={compBody}
                  onChange={(e) => setCompBody(e.target.value)}
                  placeholder="Write or generate your message above..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-white text-xs leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                    CTA Button Label
                  </label>
                  <input
                    type="text"
                    value={compCtaLabel}
                    onChange={(e) => setCompCtaLabel(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                    CTA Button URL
                  </label>
                  <input
                    type="url"
                    value={compCtaUrl}
                    onChange={(e) => setCompCtaUrl(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-[#E5E7EB]">
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#101114] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  {sending ? 'Sending via Hostinger...' : 'Send from hello@reachwick.co.uk'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right: Live Branded ReachWick HTML Email Preview (Safe React JSX — Zero innerHTML) */}
        <div className="xl:col-span-5 bg-[#E9EDF4] border border-[#D9DFE9] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.12em] text-[#4B5563]">
            <span className="inline-flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-[#FF1935]" />
              Live Branded Email Preview
            </span>
            <span className="font-mono text-[10px]">ReachWick HTML Shell</span>
          </div>

          <div className="bg-white rounded-2xl overflow-hidden border border-[#E3E6EC] shadow-lg">
            {/* Branded Obsidian Header */}
            <div className="bg-[#0B0D14] px-6 py-5 border-b-4 border-[#FF1935] flex items-center justify-between">
              <span className="text-lg font-black tracking-tight text-white">
                REACH<span className="text-[#FF1935]">WICK</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/60">
                {previewKicker}
              </span>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4">
              <h3 className="text-lg font-extrabold text-[#0E1015] leading-snug">
                {previewHeading}
              </h3>

              <div className="space-y-2.5 text-xs text-[#374151] leading-relaxed">
                {previewBody
                  .split(/\n{2,}/)
                  .filter((p) => p.trim())
                  .map((para, idx) => (
                    <p key={idx} className="whitespace-pre-line">
                      {para.trim()}
                    </p>
                  ))}
              </div>

              {subTab === 'templates' && activeTemplate && (
                <div className="p-3.5 rounded-xl bg-[#F8F9FB] border border-[#E3E6EC] text-[11px] space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#586070] font-semibold">Service Focus</span>
                    <span className="text-[#0E1015] font-bold">{SAMPLE_VARS.service}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#586070] font-semibold">Reference</span>
                    <span className="font-mono text-[#0E1015] font-bold">{SAMPLE_VARS.bookingRef}</span>
                  </div>
                </div>
              )}

              {previewCtaLabel && (
                <div className="pt-1">
                  <span className="inline-block px-5 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-extrabold">
                    {previewCtaLabel}
                  </span>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="bg-[#0B0D14] px-6 py-4 text-[10px] text-white/55 leading-relaxed">
              <p className="text-white font-bold">ReachWick Digital &amp; Vehicle Wrap Studio</p>
              <p>Dagenham, London, UK · Lahore, Pakistan</p>
              <p>+44 7723 122581 · hello@reachwick.co.uk</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
