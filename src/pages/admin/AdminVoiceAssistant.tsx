import React, { useEffect, useState } from 'react';
import {
  AudioLines,
  BookOpen,
  CheckCircle2,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  DEFAULT_VOICE_ASSISTANT_CONFIG,
  fetchVoiceAssistantConfig,
  saveVoiceAssistantConfig,
} from '../../lib/cmsService';
import type { VoiceAssistantConfig, VoiceFaqItem } from '../../types/cms';
import { auth } from '../../lib/firebase';
import { ThemeSelect } from '../../components/ThemeSelect';

const VOICE_PRESETS = [
  { id: 'Zephyr', label: 'Zephyr — Warm Executive (Recommended)' },
  { id: 'Puck', label: 'Puck — Energetic & Modern' },
  { id: 'Kore', label: 'Kore — Clear Studio Concierge' },
  { id: 'Charon', label: 'Charon — Deep Authoritative' },
  { id: 'Fenrir', label: 'Fenrir — Confident B2B Strategist' },
  { id: 'Aoede', label: 'Aoede — Expressive & Friendly' },
];

function parseFaqStrings(raw: string[]): VoiceFaqItem[] {
  return raw.map((line) => {
    const parts = line.split('||');
    if (parts.length >= 2) {
      return {
        question: parts[0].replace(/^Q:\s*/i, '').trim(),
        answer: parts.slice(1).join('||').replace(/^A:\s*/i, '').trim(),
      };
    }
    return { question: line.trim(), answer: '' };
  });
}

function serializeFaqItems(items: VoiceFaqItem[]): string[] {
  return items
    .filter((i) => i.question.trim() && i.answer.trim())
    .map((i) => `Q: ${i.question.trim()} || A: ${i.answer.trim()}`)
    .slice(0, 20);
}

