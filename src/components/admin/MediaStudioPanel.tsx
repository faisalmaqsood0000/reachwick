import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ImagePlus,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  deleteMediaAssetRecord,
  fetchMediaAssets,
  saveMediaAssetRecord,
} from '../../lib/cmsService';
import { CURATED_STUDIO_ASSETS } from '../../data/agencyData';
import type { MediaAssetRecord } from '../../types/cms';
import { MediaImage } from '../MediaImage';
import { ThemeSelect } from '../ThemeSelect';

const AI_PRESETS = [
  {
    label: 'Fleet Van Wrap',
    prompt:
      'Commercial white Ford Transit van with bold carbon black and racing red diagonal geometric wrap design, crisp studio three-quarter side profile, clean seamless concrete floor, soft studio lighting, photorealistic commercial vehicle photography',
    aspect: '16:9',
  },
  {
    label: 'Web Platform Mockup',
    prompt:
      'High-resolution editorial mockup of a modern UK B2B web platform and conversion dashboard on a dark anodized laptop resting on a matte slate studio desk, subtle crimson red accent details, soft directional architectural light',
    aspect: '4:3',
  },
  {
    label: 'Brand Identity Kit',
    prompt:
      'Overhead architectural flatlay of a luxury British brand identity stationery system, matte carbon black folders, crisp white cotton letterheads, subtle racing red embossed marks, clean directional shadow',
    aspect: '4:3',
  },
  {
    label: 'Editorial Blog Cover',
    prompt:
      'Minimalist British creative agency desk with typography proof sheets, sleek matte black monitor, notebook, warm architectural daylight, crisp high-contrast photography, no cluttered text',
    aspect: '16:9',
  },
];

interface MediaStudioPanelProps {
  initialTab?: 'create' | 'edit' | 'upload' | 'library';
  initialSourceUrl?: string;
  onSelectImage?: (url: string) => void;
  onClose?: () => void;
  isModal?: boolean;
}

