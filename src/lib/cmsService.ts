import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  normalizeEmailToDocId,
  OperationType,
} from './firebase';
import { INITIAL_SEED_BLOGS, INITIAL_SEED_PROJECTS } from '../data/agencyData';
import type {
  AdminRole,
  AiIntegrationRecord,
  AllowedAdminRecord,
  BlogPostInput,
  BlogPostRecord,
  BookedSlotRecord,
  BookingInput,
  BookingRecord,
  BookingStatus,
  ChatSessionMode,
  ChatSessionRecord,
  ChatSessionStatus,
  EnquiryInput,
  EnquiryRecord,
  EnquiryStatus,
  MediaAssetMode,
  MediaAssetRecord,
  ProjectInput,
  ProjectRecord,
  SiteSettingsPrivate,
  SiteSettingsPublic,
  VoiceAssistantConfig,
} from '../types/cms';

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

function getTimestampMillis(value?: Timestamp | string | null): number {
  if (!value) return 0;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof value === 'object' && typeof value.toMillis === 'function') {
    return value.toMillis();
  }
  return 0;
}

export function formatRecordDate(value?: Timestamp | string | null): string {
  const ms = getTimestampMillis(value);
  if (!ms) return '2026';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ms));
}

// ------------------------------------------------------------------
// Projects (Case Studies)
// ------------------------------------------------------------------
export async function fetchPublishedProjects(): Promise<ProjectRecord[]> {
  try {
    const q = query(
      collection(db, 'projects'),
      where('status', '==', 'published'),
      limit(60)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ProjectRecord, 'id'>),
    }));
    return items.sort(
      (a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'projects');
  }
}

export async function fetchAllProjectsAdmin(): Promise<ProjectRecord[]> {
  try {
    const q = query(collection(db, 'projects'), limit(100));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ProjectRecord, 'id'>),
    }));
    return items.sort(
      (a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'projects');
  }
}

