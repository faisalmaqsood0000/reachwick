import React, { useState } from 'react';
import {
  Bell,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  Phone,
  Send,
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react';
import { auth } from '../../lib/firebase';
import {
  deleteBookingAdmin,
  formatRecordDate,
  updateBookingAdmin,
} from '../../lib/cmsService';
import type { BookingRecord, BookingStatus, MeetingProvider } from '../../types/cms';
import { ThemeSelect } from '../../components/ThemeSelect';
import { AiEmailReplyModal } from '../../components/admin/AiEmailReplyModal';

interface AdminBookingsProps {
  bookings: BookingRecord[];
  onChanged: () => Promise<void>;
}

function providerLabel(provider?: MeetingProvider): string {
  if (provider === 'zoom') return 'Zoom Meeting';
  if (provider === 'phone') return 'Direct Phone';
  return 'Google Meet';
}

export function AdminBookings({ bookings, onChanged }: AdminBookingsProps) {
  const [savingId, setSavingId] = useState<string | null>(null);
  const [remindingKey, setRemindingKey] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [linkDraft, setLinkDraft] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [replyTarget, setReplyTarget] = useState<BookingRecord | null>(null);

  const handleStatusChange = async (booking: BookingRecord, status: BookingStatus) => {
    setSavingId(booking.id);
    try {
      await updateBookingAdmin(
        booking.id,
        {
          status,
          adminNotes: notesDraft[booking.id] ?? booking.adminNotes ?? '',
        },
        booking.date,
        booking.time
      );
      await onChanged();
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveDetails = async (booking: BookingRecord) => {
    setSavingId(booking.id);
    setBanner(null);
    try {
      await updateBookingAdmin(
        booking.id,
        {
          adminNotes: notesDraft[booking.id] ?? booking.adminNotes ?? '',
          meetingLink: linkDraft[booking.id] ?? booking.meetingLink ?? '',
        },
        booking.date,
        booking.time
      );
      await onChanged();
      setBanner({ kind: 'ok', text: `Saved prep notes & meeting link for ${booking.bookingRef}.` });
    } finally {
      setSavingId(null);
    }
  };

  const handleSendReminder = async (
    booking: BookingRecord,
    kind: 'confirmation' | 'day_started' | 'before_30_min'
  ) => {
    const key = `${booking.id}_${kind}`;
    setRemindingKey(key);
    setBanner(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin login required.');
      const res = await fetch('/api/bookings/send-reminder', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          kind,
          bookingRef: booking.bookingRef,
          name: booking.name,
          email: booking.email,
          service: booking.service,
          date: booking.date,
          time: booking.time,
          timezone: booking.timezone,
          meetingProvider: booking.meetingProvider || 'google_meet',
          meetingLink: linkDraft[booking.id] ?? booking.meetingLink ?? '',
        }),
      });
      const data = (await res.json()) as { sent?: boolean; error?: string };
      if (!res.ok || !data.sent) {
        throw new Error(data.error || 'SMTP is not configured in Settings > Secrets.');
      }

      const flagPatch =
        kind === 'day_started'
          ? { reminderDaySent: true }
          : kind === 'before_30_min'
          ? { reminder30MinSent: true }
          : { confirmationEmailSent: true };

      await updateBookingAdmin(booking.id, flagPatch, booking.date, booking.time);
      await onChanged();
      setBanner({
        kind: 'ok',
        text: `Sent ${
          kind === 'day_started'
            ? 'day-started follow-up'
            : kind === 'before_30_min'
            ? '30-minute reminder'
            : 'confirmation'
        } email to ${booking.email}.`,
      });
    } catch (err) {
      setBanner({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to dispatch email reminder.',
      });
    } finally {
      setRemindingKey(null);
    }
  };

  const handleDelete = async (booking: BookingRecord) => {
    setSavingId(booking.id);
    try {
      await deleteBookingAdmin(booking.id, booking.date, booking.time);
      await onChanged();
    } finally {
      setSavingId(null);
    }
  };

  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;

  return (
    <div className="space-y-6">
      {/* Native Custom Booking Engine Banner */}
      <div className="bg-[#101114] text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-white/75">
              100% Native ReachWick Call Scheduler · `bookings`
            </span>
          </div>
          <h2 className="text-lg font-extrabold">
            Google Meet &amp; Zoom Strategy Calls ({confirmedCount} Active)
          </h2>
          <p className="text-xs text-white/60 max-w-2xl">
            Bookings from <span className="font-mono">/book-a-call</span> and the Live Voice /
            Chat Assistant are stored separately here with automated confirmation, morning-of-day,
            and 30-minute pre-call email reminders.
          </p>
        </div>

        <div className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-center">
          <p className="text-[10px] uppercase tracking-[0.12em] text-white/50">Total Bookings</p>
          <p className="text-xl font-extrabold font-mono text-white">{bookings.length}</p>
        </div>
      </div>

      {banner && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-semibold ${
            banner.kind === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* Bookings List */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4">
        {bookings.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#555B66]">
            No calls booked yet. Bookings submitted from <span className="font-mono">/book-a-call</span>{' '}
            or the AI Assistant will appear here instantly.
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((b) => {
              const currentLink = linkDraft[b.id] ?? b.meetingLink ?? '';
              return (
                <div
                  key={b.id}
                  className="p-5 rounded-2xl border border-[#E5E7EB] bg-[#FAFAFB] space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-[#101114] text-white">
                          {b.bookingRef}
                        </span>
                        <span className="text-xs font-bold text-[#FF1935]">{b.service}</span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700">
                          <Video className="w-3 h-3" />
                          {providerLabel(b.meetingProvider)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-gray-200 text-gray-800">
                          {b.source === 'voice_assistant' ? (
                            <>
                              <Bot className="w-3 h-3 text-[#FF1935]" />
                              AI Assistant
                            </>
                          ) : (
                            <>
                              <Globe className="w-3 h-3" />
                              Book Page
                            </>
                          )}
                        </span>
                      </div>

                      <h4 className="text-base font-extrabold text-[#101114]">
                        {b.name}
                        {b.company ? (
                          <span className="font-medium text-[#555B66]"> · {b.company}</span>
                        ) : null}
                      </h4>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-[#555B66]">
                        <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#101114]">
                          <Calendar className="w-3.5 h-3.5 text-[#FF1935]" />
                          {b.date}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#101114]">
                          <Clock className="w-3.5 h-3.5 text-[#FF1935]" />
                          {b.time} ({b.timezone})
                        </span>
                        <a
                          href={`mailto:${b.email}`}
                          className="inline-flex items-center gap-1 hover:text-[#FF1935]"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          {b.email}
                        </a>
                        {b.phone && (
                          <a
                            href={`tel:${b.phone}`}
                            className="inline-flex items-center gap-1 hover:text-[#FF1935] font-mono"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            {b.phone}
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="w-44">
                        <ThemeSelect
                          variant="light"
                          size="sm"
                          ariaLabel="Booking Status"
                          value={b.status}
                          disabled={savingId === b.id}
                          onChange={(val) => void handleStatusChange(b, val as BookingStatus)}
                          options={[
                            { value: 'confirmed', label: 'Confirmed' },
                            { value: 'completed', label: 'Completed' },
                            { value: 'cancelled', label: 'Cancelled (Release Slot)' },
                          ]}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={savingId === b.id}
                        onClick={() => void handleDelete(b)}
                        aria-label="Delete booking"
                        className="p-2 rounded-lg border border-[#E5E7EB] bg-white text-[#555B66] hover:text-red-600 hover:border-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Email Automation & Manual Reminder Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-white border border-[#E5E7EB]">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-bold text-[#101114] inline-flex items-center gap-1">
                        <Bell className="w-3.5 h-3.5 text-[#FF1935]" />
                        Reminders:
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-1 ${
                          b.confirmationEmailSent
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        Confirm {b.confirmationEmailSent ? 'Sent' : 'Pending'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-1 ${
                          b.reminderDaySent
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        Day-Start {b.reminderDaySent ? 'Sent' : 'Scheduled'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-1 ${
                          b.reminder30MinSent
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        30-Min {b.reminder30MinSent ? 'Sent' : 'Scheduled'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={remindingKey === `${b.id}_day_started`}
                        onClick={() => void handleSendReminder(b, 'day_started')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F6F7F8] hover:bg-[#101114] hover:text-white text-[11px] font-bold text-[#101114] transition-colors cursor-pointer"
                      >
                        {remindingKey === `${b.id}_day_started` ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Send className="w-3 h-3" />
                        )}
                        Send Day Follow-Up
                      </button>
                      <button
                        type="button"
                        disabled={remindingKey === `${b.id}_before_30_min`}
                        onClick={() => void handleSendReminder(b, 'before_30_min')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F6F7F8] hover:bg-[#FF1935] hover:text-white text-[11px] font-bold text-[#101114] transition-colors cursor-pointer"
                      >
                        {remindingKey === `${b.id}_before_30_min` ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Send className="w-3 h-3" />
                        )}
                        Send 30m Alert
                      </button>
                      <button
                        type="button"
                        onClick={() => setReplyTarget(b)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#101114] hover:bg-[#FF1935] text-[11px] font-bold text-white transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3 text-[#FF1935]" />
                        AI Email
                      </button>
                    </div>
                  </div>

                  {b.notes && (
                    <p className="text-xs text-[#374151] bg-white border border-[#E5E7EB] rounded-xl p-3">
                      <span className="font-bold text-[#101114]">Client Notes: </span>
                      {b.notes}
                    </p>
                  )}

                  {/* Meeting Link + Admin Notes */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                    <div className="md:col-span-5 flex items-center gap-1.5">
                      <input
                        type="url"
                        value={currentLink}
                        onChange={(e) =>
                          setLinkDraft((prev) => ({ ...prev, [b.id]: e.target.value }))
                        }
                        placeholder="Google Meet / Zoom URL..."
                        className="flex-1 px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs font-mono focus:outline-none focus:border-[#FF1935]"
                      />
                      {currentLink && currentLink.startsWith('https://') && (
                        <a
                          href={currentLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-xl bg-[#101114] text-white hover:bg-[#FF1935] transition-colors"
                          title="Open meeting room"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                    <input
                      type="text"
                      value={notesDraft[b.id] ?? b.adminNotes ?? ''}
                      onChange={(e) =>
                        setNotesDraft((prev) => ({ ...prev, [b.id]: e.target.value }))
                      }
                      placeholder="Internal call prep notes..."
                      className="md:col-span-5 px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs focus:outline-none focus:border-[#FF1935]"
                    />
                    <button
                      type="button"
                      disabled={savingId === b.id}
                      onClick={() => void handleSaveDetails(b)}
                      className="md:col-span-2 px-4 py-2 rounded-xl bg-[#101114] text-white text-xs font-bold hover:bg-[#FF1935] transition-colors cursor-pointer"
                    >
                      {savingId === b.id ? 'Saving...' : 'Save'}
                    </button>
                  </div>

                  <p className="text-[11px] text-[#555B66]">
                    Booked {formatRecordDate(b.createdAt)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {replyTarget && (
        <AiEmailReplyModal
          open={Boolean(replyTarget)}
          onClose={() => setReplyTarget(null)}
          recipientName={replyTarget.name}
          recipientEmail={replyTarget.email}
          service={replyTarget.service}
          context={[
            `Booking Ref: ${replyTarget.bookingRef}`,
            `Scheduled: ${replyTarget.date} at ${replyTarget.time} (${replyTarget.timezone})`,
            `Platform: ${providerLabel(replyTarget.meetingProvider)}`,
            replyTarget.meetingLink ? `Meeting Link: ${replyTarget.meetingLink}` : '',
            replyTarget.notes ? `Client Notes: ${replyTarget.notes}` : '',
          ]
            .filter(Boolean)
            .join('\n')}
          defaultInstruction="Write a helpful pre-call or post-call follow-up email referencing their booked strategy session and meeting link."
        />
      )}
    </div>
  );
}
