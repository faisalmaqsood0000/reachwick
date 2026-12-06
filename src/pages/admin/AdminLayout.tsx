import React, { useCallback, useEffect, useState } from 'react';
import {
  AudioLines,
  Calendar,
  ChevronDown,
  Cpu,
  ExternalLink,
  FileText,
  FolderKanban,
  History,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  Loader2,
  LogOut,
  Mail,
  Menu,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  ShieldAlert,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePublicContent } from '../../context/PublicContentContext';
import { Link } from '../../hooks/useRouter';
import { BRAND_ASSETS } from '../../data/agencyData';
import {
  checkSeededStatus,
  fetchAllBlogsAdmin,
  fetchAllBookingsAdmin,
  fetchAllChatSessionsAdmin,
  fetchAllEnquiriesAdmin,
  fetchAllProjectsAdmin,
} from '../../lib/cmsService';
import type {
  BlogPostRecord,
  BookingRecord,
  ChatSessionRecord,
  EnquiryRecord,
  ProjectRecord,
} from '../../types/cms';
import { AdminOverview } from './AdminOverview';
import { AdminProjects } from './AdminProjects';
import { AdminBlogs } from './AdminBlogs';
import { AdminEnquiries } from './AdminEnquiries';
import { AdminChatHistory } from './AdminChatHistory';
import { AdminTeam } from './AdminTeam';
import { AdminVoiceAssistant } from './AdminVoiceAssistant';
import { AdminBookings } from './AdminBookings';
import { AdminIntegrations } from './AdminIntegrations';
import { AdminEmailStudio } from './AdminEmailStudio';
import { AdminWebsiteStudio } from './AdminWebsiteStudio';
import { AdminAiIntegrations } from './AdminAiIntegrations';
import { AdminVersionHistory } from './AdminVersionHistory';
import { MediaStudioPanel } from '../../components/admin/MediaStudioPanel';

type AdminTab =
  | 'overview'
  | 'projects'
  | 'blogs'
  | 'enquiries'
  | 'chats'
  | 'bookings'
  | 'emails'
  | 'website_studio'
  | 'version_history'
  | 'ai_integrations'
  | 'voice'
  | 'integrations'
  | 'media'
  | 'team';

const TAB_TITLES: Record<AdminTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'Studio Overview',
    subtitle: 'Live ReachWick publishing metrics, leads inbox, and quick actions.',
  },
  projects: {
    title: 'Projects & Case Studies',
    subtitle: 'Publish, edit, or draft client case studies with interactive Before/After visuals.',
  },
  blogs: {
    title: 'Insights & Blog Posts',
    subtitle: 'Write and publish structured editorial guides directly to ReachWick Insights.',
  },
  enquiries: {
    title: 'Form Submissions',
    subtitle: 'Website contact forms and project quote requests stored separately in enquiries.',
  },
  chats: {
    title: 'Live Chat & Voice History',
    subtitle: 'Saved AI assistant conversations, visitor Name/Phone/Email leads, and visited pages.',
  },
  bookings: {
    title: 'Call Bookings',
    subtitle: 'Native Google Meet & Zoom strategy call bookings with automated day-of & 30-min reminders.',
  },
  emails: {
    title: 'Email Studio & AI Agent',
    subtitle: 'Branded ReachWick email templates, Gemini AI Email Writer, and Hostinger SMTP dispatch.',
  },
  website_studio: {
    title: 'AI Website Studio',
    subtitle: 'Multi-device visual editing, persistent drafts, and No-Build Runtime Publishing.',
  },
  version_history: {
    title: 'Version History & Recovery',
    subtitle: 'Immutable releases, visual revision comparison, verified backups, audit logs, and AI governance.',
  },
  ai_integrations: {
    title: 'AI Integrations',
    subtitle: 'Manage encrypted AI provider credentials, live connection verification, and model discovery.',
  },
  voice: {
    title: 'Live Voice AI Training',
    subtitle: 'Train your website voice & smart chat concierge persona, knowledge base, and FAQs.',
  },
  integrations: {
    title: 'Integrations, AI & Social Links',
    subtitle: 'Configure Google Meet / Zoom, email reminders, Gemini AI controls, and footer socials.',
  },
  media: {
    title: 'AI Media Studio',
    subtitle: 'Generate and edit agency visuals with Nano Banana 2.1 or upload studio assets.',
  },
  team: {
    title: 'Team Access Allowlist',
    subtitle: 'Control which verified Google accounts can access the ReachWick Admin CMS.',
  },
};

