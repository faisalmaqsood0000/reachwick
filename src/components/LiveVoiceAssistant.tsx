import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  Calendar,
  CheckCircle2,
  Compass,
  ExternalLink,
  Loader2,
  MessageSquareText,
  Mic,
  MicOff,
  Minimize2,
  PhoneOff,
  Send,
  Sparkles,
  UserCheck,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import { useRouter } from '../hooks/useRouter';
import { usePublicContent } from '../context/PublicContentContext';
import {
  createOrUpdatePublicChatSession,
  createPublicBooking,
  DEFAULT_VOICE_ASSISTANT_CONFIG,
  fetchBookedSlotsForDate,
  fetchVoiceAssistantConfig,
  generateDocId,
  submitPublicEnquiry,
} from '../lib/cmsService';
import type { ChatSessionMode, MeetingProvider, VoiceAssistantConfig } from '../types/cms';
import { ThemeSelect } from './ThemeSelect';

type SessionStatus = 'idle' | 'connecting' | 'live' | 'error';

interface TranscriptEntry {
  id: string;
  role: 'assistant' | 'user' | 'system';
  text: string;
  linkHref?: string;
  linkLabel?: string;
}

interface ActionProposalDraft {
  actionType: 'submit_query' | 'book_call';
  visitorName: string;
  visitorPhone: string;
  visitorEmail: string;
  interestedService: string;
  summary: string;
  preferredDate: string;
  preferredTime: string;
}

interface SlotOption {
  time: string;
  label: string;
  available: boolean;
}

const SERVICE_CHOICES = [
  'Vehicle Wrap & Fleet Design',
  'Agentic AI & Business Automation',
  'Software & Mobile App Development',
  'Small Business Websites',
  'Business Growth & Digital Marketing',
  'E-commerce & Connected Commerce',
  'Branding & Creative Design',
];

const ROUTE_LABELS: Record<string, string> = {
  '/': 'Home Showcase',
  '/work': 'Case Studies & Demonstrations',
  '/services': 'All ReachWick Services',
  '/services/agentic-ai-automation': 'Agentic AI & Business Automation',
  '/services/software-mobile-apps': 'Software & Mobile App Development',
  '/services/small-business-websites': 'Small Business Websites',
  '/services/business-growth-marketing': 'Business Growth & Digital Marketing',
  '/services/ecommerce-connected-commerce': 'E-commerce & Connected Commerce',
  '/services/branding-creative-design': 'Branding & Creative Design',
  '/services/vehicle-wrap-fleet-design': 'Vehicle Wrap & Fleet Design',
  '/solutions': 'Business Automation Solutions',
  '/growth-plans': 'Flexible Growth Plans',
  '/industries': 'Industries We Support',
  '/about': 'About ReachWick',
  '/insights': 'Insights & Editorial',
  '/contact': 'Contact & Project Enquiry',
  '/book-a-call': 'Book a Discovery Call',
};

function getNextBusinessDateIso(): string {
  const dt = new Date(Date.now() + 86_400_000);
  if (dt.getUTCDay() === 0) {
    dt.setUTCDate(dt.getUTCDate() + 1);
  }
  return dt.toISOString().slice(0, 10);
}

function makeSessionToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `rw_sess_${Date.now()}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`.slice(0, 48);
}

function float32ToPcm16Base64(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i += 1) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function pcm16Base64ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const byteLength = binary.length;
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(byteLength / 2);
  const out = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i += 1) {
    out[i] = view.getInt16(i * 2, true) / 32768;
  }
  return out;
}

function buildCompiledSystemInstruction(config: VoiceAssistantConfig): string {
  const sections: string[] = [
    `Assistant Persona & Name: ${config.assistantName}`,
    config.systemPrompt.trim(),
  ];

  if (config.knowledgeBase.trim()) {
    sections.push(`--- AGENCY KNOWLEDGE BASE ---\n${config.knowledgeBase.trim()}`);
  }

  if (config.faqPairs.length > 0) {
    sections.push(
      `--- TRAINED Q&A RESPONSES ---\n${config.faqPairs.map((pair, idx) => `${idx + 1}. ${pair}`).join('\n')}`
    );
  }

  return sections.join('\n\n');
}

function providerLabel(provider: MeetingProvider): string {
  if (provider === 'zoom') return 'Zoom Meeting';
  if (provider === 'phone') return 'Direct Phone Call';
  return 'Google Meet';
}

