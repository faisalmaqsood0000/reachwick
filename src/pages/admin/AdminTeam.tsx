import React, { useEffect, useState } from 'react';
import { Loader2, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import type { AdminRole, AllowedAdminRecord } from '../../types/cms';
import {
  addAllowedAdmin,
  fetchAllowedAdmins,
  formatRecordDate,
  removeAllowedAdmin,
} from '../../lib/cmsService';
import { OWNER_ADMIN_EMAIL } from '../../lib/firebase';
import { ThemeSelect } from '../../components/ThemeSelect';

export function AdminTeam() {
  const [members, setMembers] = useState<AllowedAdminRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<AdminRole>('editor');
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadMembers = async () => {
    setLoading(true);
    try {
      const list = await fetchAllowedAdmins();
      setMembers(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load team list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMembers();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.includes('@') || cleanEmail.length < 5) {
      setError('Enter a valid Google email address.');
      return;
    }
    if (cleanEmail === OWNER_ADMIN_EMAIL.toLowerCase()) {
      setError('This owner account already has permanent admin access.');
      return;
    }

    setSaving(true);
    try {
      await addAllowedAdmin(cleanEmail, name.trim() || cleanEmail.split('@')[0], role);
      setEmail('');
      setName('');
      setRole('editor');
      setSuccess(`Approved ${cleanEmail} for ReachWick Admin access.`);
      await loadMembers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add team member.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (id: string) => {
    setRemovingId(id);
    setError(null);
    try {
      await removeAllowedAdmin(id);
      setMembers((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove team member.');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Approved Team Table */}
      <div className="lg:col-span-8 space-y-5">
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#FF1935]" />
            <div>
              <h2 className="text-base font-bold text-[#101114]">Approved Admin Access</h2>
              <p className="text-xs text-[#555B66]">
                Only verified Google accounts listed below can sign in and modify ReachWick CMS
                records.
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#E5E7EB] border-t border-[#E5E7EB]">
            {/* Bootstrapped Owner Row */}
            <div className="py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-[#101114]">{OWNER_ADMIN_EMAIL}</p>
                <p className="text-xs text-[#555B66]">Primary Studio Owner · Protected</p>
              </div>
              <span className="text-xs font-bold uppercase tracking-[0.1em] text-[#FF1935]">
                Owner
              </span>
            </div>

            {loading ? (
              <div className="py-8 text-center text-xs text-[#555B66]">
                Loading approved team members...
              </div>
            ) : members.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#555B66]">
                No additional team members added yet. Use the form on the right to grant access.
              </div>
            ) : (
              members.map((member) => (
                <div
                  key={member.id}
                  className="py-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#101114] truncate">{member.name}</p>
                    <p className="text-xs text-[#555B66] truncate">
                      {member.email} · Added {formatRecordDate(member.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#101114]">
                      {member.role}
                    </span>
                    <button
                      type="button"
                      disabled={removingId === member.id}
                      onClick={() => void handleRemove(member.id)}
                      className="p-2 rounded-lg border border-[#E5E7EB] text-red-600 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                      title="Revoke access"
                    >
                      {removingId === member.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Right: Add Member Form */}
      <div className="lg:col-span-4 bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-[#FF1935]" />
          <h3 className="text-sm font-bold text-[#101114]">Approve Team Member</h3>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}
        {success && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
            {success}
          </div>
        )}

        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
              Google Account Email *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teammate@reachwick.co.uk"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#101114]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
              Display Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Hannah Brooks"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#101114]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
              Role
            </label>
            <ThemeSelect
              variant="light"
              value={role}
              onChange={(val) => setRole(val as AdminRole)}
              options={[
                { value: 'editor', label: 'Editor', sublabel: 'Projects, Blogs, Enquiries, AI Studio' },
                { value: 'admin', label: 'Admin', sublabel: 'Full CMS & Team Management' },
              ]}
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#101114] text-white text-xs font-bold hover:bg-[#FF1935] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Grant Admin Access
          </button>
        </form>
      </div>
    </div>
  );
}