export function AdminLayout() {
  const { user, loading, isApprovedAdmin, adminRole, authError, signInWithGoogle, signOutUser } =
    useAuth();
  const { refreshPublicContent } = usePublicContent();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [inboxOpen, setInboxOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Automatically collapse the global left sidebar whenever AI Website Studio opens
  useEffect(() => {
    if (activeTab === 'website_studio') {
      setSidebarCollapsed(true);
    }
  }, [activeTab]);

  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [blogs, setBlogs] = useState<BlogPostRecord[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [chatSessions, setChatSessions] = useState<ChatSessionRecord[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [isSeeded, setIsSeeded] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

  const loadAllAdminData = useCallback(async () => {
    if (!isApprovedAdmin) return;
    setLoadingData(true);
    try {
      const [projList, blogList, enqList, chatList, bookingList, seeded] = await Promise.all([
        fetchAllProjectsAdmin(),
        fetchAllBlogsAdmin(),
        fetchAllEnquiriesAdmin(),
        fetchAllChatSessionsAdmin(),
        fetchAllBookingsAdmin(),
        checkSeededStatus(),
      ]);
      setProjects(projList);
      setBlogs(blogList);
      setEnquiries(enqList);
      setChatSessions(chatList);
      setBookings(bookingList);
      setIsSeeded(seeded);
    } catch (err) {
      console.error('Admin data fetch error:', err);
    } finally {
      setLoadingData(false);
    }
  }, [isApprovedAdmin]);

  useEffect(() => {
    if (isApprovedAdmin) {
      void loadAllAdminData();
    }
  }, [isApprovedAdmin, loadAllAdminData]);

  const handleDataChanged = useCallback(async () => {
    await Promise.all([loadAllAdminData(), refreshPublicContent()]);
  }, [loadAllAdminData, refreshPublicContent]);

  // 1. Loading Auth
  if (loading) {
    return (
      <div className="min-h-screen bg-[#101114] text-white flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm text-white/75">
          <Loader2 className="w-5 h-5 text-[#FF1935] animate-spin" />
          Verifying ReachWick Studio session...
        </div>
      </div>
    );
  }

  // 2. Sign-In Gate
  if (!user) {
    return (
      <div className="min-h-screen bg-[#101114] text-white flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#17191E] border border-white/10 rounded-3xl p-8 sm:p-10 space-y-6 shadow-2xl">
          <div className="flex items-center gap-3.5">
            <img
              src={BRAND_ASSETS.logoTransparent}
              alt="ReachWick"
              className="h-9 w-auto object-contain"
            />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF1935]">
                Backend CMS Portal
              </p>
              <p className="text-xs text-white/55">Dagenham, London &amp; Lahore Studio</p>
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold">Sign in to Studio Admin</h1>
            <p className="text-sm text-white/70 leading-relaxed">
              Manage projects, blogs, form submissions, live AI chat history, Google Meet / Zoom
              call bookings, integrations, and social links.
            </p>
          </div>

          {authError && (
            <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full py-3.5 px-5 rounded-full bg-white text-[#101114] font-bold text-sm hover:bg-[#FF1935] hover:text-white transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
          >
            Continue with Google
          </button>

          <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-white/50">
            <span>Restricted to approved team emails</span>
            <Link to="/" className="text-white/80 hover:text-white">
              ← Back to Site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 3. Unauthorized Signed-In User Gate
  if (!isApprovedAdmin) {
    return (
      <div className="min-h-screen bg-[#101114] text-white flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#17191E] border border-white/10 rounded-3xl p-8 sm:p-10 space-y-5 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#FF1935]/15 text-[#FF1935] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold">Admin Access Restricted</h1>
          <p className="text-sm text-white/75 leading-relaxed">
            You are signed in as{' '}
            <span className="font-mono text-white font-semibold">{user.email}</span>, which is not
            currently on the ReachWick approved team list.
          </p>
          <p className="text-xs text-white/55">
            Ask a ReachWick studio administrator to approve your Google email under Team Access.
          </p>
          <div className="pt-3 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="px-5 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-white hover:text-[#101114] transition-colors cursor-pointer"
            >
              Sign Out &amp; Switch Account
            </button>
            <Link
              to="/"
              className="px-5 py-2.5 rounded-full border border-white/20 text-white text-xs font-semibold hover:border-white"
            >
              Return to Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const newEnquiryCount = enquiries.filter((e) => e.status === 'new').length;
  const activeChatCount = chatSessions.filter(
    (c) => c.status === 'confirmed_lead' || c.status === 'active'
  ).length;
  const confirmedBookingCount = bookings.filter((b) => b.status === 'confirmed').length;
  const totalInboxBadge = newEnquiryCount + activeChatCount + confirmedBookingCount;

  const isInboxTab =
    activeTab === 'enquiries' || activeTab === 'chats' || activeTab === 'bookings';

  const topNavItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'blogs', label: 'Blog Posts', icon: FileText },
  ];

  const inboxSubItems: Array<{
    id: 'enquiries' | 'chats' | 'bookings';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge: number;
  }> = [
    { id: 'enquiries', label: 'Form Submissions', icon: Inbox, badge: newEnquiryCount },
    { id: 'chats', label: 'Chat & Voice History', icon: MessageSquareText, badge: activeChatCount },
    { id: 'bookings', label: 'Call Bookings', icon: Calendar, badge: confirmedBookingCount },
  ];

  const bottomNavItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'website_studio', label: 'AI Website Studio', icon: LayoutTemplate },
    { id: 'version_history', label: 'Version History', icon: History },
    { id: 'ai_integrations', label: 'AI Integrations', icon: Cpu },
    { id: 'emails', label: 'Email Studio & AI', icon: Mail },
    { id: 'voice', label: 'Live Voice AI', icon: AudioLines },
    { id: 'integrations', label: 'Integrations & Social', icon: Plug },
    { id: 'media', label: 'Media Studio', icon: Sparkles },
    { id: 'team', label: 'Team Access', icon: Users },
  ];

  const renderNavBtn = (item: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }) => {
    const Icon = item.icon;
    const active = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          setActiveTab(item.id);
          setMobileNavOpen(false);
        }}
        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
          active
            ? 'bg-[#FF1935] text-white'
            : 'text-white/70 hover:bg-white/5 hover:text-white'
        }`}
      >
        <Icon className="w-4 h-4 shrink-0" />
        <span className="truncate">{item.label}</span>
      </button>
    );
  };

  const SidebarContent = (
    <div className="flex flex-col h-full justify-between overflow-y-auto rw-no-scrollbar">
      <div>
        <div className="px-5 h-20 flex items-center justify-between border-b border-white/10">
          <img
            src={BRAND_ASSETS.logoTransparent}
            alt="ReachWick"
            className="h-8 w-auto object-contain"
          />
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/50">
            CMS
          </span>
        </div>

        <nav className="p-3 space-y-1">
          {topNavItems.map(renderNavBtn)}

          {/* Unified Collapsible Leads & Inbox Parent Menu with 3 Separate DB Submenus */}
          <div className="pt-1 pb-1">
            <button
              type="button"
              onClick={() => setInboxOpen((o) => !o)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                isInboxTab && !inboxOpen
                  ? 'bg-[#FF1935]/20 text-white border border-[#FF1935]/40'
                  : 'text-white/85 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Inbox className="w-4 h-4 text-[#FF1935]" />
                <span>Leads &amp; Inbox</span>
              </span>
              <span className="flex items-center gap-1.5">
                {totalInboxBadge > 0 && (
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-white tabular-nums">
                    {totalInboxBadge}
                  </span>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 text-white/50 transition-transform ${
                    inboxOpen ? 'rotate-180' : ''
                  }`}
                />
              </span>
            </button>

            {inboxOpen && (
              <div className="mt-1 ml-3 pl-3 border-l border-white/10 space-y-1">
                {inboxSubItems.map((sub) => {
                  const SubIcon = sub.icon;
                  const active = activeTab === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(sub.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FF1935] text-white'
                          : 'text-white/65 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <SubIcon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{sub.label}</span>
                      </span>
                      {sub.badge > 0 && (
                        <span
                          className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums ${
                            active ? 'bg-white text-[#101114]' : 'bg-[#FF1935] text-white'
                          }`}
                        >
                          {sub.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {bottomNavItems.map(renderNavBtn)}
        </nav>
      </div>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="px-2">
          <p className="text-xs font-bold text-white truncate">{user.displayName || user.email}</p>
          <p className="text-[11px] text-white/50 truncate capitalize">
            {adminRole} · {user.email}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors"
          >
            Live Site
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => void signOutUser()}
            title="Sign Out"
            className="p-2 rounded-lg bg-white/10 hover:bg-red-600 text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F7F8] flex">
      {/* Desktop Globally Collapsible Fixed Sidebar */}
      <aside
        aria-hidden={sidebarCollapsed}
        className={`hidden lg:block w-[262px] shrink-0 bg-[#101114] text-white fixed inset-y-0 left-0 z-30 transition-transform duration-200 ease-out ${
          sidebarCollapsed ? '-translate-x-full pointer-events-none' : 'translate-x-0'
        }`}
      >
        {SidebarContent}
      </aside>

      {/* Premium Sidebar Boundary Toggle Button (straddles sidebar/workspace boundary; distinct open vs close icons) */}
      <button
        type="button"
        onClick={() => setSidebarCollapsed((c) => !c)}
        aria-label={sidebarCollapsed ? 'Open sidebar' : 'Collapse sidebar'}
        aria-expanded={!sidebarCollapsed}
        title={sidebarCollapsed ? 'Open sidebar' : 'Collapse sidebar'}
        className={`hidden lg:flex fixed top-[66px] z-40 h-7 w-7 items-center justify-center rounded-full border border-[#D4D8E0] bg-white text-[#101114] shadow-[0_4px_14px_rgba(16,17,20,0.16)] ring-2 ring-white/80 hover:bg-[#101114] hover:text-white hover:border-[#101114] transition-all duration-200 ease-out cursor-pointer ${
          sidebarCollapsed ? 'left-[18px] -translate-x-1/2' : 'left-[262px] -translate-x-1/2'
        }`}
      >
        {sidebarCollapsed ? (
          <PanelLeftOpen className="w-3.5 h-3.5" />
        ) : (
          <PanelLeftClose className="w-3.5 h-3.5" />
        )}
      </button>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-[270px] bg-[#101114] text-white h-full shadow-2xl">
            {SidebarContent}
          </div>
          <button
            type="button"
            aria-label="Close menu overlay"
            onClick={() => setMobileNavOpen(false)}
            className="flex-1 bg-black/50"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 min-w-0 flex flex-col transition-[padding] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:pl-0' : 'lg:pl-[262px]'
        }`}
      >
        <header className="sticky top-0 z-20 bg-white border-b border-[#E5E7EB] h-20 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen((o) => !o)}
              className="lg:hidden p-2 rounded-lg text-[#101114] hover:bg-[#F6F7F8] cursor-pointer"
              aria-label="Toggle admin menu"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold text-[#101114] truncate">
                {TAB_TITLES[activeTab].title}
              </h1>
              <p className="text-xs text-[#555B66] truncate hidden sm:block">
                {TAB_TITLES[activeTab].subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {loadingData && <Loader2 className="w-4 h-4 text-[#FF1935] animate-spin" />}
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E5E7EB] text-xs font-semibold text-[#101114] hover:border-[#101114]"
            >
              View Website
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        {activeTab === 'website_studio' ? (
          <main className="w-full flex-1 min-w-0">
            <AdminWebsiteStudio
              onOpenAiIntegrations={() => setActiveTab('ai_integrations')}
              onOpenVersionHistory={() => setActiveTab('version_history')}
              onExitStudio={() => setActiveTab('overview')}
            />
          </main>
        ) : (
          <main className="p-4 sm:p-8 max-w-7xl w-full mx-auto flex-1">
            {activeTab === 'overview' && (
              <AdminOverview
                projects={projects}
                blogs={blogs}
                enquiries={enquiries}
                isSeeded={isSeeded}
                onRefreshAll={handleDataChanged}
                onNavigateTab={(tab) => setActiveTab(tab)}
              />
            )}
            {activeTab === 'projects' && (
              <AdminProjects projects={projects} onChanged={handleDataChanged} />
            )}
            {activeTab === 'blogs' && (
              <AdminBlogs blogs={blogs} onChanged={handleDataChanged} />
            )}
            {activeTab === 'enquiries' && (
              <AdminEnquiries enquiries={enquiries} onChanged={handleDataChanged} />
            )}
            {activeTab === 'chats' && (
              <AdminChatHistory sessions={chatSessions} onChanged={handleDataChanged} />
            )}
            {activeTab === 'bookings' && (
              <AdminBookings bookings={bookings} onChanged={handleDataChanged} />
            )}
            {activeTab === 'version_history' && (
              <AdminVersionHistory onOpenStudio={() => setActiveTab('website_studio')} />
            )}
            {activeTab === 'ai_integrations' && <AdminAiIntegrations />}
            {activeTab === 'emails' && <AdminEmailStudio />}
            {activeTab === 'voice' && <AdminVoiceAssistant />}
            {activeTab === 'integrations' && (
              <AdminIntegrations onSettingsSaved={handleDataChanged} />
            )}
            {activeTab === 'media' && (
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
                <MediaStudioPanel initialTab="create" />
              </div>
            )}
            {activeTab === 'team' && <AdminTeam />}
          </main>
        )}
      </div>
    </div>
  );
}
