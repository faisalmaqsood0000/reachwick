import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ExternalLink,
  Loader2,
  Monitor,
  RotateCcw,
  RotateCw,
  Send,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { REACHWICK_SERVICES } from '../../data/agencyData';
import { ThemeSelect, type ThemeSelectOption } from '../../components/ThemeSelect';

type PreviewViewport = 'desktop' | 'tablet' | 'mobile';

interface StudioPageOption {
  path: string;
  label: string;
  group: string;
}

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  timestamp: string;
  pagePath: string;
  viewport: PreviewViewport;
}

const VIEWPORT_CONFIG: Record<
  PreviewViewport,
  {
    label: string;
    dimensions: string;
    frameClass: string;
  }
> = {
  desktop: {
    label: 'Desktop',
    dimensions: '100%',
    frameClass: 'w-full',
  },
  tablet: {
    label: 'Tablet',
    dimensions: '768px',
    frameClass: 'w-[768px] max-w-full',
  },
  mobile: {
    label: 'Mobile',
    dimensions: '390px',
    frameClass: 'w-[390px] max-w-full',
  },
};

const QUICK_PROMPTS = [
  'Suggest stronger headline copy for the hero section on this page',
  'Review spacing and readability for mobile visitors',
  'Outline clearer call-to-action placement above the fold',
];

function formatTimeNow(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function createInitialMessages(pagePath: string): ChatMessage[] {
  return [
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Welcome to AI Website Studio. Select any page and switch between Desktop, Tablet, or Mobile preview on the left, then write instructions here to draft layout, copy, or visual adjustments.',
      timestamp: formatTimeNow(),
      pagePath,
      viewport: 'desktop',
    },
  ];
}

