import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Receipt,
  ShieldCheck,
  Sparkles,
  Video,
} from 'lucide-react';
import { Link, useRouter } from '../hooks/useRouter';
import { usePublicContent } from '../context/PublicContentContext';
import { AGENCY_CONTACT, BRAND_ASSETS, REACHWICK_SERVICES } from '../data/agencyData';
import {
  createPublicBooking,
  fetchBookedSlotsForDate,
  submitPublicEnquiry,
} from '../lib/cmsService';
import type { MeetingProvider } from '../types/cms';
import { Reveal } from '../components/Reveal';
import { AnimatedSubPageHero } from '../components/AnimatedSubPageHero';
import { ThemeSelect } from '../components/ThemeSelect';

interface SlotOption {
  time: string;
  label: string;
  startIso: string;
  available: boolean;
}

interface ConfirmedBookingState {
  bookingRef: string;
  name: string;
  email: string;
  service: string;
  date: string;
  timeLabel: string;
  timezone: string;
  meetingProvider: MeetingProvider;
  meetingLink: string;
  confirmationEmailSent: boolean;
  icsContent: string;
}

function formatProviderName(provider: MeetingProvider): string {
  if (provider === 'zoom') return 'Zoom Meeting';
  if (provider === 'phone') return 'Direct Phone / WhatsApp';
  return 'Google Meet';
}

function buildUpcomingDates(daysCount: number): Array<{
  iso: string;
  weekday: string;
  dayNum: string;
  month: string;
  isSunday: boolean;
}> {
  const result = [];
  const base = new Date();
  for (let i = 0; i < daysCount; i += 1) {
    const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    const isSunday = dt.getDay() === 0;
    result.push({
      iso: `${y}-${m}-${d}`,
      weekday: dt.toLocaleDateString('en-GB', { weekday: 'short' }),
      dayNum: d,
      month: dt.toLocaleDateString('en-GB', { month: 'short' }),
      isSunday,
    });
  }
  return result;
}