export async function createProject(input: ProjectInput): Promise<string> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('You must be signed in as an approved admin to create projects.');
  }
  const projectId = generateDocId('proj');
  const docPath = `projects/${projectId}`;
  try {
    const cleanSlug = slugify(input.slug || input.title) || `project-${Date.now()}`;
    await setDoc(doc(db, 'projects', projectId), {
      title: input.title.trim(),
      slug: cleanSlug,
      category: input.category.trim(),
      client: input.client.trim(),
      industry: input.industry.trim(),
      year: input.year.trim() || '2026',
      summary: input.summary.trim(),
      overview: input.overview.trim(),
      challenge: input.challenge.trim(),
      approach: input.approach.trim(),
      solution: input.solution.trim(),
      results: input.results.filter(Boolean).slice(0, 6),
      deliverables: input.deliverables.filter(Boolean).slice(0, 12),
      services: input.services.filter(Boolean).slice(0, 8),
      coverImage: input.coverImage.trim(),
      beforeImage: input.beforeImage.trim(),
      afterImage: input.afterImage.trim(),
      enableBeforeAfter: Boolean(input.enableBeforeAfter),
      estimatedCost: input.estimatedCost.trim().slice(0, 80),
      galleryImages: input.galleryImages.filter(Boolean).slice(0, 10),
      status: input.status,
      featured: Boolean(input.featured),
      authorUid: user.uid,
      authorEmail: user.email,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return projectId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateProject(
  projectId: string,
  input: ProjectInput
): Promise<void> {
  const docPath = `projects/${projectId}`;
  try {
    const cleanSlug = slugify(input.slug || input.title) || `project-${Date.now()}`;
    await updateDoc(doc(db, 'projects', projectId), {
      title: input.title.trim(),
      slug: cleanSlug,
      category: input.category.trim(),
      client: input.client.trim(),
      industry: input.industry.trim(),
      year: input.year.trim() || '2026',
      summary: input.summary.trim(),
      overview: input.overview.trim(),
      challenge: input.challenge.trim(),
      approach: input.approach.trim(),
      solution: input.solution.trim(),
      results: input.results.filter(Boolean).slice(0, 6),
      deliverables: input.deliverables.filter(Boolean).slice(0, 12),
      services: input.services.filter(Boolean).slice(0, 8),
      coverImage: input.coverImage.trim(),
      beforeImage: input.beforeImage.trim(),
      afterImage: input.afterImage.trim(),
      enableBeforeAfter: Boolean(input.enableBeforeAfter),
      estimatedCost: input.estimatedCost.trim().slice(0, 80),
      galleryImages: input.galleryImages.filter(Boolean).slice(0, 10),
      status: input.status,
      featured: Boolean(input.featured),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteProject(projectId: string): Promise<void> {
  const docPath = `projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ------------------------------------------------------------------
// Blog Posts (Insights)
// ------------------------------------------------------------------
export async function fetchPublishedBlogs(): Promise<BlogPostRecord[]> {
  try {
    const q = query(
      collection(db, 'blogPosts'),
      where('status', '==', 'published'),
      limit(60)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<BlogPostRecord, 'id'>),
    }));
    return items.sort(
      (a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'blogPosts');
  }
}

export async function fetchAllBlogsAdmin(): Promise<BlogPostRecord[]> {
  try {
    const q = query(collection(db, 'blogPosts'), limit(100));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<BlogPostRecord, 'id'>),
    }));
    return items.sort(
      (a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'blogPosts');
  }
}

export async function createBlogPost(input: BlogPostInput): Promise<string> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('You must be signed in as an approved admin to create blog posts.');
  }
  const postId = generateDocId('post');
  const docPath = `blogPosts/${postId}`;
  try {
    const cleanSlug = slugify(input.slug || input.title) || `post-${Date.now()}`;
    await setDoc(doc(db, 'blogPosts', postId), {
      title: input.title.trim(),
      slug: cleanSlug,
      category: input.category.trim(),
      excerpt: input.excerpt.trim(),
      content: input.content.trim(),
      coverImage: input.coverImage.trim(),
      authorName: input.authorName.trim(),
      authorRole: input.authorRole.trim(),
      readTime: input.readTime.trim() || '5 min read',
      tags: input.tags.filter(Boolean).slice(0, 8),
      status: input.status,
      featured: Boolean(input.featured),
      authorUid: user.uid,
      authorEmail: user.email,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return postId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateBlogPost(
  postId: string,
  input: BlogPostInput
): Promise<void> {
  const docPath = `blogPosts/${postId}`;
  try {
    const cleanSlug = slugify(input.slug || input.title) || `post-${Date.now()}`;
    await updateDoc(doc(db, 'blogPosts', postId), {
      title: input.title.trim(),
      slug: cleanSlug,
      category: input.category.trim(),
      excerpt: input.excerpt.trim(),
      content: input.content.trim(),
      coverImage: input.coverImage.trim(),
      authorName: input.authorName.trim(),
      authorRole: input.authorRole.trim(),
      readTime: input.readTime.trim() || '5 min read',
      tags: input.tags.filter(Boolean).slice(0, 8),
      status: input.status,
      featured: Boolean(input.featured),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteBlogPost(postId: string): Promise<void> {
  const docPath = `blogPosts/${postId}`;
  try {
    await deleteDoc(doc(db, 'blogPosts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ------------------------------------------------------------------
// Enquiries
// ------------------------------------------------------------------
export async function submitPublicEnquiry(input: EnquiryInput): Promise<string> {
  const enquiryId = generateDocId('enq');
  const docPath = `enquiries/${enquiryId}`;
  try {
    await setDoc(doc(db, 'enquiries', enquiryId), {
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      company: input.company.trim(),
      serviceInterest: input.serviceInterest.trim(),
      budget: input.budget.trim(),
      message: input.message.trim(),
      linkedProjectId: (input.linkedProjectId || '').trim().slice(0, 128),
      linkedProjectTitle: (input.linkedProjectTitle || '').trim().slice(0, 180),
      linkedProjectEstimate: (input.linkedProjectEstimate || '').trim().slice(0, 80),
      status: 'new',
      adminNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return enquiryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function fetchAllEnquiriesAdmin(): Promise<EnquiryRecord[]> {
  try {
    const q = query(collection(db, 'enquiries'), limit(100));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<EnquiryRecord, 'id'>),
    }));
    return items.sort(
      (a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'enquiries');
  }
}

export async function updateEnquiryAdmin(
  enquiryId: string,
  status: EnquiryStatus,
  adminNotes: string
): Promise<void> {
  const docPath = `enquiries/${enquiryId}`;
  try {
    await updateDoc(doc(db, 'enquiries', enquiryId), {
      status,
      adminNotes: adminNotes.trim(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteEnquiryAdmin(enquiryId: string): Promise<void> {
  const docPath = `enquiries/${enquiryId}`;
  try {
    await deleteDoc(doc(db, 'enquiries', enquiryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ------------------------------------------------------------------
// Team Access Allowlist
// ------------------------------------------------------------------
export async function fetchAllowedAdmins(): Promise<AllowedAdminRecord[]> {
  try {
    const q = query(collection(db, 'allowedAdmins'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AllowedAdminRecord, 'id'>),
      }))
      .sort((a, b) => a.email.localeCompare(b.email));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'allowedAdmins');
  }
}

export async function addAllowedAdmin(
  email: string,
  name: string,
  role: AdminRole
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Authentication required.');
  }
  const cleanEmail = email.trim().toLowerCase();
  const key = normalizeEmailToDocId(cleanEmail);
  const docPath = `allowedAdmins/${key}`;
  try {
    await setDoc(doc(db, 'allowedAdmins', key), {
      email: cleanEmail,
      name: name.trim() || cleanEmail.split('@')[0],
      role,
      addedByUid: user.uid,
      addedByEmail: user.email,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function removeAllowedAdmin(emailKey: string): Promise<void> {
  const docPath = `allowedAdmins/${emailKey}`;
  try {
    await deleteDoc(doc(db, 'allowedAdmins', emailKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ------------------------------------------------------------------
// Media Library Assets
// ------------------------------------------------------------------
export async function fetchMediaAssets(): Promise<MediaAssetRecord[]> {
  try {
    const q = query(collection(db, 'mediaAssets'), limit(100));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<MediaAssetRecord, 'id'>),
    }));
    return items.sort(
      (a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'mediaAssets');
  }
}

export async function saveMediaAssetRecord(params: {
  title: string;
  url: string;
  prompt: string;
  mode: MediaAssetMode;
  aspectRatio: string;
}): Promise<string> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Authentication required.');
  }
  const assetId = generateDocId('asset');
  const docPath = `mediaAssets/${assetId}`;
  try {
    await setDoc(doc(db, 'mediaAssets', assetId), {
      title: params.title.trim().slice(0, 150) || 'ReachWick Visual',
      url: params.url.trim(),
      prompt: params.prompt.trim().slice(0, 1450),
      mode: params.mode,
      aspectRatio: params.aspectRatio || '16:9',
      createdByUid: user.uid,
      createdByEmail: user.email,
      createdAt: serverTimestamp(),
    });
    return assetId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function deleteMediaAssetRecord(assetId: string): Promise<void> {
  const docPath = `mediaAssets/${assetId}`;
  try {
    await deleteDoc(doc(db, 'mediaAssets', assetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ------------------------------------------------------------------
// One-time Admin Demo Seeding (Sentinel-guarded)
// ------------------------------------------------------------------
export async function checkSeededStatus(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'siteMeta', 'seedStatus'));
    return snap.exists() && snap.data()?.seeded === true;
  } catch {
    return false;
  }
}

export async function seedStarterAgencyContent(): Promise<{
  projectsCreated: number;
  blogsCreated: number;
}> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Sign in as an approved admin to seed starter content.');
  }
  try {
    const batch = writeBatch(db);
    let projectsCreated = 0;
    let blogsCreated = 0;

    for (const proj of INITIAL_SEED_PROJECTS) {
      const id = `seed_proj_${proj.slug.replace(/[^a-z0-9]/g, '_').slice(0, 60)}`;
      batch.set(doc(db, 'projects', id), {
        ...proj,
        authorUid: user.uid,
        authorEmail: user.email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      projectsCreated += 1;
    }

    for (const post of INITIAL_SEED_BLOGS) {
      const id = `seed_post_${post.slug.replace(/[^a-z0-9]/g, '_').slice(0, 60)}`;
      batch.set(doc(db, 'blogPosts', id), {
        ...post,
        authorUid: user.uid,
        authorEmail: user.email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      blogsCreated += 1;
    }

    batch.set(doc(db, 'siteMeta', 'seedStatus'), {
      seeded: true,
      seededByUid: user.uid,
      seededAt: serverTimestamp(),
    });

    await batch.commit();
    return { projectsCreated, blogsCreated };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteMeta/seedStatus');
  }
}

// ------------------------------------------------------------------
// Live Voice Assistant Config & Training
// ------------------------------------------------------------------
export const DEFAULT_VOICE_ASSISTANT_CONFIG: VoiceAssistantConfig = {
  enabled: true,
  autoLaunchOnLand: true,
  assistantName: 'Wick — ReachWick Concierge',
  voiceName: 'Zephyr',
  greeting:
    'Hello and welcome to ReachWick! I can help you explore commercial vehicle wrap design, custom web development, branding, estimated pricing, or book a strategy call with our London and Lahore team. What are you looking to build today?',
  systemPrompt:
    'You are Wick, the executive live voice concierge for ReachWick — a UK & international digital agency with studios in Dagenham, London (UK) and Lahore (Pakistan). Speak naturally, warmly, and concisely in a confident agency tone (keep answers under 3 sentences unless asked for detail). Help visitors understand services, give rough starting investment ranges, highlight our flagship commercial Vehicle Wrap Design & 3D fleet liveries, and encourage booking a free 25-minute discovery call at /book-a-call or calling +44 7723 122581.',
  knowledgeBase: [
    'Agency Name: ReachWick',
    'Locations: Dagenham, London, UK & Lahore, Pakistan (serving UK, US, and global B2B clients).',
    'Direct Phone / WhatsApp: +44 7723 122581 | Email: hello@reachwick.co.uk',
    'Core Services & Typical Starting Estimates:',
    '- Commercial Vehicle Wrap Design (Flagship): £450 – £2,400+ (3D fleet mockups, print-ready panel templates for vans, Ford Transits, trucks, full fleets).',
    '- Custom Web Design & Development: £1,800 – £8,500+ (React, Next.js, WordPress, high-converting B2B platforms).',
    '- Brand Identity & Graphic Design: £950 – £3,500 (logos, brand guidelines, packaging, trade graphics).',
    '- E-Commerce & Conversion Stores: £2,500 – £9,000+ (Shopify, WooCommerce, custom checkout).',
    '- Technical SEO & Growth Marketing: £650/month+.',
    'Turnaround: Vehicle wrap concepts typically delivered within 3–5 working days; custom websites in 3–6 weeks.',
    'Booking & Quotes: Visitors can book a 25-minute call directly on the /book-a-call page or request a written quote without a call.',
  ].join('\n'),
  faqPairs: [
    'Q: How much does a commercial van or truck wrap design cost? || A: Commercial vehicle wrap design starts from around £450 for partial wraps and £850 to £2,400+ for full print-ready fleet liveries with 3D mockups.',
    'Q: Where are ReachWick offices located? || A: We operate from Dagenham, London in the UK and Lahore in Pakistan, serving clients across the UK, US, and worldwide.',
    'Q: How can I book a call or get a fast quote? || A: You can book a free 25-minute strategy call directly on our Book a Call page, call +44 7723 122581, or submit a written quote request on any project page.',
  ],
};

export async function fetchVoiceAssistantConfig(): Promise<VoiceAssistantConfig> {
  try {
    const snap = await getDoc(doc(db, 'voiceAssistant', 'config'));
    if (!snap.exists()) {
      return DEFAULT_VOICE_ASSISTANT_CONFIG;
    }
    const data = snap.data() as Partial<VoiceAssistantConfig>;
    return {
      ...DEFAULT_VOICE_ASSISTANT_CONFIG,
      ...data,
      faqPairs: Array.isArray(data.faqPairs) ? data.faqPairs : DEFAULT_VOICE_ASSISTANT_CONFIG.faqPairs,
    };
  } catch (err) {
    console.warn('Could not load voice assistant config from Firestore, using default:', err);
    return DEFAULT_VOICE_ASSISTANT_CONFIG;
  }
}

export async function saveVoiceAssistantConfig(
  input: Omit<VoiceAssistantConfig, 'updatedByUid' | 'updatedByEmail' | 'updatedAt'>
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('You must be signed in as an approved admin to save voice assistant training.');
  }
  const docPath = 'voiceAssistant/config';
  try {
    await setDoc(doc(db, 'voiceAssistant', 'config'), {
      enabled: Boolean(input.enabled),
      autoLaunchOnLand: Boolean(input.autoLaunchOnLand),
      assistantName: input.assistantName.trim().slice(0, 80) || 'Wick — ReachWick Concierge',
      voiceName: input.voiceName.trim().slice(0, 40) || 'Zephyr',
      greeting: input.greeting.trim().slice(0, 600),
      systemPrompt: input.systemPrompt.trim().slice(0, 5000),
      knowledgeBase: input.knowledgeBase.trim().slice(0, 12000),
      faqPairs: input.faqPairs
        .map((p) => p.trim().slice(0, 950))
        .filter(Boolean)
        .slice(0, 20),
      updatedByUid: user.uid,
      updatedByEmail: user.email,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

// ------------------------------------------------------------------
// Custom Strategy Call Bookings & Public Non-PII Slot Reservations
// ------------------------------------------------------------------
export function makeSlotKey(date: string, time: string): string {
  const cleanDate = date.replace(/[^0-9-]/g, '').slice(0, 10);
  const cleanTime = time.replace(/[^0-9A-Za-z]/g, '-');
  return `${cleanDate}_${cleanTime}`;
}

export async function fetchBookedSlotsForDate(date: string): Promise<string[]> {
  try {
    const q = query(
      collection(db, 'bookedSlots'),
      where('date', '==', date),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as BookedSlotRecord)
      .filter((slot) => slot.status === 'booked')
      .map((slot) => slot.time);
  } catch (err) {
    console.warn('Could not fetch booked slots:', err);
    return [];
  }
}

export async function createPublicBooking(input: BookingInput): Promise<string> {
  const bookingId = generateDocId('book');
  const slotKey = makeSlotKey(input.date, input.time);
  const batch = writeBatch(db);

  batch.set(doc(db, 'bookings', bookingId), {
    bookingRef: input.bookingRef.trim().slice(0, 40),
    name: input.name.trim().slice(0, 120),
    email: input.email.trim().slice(0, 200),
    phone: input.phone.trim().slice(0, 40),
    company: input.company.trim().slice(0, 120),
    service: input.service.trim().slice(0, 100),
    date: input.date.trim().slice(0, 10),
    time: input.time.trim().slice(0, 20),
    timezone: input.timezone.trim().slice(0, 80),
    notes: input.notes.trim().slice(0, 2000),
    meetingProvider: input.meetingProvider,
    meetingLink: input.meetingLink.trim().slice(0, 1000),
    confirmationEmailSent: Boolean(input.confirmationEmailSent),
    reminderDaySent: false,
    reminder30MinSent: false,
    source: input.source,
    status: 'confirmed',
    adminNotes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'bookedSlots', slotKey), {
    date: input.date.trim().slice(0, 10),
    time: input.time.trim().slice(0, 20),
    timezone: input.timezone.trim().slice(0, 80),
    service: input.service.trim().slice(0, 100),
    status: 'booked',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return bookingId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `bookings/${bookingId}`);
  }
}

export async function fetchAllBookingsAdmin(): Promise<BookingRecord[]> {
  try {
    const q = query(collection(db, 'bookings'), limit(100));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<BookingRecord, 'id'>),
    }));
    return items.sort(
      (a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bookings');
  }
}

export async function updateBookingAdmin(
  bookingId: string,
  updates: {
    status?: BookingStatus;
    adminNotes?: string;
    meetingLink?: string;
    confirmationEmailSent?: boolean;
    reminderDaySent?: boolean;
    reminder30MinSent?: boolean;
  },
  slotDate?: string,
  slotTime?: string
): Promise<void> {
  const docPath = `bookings/${bookingId}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.adminNotes !== undefined) payload.adminNotes = updates.adminNotes.trim().slice(0, 2000);
    if (updates.meetingLink !== undefined) payload.meetingLink = updates.meetingLink.trim().slice(0, 1000);
    if (updates.confirmationEmailSent !== undefined)
      payload.confirmationEmailSent = Boolean(updates.confirmationEmailSent);
    if (updates.reminderDaySent !== undefined)
      payload.reminderDaySent = Boolean(updates.reminderDaySent);
    if (updates.reminder30MinSent !== undefined)
      payload.reminder30MinSent = Boolean(updates.reminder30MinSent);

    await updateDoc(doc(db, 'bookings', bookingId), payload);
    if (updates.status === 'cancelled' && slotDate && slotTime) {
      const slotKey = makeSlotKey(slotDate, slotTime);
      try {
        await updateDoc(doc(db, 'bookedSlots', slotKey), { status: 'released' });
      } catch {
        // Slot marker may not exist
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteBookingAdmin(
  bookingId: string,
  slotDate?: string,
  slotTime?: string
): Promise<void> {
  const docPath = `bookings/${bookingId}`;
  try {
    await deleteDoc(doc(db, 'bookings', bookingId));
    if (slotDate && slotTime) {
      const slotKey = makeSlotKey(slotDate, slotTime);
      try {
        await deleteDoc(doc(db, 'bookedSlots', slotKey));
      } catch {
        // Ignore missing slot marker
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ------------------------------------------------------------------
// Live Chat & Voice Assistant History (Separate Collection, PII Isolated)
// ------------------------------------------------------------------
export async function createOrUpdatePublicChatSession(params: {
  sessionId: string;
  sessionToken: string;
  isNew: boolean;
  visitorName: string;
  visitorPhone: string;
  visitorEmail: string;
  interestedService: string;
  mode: ChatSessionMode;
  confirmedByVisitor: boolean;
  messages: string[];
  pagesVisited: string[];
}): Promise<void> {
  const cleanMessages = params.messages
    .map((m) => m.trim().slice(0, 950))
    .filter(Boolean)
    .slice(-80);
  const cleanPages = params.pagesVisited
    .map((p) => p.trim().slice(0, 200))
    .filter(Boolean)
    .slice(-20);

  const status: ChatSessionStatus = params.confirmedByVisitor ? 'confirmed_lead' : 'active';

  try {
    if (params.isNew) {
      await setDoc(doc(db, 'chatSessions', params.sessionId), {
        sessionToken: params.sessionToken,
        visitorName: params.visitorName.trim().slice(0, 120),
        visitorPhone: params.visitorPhone.trim().slice(0, 40),
        visitorEmail: params.visitorEmail.trim().slice(0, 200),
        interestedService: params.interestedService.trim().slice(0, 120),
        mode: params.mode,
        confirmedByVisitor: Boolean(params.confirmedByVisitor),
        messages: cleanMessages,
        pagesVisited: cleanPages,
        status,
        adminNotes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'chatSessions', params.sessionId), {
        visitorName: params.visitorName.trim().slice(0, 120),
        visitorPhone: params.visitorPhone.trim().slice(0, 40),
        visitorEmail: params.visitorEmail.trim().slice(0, 200),
        interestedService: params.interestedService.trim().slice(0, 120),
        mode: params.mode,
        confirmedByVisitor: Boolean(params.confirmedByVisitor),
        messages: cleanMessages,
        pagesVisited: cleanPages,
        status,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    console.warn('Could not persist chat session:', err);
  }
}

export async function fetchAllChatSessionsAdmin(): Promise<ChatSessionRecord[]> {
  try {
    const q = query(collection(db, 'chatSessions'), limit(100));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ChatSessionRecord, 'id'>),
    }));
    return items.sort(
      (a, b) => getTimestampMillis(b.updatedAt || b.createdAt) - getTimestampMillis(a.updatedAt || a.createdAt)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'chatSessions');
  }
}

export async function updateChatSessionAdmin(
  sessionId: string,
  status: ChatSessionStatus,
  adminNotes: string
): Promise<void> {
  const docPath = `chatSessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'chatSessions', sessionId), {
      status,
      adminNotes: adminNotes.trim().slice(0, 2000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteChatSessionAdmin(sessionId: string): Promise<void> {
  const docPath = `chatSessions/${sessionId}`;
  try {
    await deleteDoc(doc(db, 'chatSessions', sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ------------------------------------------------------------------
// Site Settings & Integrations (Public Socials/Hours vs Admin Private Meet/Zoom/AI)
// ------------------------------------------------------------------
export const DEFAULT_SITE_SETTINGS_PUBLIC: SiteSettingsPublic = {
  socialFacebook: 'https://facebook.com/reachwick',
  socialInstagram: 'https://instagram.com/reachwick',
  socialLinkedin: 'https://linkedin.com/company/reachwick',
  socialYoutube: '',
  socialTiktok: '',
  socialX: '',
  socialWhatsapp: 'https://wa.me/447723122581',
  meetingProvider: 'google_meet',
  meetingHostName: 'ReachWick Strategy Directors',
  slotDurationMinutes: 30,
  workStartHour: 9,
  workEndHour: 18,
  timezone: 'Europe/London',
  enableAutoNavigate: true,
  enableAssistantBooking: true,
  enableAssistantLeadCapture: true,
};

export const DEFAULT_SITE_SETTINGS_PRIVATE: SiteSettingsPrivate = {
  googleMeetUrl: 'https://meet.google.com/new',
  zoomMeetingUrl: '',
  meetingInstructions:
    'Join 2 minutes early via the link above. Have your vehicle specs, website URL, or brand brief handy if available.',
  senderName: 'WICK',
  senderEmail: 'hello@reachwick.co.uk',
  sendConfirmationEmail: true,
  sendDayStartedReminder: true,
  sendBefore30MinReminder: true,
  aiProvider: 'gemini',
  aiChatModel: 'gemini-4-hydrogen',
  aiVoiceModel: 'gemini-4-live',
  openaiModel: 'gpt-4o-mini',
  aiThinkingLevel: 'LOW',
  aiTone: 'Executive & Commercial (UK Agency)',
  aiLanguages: 'Auto-Match Visitor (English UK + Urdu / Roman Urdu)',
  enableAiEmailWriter: true,
  enableAiContentWriter: true,
  enableAiImageStudio: true,
};

export async function fetchSiteSettingsPublic(): Promise<SiteSettingsPublic> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'public'));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS_PUBLIC;
    return {
      ...DEFAULT_SITE_SETTINGS_PUBLIC,
      ...(snap.data() as Partial<SiteSettingsPublic>),
    };
  } catch {
    return DEFAULT_SITE_SETTINGS_PUBLIC;
  }
}

export async function saveSiteSettingsPublic(
  input: Omit<SiteSettingsPublic, 'updatedByUid' | 'updatedByEmail' | 'updatedAt'>
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Admin authentication required.');
  }
  const docPath = 'siteSettings/public';
  try {
    await setDoc(doc(db, 'siteSettings', 'public'), {
      socialFacebook: input.socialFacebook.trim().slice(0, 300),
      socialInstagram: input.socialInstagram.trim().slice(0, 300),
      socialLinkedin: input.socialLinkedin.trim().slice(0, 300),
      socialYoutube: input.socialYoutube.trim().slice(0, 300),
      socialTiktok: input.socialTiktok.trim().slice(0, 300),
      socialX: input.socialX.trim().slice(0, 300),
      socialWhatsapp: input.socialWhatsapp.trim().slice(0, 300),
      meetingProvider: input.meetingProvider,
      meetingHostName: input.meetingHostName.trim().slice(0, 100) || 'ReachWick Strategy Directors',
      slotDurationMinutes: Math.max(15, Math.min(90, Math.round(input.slotDurationMinutes || 30))),
      workStartHour: Math.max(6, Math.min(14, Math.round(input.workStartHour || 9))),
      workEndHour: Math.max(13, Math.min(22, Math.round(input.workEndHour || 18))),
      timezone: input.timezone.trim().slice(0, 80) || 'Europe/London',
      enableAutoNavigate: Boolean(input.enableAutoNavigate),
      enableAssistantBooking: Boolean(input.enableAssistantBooking),
      enableAssistantLeadCapture: Boolean(input.enableAssistantLeadCapture),
      updatedByUid: user.uid,
      updatedByEmail: user.email,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function fetchSiteSettingsPrivateAdmin(): Promise<SiteSettingsPrivate> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'privateIntegrations'));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS_PRIVATE;
    return {
      ...DEFAULT_SITE_SETTINGS_PRIVATE,
      ...(snap.data() as Partial<SiteSettingsPrivate>),
    };
  } catch {
    return DEFAULT_SITE_SETTINGS_PRIVATE;
  }
}

export async function saveSiteSettingsPrivateAdmin(
  input: Omit<SiteSettingsPrivate, 'updatedByUid' | 'updatedByEmail' | 'updatedAt'>
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Admin authentication required.');
  }
  const docPath = 'siteSettings/privateIntegrations';
  try {
    await setDoc(doc(db, 'siteSettings', 'privateIntegrations'), {
      googleMeetUrl: input.googleMeetUrl.trim().slice(0, 500),
      zoomMeetingUrl: input.zoomMeetingUrl.trim().slice(0, 500),
      meetingInstructions: input.meetingInstructions.trim().slice(0, 1200),
      senderName: input.senderName.trim().slice(0, 120) || 'WICK',
      senderEmail: input.senderEmail.trim().slice(0, 200) || 'hello@reachwick.co.uk',
      sendConfirmationEmail: Boolean(input.sendConfirmationEmail),
      sendDayStartedReminder: Boolean(input.sendDayStartedReminder),
      sendBefore30MinReminder: Boolean(input.sendBefore30MinReminder),
      aiProvider: input.aiProvider === 'openai' ? 'openai' : 'gemini',
      aiChatModel: input.aiChatModel.trim().slice(0, 60) || 'gemini-4-hydrogen',
      aiVoiceModel: input.aiVoiceModel.trim().slice(0, 60) || 'gemini-4-live',
      openaiModel: input.openaiModel === 'gpt-4o' ? 'gpt-4o' : 'gpt-4o-mini',
      aiThinkingLevel:
        input.aiThinkingLevel === 'HIGH' || input.aiThinkingLevel === 'MEDIUM'
          ? input.aiThinkingLevel
          : 'LOW',
      aiTone: input.aiTone.trim().slice(0, 120) || 'Executive & Commercial (UK Agency)',
      aiLanguages:
        input.aiLanguages.trim().slice(0, 120) ||
        'Auto-Match Visitor (English UK + Urdu / Roman Urdu)',
      enableAiEmailWriter: Boolean(input.enableAiEmailWriter),
      enableAiContentWriter: Boolean(input.enableAiContentWriter),
      enableAiImageStudio: Boolean(input.enableAiImageStudio),
      updatedByUid: user.uid,
      updatedByEmail: user.email,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

// ------------------------------------------------------------------
// AI Integrations Non-Secret Metadata Mirror (Keys Stay Server-Side)
// ------------------------------------------------------------------
export async function syncAiIntegrationMetadataToFirestore(
  item: AiIntegrationRecord
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) return;
  const allowedProviders = new Set([
    'gemini',
    'openai',
    'anthropic',
    'deepseek',
    'openrouter',
    'groq',
    'mistral',
    'ollama',
    'custom',
  ]);
  if (!allowedProviders.has(item.provider)) return;
  const safeStatus =
    item.connectionStatus === 'disconnected' ? 'untested' : item.connectionStatus;
  const safeKeySource =
    item.keySource === 'stored' || item.keySource === 'env' ? item.keySource : 'none';
  try {
    await setDoc(doc(db, 'aiIntegrations', item.id), {
      provider: item.provider,
      name: item.name.trim().slice(0, 80),
      enabled: Boolean(item.enabled),
      baseUrl: item.baseUrl.trim().slice(0, 500),
      defaultModel: item.defaultModel.trim().slice(0, 140),
      availableModels: item.availableModels.slice(0, 120),
      connectionStatus: safeStatus,
      lastTestedAt: (item.lastTestedAt || '').slice(0, 64),
      lastError: (item.lastError || '').slice(0, 500),
      lastErrorCategory: (item.lastErrorCategory || '').slice(0, 40),
      hasApiKey: Boolean(item.hasApiKey || item.hasOAuthTokens),
      keySource: safeKeySource,
      keyHint: (item.keyHint || '').slice(0, 32),
      updatedByUid: user.uid,
      updatedByEmail: user.email,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Non-blocking AI integration Firestore metadata sync warning:', err);
  }
}

export async function deleteAiIntegrationMetadataFromFirestore(id: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) return;
  try {
    await deleteDoc(doc(db, 'aiIntegrations', id));
  } catch (err) {
    console.warn('Non-blocking AI integration Firestore metadata delete warning:', err);
  }
}

// ------------------------------------------------------------------
// Published No-Build Runtime Config & Immutable Release History Mirror
// ------------------------------------------------------------------
export async function syncPublishedRuntimeToFirestore(bundle: {
  revision: number;
  releaseId: string;
  publishedAt: string;
  etag: string;
  operations: unknown[];
  seoOverrides: unknown[];
  runtimePages?: unknown[];
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) return;
  try {
    const serializedOps = JSON.stringify(bundle.operations || []).slice(0, 200000);
    const serializedSeo = JSON.stringify(bundle.seoOverrides || []).slice(0, 32000);
    const serializedPages = JSON.stringify(bundle.runtimePages || []).slice(0, 64000);
    await setDoc(doc(db, 'publishedRuntime', 'active'), {
      schemaVersion: 1,
      revision: Math.max(0, Math.round(bundle.revision || 0)),
      releaseId: (bundle.releaseId || 'rel-0').slice(0, 120),
      publishedAt: (bundle.publishedAt || new Date().toISOString()).slice(0, 64),
      etag: (bundle.etag || '').slice(0, 120),
      operationsJson: serializedOps,
      seoOverridesJson: serializedSeo,
      runtimePagesJson: serializedPages,
      updatedByUid: user.uid,
      updatedByEmail: user.email.slice(0, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Non-blocking publishedRuntime Firestore mirror warning:', err);
  }
}

export async function fetchPublishedRuntimeFromFirestore(): Promise<{
  schemaVersion: 1;
  revision: number;
  releaseId: string;
  publishedAt: string;
  publishedBy: string;
  operations: never[];
  seoOverrides: never[];
  runtimePages: never[];
  etag: string;
} | null> {
  try {
    const snap = await getDoc(doc(db, 'publishedRuntime', 'active'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      schemaVersion: 1,
      revision: typeof d.revision === 'number' ? d.revision : 0,
      releaseId: typeof d.releaseId === 'string' ? d.releaseId : 'rel-0',
      publishedAt: typeof d.publishedAt === 'string' ? d.publishedAt : '',
      publishedBy: 'system',
      operations: typeof d.operationsJson === 'string' ? JSON.parse(d.operationsJson) : [],
      seoOverrides: typeof d.seoOverridesJson === 'string' ? JSON.parse(d.seoOverridesJson) : [],
      runtimePages: typeof d.runtimePagesJson === 'string' ? JSON.parse(d.runtimePagesJson) : [],
      etag: typeof d.etag === 'string' ? d.etag : '',
    };
  } catch {
    return null;
  }
}

export async function recordPublishingHistoryToFirestore(record: {
  releaseId: string;
  revision: number;
  previousRevision: number;
  workspaceId: string;
  modificationSummary: string;
  modifiedPages: string[];
  status: 'published' | 'rolled_back' | 'failed';
  buildCount: number;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) return;
  const safeId = record.releaseId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
  try {
    await setDoc(doc(db, 'studioPublishingRecords', safeId), {
      releaseId: safeId,
      revision: Math.max(0, Math.round(record.revision)),
      previousRevision: Math.max(0, Math.round(record.previousRevision)),
      workspaceId: (record.workspaceId || 'ws-primary').slice(0, 100),
      modificationSummary: (record.modificationSummary || '').slice(0, 600),
      modifiedPages: (record.modifiedPages || ['/']).slice(0, 30),
      status: record.status,
      buildCount: Math.max(0, Math.round(record.buildCount)),
      publishedByUid: user.uid,
      publishedByEmail: user.email.slice(0, 200),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Non-blocking studioPublishingRecords Firestore mirror warning:', err);
  }
}

export async function syncStudioWorkspaceToFirestore(workspace: {
  id: string;
  projectId?: string;
  name: string;
  status?: 'active' | 'published' | 'archived' | 'discarded';
  version?: number;
  activePagePath: string;
  viewport: 'desktop' | 'tablet' | 'mobile';
  modifiedPages?: string[];
  operations: unknown[];
  seoOverrides: unknown[];
  runtimePages?: unknown[];
  conversationHistory?: unknown[];
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) return;
  const safeId = (workspace.id || 'ws-primary').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
  const docRef = doc(db, 'studioWorkspaces', safeId);
  try {
    const existingSnap = await getDoc(docRef);
    const payload = {
      workspaceId: safeId,
      projectId: (workspace.projectId || 'reachwick-main').slice(0, 80),
      name: (workspace.name || 'Primary Website Draft').slice(0, 120),
      status: workspace.status || 'active',
      version: Math.max(1, Math.round(workspace.version || 1)),
      activePagePath: (workspace.activePagePath || '/').slice(0, 200),
      viewport: workspace.viewport || 'desktop',
      modifiedPages: (workspace.modifiedPages || []).slice(0, 30),
      operationsJson: JSON.stringify(workspace.operations || []).slice(0, 200000),
      seoOverridesJson: JSON.stringify(workspace.seoOverrides || []).slice(0, 32000),
      runtimePagesJson: JSON.stringify(workspace.runtimePages || []).slice(0, 64000),
      conversationJson: JSON.stringify((workspace.conversationHistory || []).slice(-60)).slice(0, 120000),
      updatedAt: serverTimestamp(),
    };
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        projectId: payload.projectId,
        name: payload.name,
        status: payload.status,
        version: payload.version,
        activePagePath: payload.activePagePath,
        viewport: payload.viewport,
        modifiedPages: payload.modifiedPages,
        operationsJson: payload.operationsJson,
        seoOverridesJson: payload.seoOverridesJson,
        runtimePagesJson: payload.runtimePagesJson,
        conversationJson: payload.conversationJson,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...payload,
        ownerUid: user.uid,
        ownerEmail: user.email.slice(0, 200),
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    console.warn('Non-blocking studioWorkspaces Firestore mirror warning:', err);
  }
}




