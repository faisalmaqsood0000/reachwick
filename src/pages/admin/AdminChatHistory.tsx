import React, { useMemo, useState } from 'react';
import {
  AudioLines,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  deleteChatSessionAdmin,
  formatRecordDate,
  updateChatSessionAdmin,
} from '../../lib/cmsService';
import type { ChatSessionRecord, ChatSessionStatus } from '../../types/cms';
import { ThemeSelect } from '../../components/ThemeSelect';
import { AiEmailReplyModal } from '../../components/admin/AiEmailReplyModal';

interface AdminChatHistoryProps {
  sessions: ChatSessionRecord[];
  onChanged: () => Promise<void>;
}

const STATUS_BADGE: Record<ChatSessionStatus, string> = {
  confirmed_lead: 'bg-emerald-100 text-emerald-700',
  active: 'bg-amber-100 text-amber-700',
  reviewed: 'bg-blue-100 text-blue-700',
  archived: 'bg-gray-200 text-gray-700',
};

const STATUS_LABEL: Record<ChatSessionStatus, string> = {
  confirmed_lead: 'Confirmed Lead',
  active: 'Active / Unconfirmed',
  reviewed: 'Reviewed',
  archived: 'Archived',
};

export function AdminChatHistory({ sessions, onChanged }: AdminChatHistoryProps) {
  const [filter, setFilter] = useState<'all' | ChatSessionStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [replyTarget, setReplyTarget] = useState<ChatSessionRecord | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      if (filter !== 'all' && s.status !== filter) return false;
      if (!q) return true;
      return (
        (s.visitorName || '').toLowerCase().includes(q) ||
        (s.visitorPhone || '').toLowerCase().includes(q) ||
        (s.visitorEmail || '').toLowerCase().includes(q) ||
        (s.interestedService || '').toLowerCase().includes(q) ||
        (s.messages || []).some((m) => m.toLowerCase().includes(q))
      );
    });
  }, [sessions, filter, searchQuery]);

  const handleStatusChange = async (session: ChatSessionRecord, status: ChatSessionStatus) => {
    setSavingId(session.id);
    try {
      const notes = notesDraft[session.id] ?? session.adminNotes ?? '';
      await updateChatSessionAdmin(session.id, status, notes);
      await onChanged();
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveNotes = async (session: ChatSessionRecord) => {
    setSavingId(session.id);
    try {
      const notes = notesDraft[session.id] ?? session.adminNotes ?? '';
      await updateChatSessionAdmin(session.id, session.status, notes);
      await onChanged();
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (sessionId: string) => {
    setSavingId(sessionId);
    try {
      await deleteChatSessionAdmin(sessionId);
      await onChanged();
    } finally {
      setSavingId(null);
    }
  };

  const confirmedCount = sessions.filter((s) => s.confirmedByVisitor).length;

  return (
    <div className="space-y-6">
      {/* Summary Header Card */}
      <div className="bg-[#101114] text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
            Separate Live Assistant Archive · `chatSessions`
          </p>
          <h2 className="text-lg font-extrabold">
            Live Voice &amp; Smart Chat Conversations ({sessions.length})
          </h2>
          <p className="text-xs text-white/65 max-w-2xl">
            Every visitor conversation, captured Name, Phone Number, optional Email, visited pages,
            and confirmed transcript is stored separately from website contact forms and call
            bookings.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-center">
            <p className="text-[10px] uppercase tracking-[0.12em] text-white/50">Confirmed Leads</p>
            <p className="text-xl font-extrabold font-mono text-emerald-400">{confirmedCount}</p>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-center">
            <p className="text-[10px] uppercase tracking-[0.12em] text-white/50">Total Sessions</p>
            <p className="text-xl font-extrabold font-mono text-white">{sessions.length}</p>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'confirmed_lead', 'active', 'reviewed', 'archived'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                filter === tab
                  ? 'bg-[#101114] text-white'
                  : 'bg-[#F6F7F8] text-[#555B66] hover:text-[#101114]'
              }`}
            >
              {tab === 'all' ? 'All Sessions' : STATUS_LABEL[tab]}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px] flex-1 sm:flex-initial">
          <Search className="w-3.5 h-3.5 text-[#555B66] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, phone, transcript..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs focus:outline-none focus:border-[#FF1935]"
          />
        </div>
      </div>

      {/* Sessions List */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#555B66]">
            No voice or chat sessions match this filter yet.
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((s) => {
              const isExpanded = expandedId === s.id;
              const messageCount = Array.isArray(s.messages) ? s.messages.length : 0;

              return (
                <div
                  key={s.id}
                  className="p-5 rounded-2xl border border-[#E5E7EB] bg-[#FAFAFB] space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${STATUS_BADGE[s.status]}`}
                        >
                          {STATUS_LABEL[s.status]}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#101114] text-white uppercase">
                          {s.mode === 'voice' ? (
                            <AudioLines className="w-3 h-3 text-[#FF1935]" />
                          ) : (
                            <MessageSquare className="w-3 h-3 text-[#FF1935]" />
                          )}
                          {s.mode}
                        </span>
                        {s.confirmedByVisitor && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white">
                            <CheckCircle2 className="w-3 h-3" />
                            Visitor Confirmed
                          </span>
                        )}
                        {s.interestedService && (
                          <span className="text-xs font-bold text-[#FF1935]">
                            {s.interestedService}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-extrabold text-[#101114]">
                        {s.visitorName || 'Anonymous Visitor'}
                      </h3>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-[#555B66]">
                        {s.visitorPhone ? (
                          <a
                            href={`tel:${s.visitorPhone}`}
                            className="inline-flex items-center gap-1.5 font-mono font-bold text-[#101114] hover:text-[#FF1935]"
                          >
                            <Phone className="w-3.5 h-3.5 text-[#FF1935]" />
                            {s.visitorPhone}
                          </a>
                        ) : (
                          <span className="text-xs text-[#9CA3AF]">No phone shared yet</span>
                        )}
                        {s.visitorEmail && (
                          <a
                            href={`mailto:${s.visitorEmail}`}
                            className="inline-flex items-center gap-1 hover:text-[#FF1935]"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            {s.visitorEmail}
                          </a>
                        )}
                        <span className="text-[11px] text-[#555B66]">
                          {messageCount} {messageCount === 1 ? 'message' : 'messages'} · Updated{' '}
                          {formatRecordDate(s.updatedAt || s.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setReplyTarget(s)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#101114] text-white text-xs font-bold hover:bg-[#FF1935] transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#FF1935]" />
                        AI Email
                      </button>

                      <div className="w-36">
                        <ThemeSelect
                          variant="light"
                          size="sm"
                          ariaLabel="Session Status"
                          value={s.status}
                          disabled={savingId === s.id}
                          onChange={(val) =>
                            void handleStatusChange(s, val as ChatSessionStatus)
                          }
                          options={[
                            { value: 'confirmed_lead', label: 'Confirmed Lead' },
                            { value: 'active', label: 'Active' },
                            { value: 'reviewed', label: 'Reviewed' },
                            { value: 'archived', label: 'Archived' },
                          ]}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : s.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white text-xs font-bold text-[#101114] hover:border-[#FF1935] cursor-pointer"
                      >
                        {isExpanded ? 'Hide Transcript' : 'View Transcript'}
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={savingId === s.id}
                        onClick={() => void handleDelete(s.id)}
                        aria-label="Delete chat session"
                        className="p-2 rounded-lg border border-[#E5E7EB] bg-white text-[#555B66] hover:text-red-600 hover:border-red-300 cursor-pointer"
                      >
                        {savingId === s.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Pages Visited Chips */}
                  {Array.isArray(s.pagesVisited) && s.pagesVisited.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-bold text-[#555B66] mr-1">
                        <Compass className="w-3 h-3 text-[#FF1935]" />
                        Screens Visited:
                      </span>
                      {s.pagesVisited.map((p, idx) => (
                        <span
                          key={`${p}_${idx}`}
                          className="px-2 py-0.5 rounded-md bg-white border border-[#E5E7EB] font-mono text-[10px] text-[#374151]"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Expandable Chat History */}
                  {isExpanded && (
                    <div className="rounded-2xl bg-[#0B0D14] text-white p-4 space-y-2.5 max-h-[320px] overflow-y-auto">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/50 flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3 text-[#FF1935]" />
                        Saved Conversation Log
                      </p>
                      {s.messages.length === 0 ? (
                        <p className="text-xs text-white/50">No messages recorded.</p>
                      ) : (
                        s.messages.map((line, i) => {
                          const isVisitor = line.startsWith('[Visitor]');
                          const isSystem =
                            line.startsWith('[System]') || line.startsWith('[Confirmed');
                          return (
                            <div
                              key={i}
                              className={`px-3 py-2 rounded-xl text-xs leading-relaxed ${
                                isVisitor
                                  ? 'bg-[#FF1935]/20 border border-[#FF1935]/35 text-white'
                                  : isSystem
                                  ? 'bg-emerald-950/60 border border-emerald-500/30 text-emerald-200'
                                  : 'bg-white/[0.06] border border-white/10 text-white/85'
                              }`}
                            >
                              {line}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}

                  {/* Internal Admin Notes */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={notesDraft[s.id] ?? s.adminNotes ?? ''}
                      onChange={(e) =>
                        setNotesDraft((prev) => ({ ...prev, [s.id]: e.target.value }))
                      }
                      placeholder="Add internal follow-up note for this visitor..."
                      className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs focus:outline-none focus:border-[#FF1935]"
                    />
                    <button
                      type="button"
                      disabled={savingId === s.id}
                      onClick={() => void handleSaveNotes(s)}
                      className="px-4 py-2 rounded-xl bg-[#101114] text-white text-xs font-bold hover:bg-[#FF1935] transition-colors cursor-pointer"
                    >
                      Save Note
                    </button>
                  </div>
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
          recipientName={replyTarget.visitorName || 'Visitor'}
          recipientEmail={replyTarget.visitorEmail || ''}
          service={replyTarget.interestedService || 'Agency Services'}
          context={[
            replyTarget.visitorPhone ? `Phone: ${replyTarget.visitorPhone}` : '',
            replyTarget.pagesVisited?.length
              ? `Pages Viewed: ${replyTarget.pagesVisited.join(', ')}`
              : '',
            'Recent Chat / Voice Transcript:',
            ...(replyTarget.messages || []).slice(-10),
          ]
            .filter(Boolean)
            .join('\n')}
          defaultInstruction="Follow up warmly on our live AI concierge conversation, answer any remaining questions, and invite them to confirm next steps or book a call."
        />
      )}
    </div>
  );
}
