import React, { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Save, Upload } from 'lucide-react';
import { useCollege } from '../../context/CollegeContext';
import { CollegeSettings } from '../../types/college';

/* ---------------- PRINCIPAL & ABOUT EDITOR ---------------- */
export const AdminPrincipalAndAboutManager: React.FC = () => {
  const { settings, saveSettings, getAdminBearerToken } = useCollege();
  const [form, setForm] = useState<CollegeSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const token = await getAdminBearerToken();
      const res = await fetch('/api/media/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ dataUrl }),
      });
      const data = (await res.json()) as { imageUrl?: string };
      if (res.ok && data.imageUrl) {
        setForm((prev) => ({ ...prev, principalPhotoUrl: data.imageUrl! }));
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(false);
    setSaveError('');
    try {
      await saveSettings({
        principalName: form.principalName,
        principalTitle: form.principalTitle,
        principalPhotoUrl: form.principalPhotoUrl,
        principalMessage: form.principalMessage,
        aboutIntro: form.aboutIntro,
        mission: form.mission,
        vision: form.vision,
      });
      setSavedMsg(true);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Could not save Principal & About updates.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#0F284E]">
            Principal&apos;s Message &amp; About Content
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Edit the Principal&apos;s portrait, name, message, college introduction, mission, and vision.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E]"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {savedMsg && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          Principal &amp; About updates published to the public website.
        </div>
      )}
      {saveError && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900"
        >
          {saveError}
        </div>
      )}

      {/* Principal Message */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="font-serif text-lg font-bold text-[#0F284E]">
          Principal&apos;s Message
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Principal Name
            </label>
            <input
              type="text"
              required
              value={form.principalName}
              onChange={(e) => setForm({ ...form, principalName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Title / Designation
            </label>
            <input
              type="text"
              required
              value={form.principalTitle}
              onChange={(e) => setForm({ ...form, principalTitle: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Principal Photo URL
            </label>
            <input
              type="text"
              value={form.principalPhotoUrl}
              onChange={(e) => setForm({ ...form, principalPhotoUrl: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <label className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold border border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50">
            <Upload className="w-3.5 h-3.5" />
            {uploading ? 'Uploading...' : 'Upload Portrait'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handlePhotoUpload}
            />
          </label>
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
            Message
          </label>
          <textarea
            rows={4}
            required
            value={form.principalMessage}
            onChange={(e) => setForm({ ...form, principalMessage: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      {/* About, Mission, Vision */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="font-serif text-lg font-bold text-[#0F284E]">
          About, Mission &amp; Vision
        </h3>
        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
            College Introduction
          </label>
          <textarea
            rows={3}
            required
            value={form.aboutIntro}
            onChange={(e) => setForm({ ...form, aboutIntro: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Mission Statement
            </label>
            <textarea
              rows={3}
              required
              value={form.mission}
              onChange={(e) => setForm({ ...form, mission: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Vision Statement
            </label>
            <textarea
              rows={3}
              required
              value={form.vision}
              onChange={(e) => setForm({ ...form, vision: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
      </div>
    </form>
  );
};

/* ---------------- GENERAL COLLEGE SETTINGS ---------------- */
export const AdminSettingsManager: React.FC = () => {
  const { settings, saveSettings, getAdminBearerToken, demoToken } = useCollege();
  const [form, setForm] = useState<CollegeSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [saveError, setSaveError] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(false);
    setSaveError('');
    try {
      await saveSettings({
        collegeName: form.collegeName,
        tagline: form.tagline,
        phone: form.phone,
        whatsappNumber: form.whatsappNumber,
        email: form.email,
        address: form.address,
        workingHours: form.workingHours,
        mapEmbedUrl: form.mapEmbedUrl,
        mapLinkUrl: form.mapLinkUrl,
        statsStudents: form.statsStudents,
        statsTeachers: form.statsTeachers,
        statsPrograms: form.statsPrograms,
        statsYears: form.statsYears,
        facebookUrl: form.facebookUrl,
        instagramUrl: form.instagramUrl,
        youtubeUrl: form.youtubeUrl,
      });
      setSavedMsg(true);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Could not save general college settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleChangeDemoPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg('');
    const token = await getAdminBearerToken();
    const res = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ newPassword }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      setPwMsg(data.error || 'Could not update password.');
      return;
    }
    setNewPassword('');
    setPwMsg('Demo login password updated for this server session.');
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#0F284E]">
              General College Settings
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Edit college name, phone, WhatsApp, email, address, working hours, Google Maps URL, social links, and hero stats.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E]"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>

        {savedMsg && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            Settings saved and reflected on the public site.
          </div>
        )}
        {saveError && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900"
          >
            {saveError}
          </div>
        )}

        {/* Identity & Contact */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="font-serif text-lg font-bold text-[#0F284E]">
            Identity &amp; Contact Information
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                College Name *
              </label>
              <input
                type="text"
                required
                value={form.collegeName}
                onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Official Email *
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Phone Display *
              </label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                WhatsApp Number (digits only, e.g. 923027246428) *
              </label>
              <input
                type="text"
                required
                value={form.whatsappNumber}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Hero Tagline *
            </label>
            <input
              type="text"
              required
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Campus Address *
              </label>
              <input
                type="text"
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Working Hours *
              </label>
              <input
                type="text"
                required
                value={form.workingHours}
                onChange={(e) => setForm({ ...form, workingHours: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Google Maps Embed URL (https://www.google.com/maps/embed?...)
              </label>
              <input
                type="url"
                value={form.mapEmbedUrl}
                onChange={(e) => setForm({ ...form, mapEmbedUrl: e.target.value })}
                placeholder="https://www.google.com/maps/embed?pb=..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Google Maps Share Link (Open in Maps)
              </label>
              <input
                type="url"
                value={form.mapLinkUrl}
                onChange={(e) => setForm({ ...form, mapLinkUrl: e.target.value })}
                placeholder="https://maps.google.com/..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Hero Quick Stats */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="font-serif text-lg font-bold text-[#0F284E]">
            Hero Quick Stats (Editable)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Students
              </label>
              <input
                type="text"
                required
                value={form.statsStudents}
                onChange={(e) => setForm({ ...form, statsStudents: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Teachers
              </label>
              <input
                type="text"
                required
                value={form.statsTeachers}
                onChange={(e) => setForm({ ...form, statsTeachers: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Programs
              </label>
              <input
                type="text"
                required
                value={form.statsPrograms}
                onChange={(e) => setForm({ ...form, statsPrograms: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Years
              </label>
              <input
                type="text"
                required
                value={form.statsYears}
                onChange={(e) => setForm({ ...form, statsYears: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Social Links */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="font-serif text-lg font-bold text-[#0F284E]">
            Social Media Links (Optional)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Facebook URL
              </label>
              <input
                type="url"
                value={form.facebookUrl}
                onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
                placeholder="https://facebook.com/..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Instagram URL
              </label>
              <input
                type="url"
                value={form.instagramUrl}
                onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
                placeholder="https://instagram.com/..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                YouTube URL
              </label>
              <input
                type="url"
                value={form.youtubeUrl}
                onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
                placeholder="https://youtube.com/..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>
      </form>

      {/* Demo Credentials Password Update */}
      {demoToken && (
        <form
          onSubmit={handleChangeDemoPassword}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#A8821B]" />
            <h3 className="font-serif text-lg font-bold text-[#0F284E]">
              Update Demo Admin Password
            </h3>
          </div>
          <p className="text-xs text-slate-600">
            Change the active demo password (default: <code className="font-mono">admin123</code>) for the current server session, or set <code className="font-mono">ADMIN_DEMO_PASSWORD</code> in environment secrets.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 6 chars)"
              className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg w-64"
            />
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E]"
            >
              Update Password
            </button>
          </div>
          {pwMsg && <p className="text-xs font-medium text-[#0F284E]">{pwMsg}</p>}
        </form>
      )}
    </div>
  );
};