export function MediaStudioPanel({
  initialTab = 'create',
  initialSourceUrl = '',
  onSelectImage,
  onClose,
  isModal = false,
}: MediaStudioPanelProps) {
  const { getFreshIdToken } = useAuth();
  const [tab, setTab] = useState<'create' | 'edit' | 'upload' | 'library'>(initialTab);
  const [assets, setAssets] = useState<MediaAssetRecord[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(true);

  // Create with AI state
  const [createPrompt, setCreatePrompt] = useState('');
  const [createTitle, setCreateTitle] = useState('');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [imageSize, setImageSize] = useState('1K');

  // Edit with AI state
  const [editSourceUrl, setEditSourceUrl] = useState(initialSourceUrl);
  const [editSourceDataUrl, setEditSourceDataUrl] = useState('');
  const [editPrompt, setEditPrompt] = useState('');
  const [editTitle, setEditTitle] = useState('');

  // Upload state
  const [uploadTitle, setUploadTitle] = useState('');
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const editFileRef = useRef<HTMLInputElement | null>(null);

  // Shared status
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadAssets = async () => {
    setLoadingLibrary(true);
    try {
      const list = await fetchMediaAssets();
      setAssets(list);
    } catch (err) {
      console.error('Failed to load media library:', err);
    } finally {
      setLoadingLibrary(false);
    }
  };

  useEffect(() => {
    void loadAssets();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResultUrl(null);
    if (createPrompt.trim().length < 5) {
      setError('Enter a descriptive prompt (at least 5 characters).');
      return;
    }

    setBusy(true);
    try {
      const token = await getFreshIdToken();
      const resp = await fetch('/api/ai/generate-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          prompt: createPrompt.trim(),
          aspectRatio,
          imageSize,
        }),
      });
      const data = (await resp.json()) as { url?: string; error?: string };
      if (!resp.ok || !data.url) {
        throw new Error(data.error || 'Image generation failed.');
      }
      setResultUrl(data.url);
      await saveMediaAssetRecord({
        title: createTitle.trim() || createPrompt.trim().slice(0, 60),
        url: data.url,
        prompt: createPrompt.trim(),
        mode: 'generated',
        aspectRatio,
      });
      await loadAssets();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate image.');
    } finally {
      setBusy(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResultUrl(null);
    if (!editSourceDataUrl && !editSourceUrl) {
      setError('Upload a source photo or pick an existing studio image to edit.');
      return;
    }
    if (editPrompt.trim().length < 4) {
      setError('Enter clear editing instructions (at least 4 characters).');
      return;
    }

    setBusy(true);
    try {
      const token = await getFreshIdToken();
      const resp = await fetch('/api/ai/edit-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          prompt: editPrompt.trim(),
          imageDataUrl: editSourceDataUrl || undefined,
          sourceImageUrl: !editSourceDataUrl ? editSourceUrl : undefined,
          aspectRatio,
          imageSize,
        }),
      });
      const data = (await resp.json()) as { url?: string; error?: string };
      if (!resp.ok || !data.url) {
        throw new Error(data.error || 'Image editing failed.');
      }
      setResultUrl(data.url);
      await saveMediaAssetRecord({
        title: editTitle.trim() || `Edited: ${editPrompt.trim().slice(0, 48)}`,
        url: data.url,
        prompt: editPrompt.trim(),
        mode: 'edited',
        aspectRatio,
      });
      await loadAssets();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not edit image.');
    } finally {
      setBusy(false);
    }
  };

  const convertFileToWebpDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.onload = () => {
        const rawDataUrl = String(reader.result || '');
        const img = new Image();
        img.onerror = () => resolve(rawDataUrl);
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth || img.width;
            canvas.height = img.naturalHeight || img.height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(rawDataUrl);
              return;
            }
            ctx.drawImage(img, 0, 0);
            const webpUrl = canvas.toDataURL('image/webp', 0.88);
            resolve(webpUrl.startsWith('data:image/webp') ? webpUrl : rawDataUrl);
          } catch {
            resolve(rawDataUrl);
          }
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });

  const handleDirectUpload = async (file: File) => {
    setError(null);
    setResultUrl(null);
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPEG, WebP, etc.).');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setError('File size must be under 12MB.');
      return;
    }

    setBusy(true);
    try {
      const dataUrl = await convertFileToWebpDataUrl(file);
      const webpFilename = `${file.name.replace(/\.[^.]+$/, '')}.webp`;

      const token = await getFreshIdToken();
      const resp = await fetch('/api/media/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dataUrl, filename: webpFilename }),
      });
      const data = (await resp.json()) as { url?: string; error?: string };
      if (!resp.ok || !data.url) {
        throw new Error(data.error || 'Upload failed.');
      }
      setResultUrl(data.url);
      await saveMediaAssetRecord({
        title: uploadTitle.trim() || file.name.replace(/\.[^.]+$/, ''),
        url: data.url,
        prompt: 'Direct upload (WebP optimized)',
        mode: 'uploaded',
        aspectRatio: '16:9',
      });
      setUploadTitle('');
      await loadAssets();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleEditSourceFile = (file: File) => {
    void convertFileToWebpDataUrl(file).then((webpUrl) => {
      setEditSourceDataUrl(webpUrl);
      setEditSourceUrl('');
    });
  };

  const handleCopy = (id: string, url: string) => {
    void navigator.clipboard?.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleDeleteAsset = async (assetId: string) => {
    try {
      await deleteMediaAssetRecord(assetId);
      setAssets((prev) => prev.filter((a) => a.id !== assetId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete asset.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
        <div className="flex flex-wrap items-center gap-1.5 bg-[#F6F7F8] p-1 rounded-xl border border-[#E5E7EB]">
          {[
            { id: 'create', label: 'Create with AI', icon: Sparkles },
            { id: 'edit', label: 'Edit Image with AI', icon: Wand2 },
            { id: 'upload', label: 'Upload Image', icon: Upload },
            { id: 'library', label: `Media Library (${assets.length + CURATED_STUDIO_ASSETS.length})`, icon: ImagePlus },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id as typeof tab);
                  setError(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#101114] text-white'
                    : 'text-[#555B66] hover:text-[#101114]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#555B66] hover:bg-[#F6F7F8] hover:text-[#101114] cursor-pointer"
            aria-label="Close Media Studio"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 leading-relaxed">
          {error}
        </div>
      )}

      {/* TAB 1: CREATE WITH AI */}
      {tab === 'create' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleGenerate} className="lg:col-span-7 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#555B66] mb-2">
                ReachWick Creative Presets
              </p>
              <div className="flex flex-wrap gap-2">
                {AI_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setCreatePrompt(preset.prompt);
                      setCreateTitle(preset.label);
                      setAspectRatio(preset.aspect);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-[#F6F7F8] hover:border-[#101114] text-xs font-semibold text-[#101114] transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                Asset Title
              </label>
              <input
                type="text"
                value={createTitle}
                onChange={(e) => setCreateTitle(e.target.value)}
                placeholder="e.g. Sprinter Fleet Wrap Concept"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#101114]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                Nano Banana 2.1 Prompt *
              </label>
              <textarea
                rows={4}
                required
                value={createPrompt}
                onChange={(e) => setCreatePrompt(e.target.value)}
                placeholder="Describe the vehicle wrap, brand flatlay, web showcase, or blog visual..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#101114]"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                  Aspect Ratio
                </label>
                <ThemeSelect
                  variant="light"
                  value={aspectRatio}
                  onChange={setAspectRatio}
                  options={[
                    { value: '16:9', label: '16:9 (Widescreen / Hero)' },
                    { value: '4:3', label: '4:3 (Case Study Card)' },
                    { value: '1:1', label: '1:1 (Square)' },
                    { value: '3:4', label: '3:4 (Portrait)' },
                  ]}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                  Resolution
                </label>
                <ThemeSelect
                  variant="light"
                  value={imageSize}
                  onChange={setImageSize}
                  options={[
                    { value: '1K', label: '1K (Fast Studio)' },
                    { value: '2K', label: '2K (High Detail)' },
                  ]}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#101114] text-white text-sm font-semibold hover:bg-[#FF1935] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {busy ? 'Generating with Nano Banana 2.1...' : 'Generate Image'}
            </button>
          </form>

          {/* Preview Box */}
          <div className="lg:col-span-5 bg-[#F6F7F8] border border-[#E5E7EB] rounded-2xl p-5 flex flex-col justify-between space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#555B66]">
              Generated Output
            </p>
            {resultUrl ? (
              <div className="space-y-4">
                <div className="aspect-[16/10] rounded-xl overflow-hidden bg-[#101114] border border-[#E5E7EB]">
                  <MediaImage src={resultUrl} alt="Generated visual" />
                </div>
                <div className="flex flex-wrap gap-2">
                  {onSelectImage && (
                    <button
                      type="button"
                      onClick={() => onSelectImage(resultUrl)}
                      className="flex-1 px-4 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#101114] transition-colors cursor-pointer"
                    >
                      Use This Image
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditSourceUrl(resultUrl);
                      setEditSourceDataUrl('');
                      setTab('edit');
                    }}
                    className="px-4 py-2.5 rounded-full border border-[#101114] text-[#101114] text-xs font-semibold hover:bg-[#101114] hover:text-white transition-colors cursor-pointer"
                  >
                    Refine with AI Edit
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 min-h-[220px] flex flex-col items-center justify-center text-center p-6 border border-dashed border-[#D1D5DB] rounded-xl text-xs text-[#555B66]">
                <Sparkles className="w-6 h-6 text-[#FF1935] mb-2" />
                Your generated visual will appear here and save automatically to ReachWick Media
                Library.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: EDIT IMAGE WITH AI */}
      {tab === 'edit' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleEdit} className="lg:col-span-7 space-y-5">
            <div className="space-y-3">
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114]">
                1. Source Image (Upload or Pick From Studio)
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={editFileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleEditSourceFile(f);
                  }}
                />
                <button
                  type="button"
                  onClick={() => editFileRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#101114] hover:border-[#101114] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload Source Photo
                </button>
                <span className="text-xs text-[#555B66]">or click a studio thumbnail below:</span>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {[...assets.slice(0, 4), ...CURATED_STUDIO_ASSETS].slice(0, 6).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setEditSourceUrl(item.url);
                      setEditSourceDataUrl('');
                    }}
                    className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                      editSourceUrl === item.url && !editSourceDataUrl
                        ? 'border-[#FF1935]'
                        : 'border-transparent hover:border-[#101114]'
                    }`}
                  >
                    <MediaImage src={item.url} alt={item.title} />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                2. Edit Instructions (Nano Banana 2.1) *
              </label>
              <textarea
                rows={3}
                required
                value={editPrompt}
                onChange={(e) => setEditPrompt(e.target.value)}
                placeholder="e.g. Apply a matte carbon black and racing red diagonal commercial vehicle wrap across the van sides while keeping the exact van geometry and lighting..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#101114]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
                Output Title
              </label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="e.g. Edited Wrap Variation"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#101114]"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#101114] text-white text-sm font-semibold hover:bg-[#FF1935] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              {busy ? 'Applying AI Edit...' : 'Generate Edited Image'}
            </button>
          </form>

          <div className="lg:col-span-5 bg-[#F6F7F8] border border-[#E5E7EB] rounded-2xl p-5 space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#555B66]">
                Selected Source
              </p>
              {editSourceDataUrl || editSourceUrl ? (
                <div className="aspect-[16/10] rounded-xl overflow-hidden border border-[#E5E7EB] bg-[#101114]">
                  <MediaImage
                    src={editSourceDataUrl || editSourceUrl}
                    alt="Edit source"
                  />
                </div>
              ) : (
                <div className="aspect-[16/10] rounded-xl border border-dashed border-[#D1D5DB] flex items-center justify-center text-xs text-[#555B66]">
                  No source selected yet
                </div>
              )}
            </div>

            {resultUrl && (
              <div className="space-y-3 pt-2 border-t border-[#E5E7EB]">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#FF1935]">
                  Edited Result
                </p>
                <div className="aspect-[16/10] rounded-xl overflow-hidden border border-[#E5E7EB] bg-[#101114]">
                  <MediaImage src={resultUrl} alt="Edited visual" />
                </div>
                {onSelectImage && (
                  <button
                    type="button"
                    onClick={() => onSelectImage(resultUrl)}
                    className="w-full px-4 py-2.5 rounded-full bg-[#FF1935] text-white text-xs font-bold hover:bg-[#101114] transition-colors cursor-pointer"
                  >
                    Insert Edited Image
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: DIRECT UPLOAD */}
      {tab === 'upload' && (
        <div className="max-w-xl space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#101114] mb-1.5">
              Optional Asset Label
            </label>
            <input
              type="text"
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              placeholder="e.g. Client Fleet Photo — Leeds"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#101114]"
            />
          </div>

          <input
            ref={uploadInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleDirectUpload(f);
            }}
          />

          <button
            type="button"
            disabled={busy}
            onClick={() => uploadInputRef.current?.click()}
            className="w-full border-2 border-dashed border-[#D1D5DB] hover:border-[#101114] rounded-2xl p-10 flex flex-col items-center justify-center gap-3 text-center transition-colors cursor-pointer"
          >
            {busy ? (
              <Loader2 className="w-8 h-8 text-[#FF1935] animate-spin" />
            ) : (
              <Upload className="w-8 h-8 text-[#101114]" />
            )}
            <div>
              <p className="text-sm font-bold text-[#101114]">
                {busy ? 'Converting to WebP & uploading...' : 'Click to upload any image (Auto-Converted to WebP)'}
              </p>
              <p className="text-xs text-[#555B66] mt-1">
                Max 12MB · Every upload &amp; AI image is automatically optimized &amp; saved strictly in .webp format
              </p>
            </div>
          </button>

          {resultUrl && (
            <div className="p-4 rounded-2xl bg-[#F6F7F8] border border-[#E5E7EB] flex items-center gap-4">
              <div className="w-24 h-16 rounded-lg overflow-hidden bg-[#101114] shrink-0">
                <MediaImage src={resultUrl} alt="Uploaded asset" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-[#101114]">Uploaded & Saved</p>
                <p className="text-xs text-[#555B66] truncate">{resultUrl}</p>
              </div>
              {onSelectImage && (
                <button
                  type="button"
                  onClick={() => onSelectImage(resultUrl)}
                  className="px-4 py-2 rounded-full bg-[#FF1935] text-white text-xs font-bold cursor-pointer"
                >
                  Use Image
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MEDIA LIBRARY */}
      {tab === 'library' && (
        <div className="space-y-6">
          {loadingLibrary ? (
            <div className="py-10 text-center text-sm text-[#555B66]">
              Loading studio media library...
            </div>
          ) : (
            <>
              {assets.length > 0 && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#555B66]">
                    Saved Studio & AI Assets ({assets.length})
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {assets.map((asset) => (
                      <div
                        key={asset.id}
                        className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden flex flex-col"
                      >
                        <div className="aspect-[16/10] bg-[#101114] overflow-hidden">
                          <MediaImage src={asset.url} alt={asset.title} />
                        </div>
                        <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#FF1935]">
                              {asset.mode} · {asset.aspectRatio}
                            </p>
                            <p className="text-xs font-bold text-[#101114] line-clamp-1 mt-0.5">
                              {asset.title}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 pt-2 border-t border-[#E5E7EB]">
                            {onSelectImage && (
                              <button
                                type="button"
                                onClick={() => onSelectImage(asset.url)}
                                className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#101114] text-white text-xs font-semibold hover:bg-[#FF1935] cursor-pointer"
                              >
                                Select
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditSourceUrl(asset.url);
                                setEditSourceDataUrl('');
                                setTab('edit');
                              }}
                              title="Edit with AI"
                              className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#101114] hover:border-[#101114] cursor-pointer"
                            >
                              <Wand2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopy(asset.id, asset.url)}
                              title="Copy URL"
                              className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#101114] hover:border-[#101114] cursor-pointer"
                            >
                              {copiedId === asset.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteAsset(asset.id)}
                              title="Delete"
                              className="p-1.5 rounded-lg border border-[#E5E7EB] text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#555B66]">
                  ReachWick Brand & Studio Visuals
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {CURATED_STUDIO_ASSETS.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden flex flex-col"
                    >
                      <div className="aspect-[16/10] bg-[#101114] overflow-hidden">
                        <MediaImage src={item.url} alt={item.title} />
                      </div>
                      <div className="p-3.5 space-y-2.5">
                        <p className="text-xs font-bold text-[#101114] line-clamp-1">
                          {item.title}
                        </p>
                        <div className="flex items-center gap-1.5">
                          {onSelectImage && (
                            <button
                              type="button"
                              onClick={() => onSelectImage(item.url)}
                              className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#101114] text-white text-xs font-semibold hover:bg-[#FF1935] cursor-pointer"
                            >
                              Select
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditSourceUrl(item.url);
                              setEditSourceDataUrl('');
                              setTab('edit');
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#101114] hover:border-[#101114] cursor-pointer"
                          >
                            Edit AI
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy(item.id, item.url)}
                            className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#101114] hover:border-[#101114] cursor-pointer"
                            title="Copy URL"
                          >
                            {copiedId === item.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

interface ImageStudioModalProps {
  open: boolean;
  initialSourceUrl?: string;
  onSelect: (url: string) => void;
  onClose: () => void;
}

export function ImageStudioModal({
  open,
  initialSourceUrl,
  onSelect,
  onClose,
}: ImageStudioModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#101114]/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-[#E5E7EB] rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
        <MediaStudioPanel
          isModal
          initialTab={initialSourceUrl ? 'library' : 'create'}
          initialSourceUrl={initialSourceUrl}
          onSelectImage={(url) => {
            onSelect(url);
            onClose();
          }}
          onClose={onClose}
        />
      </div>
    </div>
  );
}