export function BookCallPage() {
  const { search } = useRouter();
  const { siteSettings } = usePublicContent();
  const upcomingDates = useMemo(() => buildUpcomingDates(16), []);
  const firstOpenDate = useMemo(
    () => upcomingDates.find((d) => !d.isSunday)?.iso || upcomingDates[0].iso,
    [upcomingDates]
  );

  const [meetingMeta, setMeetingMeta] = useState<{
    hostName: string;
    durationMinutes: number;
    timezone: string;
    meetingProvider: MeetingProvider;
  }>({
    hostName: siteSettings.meetingHostName || 'ReachWick Strategy Directors',
    durationMinutes: siteSettings.slotDurationMinutes || 30,
    timezone: siteSettings.timezone || 'Europe/London',
    meetingProvider: siteSettings.meetingProvider || 'google_meet',
  });

  const [selectedService, setSelectedService] = useState(REACHWICK_SERVICES[0].title);
  const [agenticContextNote, setAgenticContextNote] = useState('');
  const [selectedDate, setSelectedDate] = useState(firstOpenDate);
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [selectedSlot, setSelectedSlot] = useState<SlotOption | null>(null);
  const [step, setStep] = useState<1 | 2>(1);

  // Attendee details (Step 2)
  const [bookingName, setBookingName] = useState('');
  const [bookingEmail, setBookingEmail] = useState('');
  const [bookingPhone, setBookingPhone] = useState('');
  const [bookingCompany, setBookingCompany] = useState('');
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<ConfirmedBookingState | null>(null);

  // Quick Quote Form state (No Call Needed option)
  const [showQuickQuote, setShowQuickQuote] = useState(false);
  const [quoteName, setQuoteName] = useState('');
  const [quoteEmail, setQuoteEmail] = useState('');
  const [quotePhone, setQuotePhone] = useState('');
  const [quoteService, setQuoteService] = useState(REACHWICK_SERVICES[0].title);
  const [quoteBudget, setQuoteBudget] = useState('£1,500 – £3,500');
  const [quoteMessage, setQuoteMessage] = useState('');
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);
  const [quoteSubmitted, setQuoteSubmitted] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  // Preselect focus area & preserve product configuration when arriving via ?topic=agentic-websites
  useEffect(() => {
    const params = new URLSearchParams(search);
    const topic = params.get('topic')?.toLowerCase().trim() || '';
    const svc = params.get('service')?.toLowerCase().trim() || '';
    const plan = params.get('plan')?.toLowerCase().trim() || '';
    const startingPoint = params.get('startingPoint')?.toLowerCase().trim() || '';

    if (
      topic === 'agentic-websites' ||
      svc === 'agentic websites' ||
      svc === 'agentic-websites'
    ) {
      setSelectedService('Agentic Websites');
      setQuoteService('Agentic Websites');
      const parts: string[] = [];
      if (plan) parts.push(`Preferred configuration: ${plan}`);
      if (startingPoint) parts.push(`Starting point: ${startingPoint.replace(/-/g, ' ')}`);
      if (parts.length > 0) {
        const note = `Agentic Websites enquiry (${parts.join(' · ')})`;
        setAgenticContextNote(note);
        setBookingNotes((prev) => prev || note);
      } else {
        setAgenticContextNote('');
      }
    } else if (svc) {
      const matched = REACHWICK_SERVICES.find(
        (s) => s.title.toLowerCase() === svc || s.slug.toLowerCase() === svc
      );
      if (matched) {
        setSelectedService(matched.title);
        setQuoteService(matched.title);
      }
    }
  }, [search]);

  const contactHref = useMemo(() => {
    if (selectedService !== 'Agentic Websites') return '/contact';
    const params = new URLSearchParams(search);
    const qs = new URLSearchParams({ service: 'Agentic Websites' });
    const plan = params.get('plan');
    const startingPoint = params.get('startingPoint');
    if (plan) qs.set('plan', plan);
    if (startingPoint) qs.set('startingPoint', startingPoint);
    return `/contact?${qs.toString()}`;
  }, [selectedService, search]);

  const detectedTimezone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/London';
    } catch {
      return 'Europe/London';
    }
  }, []);

  // Sync display metadata whenever admin siteSettings update
  useEffect(() => {
    setMeetingMeta({
      hostName: siteSettings.meetingHostName || 'ReachWick Strategy Directors',
      durationMinutes: siteSettings.slotDurationMinutes || 30,
      timezone: siteSettings.timezone || 'Europe/London',
      meetingProvider: siteSettings.meetingProvider || 'google_meet',
    });
  }, [siteSettings]);

  // Pull live slots from Express (/api/bookings/availability) & cross-check Firestore bookedSlots
  useEffect(() => {
    let active = true;
    setLoadingSlots(true);
    setSelectedSlot(null);

    Promise.all([
      fetch(`/api/bookings/availability?date=${encodeURIComponent(selectedDate)}`).then((r) =>
        r.ok ? r.json() : { slots: [] }
      ),
      fetchBookedSlotsForDate(selectedDate),
    ])
      .then(([apiRes, bookedTimes]) => {
        if (!active) return;
        if (apiRes && typeof apiRes.durationMinutes === 'number') {
          setMeetingMeta((prev) => ({
            hostName: apiRes.hostName || prev.hostName,
            durationMinutes: apiRes.durationMinutes || prev.durationMinutes,
            timezone: apiRes.timezone || prev.timezone,
            meetingProvider: apiRes.meetingProvider || prev.meetingProvider,
          }));
        }
        const bookedSet = new Set(bookedTimes);
        const rawSlots: SlotOption[] = Array.isArray(apiRes?.slots) ? apiRes.slots : [];
        const merged = rawSlots.map((slot) => ({
          ...slot,
          available: slot.available && !bookedSet.has(slot.time),
        }));
        setSlots(merged);
      })
      .catch((err) => {
        console.error('Failed to load availability:', err);
        if (active) setSlots([]);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });

    return () => {
      active = false;
    };
  }, [selectedDate]);

  const handleDownloadIcs = (booking: ConfirmedBookingState) => {
    if (!booking.icsContent) return;
    const blob = new Blob([booking.icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ReachWick-Call-${booking.bookingRef}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError(null);

    if (!selectedSlot) {
      setBookingError('Please select a date and time slot first.');
      setStep(1);
      return;
    }
    if (bookingName.trim().length < 2) {
      setBookingError('Please enter your full name.');
      return;
    }
    if (!bookingEmail.includes('@') || bookingEmail.trim().length < 5) {
      setBookingError('Please enter a valid email address.');
      return;
    }

    setBookingSubmitting(true);
    try {
      // 1. Confirm booking, generate Google Meet/Zoom link + .ics & schedule email reminders on server
      const res = await fetch('/api/bookings/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: bookingName.trim(),
          email: bookingEmail.trim(),
          phone: bookingPhone.trim(),
          company: bookingCompany.trim(),
          service: selectedService,
          date: selectedDate,
          time: selectedSlot.time,
          timezone: detectedTimezone,
          notes: bookingNotes.trim(),
          source: 'booking_page',
        }),
      });

      const serverData = (await res.json()) as {
        ok?: boolean;
        error?: string;
        bookingRef?: string;
        meetingProvider?: MeetingProvider;
        meetingLink?: string;
        confirmationEmailSent?: boolean;
        icsContent?: string;
      };

      if (!res.ok || !serverData.ok || !serverData.bookingRef) {
        throw new Error(serverData.error || 'Could not confirm booking slot.');
      }

      const provider: MeetingProvider =
        serverData.meetingProvider || meetingMeta.meetingProvider || 'google_meet';

      // 2. Persist booking & lock non-PII slot in Firestore
      await createPublicBooking({
        bookingRef: serverData.bookingRef,
        name: bookingName.trim(),
        email: bookingEmail.trim(),
        phone: bookingPhone.trim(),
        company: bookingCompany.trim(),
        service: selectedService,
        date: selectedDate,
        time: selectedSlot.time,
        timezone: detectedTimezone,
        notes: bookingNotes.trim(),
        meetingProvider: provider,
        meetingLink: serverData.meetingLink || '',
        confirmationEmailSent: Boolean(serverData.confirmationEmailSent),
        source: 'booking_page',
      });

      setConfirmedBooking({
        bookingRef: serverData.bookingRef,
        name: bookingName.trim(),
        email: bookingEmail.trim(),
        service: selectedService,
        date: selectedDate,
        timeLabel: selectedSlot.label,
        timezone: detectedTimezone,
        meetingProvider: provider,
        meetingLink: serverData.meetingLink || '',
        confirmationEmailSent: Boolean(serverData.confirmationEmailSent),
        icsContent: serverData.icsContent || '',
      });
    } catch (err) {
      console.error('Booking failed:', err);
      setBookingError(
        err instanceof Error ? err.message : 'Unable to book this slot. Please try another time.'
      );
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleQuickQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuoteError(null);
    if (quoteName.trim().length < 2) {
      setQuoteError('Please enter your full name.');
      return;
    }
    if (!quoteEmail.includes('@') || quoteEmail.trim().length < 5) {
      setQuoteError('Please enter a valid email address.');
      return;
    }
    if (quoteMessage.trim().length < 10) {
      setQuoteError('Please enter a short summary of your project (10+ characters).');
      return;
    }

    setQuoteSubmitting(true);
    try {
      await submitPublicEnquiry({
        name: quoteName,
        email: quoteEmail,
        phone: quotePhone,
        company: '',
        serviceInterest: quoteService,
        budget: quoteBudget,
        message: `[Direct Quote — No Call Requested] ${quoteMessage}`,
      });
      void fetch('/api/emails/lead-notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'quote',
          name: quoteName,
          email: quoteEmail,
          phone: quotePhone,
          service: quoteService,
          budget: quoteBudget,
          message: quoteMessage,
        }),
      }).catch(() => undefined);
      setQuoteSubmitted(true);
    } catch (err) {
      console.error('Quick quote submission error:', err);
      setQuoteError('Could not submit your quote right now. Please try again.');
    } finally {
      setQuoteSubmitting(false);
    }
  };

  const formattedSelectedDate = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }, [selectedDate]);

  return (
    <div className="bg-[#F4F6FA] dark:bg-[#07090E] text-[#0E1015] dark:text-white min-h-screen">
      {/* Animated 3D Sub-Page Hero */}
      <AnimatedSubPageHero innerClassName="w-full px-4 sm:px-8 lg:px-14 xl:px-20 py-12 lg:py-16">
        <div className="flex items-center gap-2 text-xs font-semibold text-white/60 mb-5">
          <Link to="/" className="hover:text-[#FF1935] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          <Link to="/contact" className="hover:text-[#FF1935] transition-colors">
            Contact
          </Link>
          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          <span className="text-[#FF1935]">Book a Call</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 space-y-3">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FF1935]/15 border border-[#FF1935]/35 text-[#FF5A6E] text-xs font-bold uppercase tracking-[0.14em]">
              <Calendar className="w-3.5 h-3.5" />
              Native ReachWick Booking Studio
            </span>
            <h1 className="text-4xl sm:text-5xl xl:text-[3.5rem] font-extrabold tracking-tight text-white leading-[1.06]">
              Book Your 1-on-1 Discovery Call
            </h1>
            <p className="text-base sm:text-lg text-white/75 max-w-2xl leading-relaxed">
              Pick a live studio slot below for a {meetingMeta.durationMinutes}-minute{' '}
              {formatProviderName(meetingMeta.meetingProvider)} session — complete with instant
              calendar invite and automated day-of &amp; 30-minute call reminders.
            </p>
          </div>

          {/* Skip-the-Call Alternative Card */}
          <div className="lg:col-span-5">
            <div className="p-5 rounded-3xl bg-white/[0.07] backdrop-blur-md border border-white/15 space-y-3 shadow-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#FF1935]">
                Prefer Not to Book a Call?
              </p>
              <p className="text-xs text-white/75 leading-relaxed">
                Skip the calendar — send your brief directly for a written email or WhatsApp
                quotation within 24 hours.
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowQuickQuote(true);
                    document.getElementById('quick-quote-box')?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'center',
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-white hover:text-[#0B0D12] transition-colors cursor-pointer"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  Get Written Quote Instead
                </button>
                <Link
                  to={contactHref}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-white/20 bg-white/5 text-white text-xs font-bold hover:border-[#FF1935] hover:text-[#FF5A6E] transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  {selectedService === 'Agentic Websites' ? 'Product Enquiry Form' : 'Contact Form'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </AnimatedSubPageHero>

      {/* Main Split: Left Studio Context + Right Custom Native Booking Engine */}
      <section className="w-full px-4 sm:px-8 lg:px-14 xl:px-20 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column */}
          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-28">
            <Reveal>
              <div className="bg-[#0B0D14] text-white border border-white/10 rounded-3xl p-7 space-y-6 shadow-xl">
                <div className="flex items-center justify-between gap-3 pb-5 border-b border-white/10">
                  <img
                    src={BRAND_ASSETS.logoTransparent}
                    alt="ReachWick"
                    className="h-8 w-auto object-contain"
                  />
                  <span className="px-3 py-1 rounded-full bg-[#FF1935]/15 border border-[#FF1935]/30 text-[#FF1935] text-[10px] font-bold uppercase tracking-[0.12em]">
                    Free Strategy Call
                  </span>
                </div>

                <div>
                  <h2 className="text-xl font-extrabold">
                    {meetingMeta.durationMinutes}-Min Discovery &amp; Quotation Call
                  </h2>
                  <p className="text-xs text-white/60 mt-1">Hosted by {meetingMeta.hostName}</p>
                  <ul className="mt-4 space-y-3 text-sm text-white/80">
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5" />
                      <span>Scope breakdown for vehicle wraps, web platforms, or branding.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5" />
                      <span>Instant {formatProviderName(meetingMeta.meetingProvider)} confirmation &amp; `.ics` invite.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5" />
                      <span>Automated morning-of-day &amp; 30-min pre-call email reminders.</span>
                    </li>
                  </ul>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/55 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#FF1935]" />
                      Duration
                    </p>
                    <p className="font-mono text-sm font-bold mt-1">
                      {meetingMeta.durationMinutes} Minutes
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/55 flex items-center gap-1">
                      <Video className="w-3 h-3 text-[#FF1935]" />
                      Platform
                    </p>
                    <p className="text-sm font-bold mt-1">
                      {formatProviderName(meetingMeta.meetingProvider)}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10 space-y-2.5 text-xs text-white/75">
                  <a
                    href={`tel:${AGENCY_CONTACT.phoneHref}`}
                    className="flex items-center gap-2.5 font-mono font-bold text-white hover:text-[#FF1935] transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#FF1935]" />
                    {AGENCY_CONTACT.phoneDisplay}
                  </a>
                  <a
                    href={`mailto:${AGENCY_CONTACT.email}`}
                    className="flex items-center gap-2.5 hover:text-[#FF1935] transition-colors"
                  >
                    <Mail className="w-4 h-4 text-[#FF1935]" />
                    {AGENCY_CONTACT.email}
                  </a>
                  <p className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#FF1935] shrink-0 mt-0.5" />
                    <span>Dagenham, London, UK &amp; Lahore, Pakistan</span>
                  </p>
                </div>
              </div>
            </Reveal>

            {/* Skip the Call Card */}
            <Reveal delay={0.06}>
              <div className="bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 rounded-3xl p-6 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                  <FileText className="w-4 h-4" />
                  Skip the Call?
                </div>
                <h3 className="text-lg font-extrabold leading-snug">
                  Rather submit a brief or request a quote by email?
                </h3>
                <p className="text-xs text-[#586070] dark:text-white/65 leading-relaxed">
                  No call required — open our quick quote form below or head to the full Contact
                  page.
                </p>
                <div className="flex flex-col gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickQuote((prev) => !prev);
                      setTimeout(() => {
                        document.getElementById('quick-quote-box')?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'center',
                        });
                      }, 80);
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#0B0D12] dark:hover:bg-white dark:hover:text-[#0B0D12] transition-colors cursor-pointer"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    {showQuickQuote ? 'Hide Quick Quote Form' : 'Submit Quote Without Calling'}
                  </button>
                  <Link
                    to="/contact"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full border border-[#E3E6EC] dark:border-white/15 text-xs font-bold hover:border-[#FF1935]/40 hover:text-[#FF1935] transition-colors"
                  >
                    Go to Full Contact Page
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>

          {/* Right Column: 100% Custom ReachWick Booking Studio */}
          <div className="lg:col-span-8 space-y-8">
            <div className="rounded-3xl overflow-hidden bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/12 shadow-2xl">
              {/* Top Studio Scheduler Header */}
              <div className="px-6 py-5 bg-[#0B0D14] text-white border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#FF1935]/15 border border-[#FF1935]/35 flex items-center justify-center text-[#FF1935]">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold leading-tight">
                      ReachWick Live Call Scheduler
                    </p>
                    <p className="text-[11px] text-white/60 flex items-center gap-1.5 mt-0.5">
                      <Globe className="w-3 h-3 text-[#FF1935]" />
                      {detectedTimezone} · {formatProviderName(meetingMeta.meetingProvider)}
                    </p>
                  </div>
                </div>

                {!confirmedBooking && (
                  <div className="flex items-center gap-2 text-[11px] font-bold">
                    <span
                      className={`px-3 py-1 rounded-full ${
                        step === 1
                          ? 'bg-[#FF1935] text-white'
                          : 'bg-white/10 text-white/65'
                      }`}
                    >
                      1. Date &amp; Time
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-white/40" />
                    <span
                      className={`px-3 py-1 rounded-full ${
                        step === 2
                          ? 'bg-[#FF1935] text-white'
                          : 'bg-white/10 text-white/65'
                      }`}
                    >
                      2. Your Details
                    </span>
                  </div>
                )}
              </div>

              {/* Body */}
              <div className="p-6 sm:p-8 lg:p-10">
                {confirmedBooking ? (
                  /* Confirmed Booking Ticket */
                  <div className="py-4 space-y-6">
                    <div className="flex items-start gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-7 h-7" />
                      </div>
                      <div>
                        <span className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                          Booking Confirmed · Ref {confirmedBooking.bookingRef}
                        </span>
                        <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">
                          You&apos;re booked in, {confirmedBooking.name.split(' ')[0]}!
                        </h2>
                        <p className="text-sm text-[#586070] dark:text-white/70 mt-1.5">
                          Your {formatProviderName(confirmedBooking.meetingProvider)} slot is
                          confirmed for{' '}
                          <span className="font-semibold">{confirmedBooking.email}</span>.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 rounded-2xl bg-[#F4F6FA] dark:bg-white/[0.04] border border-[#E3E6EC] dark:border-white/10">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#586070] dark:text-white/50">
                          Service Topic
                        </p>
                        <p className="text-sm font-extrabold mt-1">{confirmedBooking.service}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#586070] dark:text-white/50">
                          Date &amp; Time
                        </p>
                        <p className="text-sm font-mono font-bold mt-1">
                          {confirmedBooking.date} · {confirmedBooking.timeLabel}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#586070] dark:text-white/50">
                          Meeting Platform
                        </p>
                        <p className="text-sm font-semibold mt-1">
                          {formatProviderName(confirmedBooking.meetingProvider)} ({confirmedBooking.timezone})
                        </p>
                      </div>
                    </div>

                    {/* Automated Email Reminder Schedule Notice */}
                    <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-start gap-3 text-xs">
                      <Bell className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <p className="font-bold text-[#0E1015] dark:text-white">
                          Automated Follow-Up Schedule Enabled
                        </p>
                        <p className="text-[#586070] dark:text-white/70">
                          {confirmedBooking.confirmationEmailSent
                            ? 'Confirmation email dispatched! '
                            : 'Your booking is logged! '}
                          You will receive a morning-of-day follow-up email on {confirmedBooking.date}{' '}
                          plus a final reminder 30 minutes before your call.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {confirmedBooking.meetingLink &&
                        confirmedBooking.meetingLink.startsWith('https://') && (
                          <a
                            href={confirmedBooking.meetingLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#0B0D12] dark:hover:bg-white dark:hover:text-[#0B0D12] transition-colors"
                          >
                            <Video className="w-3.5 h-3.5" />
                            Join {formatProviderName(confirmedBooking.meetingProvider)}
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      {confirmedBooking.icsContent && (
                        <button
                          type="button"
                          onClick={() => handleDownloadIcs(confirmedBooking)}
                          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0B0D12] dark:bg-white text-white dark:text-[#0B0D12] text-xs font-bold hover:bg-[#FF1935] dark:hover:bg-[#FF1935] dark:hover:text-white transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download Calendar Invite (.ics)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmedBooking(null);
                          setStep(1);
                          setSelectedSlot(null);
                        }}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#E3E6EC] dark:border-white/15 text-xs font-bold hover:border-[#FF1935]/40 transition-colors cursor-pointer"
                      >
                        Book Another Slot
                      </button>
                    </div>
                  </div>
                ) : step === 1 ? (
                  /* Step 1: Service Topic, Custom Date Selector, Live Time Slots */
                  <div className="space-y-8">
                    {/* 1A: Service / Product Focus Picker */}
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="block text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                          1. Choose Your Focus Area
                        </label>
                        {agenticContextNote && selectedService === 'Agentic Websites' && (
                          <span className="font-mono text-[10px] px-2.5 py-1 rounded-md bg-[#FF1935]/10 text-[#FF1935] font-semibold">
                            {agenticContextNote}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setSelectedService('Agentic Websites')}
                          className={`text-left px-4 py-3 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                            selectedService === 'Agentic Websites'
                              ? 'bg-[#FF1935] text-white border-[#FF1935] shadow-md'
                              : 'bg-[#F8F9FB] dark:bg-white/[0.03] border-[#E3E6EC] dark:border-white/10 text-[#0E1015] dark:text-white/85 hover:border-[#FF1935]/35'
                          }`}
                        >
                          <span className="block truncate">Agentic Websites</span>
                          <span
                            className={`text-[10px] font-semibold mt-0.5 block ${
                              selectedService === 'Agentic Websites'
                                ? 'text-white/85'
                                : 'text-[#586070] dark:text-white/55'
                            }`}
                          >
                            Managed Product
                          </span>
                        </button>
                        {REACHWICK_SERVICES.map((svc) => {
                          const active = selectedService === svc.title;
                          return (
                            <button
                              key={svc.slug}
                              type="button"
                              onClick={() => setSelectedService(svc.title)}
                              className={`text-left px-4 py-3 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                                active
                                  ? 'bg-[#FF1935] text-white border-[#FF1935] shadow-md'
                                  : 'bg-[#F8F9FB] dark:bg-white/[0.03] border-[#E3E6EC] dark:border-white/10 text-[#0E1015] dark:text-white/85 hover:border-[#FF1935]/35'
                              }`}
                            >
                              <span className="block truncate">{svc.title}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 1B: Custom Interactive Date Grid */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                          2. Select a Date
                        </label>
                        <span className="text-xs font-semibold text-[#586070] dark:text-white/60">
                          {formattedSelectedDate}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                        {upcomingDates.map((d) => {
                          const active = selectedDate === d.iso;
                          return (
                            <button
                              key={d.iso}
                              type="button"
                              disabled={d.isSunday}
                              onClick={() => setSelectedDate(d.iso)}
                              className={`py-3 px-2 rounded-2xl border text-center transition-all ${
                                d.isSunday
                                  ? 'opacity-35 cursor-not-allowed bg-[#F4F6FA] dark:bg-white/[0.02] border-[#E3E6EC] dark:border-white/5'
                                  : active
                                  ? 'bg-[#0B0D14] dark:bg-[#FF1935] text-white border-[#0B0D14] dark:border-[#FF1935] shadow-md cursor-pointer'
                                  : 'bg-[#F8F9FB] dark:bg-white/[0.03] border-[#E3E6EC] dark:border-white/10 hover:border-[#FF1935]/35 cursor-pointer'
                              }`}
                            >
                              <span
                                className={`block text-[10px] font-bold uppercase ${
                                  active ? 'text-white/75' : 'text-[#586070] dark:text-white/50'
                                }`}
                              >
                                {d.weekday}
                              </span>
                              <span className="block text-lg font-extrabold font-mono leading-tight mt-0.5">
                                {d.dayNum}
                              </span>
                              <span
                                className={`block text-[10px] ${
                                  active ? 'text-white/75' : 'text-[#586070] dark:text-white/50'
                                }`}
                              >
                                {d.month}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 1C: Live Available Time Slots */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
                          3. Pick an Available Time ({meetingMeta.timezone})
                        </label>
                        {loadingSlots && (
                          <span className="inline-flex items-center gap-1.5 text-xs text-[#586070] dark:text-white/55">
                            <Loader2 className="w-3.5 h-3.5 text-[#FF1935] animate-spin" />
                            Checking live slots...
                          </span>
                        )}
                      </div>

                      {loadingSlots ? (
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                          {Array.from({ length: 10 }).map((_, idx) => (
                            <div
                              key={idx}
                              className="h-11 rounded-xl bg-[#F4F6FA] dark:bg-white/[0.04] border border-[#E3E6EC] dark:border-white/5"
                            />
                          ))}
                        </div>
                      ) : slots.filter((s) => s.available).length === 0 ? (
                        <div className="p-6 rounded-2xl bg-[#F8F9FB] dark:bg-white/[0.03] border border-[#E3E6EC] dark:border-white/10 text-center space-y-2">
                          <p className="text-sm font-bold">No open slots remaining for this date.</p>
                          <p className="text-xs text-[#586070] dark:text-white/60">
                            Please select the next available day above or send us a direct written
                            quote request below.
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                          {slots.map((slot) => {
                            const active = selectedSlot?.time === slot.time;
                            return (
                              <button
                                key={slot.time}
                                type="button"
                                disabled={!slot.available}
                                onClick={() => setSelectedSlot(slot)}
                                className={`py-2.5 px-3 rounded-xl border font-mono text-xs font-bold transition-all ${
                                  !slot.available
                                    ? 'opacity-35 line-through cursor-not-allowed bg-[#F4F6FA] dark:bg-white/[0.02] border-[#E3E6EC] dark:border-white/5'
                                    : active
                                    ? 'bg-[#FF1935] text-white border-[#FF1935] shadow-md cursor-pointer'
                                    : 'bg-white dark:bg-white/[0.04] border-[#E3E6EC] dark:border-white/10 hover:border-[#FF1935]/40 hover:text-[#FF1935] cursor-pointer'
                                }`}
                              >
                                {slot.label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Continue CTA */}
                    <div className="pt-4 border-t border-[#E3E6EC] dark:border-white/10 flex flex-wrap items-center justify-between gap-4">
                      <div className="text-xs text-[#586070] dark:text-white/65">
                        {selectedSlot ? (
                          <span>
                            Selected:{' '}
                            <strong className="text-[#0E1015] dark:text-white">
                              {formattedSelectedDate} at {selectedSlot.label}
                            </strong>
                          </span>
                        ) : (
                          <span>Choose a date &amp; time slot to proceed.</span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={!selectedSlot}
                        onClick={() => setStep(2)}
                        className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#0B0D12] dark:hover:bg-white dark:hover:text-[#0B0D12] transition-colors disabled:opacity-40 cursor-pointer"
                      >
                        Continue to Attendee Details
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Step 2: Attendee Details & Push Confirmation */
                  <form onSubmit={handleConfirmBooking} className="space-y-5">
                    <div className="p-4 rounded-2xl bg-[#F4F6FA] dark:bg-white/[0.04] border border-[#E3E6EC] dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Sparkles className="w-5 h-5 text-[#FF1935] shrink-0" />
                        <div>
                          <p className="text-xs font-extrabold">{selectedService}</p>
                          <p className="text-xs font-mono text-[#586070] dark:text-white/65">
                            {formattedSelectedDate} · {selectedSlot?.label} ({meetingMeta.timezone})
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#FF1935] hover:underline cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Change Slot
                      </button>
                    </div>

                    {bookingError && (
                      <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-300">
                        {bookingError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#586070] dark:text-white/60 mb-1.5">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={bookingName}
                          onChange={(e) => setBookingName(e.target.value)}
                          placeholder="Alex Henderson"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] dark:border-white/10 bg-[#F8F9FB] dark:bg-white/5 text-sm focus:outline-none focus:border-[#FF1935]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#586070] dark:text-white/60 mb-1.5">
                          Work Email *
                        </label>
                        <input
                          type="email"
                          required
                          value={bookingEmail}
                          onChange={(e) => setBookingEmail(e.target.value)}
                          placeholder="alex@company.co.uk"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] dark:border-white/10 bg-[#F8F9FB] dark:bg-white/5 text-sm focus:outline-none focus:border-[#FF1935]"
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
                          value={bookingPhone}
                          onChange={(e) => setBookingPhone(e.target.value)}
                          placeholder="+44 7723 122581"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] dark:border-white/10 bg-[#F8F9FB] dark:bg-white/5 text-sm focus:outline-none focus:border-[#FF1935]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#586070] dark:text-white/60 mb-1.5">
                          Company / Fleet Name
                        </label>
                        <input
                          type="text"
                          value={bookingCompany}
                          onChange={(e) => setBookingCompany(e.target.value)}
                          placeholder="Metro Logistics UK Ltd"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] dark:border-white/10 bg-[#F8F9FB] dark:bg-white/5 text-sm focus:outline-none focus:border-[#FF1935]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#586070] dark:text-white/60 mb-1.5">
                        Project Goals / Agenda (Optional)
                      </label>
                      <textarea
                        rows={3}
                        value={bookingNotes}
                        onChange={(e) => setBookingNotes(e.target.value)}
                        placeholder="Share vehicle models, website goals, or desired timeline so we arrive prepared..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] dark:border-white/10 bg-[#F8F9FB] dark:bg-white/5 text-sm focus:outline-none focus:border-[#FF1935]"
                      />
                    </div>

                    <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#586070] dark:text-white/55">
                        <ShieldCheck className="w-4 h-4 text-[#FF1935]" />
                        Instant slot lock &amp; confirmation
                      </span>
                      <button
                        type="submit"
                        disabled={bookingSubmitting}
                        className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#0B0D12] dark:hover:bg-white dark:hover:text-[#0B0D12] transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {bookingSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                        {bookingSubmitting ? 'Confirming Slot...' : 'Confirm Strategy Call'}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Bottom Bar for Non-Call Visitors */}
              <div className="px-6 py-4 bg-[#F8F9FC] dark:bg-[#0B0D14] border-t border-[#E3E6EC] dark:border-white/10 flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs text-[#586070] dark:text-white/65">
                  Can&apos;t find a slot or prefer not to book a call? Request a written quote
                  instead.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickQuote(true);
                      setTimeout(() => {
                        document.getElementById('quick-quote-box')?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'center',
                        });
                      }, 80);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#0B0D12] dark:hover:bg-white dark:hover:text-[#0B0D12] transition-colors cursor-pointer"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    Request Quote Form
                  </button>
                  <Link
                    to="/contact"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E3E6EC] dark:border-white/15 text-xs font-bold hover:border-[#FF1935]/40 hover:text-[#FF1935] transition-colors"
                  >
                    Contact Us
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Inline Quick Quote / Contact Alternative Section */}
            <div
              id="quick-quote-box"
              className="bg-white dark:bg-[#11141D] border border-[#E3E6EC] dark:border-white/10 rounded-3xl p-7 sm:p-9 space-y-6 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                    No Call Needed · Written Quote Option
                  </p>
                  <h2 className="text-2xl font-extrabold mt-1">
                    Send Your Brief for a Direct Email / WhatsApp Quote
                  </h2>
                </div>
                {!showQuickQuote && !quoteSubmitted && (
                  <button
                    type="button"
                    onClick={() => setShowQuickQuote(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0B0D12] dark:bg-white text-white dark:text-[#0B0D12] text-xs font-bold hover:bg-[#FF1935] dark:hover:bg-[#FF1935] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    Open Quick Quote Form
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {quoteSubmitted ? (
                <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-extrabold text-base">Quote Request Submitted!</p>
                      <p className="text-xs text-[#586070] dark:text-white/70 mt-1">
                        No call required — our London &amp; Lahore studio will reply with a clear
                        written estimate within 24 hours.
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/work"
                    className="px-5 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-bold shrink-0"
                  >
                    Browse Work
                  </Link>
                </div>
              ) : showQuickQuote ? (
                <form onSubmit={handleQuickQuoteSubmit} className="space-y-4 pt-2">
                  {quoteError && (
                    <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-300">
                      {quoteError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#586070] dark:text-white/60 mb-1.5">
                        Your Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={quoteName}
                        onChange={(e) => setQuoteName(e.target.value)}
                        placeholder="Alex Henderson"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] dark:border-white/10 bg-[#F8F9FB] dark:bg-white/5 text-sm focus:outline-none focus:border-[#FF1935]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#586070] dark:text-white/60 mb-1.5">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={quoteEmail}
                        onChange={(e) => setQuoteEmail(e.target.value)}
                        placeholder="alex@company.co.uk"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] dark:border-white/10 bg-[#F8F9FB] dark:bg-white/5 text-sm focus:outline-none focus:border-[#FF1935]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#586070] dark:text-white/60 mb-1.5">
                        Phone / WhatsApp
                      </label>
                      <input
                        type="tel"
                        value={quotePhone}
                        onChange={(e) => setQuotePhone(e.target.value)}
                        placeholder="+44 7723 122581"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] dark:border-white/10 bg-[#F8F9FB] dark:bg-white/5 text-sm focus:outline-none focus:border-[#FF1935]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#586070] dark:text-white/60 mb-1.5">
                        Service Needed
                      </label>
                      <ThemeSelect
                        ariaLabel="Service Needed"
                        value={quoteService}
                        onChange={setQuoteService}
                        options={[
                          {
                            value: 'Agentic Websites',
                            label: 'Agentic Websites (Managed Product)',
                          },
                          ...REACHWICK_SERVICES.map((svc) => ({
                            value: svc.title,
                            label: svc.title,
                          })),
                          { value: 'Multiple Services', label: 'Multiple Services' },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#586070] dark:text-white/60 mb-1.5">
                        Estimated Budget
                      </label>
                      <ThemeSelect
                        ariaLabel="Estimated Budget"
                        value={quoteBudget}
                        onChange={setQuoteBudget}
                        options={[
                          { value: 'Under £1,500', label: 'Under £1,500' },
                          { value: '£1,500 – £3,500', label: '£1,500 – £3,500' },
                          { value: '£3,500 – £7,500', label: '£3,500 – £7,500' },
                          { value: '£7,500+', label: '£7,500+' },
                        ]}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#586070] dark:text-white/60 mb-1.5">
                      Project Brief *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={quoteMessage}
                      onChange={(e) => setQuoteMessage(e.target.value)}
                      placeholder="Tell us about your vehicle fleet, website, or brand project and we will send a written quote..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E6EC] dark:border-white/10 bg-[#F8F9FB] dark:bg-white/5 text-sm focus:outline-none focus:border-[#FF1935]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    <Link
                      to="/contact"
                      className="text-xs font-bold text-[#586070] dark:text-white/60 hover:text-[#FF1935]"
                    >
                      Or view full Contact page &amp; studio locations →
                    </Link>
                    <button
                      type="submit"
                      disabled={quoteSubmitting}
                      className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#0B0D12] dark:hover:bg-white dark:hover:text-[#0B0D12] transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {quoteSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      {quoteSubmitting ? 'Submitting Quote...' : 'Submit Written Quote Request'}
                    </button>
                  </div>
                </form>
              ) : (
                <p className="text-sm text-[#586070] dark:text-white/65">
                  Click <strong>Open Quick Quote Form</strong> above to send a brief right here, or
                  visit our{' '}
                  <Link to="/contact" className="text-[#FF1935] font-bold hover:underline">
                    Contact page
                  </Link>{' '}
                  for full studio contact details and locations.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