export function LiveVoiceAssistant() {
  const { pathname, navigate } = useRouter();
  const { siteSettings } = usePublicContent();

  const [config, setConfig] = useState<VoiceAssistantConfig>(DEFAULT_VOICE_ASSISTANT_CONFIG);
  const [configLoaded, setConfigLoaded] = useState(false);

  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState<SessionStatus>('idle');
  const [muted, setMuted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');
  const [chatThinking, setChatThinking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);

  // Captured Visitor Details & Persistent Live Chat Session
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitorEmail, setVisitorEmail] = useState('');
  const [interestedService, setInterestedService] = useState('Commercial Vehicle Wrap Design');
  const [pagesVisited, setPagesVisited] = useState<string[]>([pathname || '/']);
  const [usedVoice, setUsedVoice] = useState(false);
  const [usedChat, setUsedChat] = useState(false);
  const [confirmedByVisitor, setConfirmedByVisitor] = useState(false);

  // Interactive Inline Confirmation Card (Confirm & Send / Confirm & Book Call)
  const [proposal, setProposal] = useState<ActionProposalDraft | null>(null);
  const [proposalSlots, setProposalSlots] = useState<SlotOption[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submittingProposal, setSubmittingProposal] = useState(false);
  const [proposalError, setProposalError] = useState<string | null>(null);

  // Persistent Session IDs & Refs
  const sessionIdRef = useRef<string>(generateDocId('chat'));
  const sessionTokenRef = useRef<string>(makeSessionToken());
  const sessionCreatedRef = useRef<boolean>(false);
  const saveTimerRef = useRef<number | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const mutedRef = useRef<boolean>(false);
  const statusRef = useRef<SessionStatus>('idle');
  const dismissedRef = useRef<boolean>(false);
  const autoTriedRef = useRef<boolean>(false);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const scrollFadeTimerRef = useRef<number | null>(null);
  const [scrollThumb, setScrollThumb] = useState<{
    visible: boolean;
    active: boolean;
    topPx: number;
    heightPx: number;
  }>({ visible: false, active: false, topPx: 8, heightPx: 26 });

  const syncTinyScroller = useCallback((markActive = false) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    const maxScroll = scrollHeight - clientHeight;
    if (maxScroll <= 6) {
      setScrollThumb((prev) => (prev.visible ? { ...prev, visible: false, active: false } : prev));
      return;
    }
    const pad = 10;
    const thumbH = Math.max(20, Math.min(34, Math.round((clientHeight / scrollHeight) * 56)));
    const travel = Math.max(1, clientHeight - pad * 2 - thumbH);
    const ratio = Math.max(0, Math.min(1, scrollTop / maxScroll));
    const topPx = Math.round(pad + ratio * travel);

    setScrollThumb({
      visible: true,
      active: markActive,
      topPx,
      heightPx: thumbH,
    });

    if (markActive) {
      if (scrollFadeTimerRef.current) {
        window.clearTimeout(scrollFadeTimerRef.current);
      }
      scrollFadeTimerRef.current = window.setTimeout(() => {
        setScrollThumb((prev) => ({ ...prev, active: false }));
      }, 900);
    }
  }, []);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  // Track visited routes for session context
  useEffect(() => {
    if (!pathname || pathname.startsWith('/wickhome')) return;
    setPagesVisited((prev) => {
      if (prev[prev.length - 1] === pathname) return prev;
      return [...prev.slice(-18), pathname];
    });
  }, [pathname]);

  // Fetch live Voice AI training config from Firestore
  useEffect(() => {
    let active = true;
    fetchVoiceAssistantConfig()
      .then((cfg) => {
        if (!active) return;
        setConfig(cfg);
        setConfigLoaded(true);
      })
      .catch(() => {
        if (active) setConfigLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Scroll transcript to latest message & refresh tiny floating scroller
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    const t = window.setTimeout(() => syncTinyScroller(false), 160);
    return () => window.clearTimeout(t);
  }, [transcripts, proposal, chatThinking, isOpen, syncTinyScroller]);

  useEffect(() => {
    return () => {
      if (scrollFadeTimerRef.current) {
        window.clearTimeout(scrollFadeTimerRef.current);
      }
    };
  }, []);

  // Load real available slots whenever the confirmation card is in book_call mode
  useEffect(() => {
    if (!proposal || proposal.actionType !== 'book_call' || !proposal.preferredDate) return;
    let active = true;
    setLoadingSlots(true);
    Promise.all([
      fetch(`/api/bookings/availability?date=${encodeURIComponent(proposal.preferredDate)}`).then((r) =>
        r.json()
      ),
      fetchBookedSlotsForDate(proposal.preferredDate),
    ])
      .then(([availData, lockedSlots]) => {
        if (!active) return;
        const locked = new Set(lockedSlots);
        const rawSlots: SlotOption[] = Array.isArray(availData?.slots)
          ? availData.slots.map((s: SlotOption) => ({
              ...s,
              available: s.available && !locked.has(s.time),
            }))
          : [];
        const openSlots = rawSlots.filter((s) => s.available);
        setProposalSlots(openSlots);
        if (openSlots.length > 0 && !openSlots.some((s) => s.time === proposal.preferredTime)) {
          setProposal((prev) => (prev ? { ...prev, preferredTime: openSlots[0].time } : prev));
        }
      })
      .catch(() => {
        if (active) setProposalSlots([]);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });

    return () => {
      active = false;
    };
  }, [proposal?.actionType, proposal?.preferredDate]);

  // Save chat session history & visitor details to Firestore `chatSessions` (debounced)
  const persistSessionNow = useCallback(
    async (overrides?: {
      confirmed?: boolean;
      name?: string;
      phone?: string;
      email?: string;
      service?: string;
      extraMessage?: string;
    }) => {
      const serializedMessages = transcripts
        .map((t) => `[${t.role === 'user' ? 'Visitor' : t.role === 'system' ? 'System' : 'Wick'}] ${t.text}`)
        .filter(Boolean);
      if (overrides?.extraMessage) {
        serializedMessages.push(overrides.extraMessage);
      }
      if (serializedMessages.length === 0 && !visitorName && !visitorPhone && !overrides?.name) {
        return;
      }

      const mode: ChatSessionMode =
        usedVoice && usedChat ? 'hybrid' : usedVoice ? 'voice' : 'chat';

      const isNew = !sessionCreatedRef.current;
      sessionCreatedRef.current = true;

      await createOrUpdatePublicChatSession({
        sessionId: sessionIdRef.current,
        sessionToken: sessionTokenRef.current,
        isNew,
        visitorName: overrides?.name ?? visitorName,
        visitorPhone: overrides?.phone ?? visitorPhone,
        visitorEmail: overrides?.email ?? visitorEmail,
        interestedService: overrides?.service ?? interestedService,
        mode,
        confirmedByVisitor: overrides?.confirmed ?? confirmedByVisitor,
        messages: serializedMessages,
        pagesVisited,
      });
    },
    [
      confirmedByVisitor,
      interestedService,
      pagesVisited,
      transcripts,
      usedChat,
      usedVoice,
      visitorEmail,
      visitorName,
      visitorPhone,
    ]
  );

  // Debounced auto-sync to Firestore whenever user interacts
  useEffect(() => {
    const hasUserMessage = transcripts.some((t) => t.role === 'user');
    if (!hasUserMessage && !visitorName && !visitorPhone) return;

    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      void persistSessionNow();
    }, 1100);

    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [transcripts, visitorName, visitorPhone, visitorEmail, interestedService, confirmedByVisitor, persistSessionNow]);

  const stopOutputPlayback = useCallback(() => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // Already ended
      }
    });
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    setIsSpeaking(false);
  }, []);

  const endSession = useCallback(() => {
    stopOutputPlayback();

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }

    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => undefined);
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      void outputCtxRef.current.close().catch(() => undefined);
      outputCtxRef.current = null;
    }

    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'close' }));
        }
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }

    setStatus('idle');
    setAudioLevel(0);
    setIsSpeaking(false);
  }, [stopOutputPlayback]);

  const scheduleOutputAudio = useCallback((base64Pcm: string) => {
    const outCtx = outputCtxRef.current;
    if (!outCtx) return;

    if (outCtx.state === 'suspended') {
      void outCtx.resume().catch(() => undefined);
    }

    const float32 = pcm16Base64ToFloat32(base64Pcm);
    if (float32.length === 0) return;

    let sumSq = 0;
    for (let i = 0; i < float32.length; i += 8) {
      sumSq += float32[i] * float32[i];
    }
    const rms = Math.sqrt(sumSq / Math.max(1, float32.length / 8));
    setAudioLevel(Math.min(1, rms * 4.2));
    setIsSpeaking(true);

    const audioBuffer = outCtx.createBuffer(1, float32.length, 24000);
    audioBuffer.copyToChannel(new Float32Array(float32), 0);

    const source = outCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(outCtx.destination);

    const now = outCtx.currentTime;
    const startAt = Math.max(now + 0.015, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + audioBuffer.duration;

    activeSourcesRef.current.add(source);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        setIsSpeaking(false);
        setAudioLevel(0);
      }
    };
  }, []);

  const appendTranscript = useCallback(
    (
      role: 'assistant' | 'user' | 'system',
      chunk: string,
      opts?: { mergeAdjacent?: boolean; linkHref?: string; linkLabel?: string }
    ) => {
      const clean = chunk.trim();
      if (!clean) return;
      setTranscripts((prev) => {
        const last = prev[prev.length - 1];
        if (opts?.mergeAdjacent && last && last.role === role && !last.linkHref) {
          const joined = `${last.text} ${clean}`.replace(/\s+/g, ' ').trim();
          return [...prev.slice(0, -1), { ...last, text: joined }];
        }
        return [
          ...prev.slice(-30),
          {
            id: `${role}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            role,
            text: clean,
            linkHref: opts?.linkHref,
            linkLabel: opts?.linkLabel,
          },
        ];
      });
    },
    []
  );

  const handleAutoNavigate = useCallback(
    (targetPath: string, reason?: string) => {
      if (!siteSettings.enableAutoNavigate) return;
      const cleanPath = targetPath.trim();
      if (!cleanPath.startsWith('/')) return;
      navigate(cleanPath);
      const label = reason?.trim() || ROUTE_LABELS[cleanPath] || cleanPath;
      appendTranscript('system', `Switched screen → ${label}`);
    },
    [appendTranscript, navigate, siteSettings.enableAutoNavigate]
  );

  const openConfirmationCard = useCallback(
    (draft: Partial<ActionProposalDraft>) => {
      setProposalError(null);
      const nextName = draft.visitorName?.trim() || visitorName;
      const nextPhone = draft.visitorPhone?.trim() || visitorPhone;
      const nextEmail = draft.visitorEmail?.trim() || visitorEmail;
      const nextService = draft.interestedService?.trim() || interestedService;

      if (nextName) setVisitorName(nextName);
      if (nextPhone) setVisitorPhone(nextPhone);
      if (nextEmail) setVisitorEmail(nextEmail);
      if (nextService) setInterestedService(nextService);

      setProposal({
        actionType: draft.actionType === 'book_call' ? 'book_call' : 'submit_query',
        visitorName: nextName,
        visitorPhone: nextPhone,
        visitorEmail: nextEmail,
        interestedService: nextService,
        summary: draft.summary?.trim() || '',
        preferredDate:
          draft.preferredDate && /^\d{4}-\d{2}-\d{2}$/.test(draft.preferredDate)
            ? draft.preferredDate
            : getNextBusinessDateIso(),
        preferredTime: draft.preferredTime?.trim() || '11:00',
      });
    },
    [interestedService, visitorEmail, visitorName, visitorPhone]
  );

  const compiledInstruction = useMemo(() => buildCompiledSystemInstruction(config), [config]);

  const startSession = useCallback(
    async (options: { autoGreet?: boolean; allowAudioOnlyFallback?: boolean } = {}) => {
      if (statusRef.current === 'connecting' || statusRef.current === 'live') return;

      setErrorMsg(null);
      setStatus('connecting');
      setIsOpen(true);
      setUsedVoice(true);

      try {
        const outCtx = new AudioContext({ sampleRate: 24000 });
        outputCtxRef.current = outCtx;
        nextStartTimeRef.current = 0;

        let micAcquired = false;
        try {
          if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
            const stream = await navigator.mediaDevices.getUserMedia({
              audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
              },
            });
            micStreamRef.current = stream;
            const inCtx = new AudioContext({ sampleRate: 16000 });
            inputCtxRef.current = inCtx;
            const source = inCtx.createMediaStreamSource(stream);
            const processor = inCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;

            processor.onaudioprocess = (event) => {
              if (mutedRef.current) return;
              const ws = wsRef.current;
              if (!ws || ws.readyState !== WebSocket.OPEN) return;

              const channel = event.inputBuffer.getChannelData(0);
              let sq = 0;
              for (let i = 0; i < channel.length; i += 16) {
                sq += channel[i] * channel[i];
              }
              const rms = Math.sqrt(sq / Math.max(1, channel.length / 16));
              if (rms > 0.02 && activeSourcesRef.current.size === 0) {
                setAudioLevel(Math.min(1, rms * 5));
              }

              const base64 = float32ToPcm16Base64(channel);
              ws.send(JSON.stringify({ type: 'audio', data: base64 }));
            };

            source.connect(processor);
            processor.connect(inCtx.destination);
            micAcquired = true;
          }
        } catch {
          if (!options.allowAudioOnlyFallback) {
            setMuted(true);
          }
        }

        if (!micAcquired) {
          setMuted(true);
        }

        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${protocol}//${window.location.host}/api/live-voice`);
        wsRef.current = ws;

        ws.onopen = () => {
          ws.send(
            JSON.stringify({
              type: 'setup',
              voiceName: config.voiceName || 'Zephyr',
              systemInstruction: compiledInstruction,
              greeting: config.greeting,
              autoGreet: options.autoGreet !== false,
              enableAutoNavigate: siteSettings.enableAutoNavigate,
              enableAssistantBooking: siteSettings.enableAssistantBooking,
            })
          );
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(String(event.data)) as {
              type?: string;
              data?: string;
              text?: string;
              message?: string;
              action?: string;
              payload?: Record<string, string>;
            };

            if (msg.type === 'ready') {
              setStatus('live');
              return;
            }
            if (msg.type === 'audio' && msg.data) {
              scheduleOutputAudio(msg.data);
              return;
            }
            if (msg.type === 'outputTranscript' && msg.text) {
              appendTranscript('assistant', msg.text, { mergeAdjacent: true });
              return;
            }
            if (msg.type === 'inputTranscript' && msg.text) {
              appendTranscript('user', msg.text, { mergeAdjacent: true });
              return;
            }
            if (msg.type === 'uiAction' && msg.payload) {
              if (msg.action === 'navigate' && msg.payload.path) {
                handleAutoNavigate(msg.payload.path, msg.payload.reason);
              } else if (msg.action === 'propose_confirmation') {
                openConfirmationCard({
                  actionType:
                    msg.payload.actionType === 'book_call' ? 'book_call' : 'submit_query',
                  visitorName: msg.payload.visitorName || '',
                  visitorPhone: msg.payload.visitorPhone || '',
                  visitorEmail: msg.payload.visitorEmail || '',
                  interestedService: msg.payload.interestedService || '',
                  summary: msg.payload.summary || '',
                  preferredDate: msg.payload.preferredDate || '',
                  preferredTime: msg.payload.preferredTime || '',
                });
              }
              return;
            }
            if (msg.type === 'interrupted') {
              stopOutputPlayback();
              return;
            }
            if (msg.type === 'error') {
              setErrorMsg(msg.message || 'Voice session could not connect. You can still chat below.');
              setStatus('error');
              return;
            }
            if (msg.type === 'closed') {
              if (statusRef.current === 'live') {
                endSession();
              }
            }
          } catch {
            // Ignore malformed messages
          }
        };

        ws.onerror = () => {
          setErrorMsg('Live voice unavailable right now — use smart text chat below.');
          setStatus('error');
        };

        ws.onclose = () => {
          if (statusRef.current === 'live' || statusRef.current === 'connecting') {
            setStatus('idle');
          }
        };
      } catch (err) {
        console.error('Failed to start Live Voice session:', err);
        setErrorMsg('Could not initialize audio. Allow microphone access or chat below.');
        setStatus('error');
      }
    },
    [
      appendTranscript,
      compiledInstruction,
      config.greeting,
      config.voiceName,
      endSession,
      handleAutoNavigate,
      openConfirmationCard,
      scheduleOutputAudio,
      siteSettings.enableAssistantBooking,
      siteSettings.enableAutoNavigate,
      stopOutputPlayback,
    ]
  );

  // Auto-open on landing & immediately greet once browser permits audio
  useEffect(() => {
    if (!configLoaded || !config.enabled || !config.autoLaunchOnLand) return;
    if (pathname.startsWith('/wickhome')) return;
    if (autoTriedRef.current || dismissedRef.current) return;
    autoTriedRef.current = true;

    const openTimer = window.setTimeout(() => {
      if (dismissedRef.current) return;
      setIsOpen(true);
      setTranscripts([
        {
          id: 'welcome_greeting',
          role: 'assistant',
          text: config.greeting,
        },
      ]);

      const handleFirstGesture = () => {
        window.removeEventListener('pointerdown', handleFirstGesture);
        if (!dismissedRef.current && statusRef.current === 'idle') {
          void startSession({ autoGreet: true, allowAudioOnlyFallback: true });
        }
      };

      try {
        const probe = new AudioContext();
        if (probe.state === 'running') {
          void probe.close();
          void startSession({ autoGreet: true, allowAudioOnlyFallback: true });
        } else {
          void probe.close();
          window.addEventListener('pointerdown', handleFirstGesture, { once: true });
        }
      } catch {
        window.addEventListener('pointerdown', handleFirstGesture, { once: true });
      }
    }, 950);

    return () => {
      window.clearTimeout(openTimer);
    };
  }, [configLoaded, config.enabled, config.autoLaunchOnLand, config.greeting, pathname, startSession]);

  useEffect(() => {
    return () => {
      endSession();
    };
  }, [endSession]);

  // Smart Text Chat via Gemini Free-Tier (`/api/ai/assistant-chat`) or active Voice WS
  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = textInput.trim();
    if (!clean || chatThinking) return;
    setTextInput('');
    setErrorMsg(null);
    setUsedChat(true);
    appendTranscript('user', clean);

    // If Live Voice session is actively open and connected, also send via WS for spoken audio
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && status === 'live') {
      wsRef.current.send(JSON.stringify({ type: 'text', text: clean }));
      return;
    }

    // Otherwise use fast Gemini Free-Tier Smart Chat endpoint with auto-navigation & proposal extraction
    setChatThinking(true);
    try {
      const response = await fetch('/api/ai/assistant-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: transcripts
            .filter((t) => t.role !== 'system')
            .slice(-10)
            .map((t) => ({ role: t.role, text: t.text })),
          userMessage: clean,
          systemInstruction: compiledInstruction,
          currentPath: pathname,
          visitorInfo: {
            name: visitorName,
            phone: visitorPhone,
            email: visitorEmail,
          },
          enableAutoNavigate: siteSettings.enableAutoNavigate,
          enableAssistantBooking: siteSettings.enableAssistantBooking,
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        navigateTo?: string;
        navigateReason?: string;
        extractedVisitor?: {
          name?: string;
          phone?: string;
          email?: string;
          interestedService?: string;
        };
        actionProposal?: ActionProposalDraft | null;
        error?: string;
      };

      if (!response.ok) {
        setErrorMsg(data.error || 'Assistant is currently unavailable. Please try again.');
        return;
      }

      if (data.extractedVisitor) {
        if (data.extractedVisitor.name?.trim()) setVisitorName(data.extractedVisitor.name.trim());
        if (data.extractedVisitor.phone?.trim()) setVisitorPhone(data.extractedVisitor.phone.trim());
        if (data.extractedVisitor.email?.trim()) setVisitorEmail(data.extractedVisitor.email.trim());
        if (data.extractedVisitor.interestedService?.trim()) {
          setInterestedService(data.extractedVisitor.interestedService.trim());
        }
      }

      if (data.reply) {
        appendTranscript('assistant', data.reply);
      }

      if (data.navigateTo) {
        handleAutoNavigate(data.navigateTo, data.navigateReason);
      }

      if (data.actionProposal) {
        openConfirmationCard(data.actionProposal);
      }
    } catch {
      setErrorMsg('Could not reach the assistant server. Please check your connection.');
    } finally {
      setChatThinking(false);
    }
  };

  // Confirm & Send Query OR Confirm & Book Call directly from chat card
  const handleConfirmProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposal || submittingProposal) return;

    const cleanName = proposal.visitorName.trim();
    const cleanPhone = proposal.visitorPhone.trim();
    const cleanEmail = proposal.visitorEmail.trim();
    const cleanService = proposal.interestedService.trim() || 'Commercial Vehicle Wrap Design';

    if (cleanName.length < 2) {
      setProposalError('Please enter your name (at least 2 characters).');
      return;
    }
    if (cleanPhone.length < 6 && (!cleanEmail || !cleanEmail.includes('@'))) {
      setProposalError('Please enter your phone number (email is optional).');
      return;
    }

    setProposalError(null);
    setSubmittingProposal(true);

    // Ensure Firestore email constraint (min 5 chars) is satisfied when optional email is left blank
    const phoneDigits = cleanPhone.replace(/\D/g, '').slice(-8) || 'visitor';
    const firestoreEmail =
      cleanEmail && cleanEmail.includes('@')
        ? cleanEmail
        : `phone-${phoneDigits}@lead.reachwick.co.uk`;

    setVisitorName(cleanName);
    setVisitorPhone(cleanPhone);
    setVisitorEmail(cleanEmail);
    setInterestedService(cleanService);

    try {
      if (proposal.actionType === 'book_call') {
        if (!proposal.preferredDate || !proposal.preferredTime) {
          setProposalError('Please select a date and available time slot.');
          setSubmittingProposal(false);
          return;
        }

        const res = await fetch('/api/bookings/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            company: '',
            service: cleanService,
            date: proposal.preferredDate,
            time: proposal.preferredTime,
            timezone: siteSettings.timezone || 'Europe/London',
            notes: proposal.summary || 'Booked via ReachWick Live Assistant',
            source: 'voice_assistant',
          }),
        });

        const data = (await res.json()) as {
          ok?: boolean;
          bookingRef?: string;
          meetingProvider?: MeetingProvider;
          meetingLink?: string;
          confirmationEmailSent?: boolean;
          error?: string;
        };

        if (!res.ok || !data.bookingRef) {
          throw new Error(data.error || 'Could not confirm this slot. Please pick another time.');
        }

        const provider: MeetingProvider = data.meetingProvider || siteSettings.meetingProvider || 'google_meet';

        await createPublicBooking({
          bookingRef: data.bookingRef,
          name: cleanName,
          email: firestoreEmail,
          phone: cleanPhone,
          company: '',
          service: cleanService,
          date: proposal.preferredDate,
          time: proposal.preferredTime,
          timezone: siteSettings.timezone || 'Europe/London',
          notes: proposal.summary || 'Booked via ReachWick Live Assistant',
          meetingProvider: provider,
          meetingLink: data.meetingLink || '',
          confirmationEmailSent: Boolean(data.confirmationEmailSent),
          source: 'voice_assistant',
        });

        setConfirmedByVisitor(true);
        const receiptMsg = `Call Confirmed (${data.bookingRef}) — ${proposal.preferredDate} at ${proposal.preferredTime} (${providerLabel(provider)}).${
          cleanEmail
            ? ' Confirmation & automated day-of + 30-min reminders scheduled.'
            : ' Our team will reach out on your phone number.'
        }`;
        appendTranscript('system', receiptMsg, {
          linkHref: data.meetingLink || undefined,
          linkLabel: data.meetingLink ? `Open ${providerLabel(provider)} Room` : undefined,
        });

        await persistSessionNow({
          confirmed: true,
          name: cleanName,
          phone: cleanPhone,
          email: cleanEmail,
          service: cleanService,
          extraMessage: `[Confirmed Call Booking] ${receiptMsg}`,
        });

        setProposal(null);
      } else {
        // Submit separate enquiry into `enquiries` collection
        await submitPublicEnquiry({
          name: cleanName,
          email: firestoreEmail,
          phone: cleanPhone,
          company: '',
          serviceInterest: cleanService,
          budget: 'Discussed via Live Assistant',
          message:
            proposal.summary.trim() ||
            `Visitor requested follow-up regarding ${cleanService} via ReachWick Live Assistant.`,
        });
        void fetch('/api/emails/lead-notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: 'chat_lead',
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            service: cleanService,
            budget: 'Discussed via Live Assistant',
            message:
              proposal.summary.trim() ||
              `Visitor requested follow-up regarding ${cleanService} via ReachWick Live Assistant.`,
          }),
        }).catch(() => undefined);

        setConfirmedByVisitor(true);
        const receiptMsg = `Enquiry confirmed & sent for ${cleanName} (${cleanService}). Our London & Lahore studio team will contact you shortly on ${cleanPhone || cleanEmail}.`;
        appendTranscript('system', receiptMsg);

        await persistSessionNow({
          confirmed: true,
          name: cleanName,
          phone: cleanPhone,
          email: cleanEmail,
          service: cleanService,
          extraMessage: `[Confirmed Enquiry] ${receiptMsg}`,
        });

        setProposal(null);
      }
    } catch (err) {
      setProposalError(
        err instanceof Error ? err.message : 'Unable to submit right now. Please try again.'
      );
    } finally {
      setSubmittingProposal(false);
    }
  };

  if (!configLoaded || !config.enabled || pathname.startsWith('/wickhome')) {
    return null;
  }

  const barHeights = [0.45, 0.8, 1, 0.7, 0.55].map((scale) =>
    status === 'live'
      ? Math.max(22, Math.min(100, Math.round((0.18 + audioLevel * 0.85) * scale * 100)))
      : 24
  );

  return (
    <div className="fixed bottom-5 right-5 z-[75] flex flex-col items-end gap-3" data-lenis-prevent>
      {isOpen && (
        <div className="w-[364px] sm:w-[410px] max-w-[calc(100vw-2rem)] rounded-3xl bg-[#0B0D14] text-white border border-white/15 shadow-[0_28px_80px_-18px_rgba(0,0,0,0.78)] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="px-5 py-4 bg-gradient-to-r from-[#131722] via-[#10131D] to-[#1A1016] border-b border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-[#FF1935] text-white flex items-center justify-center shrink-0 shadow-[0_8px_22px_-6px_rgba(255,25,53,0.65)]">
                <AudioLines className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold truncate">{config.assistantName}</p>
                <p className="text-[11px] text-white/60 flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      status === 'live'
                        ? 'bg-emerald-400'
                        : status === 'connecting'
                        ? 'bg-amber-400'
                        : status === 'error'
                        ? 'bg-red-500'
                        : 'bg-emerald-400/70'
                    }`}
                  />
                  {status === 'live'
                    ? isSpeaking
                      ? 'Speaking live...'
                      : muted
                      ? 'Voice connected · Type anytime'
                      : 'Live voice active — speak anytime'
                    : status === 'connecting'
                    ? 'Connecting voice concierge...'
                    : 'Live Voice & Smart Chat Ready'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  dismissedRef.current = true;
                  setIsOpen(false);
                }}
                aria-label="Minimize assistant"
                className="p-2 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  dismissedRef.current = true;
                  endSession();
                  setIsOpen(false);
                }}
                aria-label="Close assistant"
                className="p-2 rounded-xl text-white/60 hover:text-[#FF1935] hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live Acoustic Bar Visualizer & Voice Controls */}
          <div className="px-5 py-3.5 bg-[#0E111A] border-b border-white/10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 h-9 px-3 rounded-2xl bg-white/[0.04] border border-white/10">
              {barHeights.map((h, idx) => (
                <span
                  key={idx}
                  style={{ height: `${h}%` }}
                  className={`w-1.5 rounded-full transition-[height] duration-100 ${
                    status === 'live' ? 'bg-[#FF1935]' : 'bg-white/25'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              {status !== 'live' ? (
                <button
                  type="button"
                  disabled={status === 'connecting'}
                  onClick={() => void startSession({ autoGreet: true, allowAudioOnlyFallback: true })}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-white hover:text-[#0B0D14] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {status === 'connecting' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Mic className="w-3.5 h-3.5" />
                  )}
                  {status === 'connecting' ? 'Connecting...' : 'Talk Live'}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                      muted
                        ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                        : 'bg-white/10 border-white/15 text-white hover:bg-white/15'
                    }`}
                  >
                    {muted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    {muted ? 'Unmute' : 'Mute'}
                  </button>
                  <button
                    type="button"
                    onClick={endSession}
                    aria-label="End live voice session"
                    className="p-2 rounded-full bg-red-600/90 hover:bg-red-500 text-white transition-colors cursor-pointer"
                  >
                    <PhoneOff className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Captured Visitor Strip (shows when Name or Phone is known) */}
          {(visitorName || visitorPhone) && (
            <div className="px-4 py-2 bg-emerald-950/40 border-b border-emerald-500/20 flex items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2 min-w-0 text-emerald-200">
                <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate font-semibold">
                  {[visitorName, visitorPhone].filter(Boolean).join(' · ')}
                </span>
              </div>
              {confirmedByVisitor && (
                <span className="text-[10px] font-bold text-emerald-300 shrink-0">Saved</span>
              )}
            </div>
          )}

          {/* Transcript Feed + Inline Interactive Confirmation Card (Zero Native Scrollbar — Premium Tiny Floating Thumb Only) */}
          <div className="relative bg-[#090B11] group/chatscroll">
            <div
              ref={scrollContainerRef}
              onScroll={() => syncTinyScroller(true)}
              className="rw-no-scrollbar px-4 py-4 pr-5 space-y-3 max-h-[300px] overflow-y-auto"
              data-lenis-prevent
            >
            {transcripts.length === 0 ? (
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 text-xs text-white/80 leading-relaxed">
                {config.greeting}
              </div>
            ) : (
              transcripts.map((entry) =>
                entry.role === 'system' ? (
                  <div
                    key={entry.id}
                    className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] text-white/80 flex flex-col gap-1.5"
                  >
                    <div className="flex items-start gap-2">
                      {entry.text.startsWith('Switched') ? (
                        <Compass className="w-3.5 h-3.5 text-[#FF1935] shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      )}
                      <span className="leading-relaxed">{entry.text}</span>
                    </div>
                    {entry.linkHref && (
                      <a
                        href={entry.linkHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#FF1935] hover:text-white transition-colors ml-5"
                      >
                        <Video className="w-3 h-3" />
                        {entry.linkLabel || 'Open Meeting Link'}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ) : (
                  <div
                    key={entry.id}
                    className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[86%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                        entry.role === 'user'
                          ? 'bg-[#FF1935] text-white rounded-br-sm'
                          : 'bg-white/[0.06] border border-white/10 text-white/85 rounded-bl-sm'
                      }`}
                    >
                      {entry.text}
                    </div>
                  </div>
                )
              )
            )}

            {chatThinking && (
              <div className="flex justify-start">
                <div className="px-3.5 py-2 rounded-2xl bg-white/[0.05] border border-white/10 text-[11px] text-white/65 inline-flex items-center gap-2">
                  <Loader2 className="w-3 h-3 animate-spin text-[#FF1935]" />
                  Wick is thinking...
                </div>
              </div>
            )}

            {/* Inline Visitor Confirmation & Booking Card */}
            {proposal && (
              <form
                onSubmit={handleConfirmProposal}
                className="p-4 rounded-2xl bg-[#121622] border border-[#FF1935]/40 space-y-3 shadow-lg"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#FF1935]" />
                    Review & Confirm Your Details
                  </p>
                  <button
                    type="button"
                    onClick={() => setProposal(null)}
                    className="text-white/45 hover:text-white p-1 cursor-pointer"
                    aria-label="Dismiss confirmation card"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Toggle Query vs Call Booking */}
                {siteSettings.enableAssistantBooking && (
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-black/40 border border-white/10">
                    <button
                      type="button"
                      onClick={() =>
                        setProposal((prev) =>
                          prev ? { ...prev, actionType: 'submit_query' } : prev
                        )
                      }
                      className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        proposal.actionType === 'submit_query'
                          ? 'bg-[#FF1935] text-white'
                          : 'text-white/65 hover:text-white'
                      }`}
                    >
                      Send Enquiry
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setProposal((prev) =>
                          prev ? { ...prev, actionType: 'book_call' } : prev
                        )
                      }
                      className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        proposal.actionType === 'book_call'
                          ? 'bg-[#FF1935] text-white'
                          : 'text-white/65 hover:text-white'
                      }`}
                    >
                      Book Strategy Call
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2">
                  <input
                    type="text"
                    required
                    value={proposal.visitorName}
                    onChange={(e) =>
                      setProposal((p) => (p ? { ...p, visitorName: e.target.value } : p))
                    }
                    placeholder="Your Full Name *"
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.06] border border-white/10 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#FF1935]/70"
                  />
                  <input
                    type="tel"
                    required
                    value={proposal.visitorPhone}
                    onChange={(e) =>
                      setProposal((p) => (p ? { ...p, visitorPhone: e.target.value } : p))
                    }
                    placeholder="Phone / WhatsApp Number *"
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.06] border border-white/10 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#FF1935]/70"
                  />
                  <input
                    type="email"
                    value={proposal.visitorEmail}
                    onChange={(e) =>
                      setProposal((p) => (p ? { ...p, visitorEmail: e.target.value } : p))
                    }
                    placeholder="Email (Optional — for instant meeting link & reminders)"
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.06] border border-white/10 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#FF1935]/70"
                  />
                  <ThemeSelect
                    ariaLabel="Interested Service"
                    variant="dark"
                    size="sm"
                    value={proposal.interestedService}
                    onChange={(val) =>
                      setProposal((p) => (p ? { ...p, interestedService: val } : p))
                    }
                    options={SERVICE_CHOICES.map((svc) => ({ value: svc, label: svc }))}
                  />

                  {proposal.actionType === 'book_call' && (
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        min={new Date().toISOString().slice(0, 10)}
                        value={proposal.preferredDate}
                        onChange={(e) =>
                          setProposal((p) => (p ? { ...p, preferredDate: e.target.value } : p))
                        }
                        className="w-full px-2.5 py-1.5 rounded-xl bg-[#121622] border border-white/15 text-xs text-white focus:outline-none focus:border-[#FF1935]"
                      />
                      <ThemeSelect
                        ariaLabel="Available Time Slot"
                        variant="dark"
                        size="sm"
                        disabled={loadingSlots || proposalSlots.length === 0}
                        value={proposal.preferredTime}
                        placeholder={
                          loadingSlots
                            ? 'Loading...'
                            : proposalSlots.length === 0
                            ? 'No slots'
                            : 'Select time'
                        }
                        onChange={(val) =>
                          setProposal((p) => (p ? { ...p, preferredTime: val } : p))
                        }
                        options={proposalSlots.map((slot) => ({
                          value: slot.time,
                          label: slot.label,
                        }))}
                      />
                    </div>
                  )}

                  <textarea
                    rows={2}
                    value={proposal.summary}
                    onChange={(e) =>
                      setProposal((p) => (p ? { ...p, summary: e.target.value } : p))
                    }
                    placeholder="Short project brief or notes..."
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.06] border border-white/10 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#FF1935]/70 resize-none"
                  />
                </div>

                {proposal.actionType === 'book_call' && (
                  <p className="text-[10px] text-white/55">
                    Hosted via <strong className="text-white/85">{providerLabel(siteSettings.meetingProvider)}</strong> ({siteSettings.slotDurationMinutes} min · {siteSettings.timezone})
                  </p>
                )}

                {proposalError && (
                  <p className="text-[11px] text-red-300 bg-red-950/60 border border-red-500/30 rounded-lg px-2.5 py-1.5">
                    {proposalError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submittingProposal}
                  className="w-full py-2.5 rounded-xl bg-[#FF1935] text-white text-xs font-extrabold hover:bg-white hover:text-[#0B0D14] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {submittingProposal ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  {submittingProposal
                    ? 'Confirming...'
                    : proposal.actionType === 'book_call'
                    ? 'Confirm & Book Call'
                    : 'Confirm & Send Enquiry'}
                </button>
              </form>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-950/70 border border-red-500/35 text-[11px] text-red-200 leading-relaxed">
                {errorMsg}
              </div>
            )}
            <div ref={transcriptEndRef} />
            </div>

            {/* Premium Tiny Floating Micro-Scroller (No Full-Height Bar Track) */}
            {scrollThumb.visible && (
              <div
                aria-hidden="true"
                style={{
                  transform: `translate3d(0, ${scrollThumb.topPx}px, 0)`,
                  height: `${scrollThumb.heightPx}px`,
                }}
                className={`pointer-events-none absolute top-0 right-1.5 w-[3px] rounded-full transition-[opacity,background-color] duration-200 ${
                  scrollThumb.active
                    ? 'opacity-100 bg-[#FF1935] shadow-[0_0_8px_rgba(255,25,53,0.65)]'
                    : 'opacity-30 group-hover/chatscroll:opacity-70 bg-white/50'
                }`}
              />
            )}
          </div>

          {/* Smart Quick Shortcuts (No Native Scrollbar) */}
          <div className="rw-no-scrollbar px-4 py-2.5 bg-[#0E111A] border-t border-white/10 flex items-center gap-1.5 overflow-x-auto">
            {siteSettings.enableAssistantBooking && (
              <button
                type="button"
                onClick={() => openConfirmationCard({ actionType: 'book_call' })}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FF1935]/20 border border-[#FF1935]/40 hover:bg-[#FF1935] text-[11px] font-bold text-white shrink-0 transition-colors cursor-pointer"
              >
                <Calendar className="w-3 h-3" />
                Book Call in Chat
              </button>
            )}
            {siteSettings.enableAssistantLeadCapture && (
              <button
                type="button"
                onClick={() => openConfirmationCard({ actionType: 'submit_query' })}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/15 text-[11px] font-semibold text-white/85 shrink-0 transition-colors cursor-pointer"
              >
                <MessageSquareText className="w-3 h-3" />
                Send Query
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                handleAutoNavigate(
                  '/services/vehicle-wrap-fleet-design',
                  'Vehicle Wrap & Fleet Design'
                )
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/15 text-[11px] font-semibold text-white/85 shrink-0 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              Vehicle Wraps
            </button>
            <button
              type="button"
              onClick={() => handleAutoNavigate('/work', 'Case Studies & Portfolio')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/15 text-[11px] font-semibold text-white/85 shrink-0 transition-colors cursor-pointer"
            >
              Portfolio
            </button>
          </div>

          {/* Text Input (Smart Chat + Live Voice text channel) */}
          <form
            onSubmit={handleSendText}
            className="p-3 bg-[#0B0D14] border-t border-white/10 flex items-center gap-2"
          >
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Tell me what you need, or share name & phone..."
              className="flex-1 px-3.5 py-2 rounded-full bg-white/[0.06] border border-white/10 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#FF1935]/60"
            />
            <button
              type="submit"
              disabled={chatThinking}
              aria-label="Send message to assistant"
              className="w-9 h-9 rounded-full bg-[#FF1935] text-white flex items-center justify-center hover:bg-white hover:text-[#0B0D14] transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
            >
              {chatThinking ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Pill */}
      <button
        type="button"
        onClick={() => {
          dismissedRef.current = false;
          setIsOpen((prev) => !prev);
          if (!isOpen && transcripts.length === 0) {
            setTranscripts([
              {
                id: 'welcome_greeting',
                role: 'assistant',
                text: config.greeting,
              },
            ]);
          }
        }}
        className="group inline-flex items-center gap-3 pl-3 pr-5 py-2.5 rounded-full bg-[#0B0D14] text-white border border-white/15 hover:border-[#FF1935]/50 shadow-[0_18px_45px_-12px_rgba(0,0,0,0.65)] transition-colors cursor-pointer"
      >
        <span className="w-10 h-10 rounded-full bg-[#FF1935] text-white flex items-center justify-center shrink-0">
          {status === 'live' ? (
            <Volume2 className="w-5 h-5" />
          ) : (
            <AudioLines className="w-5 h-5" />
          )}
        </span>
        <span className="text-left">
          <span className="block text-xs font-extrabold leading-tight">
            {status === 'live' ? 'Live Voice Active' : 'Talk to ReachWick AI'}
          </span>
          <span className="block text-[10px] text-white/60">
            {status === 'live' ? 'Click to open concierge' : 'Voice & Smart Chat'}
          </span>
        </span>
      </button>
    </div>
  );
}