export function AdminWebsiteStudio() {
  const pageOptions = useMemo<StudioPageOption[]>(() => {
    const corePages: StudioPageOption[] = [
      { path: '/', label: 'Home', group: 'Core' },
      { path: '/services', label: 'Services Overview', group: 'Services' },
      ...REACHWICK_SERVICES.map((svc) => ({
        path: `/services/${svc.slug}`,
        label: svc.title,
        group: 'Services',
      })),
      { path: '/solutions', label: 'Solutions', group: 'Solutions' },
      { path: '/growth-plans', label: 'Growth Plans', group: 'Services' },
      { path: '/work', label: 'Portfolio & Work', group: 'Showcase' },
      { path: '/industries', label: 'Industries', group: 'Core' },
      { path: '/about', label: 'About ReachWick', group: 'Company' },
      { path: '/insights', label: 'Insights & Blog', group: 'Editorial' },
      { path: '/faq', label: 'FAQs', group: 'Support' },
      { path: '/contact', label: 'Contact', group: 'Conversion' },
      { path: '/book-a-call', label: 'Book a Call', group: 'Conversion' },
    ];
    return corePages;
  }, []);

  const selectOptions = useMemo<ThemeSelectOption[]>(
    () =>
      pageOptions.map((page) => ({
        value: page.path,
        label: page.label,
        sublabel: page.path,
      })),
    [pageOptions]
  );

  const [selectedPath, setSelectedPath] = useState<string>('/');
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [reloadNonce, setReloadNonce] = useState<number>(0);
  const [isFrameLoading, setIsFrameLoading] = useState<boolean>(true);

  const [messages, setMessages] = useState<ChatMessage[]>(() => createInitialMessages('/'));
  const [draft, setDraft] = useState<string>('');

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const selectedPage = useMemo(
    () => pageOptions.find((p) => p.path === selectedPath) || pageOptions[0],
    [pageOptions, selectedPath]
  );

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  const handleSelectPage = (nextPath: string) => {
    if (nextPath === selectedPath) return;
    setSelectedPath(nextPath);
    setIsFrameLoading(true);
  };

  const handleRefreshPreview = () => {
    setIsFrameLoading(true);
    setReloadNonce((n) => n + 1);
  };

  const sendMessage = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    const now = formatTimeNow();
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: now,
      pagePath: selectedPath,
      viewport,
    };

    const replyMessage: ChatMessage = {
      id: `assistant-${Date.now() + 1}`,
      role: 'assistant',
      text: `Captured your request for ${selectedPage.label} (${VIEWPORT_CONFIG[viewport].label} view). AI execution is not connected yet in this interface preview—your notes remain in this session thread.`,
      timestamp: now,
      pagePath: selectedPath,
      viewport,
    };

    setMessages((prev) => [...prev, userMessage, replyMessage]);
    setDraft('');
    textareaRef.current?.focus();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(draft);
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(draft);
    }
  };

  const handleClearChat = () => {
    setMessages(createInitialMessages(selectedPath));
    setDraft('');
  };

  const activeViewport = VIEWPORT_CONFIG[viewport];

  return (
    <div className="flex flex-col lg:flex-row w-full min-h-[calc(100vh-5rem)] lg:h-[calc(100vh-5rem)] bg-[#F6F7F8]">
      {/* Left Panel (70%): Live Website Preview + Page & Device Controls */}
      <section
        aria-label="Website preview"
        className="w-full lg:w-[70%] flex flex-col min-w-0 lg:border-r border-[#E5E7EB] bg-[#ECEEF2]"
      >
        {/* Preview Controls Toolbar */}
        <div className="bg-white border-b border-[#E5E7EB] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {/* Page Selector & Preview Actions */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1 sm:flex-initial">
            <div className="w-full sm:w-[270px] min-w-[180px]">
              <ThemeSelect
                ariaLabel="Select website page to preview"
                value={selectedPath}
                onChange={handleSelectPage}
                options={selectOptions}
                variant="light"
                size="sm"
              />
            </div>

            <button
              type="button"
              onClick={handleRefreshPreview}
              title="Reload preview"
              aria-label="Reload preview"
              className="h-9 w-9 rounded-xl border border-[#E3E6EC] bg-[#F8F9FB] text-[#101114] hover:border-[#FF1935]/50 hover:text-[#FF1935] transition-colors inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <RotateCw className={`w-4 h-4 ${isFrameLoading ? 'animate-spin' : ''}`} />
            </button>

            <a
              href={selectedPath}
              target="_blank"
              rel="noopener noreferrer"
              title="Open selected page in new tab"
              aria-label="Open selected page in new tab"
              className="h-9 w-9 rounded-xl border border-[#E3E6EC] bg-[#F8F9FB] text-[#101114] hover:border-[#FF1935]/50 hover:text-[#FF1935] transition-colors inline-flex items-center justify-center shrink-0"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>

          {/* Desktop / Tablet / Mobile Preview Controls */}
          <div className="flex items-center gap-3 shrink-0">
            <div
              role="group"
              aria-label="Preview device size"
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F3F4F6] border border-[#E5E7EB]"
            >
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                aria-pressed={viewport === 'desktop'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  viewport === 'desktop'
                    ? 'bg-white text-[#101114] shadow-sm'
                    : 'text-[#555B66] hover:text-[#101114]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setViewport('tablet')}
                aria-pressed={viewport === 'tablet'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  viewport === 'tablet'
                    ? 'bg-white text-[#101114] shadow-sm'
                    : 'text-[#555B66] hover:text-[#101114]'
                }`}
              >
                <Tablet className="w-3.5 h-3.5" />
                <span>Tablet</span>
              </button>
              <button
                type="button"
                onClick={() => setViewport('mobile')}
                aria-pressed={viewport === 'mobile'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  viewport === 'mobile'
                    ? 'bg-white text-[#101114] shadow-sm'
                    : 'text-[#555B66] hover:text-[#101114]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile</span>
              </button>
            </div>

            <span className="hidden xl:inline-block font-mono text-xs text-[#555B66] tabular-nums whitespace-nowrap">
              {activeViewport.dimensions}
            </span>
          </div>
        </div>

        {/* Website Preview Stage */}
        <div className="flex-1 min-h-[520px] lg:min-h-0 overflow-auto p-3 sm:p-5 flex justify-center items-stretch">
          <div
            className={`${activeViewport.frameClass} h-full min-h-[500px] bg-white rounded-2xl border border-[#D5D9E0] shadow-sm overflow-hidden flex flex-col`}
          >
            {/* Clean Browser Preview Bar */}
            <div className="px-4 py-2 bg-[#F8F9FA] border-b border-[#E5E7EB] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 min-w-0 text-xs text-[#555B66]">
                <span className="font-semibold text-[#101114] truncate">{selectedPage.label}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[11px] truncate">{selectedPath}</span>
              </div>
              <span className="font-mono text-[11px] text-[#555B66] tabular-nums whitespace-nowrap shrink-0">
                {activeViewport.label} · {activeViewport.dimensions}
              </span>
            </div>

            {/* Live Existing Website Frame */}
            <div className="relative flex-1 bg-[#07080C] min-h-0">
              {isFrameLoading && (
                <div className="absolute inset-0 z-10 bg-[#0B0D14]/85 flex items-center justify-center">
                  <div className="flex items-center gap-2.5 text-xs font-semibold text-white/85">
                    <Loader2 className="w-4 h-4 text-[#FF1935] animate-spin" />
                    <span>Loading {selectedPage.label} preview...</span>
                  </div>
                </div>
              )}
              <iframe
                key={`${selectedPath}-${reloadNonce}`}
                src={selectedPath}
                title={`ReachWick website preview — ${selectedPage.label}`}
                onLoad={() => setIsFrameLoading(false)}
                className="w-full h-full border-0 bg-white block"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Right Panel (30%): AI Chat Workspace */}
      <aside
        aria-label="AI Website Studio chat"
        className="w-full lg:w-[30%] flex flex-col min-w-0 bg-white border-t lg:border-t-0 border-[#E5E7EB] h-[540px] lg:h-full"
      >
        {/* Chat Panel Header */}
        <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-[#101114] truncate">Studio Assistant</h2>
            <p className="text-xs text-[#555B66] truncate mt-0.5">
              <span>{selectedPage.label}</span>
              <span aria-hidden="true"> · </span>
              <span>{activeViewport.label}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleClearChat}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#555B66] hover:text-[#101114] hover:border-[#101114]/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {/* Chat Message Timeline */}
        <div
          ref={chatScrollRef}
          className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4 min-h-0"
        >
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 text-[11px] text-[#555B66] mb-1.5 px-1">
                  <span className="font-semibold text-[#101114]">
                    {isUser ? 'You' : 'Assistant'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{msg.timestamp}</span>
                  {isUser && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono truncate max-w-[130px]">{msg.pagePath}</span>
                    </>
                  )}
                </div>

                <div
                  className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-[#101114] text-white'
                      : 'bg-[#F6F7F8] text-[#101114] border border-[#E5E7EB]'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })}

          {messages.length === 1 && (
            <div className="pt-2 space-y-2">
              <p className="text-xs font-semibold text-[#555B66]">Quick prompts</p>
              <div className="space-y-2">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-white hover:border-[#FF1935]/45 hover:bg-[#FFF8F9] text-xs font-medium text-[#101114] transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Message Input & Send Controls */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-[#E5E7EB] bg-white shrink-0 space-y-2.5"
        >
          <div className="rounded-2xl border border-[#E3E6EC] bg-[#F8F9FB] focus-within:border-[#FF1935] focus-within:bg-white transition-colors p-2.5">
            <label htmlFor="studio-chat-input" className="sr-only">
              Message AI Website Studio
            </label>
            <textarea
              ref={textareaRef}
              id="studio-chat-input"
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleTextareaKeyDown}
              placeholder={`Describe an edit for ${selectedPage.label}...`}
              className="w-full resize-none bg-transparent text-sm text-[#101114] placeholder:text-[#555B66]/75 focus:outline-none leading-relaxed"
            />
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E5E7EB]/80">
              <span className="text-[11px] text-[#555B66] truncate">
                Enter to send · UI preview mode
              </span>
              <button
                type="submit"
                disabled={!draft.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF1935] text-white text-xs font-bold hover:bg-[#101114] transition-colors disabled:opacity-40 disabled:hover:bg-[#FF1935] disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Send</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </form>
      </aside>
    </div>
  );
}
