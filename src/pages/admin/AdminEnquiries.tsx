import React, { useMemo, useState } from 'react';
import { Loader2, Mail, Phone, Receipt, Search, Sparkles, Trash2, X } from 'lucide-react';
import type { EnquiryRecord, EnquiryStatus } from '../../types/cms';
import {
  deleteEnquiryAdmin,
  formatRecordDate,
  updateEnquiryAdmin,
} from '../../lib/cmsService';
import { ThemeSelect } from '../../components/ThemeSelect';
import { AiEmailReplyModal } from '../../components/admin/AiEmailReplyModal';

interface AdminEnquiriesProps {
  enquiries: EnquiryRecord[];
  onChanged: () => Promise<void>;
}

const STATUS_TABS: { id: 'all' | EnquiryStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'qualified', label: 'Qualified' },
  { id: 'archived', label: 'Archived' },
];

export function AdminEnquiries({ enquiries, onChanged }: AdminEnquiriesProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | EnquiryStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState<EnquiryRecord | null>(null);
  const [editStatus, setEditStatus] = useState<EnquiryStatus>('new');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiReplyOpen, setAiReplyOpen] = useState(false);

  const openDrawer = (enq: EnquiryRecord) => {
    setSelected(enq);
    setEditStatus(enq.status);
    setEditNotes(enq.adminNotes || '');
    setError(null);
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enquiries.filter((e) => {
      const statusOk = statusFilter === 'all' || e.status === statusFilter;
      const textOk =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.company.toLowerCase().includes(q) ||
        e.serviceInterest.toLowerCase().includes(q) ||
        (e.linkedProjectTitle || '').toLowerCase().includes(q);
      return statusOk && textOk;
    });
  }, [enquiries, statusFilter, searchQuery]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError(null);
    try {
      await updateEnquiryAdmin(selected.id, editStatus, editNotes);
      await onChanged();
      setSelected({ ...selected, status: editStatus, adminNotes: editNotes });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update enquiry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(true);
    setError(null);
    try {
      await deleteEnquiryAdmin(id);
      await onChanged();
      setSelected(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete enquiry.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-[#555B66] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search leads or quoted project..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-[#E5E7EB] bg-white focus:outline-none focus:border-[#101114]"
            />
          </div>
          <div className="inline-flex flex-wrap bg-white border border-[#E5E7EB] rounded-xl p-1">
            {STATUS_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setStatusFilter(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  statusFilter === t.id
                    ? 'bg-[#101114] text-white'
                    : 'text-[#555B66] hover:text-[#101114]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <p className="text-xs font-mono text-[#555B66] tabular-nums">
          {filtered.length} enquiries
        </p>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-base font-bold text-[#101114]">No enquiries match this view</p>
            <p className="text-sm text-[#555B66]">
              Public submissions from ReachWick’s Contact page and Project Quote modals appear here
              automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F6F7F8] text-[11px] font-bold uppercase tracking-[0.1em] text-[#555B66]">
                  <th className="py-3.5 px-5">Lead</th>
                  <th className="py-3.5 px-4">Service / Bound Project</th>
                  <th className="py-3.5 px-4">Budget</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-sm">
                {filtered.map((enq) => (
                  <tr
                    key={enq.id}
                    onClick={() => openDrawer(enq)}
                    className="hover:bg-[#F6F7F8] cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-5">
                      <p className="font-bold text-[#101114]">{enq.name}</p>
                      <p className="text-xs text-[#555B66]">
                        {enq.company ? `${enq.company} · ` : ''}
                        {enq.email}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-xs font-semibold text-[#101114]">{enq.serviceInterest}</p>
                      {enq.linkedProjectTitle && (
                        <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-[#FF1935]/10 text-[#FF1935] text-[10px] font-bold max-w-[240px] truncate">
                          <Receipt className="w-3 h-3 shrink-0" />
                          <span className="truncate">Quote: {enq.linkedProjectTitle}</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono text-[#555B66]">
                      {enq.budget || '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-bold uppercase ${
                          enq.status === 'new'
                            ? 'text-[#FF1935]'
                            : enq.status === 'qualified'
                              ? 'text-emerald-700'
                              : 'text-[#555B66]'
                        }`}
                      >
                        {enq.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right text-xs text-[#555B66]">
                      {formatRecordDate(enq.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slide-over Detail Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-[#101114]/60 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto p-6 sm:p-8 shadow-2xl flex flex-col justify-between space-y-6">
            <div className="space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#FF1935]">
                    {selected.linkedProjectTitle ? 'Bound Project Quotation' : 'Client Enquiry'}
                  </p>
                  <h2 className="text-2xl font-extrabold text-[#101114] mt-1">{selected.name}</h2>
                  <p className="text-xs text-[#555B66] mt-0.5">
                    {selected.company || 'Independent'} · {formatRecordDate(selected.createdAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="p-2 rounded-lg text-[#555B66] hover:bg-[#F6F7F8] cursor-pointer"
                  aria-label="Close drawer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {error && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                  {error}
                </div>
              )}

              {/* Bound Project Card */}
              {selected.linkedProjectTitle && (
                <div className="p-4 rounded-2xl bg-[#101114] text-white space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF1935] flex items-center gap-1.5">
                    <Receipt className="w-3.5 h-3.5" />
                    Quoted Reference Project
                  </p>
                  <p className="text-sm font-extrabold">{selected.linkedProjectTitle}</p>
                  {selected.linkedProjectEstimate && (
                    <p className="text-xs text-white/70 font-mono">
                      Guide Estimate: {selected.linkedProjectEstimate}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-2 text-sm">
                <p className="flex items-center gap-2.5 text-[#101114]">
                  <Mail className="w-4 h-4 text-[#FF1935]" />
                  <a href={`mailto:${selected.email}`} className="font-semibold hover:underline">
                    {selected.email}
                  </a>
                </p>
                {selected.phone && (
                  <p className="flex items-center gap-2.5 text-[#555B66]">
                    <Phone className="w-4 h-4 text-[#FF1935]" />
                    <span>{selected.phone}</span>
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setAiReplyOpen(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#101114] text-white text-xs font-extrabold hover:bg-[#FF1935] transition-colors cursor-pointer shadow-sm"
              >
                <Sparkles className="w-4 h-4 text-[#FF1935]" />
                Reply with Gemini AI Email Agent (from hello@reachwick.co.uk)
              </button>

              <div className="grid grid-cols-2 gap-3 bg-[#F6F7F8] border border-[#E5E7EB] rounded-xl p-4 text-xs">
                <div>
                  <p className="text-[#555B66]">Service Interest</p>
                  <p className="font-bold text-[#101114] mt-0.5">{selected.serviceInterest}</p>
                </div>
                <div>
                  <p className="text-[#555B66]">Budget Range</p>
                  <p className="font-mono font-bold text-[#101114] mt-0.5">
                    {selected.budget || 'Not specified'}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#555B66] mb-2">
                  Project Brief
                </p>
                <div className="p-4 rounded-xl bg-[#F6F7F8] border border-[#E5E7EB] text-sm text-[#272B33] leading-relaxed whitespace-pre-wrap">
                  {selected.message}
                </div>
              </div>

              <form onSubmit={handleSave} className="space-y-4 pt-2 border-t border-[#E5E7EB]">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                    Pipeline Status
                  </label>
                  <ThemeSelect
                    variant="light"
                    ariaLabel="Pipeline Status"
                    value={editStatus}
                    onChange={(val) => setEditStatus(val as EnquiryStatus)}
                    options={[
                      { value: 'new', label: 'New' },
                      { value: 'contacted', label: 'Contacted' },
                      { value: 'qualified', label: 'Qualified' },
                      { value: 'archived', label: 'Archived' },
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                    Internal Studio Notes
                  </label>
                  <textarea
                    rows={4}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Record call outcomes, proposal sent date, or next steps..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#101114]"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => void handleDelete(selected.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-red-200 text-red-700 text-xs font-bold hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {deleting ? 'Deleting...' : 'Delete'}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#101114] text-white text-xs font-bold hover:bg-[#FF1935] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {selected && (
        <AiEmailReplyModal
          open={aiReplyOpen}
          onClose={() => setAiReplyOpen(false)}
          recipientName={selected.name}
          recipientEmail={selected.email}
          service={selected.serviceInterest}
          context={[
            selected.company ? `Company: ${selected.company}` : '',
            selected.budget ? `Budget: ${selected.budget}` : '',
            selected.linkedProjectTitle
              ? `Reference Project: ${selected.linkedProjectTitle} (${selected.linkedProjectEstimate || 'Custom'})`
              : '',
            `Client Message:\n${selected.message}`,
          ]
            .filter(Boolean)
            .join('\n')}
          defaultInstruction={
            selected.linkedProjectTitle
              ? `Reply with a warm quotation follow-up referencing "${selected.linkedProjectTitle}", outline our process & turnaround, and invite them to confirm scope or book a quick call.`
              : 'Write a personalized ReachWick studio reply addressing their project goals and inviting them to book a discovery call.'
          }
        />
      )}
    </div>
  );
}