export function AdminVoiceAssistant() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [enabled, setEnabled] = useState(true);
  const [autoLaunchOnLand, setAutoLaunchOnLand] = useState(true);
  const [assistantName, setAssistantName] = useState(DEFAULT_VOICE_ASSISTANT_CONFIG.assistantName);
  const [voiceName, setVoiceName] = useState(DEFAULT_VOICE_ASSISTANT_CONFIG.voiceName);
  const [greeting, setGreeting] = useState(DEFAULT_VOICE_ASSISTANT_CONFIG.greeting);
  const [systemPrompt, setSystemPrompt] = useState(DEFAULT_VOICE_ASSISTANT_CONFIG.systemPrompt);
  const [knowledgeBase, setKnowledgeBase] = useState(DEFAULT_VOICE_ASSISTANT_CONFIG.knowledgeBase);
  const [faqItems, setFaqItems] = useState<VoiceFaqItem[]>(
    parseFaqStrings(DEFAULT_VOICE_ASSISTANT_CONFIG.faqPairs)
  );
  const [aiGoal, setAiGoal] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);

  const hydrate = (cfg: VoiceAssistantConfig) => {
    setEnabled(cfg.enabled);
    setAutoLaunchOnLand(cfg.autoLaunchOnLand);
    setAssistantName(cfg.assistantName);
    setVoiceName(cfg.voiceName);
    setGreeting(cfg.greeting);
    setSystemPrompt(cfg.systemPrompt);
    setKnowledgeBase(cfg.knowledgeBase);
    setFaqItems(parseFaqStrings(cfg.faqPairs));
  };

  useEffect(() => {
    let active = true;
    fetchVoiceAssistantConfig()
      .then((cfg) => {
        if (active) hydrate(cfg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(null);

    if (assistantName.trim().length < 2) {
      setError('Assistant name must be at least 2 characters.');
      return;
    }
    if (greeting.trim().length < 5) {
      setError('Welcome greeting must be at least 5 characters.');
      return;
    }
    if (systemPrompt.trim().length < 10) {
      setError('System instructions must be at least 10 characters.');
      return;
    }

    setSaving(true);
    try {
      await saveVoiceAssistantConfig({
        enabled,
        autoLaunchOnLand,
        assistantName,
        voiceName,
        greeting,
        systemPrompt,
        knowledgeBase,
        faqPairs: serializeFaqItems(faqItems),
      });
      setSavedNotice('Voice Assistant training saved live to Firestore!');
      window.setTimeout(() => setSavedNotice(null), 4000);
    } catch (err) {
      console.error('Failed to save voice assistant config:', err);
      setError(err instanceof Error ? err.message : 'Failed to save configuration.');
    } finally {
      setSaving(false);
    }
  };

  const addFaqRow = () => {
    if (faqItems.length >= 20) return;
    setFaqItems((prev) => [...prev, { question: '', answer: '' }]);
  };

  const updateFaqRow = (idx: number, field: 'question' | 'answer', value: string) => {
    setFaqItems((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item)));
  };

  const removeFaqRow = (idx: number) => {
    setFaqItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAiGenerateTraining = async () => {
    setError(null);
    setSavedNotice(null);
    setAiGenerating(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin sign-in required.');
      const res = await fetch('/api/ai/write-content', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mode: 'voice_training',
          topic:
            aiGoal.trim() ||
            'Optimize ReachWick Live Voice & Chat Concierge for UK Vehicle Wraps, Custom Web Design, and Call Bookings',
          details: knowledgeBase.slice(0, 1200),
        }),
      });
      const payload = (await res.json()) as {
        data?: {
          greeting?: string;
          systemPrompt?: string;
          knowledgeBase?: string;
          faqItems?: VoiceFaqItem[];
        };
        error?: string;
      };
      if (!res.ok || !payload.data) {
        throw new Error(payload.error || 'Gemini AI could not generate training content.');
      }
      const d = payload.data;
      if (d.greeting) setGreeting(d.greeting);
      if (d.systemPrompt) setSystemPrompt(d.systemPrompt);
      if (d.knowledgeBase) setKnowledgeBase(d.knowledgeBase);
      if (Array.isArray(d.faqItems) && d.faqItems.length > 0) setFaqItems(d.faqItems);
      setSavedNotice('Gemini AI drafted new greeting, system prompt, knowledge base & FAQs — review and click Publish!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI training generation failed.');
    } finally {
      setAiGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-10 flex items-center justify-center gap-3 text-sm text-[#555B66]">
        <Loader2 className="w-5 h-5 text-[#FF1935] animate-spin" />
        Loading Voice AI training control panel...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Top Status & Save Bar */}
      <div className="bg-[#101114] text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FF1935] flex items-center justify-center shrink-0">
            <AudioLines className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold">Live Voice Assistant Control &amp; Training</h2>
            <p className="text-xs text-white/65 mt-0.5">
              Changes published here immediately train the real-time Gemini 4 Live concierge across
              your public ReachWick website.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => hydrate(DEFAULT_VOICE_ASSISTANT_CONFIG)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-white/20 text-xs font-semibold text-white/80 hover:text-white hover:border-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-white hover:text-[#101114] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving Training...' : 'Publish Voice Training'}
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          {savedNotice}
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
          {error}
        </div>
      )}

      {/* Gemini AI Voice Training Assistant Bar */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-[#FF1935]/10 text-[#FF1935] flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-[#101114]">AI Training Writer</p>
            <p className="text-[11px] text-[#555B66]">Draft greeting, script &amp; FAQs via Gemini</p>
          </div>
        </div>
        <input
          type="text"
          value={aiGoal}
          onChange={(e) => setAiGoal(e.target.value)}
          placeholder="e.g. Focus on fleet van wraps in Essex/London, push 48-hour proofs & strategy calls..."
          className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] text-xs text-[#101114] focus:outline-none focus:border-[#FF1935]"
        />
        <button
          type="button"
          disabled={aiGenerating}
          onClick={() => void handleAiGenerateTraining()}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#101114] text-white text-xs font-bold hover:bg-[#FF1935] transition-colors disabled:opacity-50 cursor-pointer shrink-0"
        >
          {aiGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          {aiGenerating ? 'Generating...' : 'Write Training with AI'}
        </button>
      </div>

      {/* Row 1: Activation Switches + Persona & Voice */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
            <Volume2 className="w-4 h-4" />
            Activation &amp; Voice Identity
          </div>

          <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#F6F7F8] border border-[#E5E7EB] cursor-pointer">
            <div>
              <p className="text-sm font-bold text-[#101114]">Enable Live Voice Assistant</p>
              <p className="text-xs text-[#555B66]">
                Show the real-time AI voice widget across all public ReachWick pages.
              </p>
            </div>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="w-5 h-5 accent-[#FF1935] cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#F6F7F8] border border-[#E5E7EB] cursor-pointer">
            <div>
              <p className="text-sm font-bold text-[#101114]">Auto-Launch on Visitor Landing</p>
              <p className="text-xs text-[#555B66]">
                Automatically open &amp; greet visitors as soon as they land on the site.
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoLaunchOnLand}
              onChange={(e) => setAutoLaunchOnLand(e.target.checked)}
              className="w-5 h-5 accent-[#FF1935] cursor-pointer"
            />
          </label>

          <div>
            <label className="block text-xs font-bold text-[#101114] mb-1.5">
              Assistant Display Name
            </label>
            <input
              type="text"
              required
              value={assistantName}
              onChange={(e) => setAssistantName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#FF1935]"
              placeholder="Wick — ReachWick Concierge"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#101114] mb-1.5">
              Gemini Live Studio Voice
            </label>
            <ThemeSelect
              variant="light"
              ariaLabel="Gemini Live Studio Voice"
              value={voiceName}
              onChange={setVoiceName}
              options={VOICE_PRESETS.map((v) => ({ value: v.id, label: v.label }))}
            />
          </div>
        </div>

        {/* Persona & Greeting Script */}
        <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
            <Sparkles className="w-4 h-4" />
            Opening Greeting &amp; Behavior Rules
          </div>

          <div>
            <label className="block text-xs font-bold text-[#101114] mb-1.5">
              Landing Welcome Greeting Script
            </label>
            <textarea
              rows={3}
              required
              value={greeting}
              onChange={(e) => setGreeting(e.target.value)}
              placeholder="Hello and welcome to ReachWick! How can I help with your vehicle wrap or website today?"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#FF1935]"
            />
            <p className="text-[11px] text-[#555B66] mt-1">
              Spoken automatically when the assistant connects on visitor landing.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#101114] mb-1.5">
              System Prompt &amp; Tone Instructions
            </label>
            <textarea
              rows={6}
              required
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm leading-relaxed focus:outline-none focus:border-[#FF1935]"
            />
          </div>
        </div>
      </div>

      {/* Row 2: Agency Knowledge Base */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#FF1935]">
            <BookOpen className="w-4 h-4" />
            Agency Knowledge Base (Services, Pricing, Locations, Turnaround)
          </div>
          <span className="font-mono text-[11px] text-[#555B66]">
            {knowledgeBase.length} / 12,000 chars
          </span>
        </div>
        <textarea
          rows={9}
          value={knowledgeBase}
          onChange={(e) => setKnowledgeBase(e.target.value)}
          placeholder="Paste your services, pricing tiers, locations, portfolio highlights, and sales guidelines..."
          className="w-full px-4 py-3 rounded-xl border border-[#E5E7EB] text-sm font-mono leading-relaxed focus:outline-none focus:border-[#FF1935]"
        />
      </div>

      {/* Row 3: Structured Q&A Training Pairs */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-[#101114]">
              Trained Q&amp;A Knowledge Pairs
            </h3>
            <p className="text-xs text-[#555B66]">
              Add exact questions visitors frequently ask and the ideal spoken answer you want the AI
              to deliver.
            </p>
          </div>
          <button
            type="button"
            onClick={addFaqRow}
            disabled={faqItems.length >= 20}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#101114] text-white text-xs font-bold hover:bg-[#FF1935] transition-colors disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Q&amp;A Pair
          </button>
        </div>

        <div className="space-y-3">
          {faqItems.map((item, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-[#F6F7F8] border border-[#E5E7EB] grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
            >
              <div className="md:col-span-5">
                <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#555B66] mb-1">
                  Visitor Question #{idx + 1}
                </label>
                <input
                  type="text"
                  value={item.question}
                  onChange={(e) => updateFaqRow(idx, 'question', e.target.value)}
                  placeholder="e.g. Do you design wraps for Ford Transit fleets?"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E5E7EB] text-xs focus:outline-none focus:border-[#FF1935]"
                />
              </div>
              <div className="md:col-span-6">
                <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#555B66] mb-1">
                  Trained Spoken Answer
                </label>
                <input
                  type="text"
                  value={item.answer}
                  onChange={(e) => updateFaqRow(idx, 'answer', e.target.value)}
                  placeholder="e.g. Yes! We specialize in commercial Transit, Sprinter, and box truck fleet liveries..."
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E5E7EB] text-xs focus:outline-none focus:border-[#FF1935]"
                />
              </div>
              <div className="md:col-span-1 flex justify-end md:pt-5">
                <button
                  type="button"
                  onClick={() => removeFaqRow(idx)}
                  aria-label="Remove Q&A pair"
                  className="p-2 rounded-lg text-[#555B66] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
