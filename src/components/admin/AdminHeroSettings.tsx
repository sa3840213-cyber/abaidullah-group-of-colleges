import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Image as ImageIcon,
  RefreshCw,
  Save,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import defaultCampusHero from '../../assets/images/campus_hero_1796227940589.jpg';
import { useCollege } from '../../context/CollegeContext';
import {
  checkCloudinaryStatus,
  formatImageBytes,
  markImageVerifiedInSession,
  preloadImage,
  uploadImageToCloudinary,
  validateImageFile,
} from '../../lib/cloudinary';
import { BOOTSTRAP_ADMIN_EMAIL, auth } from '../../lib/firebase';
import { sanitizeImageSrc } from '../../lib/urlSafety';

export const AdminHeroSettings: React.FC = () => {
  const {
    settings,
    settingsUpdatedAt,
    saveHeroBanner,
    isFirebaseAdmin,
    googleAuthLoading,
    signInWithGoogle,
  } = useCollege();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string>('');
  const [markedForRemoval, setMarkedForRemoval] = useState(false);

  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [publishStage, setPublishStage] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [cloudinaryReady, setCloudinaryReady] = useState<boolean | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!isFirebaseAdmin) {
      setCloudinaryReady(null);
      return;
    }
    checkCloudinaryStatus()
      .then((res) => setCloudinaryReady(res.configured))
      .catch(() => setCloudinaryReady(null));
  }, [isFirebaseAdmin]);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  const currentSavedUrl = sanitizeImageSrc(settings.heroImageUrl);
  const hasSavedCustomImage = Boolean(currentSavedUrl);

  const displayedPreviewUrl = markedForRemoval
    ? defaultCampusHero
    : localPreviewUrl || currentSavedUrl || defaultCampusHero;

  const hasUnsavedChanges = Boolean(selectedFile) || markedForRemoval;

  const validateAndSelectFile = (file: File) => {
    setStatusMessage(null);

    const validationError = validateImageFile(file);
    if (validationError) {
      setStatusMessage({
        type: 'error',
        text: validationError,
      });
      return;
    }

    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setLocalPreviewUrl(objectUrl);
    setMarkedForRemoval(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      validateAndSelectFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      validateAndSelectFile(file);
    }
  };

  const handleDiscardSelection = () => {
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
    }
    setSelectedFile(null);
    setLocalPreviewUrl('');
    setMarkedForRemoval(false);
    setUploadProgress(null);
    setPublishStage('');
    setStatusMessage(null);
  };

  const handleRemoveCurrentImage = () => {
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
    }
    setSelectedFile(null);
    setLocalPreviewUrl('');
    setMarkedForRemoval(true);
    setUploadProgress(null);
    setPublishStage('');
    setStatusMessage(null);
  };

  const handleSaveAndPublish = async () => {
    setStatusMessage(null);

    const currentUser = auth.currentUser;
    if (!isFirebaseAdmin || !currentUser || !currentUser.emailVerified) {
      setStatusMessage({
        type: 'error',
        text: `Please sign in with your verified Google admin account (${BOOTSTRAP_ADMIN_EMAIL}) to upload to Cloudinary and publish changes.`,
      });
      return;
    }

    if (!hasUnsavedChanges) {
      setStatusMessage({
        type: 'error',
        text: 'Select a new image or click Remove Current Image before saving.',
      });
      return;
    }

    setSaving(true);

    try {
      if (markedForRemoval) {
        setPublishStage('Updating and confirming in Cloud Firestore...');
        await saveHeroBanner({
          heroImageUrl: '',
          heroImagePublicId: '',
        });
        setMarkedForRemoval(false);
        setStatusMessage({
          type: 'success',
          text: 'Confirmed in Firestore: homepage reverted to the default campus photograph. Your existing Cloudinary image was preserved and not deleted.',
        });
        return;
      }

      if (selectedFile) {
        setPublishStage('Uploading image to Cloudinary...');
        const uploaded = await uploadImageToCloudinary(
          selectedFile,
          'hero',
          setUploadProgress
        );

        // Confirm the newly uploaded URL is publicly retrievable before replacing Firestore settings
        setPublishStage('Verifying public image delivery...');
        const check = preloadImage(uploaded.secureUrl, 15000);
        try {
          await check.promise;
        } catch {
          throw new Error(
            'Image uploaded to Cloudinary, but public image verification timed out. Your previous homepage banner remains active—please try saving again.'
          );
        }

        // Targeted updateDoc + getDocFromServer confirmation in Cloud Firestore
        setPublishStage('Saving and confirming in Cloud Firestore...');
        const confirmed = await saveHeroBanner({
          heroImageUrl: uploaded.secureUrl,
          heroImagePublicId: uploaded.publicId,
        });

        markImageVerifiedInSession(confirmed.heroImageUrl);

        if (localPreviewUrl) {
          URL.revokeObjectURL(localPreviewUrl);
        }
        setSelectedFile(null);
        setLocalPreviewUrl('');
        setUploadProgress(null);
        setStatusMessage({
          type: 'success',
          text: 'Verified and published: image uploaded to Cloudinary, confirmed publicly accessible, and confirmed saved in Cloud Firestore. Previous Cloudinary images are preserved.',
        });
      }
    } catch (err: unknown) {
      setUploadProgress(null);
      const rawMessage = err instanceof Error ? err.message : String(err);
      setStatusMessage({
        type: 'error',
        text: rawMessage || 'Could not publish hero banner update.',
      });
    } finally {
      setPublishStage('');
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#0F284E]">
            Homepage Hero Settings
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Upload, preview, replace, or remove the main campus hero banner displayed on the right side of the homepage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasUnsavedChanges && (
            <button
              type="button"
              disabled={saving}
              onClick={handleDiscardSelection}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
            >
              <X className="w-3.5 h-3.5" />
              Cancel Change
            </button>
          )}
          <button
            type="button"
            disabled={saving || !hasUnsavedChanges}
            onClick={handleSaveAndPublish}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E] disabled:opacity-50 transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Publishing...' : 'Save & Publish Changes'}
          </button>
        </div>
      </div>

      {/* Firebase Auth Gate Alert */}
      {!isFirebaseAdmin && (
        <div className="p-4 rounded-xl bg-[#F8F1DA]/70 border border-[#C59B27]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-[#0F284E] leading-relaxed">
            <p className="font-semibold">
              Google Sign-In Required for Signed Cloudinary Uploads
            </p>
            <p className="text-slate-700 mt-0.5">
              For security, only authenticated Firebase administrators can sign Cloudinary uploads and publish hero banners to Cloud Firestore.
            </p>
          </div>
          <button
            type="button"
            disabled={googleAuthLoading}
            onClick={() => void signInWithGoogle()}
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E] disabled:opacity-60"
          >
            <Database className="w-3.5 h-3.5 text-[#D8B44A]" />
            {googleAuthLoading ? 'Connecting...' : 'Sign in with Google'}
          </button>
        </div>
      )}

      {/* Missing Backend Secret Notice */}
      {isFirebaseAdmin && cloudinaryReady === false && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
          <p className="font-semibold">
            CLOUDINARY_API_SECRET Required in Backend Secrets
          </p>
          <p className="mt-0.5">
            Add <code className="font-mono font-semibold">CLOUDINARY_API_SECRET</code> in AI Studio Settings &rarr; Secrets and restart the app to enable signed Cloudinary uploads.
          </p>
        </div>
      )}

      {/* Status Notification */}
      {statusMessage && (
        <div
          role={statusMessage.type === 'error' ? 'alert' : 'status'}
          className={`p-4 rounded-xl border flex items-start gap-3 text-sm ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
          )}
          <p className="leading-relaxed">{statusMessage.text}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Drag-and-Drop Uploader */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[#A8821B]">
              Cloudinary Signed Upload
            </p>
            <h3 className="font-serif text-lg font-bold text-[#0F284E] mt-0.5">
              {hasSavedCustomImage || selectedFile
                ? 'Replace Hero Banner Image'
                : 'Upload New Hero Banner Image'}
            </h3>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDragging(false);
            }}
            onDrop={handleDrop}
            className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
              isDragging
                ? 'border-[#C59B27] bg-[#F8F1DA]/40'
                : 'border-slate-300 bg-[#F8FAFC] hover:border-[#0F284E]/50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <UploadCloud className="w-10 h-10 text-[#0F284E] mx-auto mb-3" />
            <p className="text-sm font-semibold text-[#0F284E]">
              Drag and drop your campus photograph here
            </p>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Supports JPG, JPEG, PNG, and WebP up to 5 MB (landscape recommended)
            </p>
            <button
              type="button"
              disabled={saving}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E] disabled:opacity-50"
            >
              <ImageIcon className="w-4 h-4" />
              Browse Files
            </button>
          </div>

          {/* Selected file metadata */}
          {selectedFile && (
            <div className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0F284E] truncate">
                  {selectedFile.name}
                </p>
                <p className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
                  {formatImageBytes(selectedFile.size)} &middot; Ready to publish
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F284E] hover:text-[#A8821B] shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Choose Another
              </button>
            </div>
          )}

          {/* Upload & Verification Progress Bar */}
          {(uploadProgress !== null || publishStage) && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono text-[#0F284E] tabular-nums">
                <span>{publishStage || 'Uploading to Cloudinary...'}</span>
                {uploadProgress !== null && <span>{uploadProgress}%</span>}
              </div>
              {uploadProgress !== null && (
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0F284E] transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Remove Current Custom Image */}
          {hasSavedCustomImage && !markedForRemoval && (
            <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-4">
              <p className="text-xs text-slate-500">
                Want to revert to the built-in default campus banner?
              </p>
              <button
                type="button"
                disabled={saving}
                onClick={handleRemoveCurrentImage}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 border border-red-200 rounded-lg hover:bg-red-50 shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove Current Image
              </button>
            </div>
          )}
        </div>

        {/* Right: Exact Homepage Frame Preview */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
                Homepage Frame Preview
              </p>
              <h3 className="font-serif text-lg font-bold text-[#0F284E] mt-0.5">
                {selectedFile
                  ? 'Pending Selection (Not Yet Published)'
                  : markedForRemoval
                  ? 'Pending Removal (Reverts to Default)'
                  : hasSavedCustomImage
                  ? 'Published Cloudinary Banner'
                  : 'Default Campus Banner'}
              </h3>
            </div>
          </div>

          {/* Exact mirror of public hero image container */}
          <div className="w-full rounded-xl overflow-hidden border border-slate-200 bg-[#0F284E] relative h-[280px] sm:h-[340px]">
            <img
              src={displayedPreviewUrl}
              alt="Homepage hero banner preview"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#091830]/90 via-[#091830]/45 to-transparent p-5">
              <p className="text-xs font-mono tracking-wider uppercase text-[#D8B44A]">
                Admissions &amp; Academic Portal
              </p>
              <p className="text-sm text-white/95 mt-1">
                FSc Pre-Medical &middot; FSc Pre-Engineering &middot; ICS &middot; I.Com &middot; FA
              </p>
            </div>
          </div>

          {(settings.heroImagePublicId || settingsUpdatedAt) && !markedForRemoval && (
            <div className="space-y-0.5 text-[11px] font-mono text-slate-500">
              {settings.heroImagePublicId && (
                <p className="truncate">Cloudinary ID: {settings.heroImagePublicId}</p>
              )}
              {settingsUpdatedAt && (
                <p className="truncate">
                  Last saved: {new Date(settingsUpdatedAt).toLocaleString()}
                </p>
              )}
            </div>
          )}

          <p className="text-xs text-slate-500 leading-relaxed">
            The image uses <code className="font-mono">object-fit: cover</code> with the dark bottom gradient overlay so overlaid portal text remains readable on desktop, tablet, and mobile.
          </p>
        </div>
      </div>
    </div>
  );
};
