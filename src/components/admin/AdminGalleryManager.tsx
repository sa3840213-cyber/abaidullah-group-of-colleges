import React, { useState } from 'react';
import {
  Database,
  Download,
  ImagePlus,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { useCollege } from '../../context/CollegeContext';
import { uploadImageToCloudinary } from '../../lib/cloudinary';
import { sanitizeImageSrc } from '../../lib/urlSafety';
import { GalleryItem } from '../../types/college';

type ImageSizeOption = '1K' | '2K' | '4K';
type AspectOption = '16:9' | '4:3' | '1:1' | '3:4';

const PROMPT_PRESETS = [
  'College annual science exhibition with student project displays in a bright campus hall, editorial documentary photography',
  'Prestigious Pakistani college graduation ceremony outdoors on a green campus lawn during golden hour, editorial photography',
  'Clean modern college physics laboratory with optical benches and natural window light, architectural photography',
];

export const AdminGalleryManager: React.FC = () => {
  const {
    gallery,
    upsertGalleryItem,
    deleteGalleryItem,
    getAdminBearerToken,
    isFirebaseAdmin,
    signInWithGoogle,
  } = useCollege();

  const [editing, setEditing] = useState<Partial<GalleryItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState('');

  // High-quality AI Image Generation state (gemini-3-pro-image-preview)
  const [aiPrompt, setAiPrompt] = useState(PROMPT_PRESETS[0]);
  const [imageSize, setImageSize] = useState<ImageSizeOption>('1K');
  const [aspectRatio, setAspectRatio] = useState<AspectOption>('16:9');
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState('');
  const [generatedPreview, setGeneratedPreview] = useState<{
    imageUrl: string;
    resolution: string;
  } | null>(null);

  const openNew = () => {
    setUploadError('');
    setUploadProgress(null);
    setEditing({
      title: '',
      category: 'Campus',
      imageUrl: '',
      imagePublicId: '',
      caption: '',
      resolution: 'Uploaded',
    });
  };

  const openEdit = (item: GalleryItem) => {
    setUploadError('');
    setUploadProgress(null);
    setEditing(item);
  };

  const handleCancelEdit = () => {
    setUploadProgress(null);
    setUploadError('');
    setEditing(null);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;
    setUploadError('');
    setUploading(true);
    setUploadProgress(0);
    try {
      const uploaded = await uploadImageToCloudinary(
        file,
        'gallery',
        setUploadProgress
      );

      setEditing((prev) =>
        prev
          ? {
              ...prev,
              imageUrl: uploaded.secureUrl,
              imagePublicId: uploaded.publicId,
              resolution: 'Cloudinary',
            }
          : null
      );
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Cloudinary upload failed.');
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  const handleGenerateImage = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiError('');
    setGenerating(true);
    try {
      const token = await getAdminBearerToken();
      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          prompt: aiPrompt,
          imageSize,
          aspectRatio,
        }),
      });
      const data = (await res.json()) as {
        imageUrl?: string;
        resolution?: string;
        error?: string;
      };
      if (!res.ok || !data.imageUrl) {
        setAiError(data.error || 'Image generation failed.');
        return;
      }
      setGeneratedPreview({
        imageUrl: data.imageUrl,
        resolution: data.resolution || imageSize,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Image generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleAddGeneratedToGallery = async () => {
    if (!generatedPreview) return;
    setSaving(true);
    try {
      await upsertGalleryItem({
        title: `Campus Visual (${generatedPreview.resolution})`,
        category: 'Campus',
        imageUrl: generatedPreview.imageUrl,
        imagePublicId: '',
        caption: aiPrompt.slice(0, 200),
        resolution: generatedPreview.resolution,
      });
      setGeneratedPreview(null);
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title || !editing?.imageUrl) return;
    setSaving(true);
    try {
      await upsertGalleryItem({
        id: editing.id,
        title: editing.title,
        category: editing.category || 'Campus',
        imageUrl: editing.imageUrl,
        imagePublicId: editing.imagePublicId || '',
        caption: editing.caption || '',
        resolution: editing.resolution || 'Uploaded',
      });

      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#0F284E]">
            Campus Gallery &amp; Media Studio
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Upload campus photos or generate high-resolution visual assets (1K, 2K, 4K).
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E]"
        >
          <Plus className="w-4 h-4" />
          Upload / Add Photo
        </button>
      </div>

      {/* High-Resolution Image Generation Panel (gemini-3-pro-image-preview) */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[#A8821B]">
              Media Studio · gemini-3-pro-image-preview
            </p>
            <h3 className="font-serif text-lg font-bold text-[#0F284E] mt-0.5">
              Generate High-Quality Campus Visuals
            </h3>
          </div>
        </div>

        <form onSubmit={handleGenerateImage} className="space-y-4">
          <div>
            <label
              htmlFor="ai-img-prompt"
              className="block text-xs font-semibold uppercase text-slate-600 mb-1.5"
            >
              Image Description Prompt
            </label>
            <textarea
              id="ai-img-prompt"
              rows={2}
              required
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C59B27]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {PROMPT_PRESETS.map((preset, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setAiPrompt(preset)}
                  className="text-xs text-[#0F284E] bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded transition-colors"
                >
                  Preset {i + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-6">
            {/* Image Size Selector: 1K, 2K, 4K */}
            <div>
              <p className="text-xs font-semibold uppercase text-slate-600 mb-1.5">
                Output Resolution
              </p>
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
                {(['1K', '2K', '4K'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setImageSize(sz)}
                    className={`px-3.5 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors ${
                      imageSize === sz
                        ? 'bg-[#0F284E] text-white shadow-sm'
                        : 'text-slate-700 hover:text-[#0F284E]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Aspect Ratio Selector */}
            <div>
              <p className="text-xs font-semibold uppercase text-slate-600 mb-1.5">
                Aspect Ratio
              </p>
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
                {(['16:9', '4:3', '1:1', '3:4'] as const).map((ar) => (
                  <button
                    key={ar}
                    type="button"
                    onClick={() => setAspectRatio(ar)}
                    className={`px-3 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors ${
                      aspectRatio === ar
                        ? 'bg-white text-[#0F284E] shadow-sm'
                        : 'text-slate-700 hover:text-[#0F284E]'
                    }`}
                  >
                    {ar}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={generating}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E] disabled:opacity-60 min-h-[40px]"
            >
              <Wand2 className="w-4 h-4 text-[#D8B44A]" />
              {generating ? `Generating (${imageSize})...` : `Generate ${imageSize} Image`}
            </button>
          </div>

          {aiError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800"
            >
              {aiError}
            </div>
          )}
        </form>

        {generatedPreview && (
          <div className="pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-5 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src={sanitizeImageSrc(generatedPreview.imageUrl)}
                alt="Generated campus visual"
                className="w-full h-48 object-cover"
              />
            </div>
            <div className="md:col-span-7 space-y-3">
              <p className="text-xs font-mono text-[#A8821B]">
                Generated at {generatedPreview.resolution} resolution
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleAddGeneratedToGallery}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E]"
                >
                  <ImagePlus className="w-4 h-4" />
                  Publish to Public Gallery
                </button>
                <a
                  href={sanitizeImageSrc(generatedPreview.imageUrl)}
                  download={`campus-visual-${generatedPreview.resolution}.png`}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-slate-300 text-[#0F284E] rounded-lg hover:bg-slate-50"
                >
                  <Download className="w-4 h-4" />
                  Download Full {generatedPreview.resolution} File
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Upload Form */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h3 className="font-serif text-lg font-bold text-[#0F284E]">
            {editing.id ? 'Edit Gallery Photo' : 'Add Gallery Photo'}
          </h3>
          {uploadError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {uploadError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Photo Title *
              </label>
              <input
                type="text"
                required
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Category *
              </label>
              <input
                type="text"
                required
                value={editing.category || ''}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                placeholder="Campus, Laboratories, Facilities, Events"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Image URL *
              </label>
              <input
                type="text"
                required
                value={editing.imageUrl || ''}
                onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                placeholder="Upload file or paste image URL..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold border border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50">
              <Upload className="w-3.5 h-3.5" />
              {uploading ? 'Uploading...' : 'Upload File'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleFileUpload}
              />
            </label>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Caption
            </label>
            <input
              type="text"
              value={editing.caption || ''}
              onChange={(e) => setEditing({ ...editing, caption: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold bg-[#0F284E] text-white rounded-lg"
            >
              {saving ? 'Saving...' : 'Save Photo'}
            </button>
            <button
              type="button"
              onClick={handleCancelEdit}
              className="px-4 py-2 text-xs font-medium text-slate-600 border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Gallery Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {gallery.map((g) => (
          <div
            key={g.id}
            className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="aspect-[4/3] bg-slate-100">
                <img
                  src={sanitizeImageSrc(g.imageUrl)}
                  alt={g.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4">
                <p className="text-xs font-mono text-[#A8821B]">
                  {g.category}
                  {g.resolution ? ` · ${g.resolution}` : ''}
                </p>
                <p className="font-serif text-base font-semibold text-[#0F284E] mt-0.5">
                  {g.title}
                </p>
              </div>
            </div>
            <div className="px-4 pb-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => openEdit(g)}
                className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => deleteGalleryItem(g.id)}
                className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
