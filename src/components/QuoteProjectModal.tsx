import React, { useEffect, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Loader2, Phone, Receipt, X } from 'lucide-react';
import type { ProjectRecord } from '../types/cms';
import { submitPublicEnquiry } from '../lib/cmsService';
import { AGENCY_CONTACT } from '../data/agencyData';
import { MediaImage } from './MediaImage';

interface QuoteProjectModalProps {
  project: ProjectRecord | null;
  onClose: () => void;
}

export function QuoteProjectModal({ project, onClose }: QuoteProjectModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [budget, setBudget] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (project) {
      setBudget(project.estimatedCost || '£2,500 – £6,000');
      setMessage(
        `Hi ReachWick team, I would like a tailored quotation based on your "${project.title}" project (${project.category}).`
      );
      setSubmitted(false);
      setError(null);
    }
  }, [project]);

  if (!project) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.includes('@') || email.trim().length < 5) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please add a short project note (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await submitPublicEnquiry({
        name,
        email,
        phone,
        company,
        serviceInterest: project.category || 'Custom Project',
        budget: budget || project.estimatedCost || 'Custom Estimate',
        message,
        linkedProjectId: project.id,
        linkedProjectTitle: project.title,
        linkedProjectEstimate: project.estimatedCost || '',
      });
      void fetch('/api/emails/lead-notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'quote',
          name,
          email,
          phone,
          service: project.category || 'Custom Project',
          budget: budget || project.estimatedCost || 'Custom Estimate',
          message,
          linkedProjectTitle: project.title,
        }),
      }).catch(() => undefined);
      setSubmitted(true);
    } catch (err) {
      console.error('Project quote submission error:', err);
      setError('Could not submit quotation request right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white dark:bg-[#12151D] border border-[#E3E6EC] dark:border-white/10 rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl my-8">
        {/* Bound Project Header Strip */}
        <div className="bg-[#0B0D12] text-white p-6 flex items-start justify-between gap-4 border-b border-white/10">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-20 h-14 rounded-xl overflow-hidden bg-white/10 border border-white/15 shrink-0">
              <MediaImage src={project.coverImage} alt={project.title} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FF1935] flex items-center gap-1.5">
                <Receipt className="w-3.5 h-3.5" />
                Bound Project Quotation
              </p>
              <h3 className="text-base sm:text-lg font-extrabold text-white truncate mt-0.5">
                {project.title}
              </h3>
              <p className="text-xs text-white/65 mt-0.5">
                {project.category} · Est. Guide:{' '}
                <span className="font-mono font-bold text-white">
                  {project.estimatedCost || 'Tailored on scope'}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quote modal"
            className="p-2 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {submitted ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h4 className="text-2xl font-extrabold text-[#0E1015] dark:text-white">
                Quotation Request Logged
              </h4>
              <p className="text-sm text-[#586070] dark:text-white/70 max-w-md mx-auto leading-relaxed">
                Your quote request is bound directly to <strong className="text-[#0E1015] dark:text-white">{project.title}</strong>.
                Our London, UK &amp; Lahore, Pakistan studio desk will send your tailored proposal within 24 hours.
              </p>
              <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={`tel:${AGENCY_CONTACT.phoneHref}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#E3E6EC] dark:border-white/15 text-xs font-bold text-[#0E1015] dark:text-white hover:border-[#FF1935]/40"
                >
                  <Phone className="w-3.5 h-3.5 text-[#FF1935]" />
                  Call {AGENCY_CONTACT.phoneDisplay}
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#0B0D12] transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-300">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#586070] dark:text-white/60 mb-1.5">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Henderson"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] dark:border-white/10 bg-[#F8F9FB] dark:bg-white/5 text-sm text-[#0E1015] dark:text-white focus:outline-none focus:border-[#FF1935]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#586070] dark:text-white/60 mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@company.co.uk"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] dark:border-white/10 bg-[#F8F9FB] dark:bg-white/5 text-sm text-[#0E1015] dark:text-white focus:outline-none focus:border-[#FF1935]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#586070] dark:text-white/60 mb-1.5">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+44 7723 122581"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] dark:border-white/10 bg-[#F8F9FB] dark:bg-white/5 text-sm text-[#0E1015] dark:text-white focus:outline-none focus:border-[#FF1935]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#586070] dark:text-white/60 mb-1.5">
                    Company / Fleet Size
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Apex Plumbing (5 vans)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] dark:border-white/10 bg-[#F8F9FB] dark:bg-white/5 text-sm text-[#0E1015] dark:text-white focus:outline-none focus:border-[#FF1935]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#586070] dark:text-white/60 mb-1.5">
                  Target Budget / Estimate Reference
                </label>
                <input
                  type="text"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] dark:border-white/10 bg-[#F8F9FB] dark:bg-white/5 font-mono text-xs text-[#0E1015] dark:text-white focus:outline-none focus:border-[#FF1935]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#586070] dark:text-white/60 mb-1.5">
                  Project Requirements *
                </label>
                <textarea
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] dark:border-white/10 bg-[#F8F9FB] dark:bg-white/5 text-sm text-[#0E1015] dark:text-white focus:outline-none focus:border-[#FF1935]"
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                <a
                  href={`tel:${AGENCY_CONTACT.phoneHref}`}
                  className="text-xs font-semibold text-[#586070] dark:text-white/65 hover:text-[#FF1935] inline-flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5 text-[#FF1935]" />
                  Direct Line: {AGENCY_CONTACT.phoneDisplay}
                </a>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#0B0D12] dark:hover:bg-white dark:hover:text-[#0B0D12] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowUpRight className="w-4 h-4" />
                  )}
                  {submitting ? 'Sending Quote Request...' : 'Send Bound Quote Request'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
