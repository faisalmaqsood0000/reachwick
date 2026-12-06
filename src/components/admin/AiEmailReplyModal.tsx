import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Mail, Send, Sparkles, X } from 'lucide-react';
import { auth } from '../../lib/firebase';
import { ThemeSelect } from '../ThemeSelect';

export interface AiEmailReplyModalProps {
  open: boolean;
  onClose: () => void;
  recipientName: string;
  recipientEmail: string;
  service?: string;
  context?: string;
  defaultInstruction?: string;
}

const TONE_OPTIONS = [
  { value: 'Executive & Warm', label: 'Executive & Warm', sublabel: 'Polished ReachWick studio tone' },
  { value: 'Concise Quote Follow-Up', label: 'Concise Quote Follow-Up', sublabel: 'Direct pricing & timeline focus' },
  { value: 'Friendly Check-In', label: 'Friendly Check-In', sublabel: 'Approachable & conversational' },
  { value: 'Technical Proposal', label: 'Technical Proposal', sublabel: 'Detailed deliverables & next steps' },
];

export function AiEmailReplyModal({
  open,
  onClose,
  recipientName,
  recipientEmail,
  service = '',
  context = '',
  defaultInstruction = '',
}: AiEmailReplyModalProps) {
  const [to, setTo] = useState(recipientEmail);
  const [tone, setTone] = useState('Executive & Warm');
  const [instruction, setInstruction] = useState(
    defaultInstruction ||
      'Write a persuasive follow-up email thanking them for reaching out, confirming next steps, and inviting them to book a call or confirm scope.'
  );
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Book a Discovery Call');
  const [ctaUrl, setCtaUrl] = useState('');

  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    const isPlaceholder = recipientEmail.endsWith('@lead.reachwick.co.uk');
    setTo(isPlaceholder ? '' : recipientEmail);
    setInstruction(
      defaultInstruction ||
        'Write a persuasive follow-up email thanking them for reaching out, confirming next steps, and inviting them to book a call or confirm scope.'
    );
    setSubject(
      service ? `Re: Your ${service} enquiry — ReachWick Studio` : 'Following up from ReachWick Studio'
    );
    setBody('');
    setCtaLabel('Book a Discovery Call');
    setCtaUrl(
      typeof window !== 'undefined' ? `${window.location.origin}/book-a-call` : ''
    );
    setStatusMsg(null);
  }, [open, recipientEmail, service, defaultInstruction]);

  if (!open) return null;

  const handleGenerate = async () => {
    setGenerating(true);
    setStatusMsg(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin authentication required.');

      const res = await fetch('/api/ai/write-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          recipientName,
          recipientEmail: to,
          service,
          context,
          instruction,
          tone,
        }),
      });
      const data = (await res.json()) as { subject?: string; body?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Gemini AI Email Agent could not draft right now.');
      }
      if (data.subject) setSubject(data.subject);
      if (data.body) setBody(data.body);
      setStatusMsg({ kind: 'ok', text: 'AI email draft ready — review or refine before sending.' });
    } catch (err) {
      setStatusMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to draft email with Gemini AI.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    if (!to.trim() || !to.includes('@')) {
      setStatusMsg({ kind: 'err', text: 'Please enter a valid recipient email address.' });
      return;
    }
    if (subject.trim().length < 2 || body.trim().length < 5) {
      setStatusMsg({ kind: 'err', text: 'Please draft or write both an email subject and message.' });
      return;
    }

    setSending(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin authentication required.');

      const res = await fetch('/api/emails/send-custom', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          to: to.trim(),
          subject: subject.trim(),
          body: body.trim(),
          ctaLabel: ctaLabel.trim(),
          ctaUrl: ctaUrl.trim(),
        }),
      });
      const data = (await res.json()) as { sent?: boolean; to?: string; error?: string };
      if (!res.ok || !data.sent) {
        throw new Error(
          data.error ||
            'Add SMTP_PASS in Settings > Secrets to dispatch emails from hello@reachwick.co.uk.'
        );
      }
      setStatusMsg({
        kind: 'ok',
        text: `Branded ReachWick email sent to ${data.to} via hello@reachwick.co.uk.`,
      });
    } catch (err) {
      setStatusMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Could not send email.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[80] bg-[#0B0D14]/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white border border-[#E5E7EB] rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl my-6">
        {/* Header */}
        <div className="bg-[#0B0D14] text-white px-6 py-5 flex items-center justify-between gap-4 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FF1935] text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                Gemini AI Email Writing Agent · hello@reachwick.co.uk
              </p>
              <h3 className="text-base font-extrabold truncate">
                Compose Branded Reply to {recipientName || 'Client'}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI email composer"
            className="p-2 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSend} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto rw-no-scrollbar">
          {statusMsg && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                statusMsg.kind === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {statusMsg.kind === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />}
              <span>{statusMsg.text}</span>
            </div>
          )}

          {/* AI Drafting Bar */}
          <div className="p-4 rounded-2xl bg-[#F6F7F9] border border-[#E5E7EB] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#101114] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FF1935]" />
                AI Drafting Controls
              </span>
              <div className="w-56">
                <ThemeSelect
                  variant="light"
                  size="sm"
                  ariaLabel="Email Tone"
                  value={tone}
                  onChange={setTone}
                  options={TONE_OPTIONS}
                />
              </div>
            </div>

            <textarea
              rows={2}
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              placeholder="Tell Gemini what to include (e.g. quote £2,400 for 3 Ford Transit wraps, 48-hour proof turnaround, link to book a call)..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#101114] focus:outline-none focus:border-[#FF1935]"
            />

            <div className="flex justify-end">
              <button
                type="button"
                disabled={generating}
                onClick={() => void handleGenerate()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#101114] text-white text-xs font-bold hover:bg-[#FF1935] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {generating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-[#FF1935]" />
                )}
                {generating ? 'Drafting with Gemini AI...' : 'Draft Email with ReachWick AI'}
              </button>
            </div>
          </div>

          {/* Recipient & Subject */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                Recipient Email *
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-[#555B66] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="client@company.co.uk"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs font-mono text-[#101114] focus:outline-none focus:border-[#FF1935]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                Email Subject *
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Your ReachWick Proposal & Next Steps"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs font-semibold text-[#101114] focus:outline-none focus:border-[#FF1935]"
              />
            </div>
          </div>

          {/* Body */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
              Message Body * (Wrapped Automatically in ReachWick Branded HTML Template)
            </label>
            <textarea
              rows={8}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Click 'Draft Email with ReachWick AI' above or write your message directly..."
              className="w-full px-4 py-3 rounded-xl border border-[#E5E7EB] bg-white text-sm text-[#101114] leading-relaxed focus:outline-none focus:border-[#FF1935]"
            />
          </div>

          {/* Optional CTA Button inside Branded Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                Email CTA Button Label (Optional)
              </label>
              <input
                type="text"
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                placeholder="Book a Discovery Call"
                className="w-full px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs text-[#101114]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#555B66] mb-1.5">
                Email CTA URL (Optional)
              </label>
              <input
                type="url"
                value={ctaUrl}
                onChange={(e) => setCtaUrl(e.target.value)}
                placeholder="https://reachwick.co.uk/book-a-call"
                className="w-full px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs font-mono text-[#101114]"
              />
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-3 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-[#555B66]">
              Dispatched securely via Hostinger SSL (<span className="font-mono">smtp.hostinger.com:465</span>)
            </p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-full border border-[#E5E7EB] text-xs font-bold text-[#555B66] hover:text-[#101114] cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#101114] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                {sending ? 'Sending...' : 'Send Branded Email'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
