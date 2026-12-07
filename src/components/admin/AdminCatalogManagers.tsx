import React, { useState } from 'react';
import { Database, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { useCollege } from '../../context/CollegeContext';
import { uploadImageToCloudinary } from '../../lib/cloudinary';
import { sanitizeImageSrc } from '../../lib/urlSafety';
import {
  AcademicRecord,
  AcademicRecordType,
  FacultyMember,
  FeeItem,
  Notice,
  NoticeCategory,
  Program,
} from '../../types/college';

/* ---------------- NOTICES MANAGER ---------------- */
export const NoticesManager: React.FC = () => {
  const { notices, upsertNotice, deleteNotice } = useCollege();
  const [editing, setEditing] = useState<Partial<Notice> | null>(null);
  const [saving, setSaving] = useState(false);

  const openNew = () =>
    setEditing({
      title: '',
      date: new Date().toISOString().slice(0, 10),
      category: 'General',
      summary: '',
      content: '',
      isPinned: false,
    });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title) return;
    setSaving(true);
    try {
      await upsertNotice({
        id: editing.id,
        title: editing.title,
        date: editing.date || new Date().toISOString().slice(0, 10),
        category: (editing.category as NoticeCategory) || 'General',
        summary: editing.summary || editing.title,
        content: editing.content || editing.summary || editing.title,
        isPinned: Boolean(editing.isPinned),
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#0F284E]">
            Notices &amp; News
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Add, edit, or remove announcements displayed on the Home and Notices sections.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E]"
        >
          <Plus className="w-4 h-4" />
          Add Notice
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-bold text-[#0F284E]">
              {editing.id ? 'Edit Notice' : 'New Notice'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="p-1.5 text-slate-500 hover:text-[#0F284E]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Title *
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
                Date *
              </label>
              <input
                type="date"
                required
                value={editing.date || ''}
                onChange={(e) => setEditing({ ...editing, date: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Category
              </label>
              <select
                value={editing.category || 'General'}
                onChange={(e) =>
                  setEditing({ ...editing, category: e.target.value as NoticeCategory })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="General">General</option>
                <option value="Admissions">Admissions</option>
                <option value="Examinations">Examinations</option>
                <option value="Events">Events</option>
              </select>
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.isPinned)}
                onChange={(e) => setEditing({ ...editing, isPinned: e.target.checked })}
                className="rounded border-slate-300"
              />
              Pin notice at top
            </label>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Short Summary *
            </label>
            <input
              type="text"
              required
              value={editing.summary || ''}
              onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Full Notice Content *
            </label>
            <textarea
              rows={4}
              required
              value={editing.content || ''}
              onChange={(e) => setEditing({ ...editing, content: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E]"
            >
              {saving ? 'Saving...' : 'Save Notice'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-xs font-medium text-slate-600 border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        {notices.map((n) => (
          <div
            key={n.id}
            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-2 text-xs font-mono text-slate-500 mb-1">
                <span>{n.date}</span>
                <span>·</span>
                <span className="font-sans font-semibold text-[#A8821B]">{n.category}</span>
                {n.isPinned && (
                  <>
                    <span>·</span>
                    <span className="font-sans font-semibold text-[#0F284E]">Pinned</span>
                  </>
                )}
              </div>
              <p className="font-serif text-base font-semibold text-[#0F284E]">{n.title}</p>
              <p className="text-xs text-slate-600 mt-1">{n.summary}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditing(n)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => deleteNotice(n.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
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

/* ---------------- PROGRAMS MANAGER ---------------- */
export const ProgramsManager: React.FC = () => {
  const { programs, upsertProgram, deleteProgram } = useCollege();
  const [editing, setEditing] = useState<Partial<Program> | null>(null);
  const [saving, setSaving] = useState(false);

  const openNew = () =>
    setEditing({
      title: '',
      code: '',
      duration: '2 Years (Intermediate)',
      eligibility: 'Matriculation (Science)',
      description: '',
      order: programs.length + 1,
    });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title) return;
    setSaving(true);
    try {
      await upsertProgram({
        id: editing.id,
        title: editing.title,
        code: editing.code || 'PROG',
        duration: editing.duration || '2 Years',
        eligibility: editing.eligibility || 'Matriculation',
        description: editing.description || '',
        order: Number(editing.order) || 1,
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#0F284E]">
            Courses &amp; Programs
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Manage offered intermediate and academic programs.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E]"
        >
          <Plus className="w-4 h-4" />
          Add Program
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h3 className="font-serif text-lg font-bold text-[#0F284E]">
            {editing.id ? 'Edit Program' : 'New Program'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Program Title *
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
                Code *
              </label>
              <input
                type="text"
                required
                value={editing.code || ''}
                onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Duration *
              </label>
              <input
                type="text"
                required
                value={editing.duration || ''}
                onChange={(e) => setEditing({ ...editing, duration: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Eligibility *
              </label>
              <input
                type="text"
                required
                value={editing.eligibility || ''}
                onChange={(e) => setEditing({ ...editing, eligibility: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Display Order
              </label>
              <input
                type="number"
                value={editing.order ?? 1}
                onChange={(e) =>
                  setEditing({ ...editing, order: Number(e.target.value) || 1 })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Description *
            </label>
            <textarea
              rows={3}
              required
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold bg-[#0F284E] text-white rounded-lg"
            >
              {saving ? 'Saving...' : 'Save Program'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-xs font-medium text-slate-600 border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        {programs.map((p) => (
          <div
            key={p.id}
            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <p className="text-xs font-mono text-[#A8821B] mb-1">
                {p.code} · {p.duration}
              </p>
              <p className="font-serif text-base font-semibold text-[#0F284E]">{p.title}</p>
              <p className="text-xs text-slate-500 mt-0.5">Eligibility: {p.eligibility}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditing(p)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => deleteProgram(p.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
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

/* ---------------- FEES MANAGER ---------------- */
export const FeesManager: React.FC = () => {
  const { fees, upsertFee, deleteFee } = useCollege();
  const [editing, setEditing] = useState<Partial<FeeItem> | null>(null);
  const [saving, setSaving] = useState(false);

  const openNew = () =>
    setEditing({
      programTitle: '',
      admissionFee: 'PKR 10,000',
      tuitionFeePerMonth: 'PKR 6,000 / mo',
      annualCharges: 'PKR 5,000',
      notes: '',
      order: fees.length + 1,
    });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.programTitle) return;
    setSaving(true);
    try {
      await upsertFee({
        id: editing.id,
        programTitle: editing.programTitle,
        admissionFee: editing.admissionFee || 'TBD',
        tuitionFeePerMonth: editing.tuitionFeePerMonth || 'TBD',
        annualCharges: editing.annualCharges || 'TBD',
        notes: editing.notes || '',
        order: Number(editing.order) || 1,
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#0F284E]">Fee Structure</h2>
          <p className="text-sm text-slate-600 mt-1">
            Update admission, monthly tuition, and annual charges shown on the public Admissions table.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E]"
        >
          <Plus className="w-4 h-4" />
          Add Fee Row
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h3 className="font-serif text-lg font-bold text-[#0F284E]">
            {editing.id ? 'Edit Fee Row' : 'New Fee Row'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Program Title *
              </label>
              <input
                type="text"
                required
                value={editing.programTitle || ''}
                onChange={(e) => setEditing({ ...editing, programTitle: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Admission Fee *
              </label>
              <input
                type="text"
                required
                value={editing.admissionFee || ''}
                onChange={(e) => setEditing({ ...editing, admissionFee: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Monthly Tuition *
              </label>
              <input
                type="text"
                required
                value={editing.tuitionFeePerMonth || ''}
                onChange={(e) =>
                  setEditing({ ...editing, tuitionFeePerMonth: e.target.value })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Annual Charges *
              </label>
              <input
                type="text"
                required
                value={editing.annualCharges || ''}
                onChange={(e) => setEditing({ ...editing, annualCharges: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Notes
              </label>
              <input
                type="text"
                value={editing.notes || ''}
                onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Order
              </label>
              <input
                type="number"
                value={editing.order ?? 1}
                onChange={(e) =>
                  setEditing({ ...editing, order: Number(e.target.value) || 1 })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold bg-[#0F284E] text-white rounded-lg"
            >
              {saving ? 'Saving...' : 'Save Fee Row'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-xs font-medium text-slate-600 border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold uppercase text-slate-600">
              <th className="py-3 px-4">Program</th>
              <th className="py-3 px-4">Admission</th>
              <th className="py-3 px-4">Tuition</th>
              <th className="py-3 px-4">Annual</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {fees.map((f) => (
              <tr key={f.id}>
                <td className="py-3.5 px-4 font-semibold text-[#0F284E]">
                  {f.programTitle}
                </td>
                <td className="py-3.5 px-4 font-mono tabular-nums">{f.admissionFee}</td>
                <td className="py-3.5 px-4 font-mono tabular-nums">
                  {f.tuitionFeePerMonth}
                </td>
                <td className="py-3.5 px-4 font-mono tabular-nums">{f.annualCharges}</td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                  <button
                    type="button"
                    onClick={() => setEditing(f)}
                    className="px-2.5 py-1 text-xs font-medium border border-slate-200 rounded hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFee(f.id)}
                    className="px-2.5 py-1 text-xs font-medium text-red-700 border border-red-200 rounded hover:bg-red-50"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ---------------- FACULTY MANAGER ---------------- */
export const FacultyManager: React.FC = () => {
  const {
    faculty,
    upsertFaculty,
    deleteFaculty,
    isFirebaseAdmin,
    googleAuthLoading,
    signInWithGoogle,
  } = useCollege();
  const [editing, setEditing] = useState<Partial<FacultyMember> | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState('');

  const openNew = () => {
    setUploadError('');
    setUploadProgress(null);
    setEditing({
      name: '',
      subject: '',
      qualification: '',
      department: 'Department of Sciences',
      photoUrl: '',
      photoPublicId: '',
      order: faculty.length + 1,
    });
  };

  const openEdit = (member: FacultyMember) => {
    setUploadError('');
    setUploadProgress(null);
    setEditing(member);
  };

  const handleCancel = () => {
    setUploadProgress(null);
    setUploadError('');
    setEditing(null);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;
    setUploadError('');
    setUploading(true);
    setUploadProgress(0);
    try {
      const uploaded = await uploadImageToCloudinary(
        file,
        'faculty',
        setUploadProgress
      );

      setEditing((prev) =>
        prev
          ? {
              ...prev,
              photoUrl: uploaded.secureUrl,
              photoPublicId: uploaded.publicId,
            }
          : null
      );
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Cloudinary photo upload failed.'
      );
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.name) return;
    setSaving(true);
    try {
      await upsertFaculty({
        id: editing.id,
        name: editing.name,
        subject: editing.subject || '',
        qualification: editing.qualification || '',
        department: editing.department || 'Academic Faculty',
        photoUrl: editing.photoUrl || '',
        photoPublicId: editing.photoPublicId || '',
        order: Number(editing.order) || 1,
      });

      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#0F284E]">Faculty Directory</h2>
          <p className="text-sm text-slate-600 mt-1">
            Add or edit faculty profiles, subjects, and qualifications.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E]"
        >
          <Plus className="w-4 h-4" />
          Add Faculty Member
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h3 className="font-serif text-lg font-bold text-[#0F284E]">
            {editing.id ? 'Edit Faculty Member' : 'New Faculty Member'}
          </h3>

          {!isFirebaseAdmin && (
            <div className="p-3.5 rounded-lg bg-[#F8F1DA]/70 border border-[#C59B27]/50 flex flex-wrap items-center justify-between gap-3 text-xs text-[#0F284E]">
              <span>
                Sign in with your verified Google admin account to upload faculty photos to Cloudinary and save to Firestore.
              </span>
              <button
                type="button"
                disabled={googleAuthLoading}
                onClick={() => void signInWithGoogle()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E] disabled:opacity-60"
              >
                <Database className="w-3.5 h-3.5 text-[#D8B44A]" />
                {googleAuthLoading ? 'Connecting...' : 'Sign in with Google'}
              </button>
            </div>
          )}

          {uploadError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {uploadError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Name *
              </label>
              <input
                type="text"
                required
                value={editing.name || ''}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Subject *
              </label>
              <input
                type="text"
                required
                value={editing.subject || ''}
                onChange={(e) => setEditing({ ...editing, subject: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Qualification *
              </label>
              <input
                type="text"
                required
                value={editing.qualification || ''}
                onChange={(e) => setEditing({ ...editing, qualification: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Department *
              </label>
              <input
                type="text"
                required
                value={editing.department || ''}
                onChange={(e) => setEditing({ ...editing, department: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Photo URL (optional)
              </label>
              <input
                type="text"
                value={editing.photoUrl || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    photoUrl: e.target.value,
                    photoPublicId: '',
                  })
                }
                placeholder="Paste URL or upload photo to Cloudinary..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <label
              className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold border border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 ${
                uploading ? 'opacity-60 pointer-events-none' : ''
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              {uploading ? 'Uploading...' : 'Upload to Cloudinary'}
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/png,image/jpeg,image/webp"
                className="hidden"
                disabled={uploading}
                onChange={handlePhotoUpload}
              />
            </label>
          </div>

          {uploadProgress !== null && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-mono text-[#0F284E] tabular-nums">
                <span>Uploading to Cloudinary...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0F284E] transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {editing.photoUrl && (
            <div className="flex items-center justify-between gap-4 p-3 rounded-lg bg-[#F8FAFC] border border-slate-200">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={sanitizeImageSrc(editing.photoUrl)}
                  alt="Faculty preview"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full object-cover border border-slate-200 bg-slate-100 shrink-0"
                />
                <div className="min-w-0 text-xs text-slate-600">
                  <p className="font-semibold text-[#0F284E]">Faculty Photo Preview</p>
                  {editing.photoPublicId && (
                    <p className="font-mono text-[11px] text-slate-500 truncate mt-0.5">
                      Cloudinary ID: {editing.photoPublicId}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                disabled={saving || uploading}
                onClick={() =>
                  setEditing({ ...editing, photoUrl: '', photoPublicId: '' })
                }
                className="text-xs font-medium text-red-700 hover:underline shrink-0"
              >
                Remove Photo
              </button>
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving || uploading}
              className="px-5 py-2 text-xs font-semibold bg-[#0F284E] text-white rounded-lg disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Faculty Member'}
            </button>
            <button
              type="button"
              disabled={saving || uploading}
              onClick={handleCancel}
              className="px-4 py-2 text-xs font-medium text-slate-600 border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        {faculty.map((m) => (
          <div
            key={m.id}
            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <p className="text-xs font-mono text-[#A8821B]">{m.department}</p>
              <p className="font-serif text-base font-semibold text-[#0F284E]">{m.name}</p>
              <p className="text-xs text-slate-600">
                {m.subject} &middot; {m.qualification}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openEdit(m)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => deleteFaculty(m.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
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

/* ---------------- RESULTS & DATE SHEETS MANAGER ---------------- */
export const ResultsManager: React.FC = () => {
  const { results, upsertResult, deleteResult } = useCollege();
  const [editing, setEditing] = useState<Partial<AcademicRecord> | null>(null);
  const [saving, setSaving] = useState(false);

  const openNew = () =>
    setEditing({
      title: '',
      type: 'Date Sheet',
      className: 'Intermediate Part-I & II',
      year: '2026',
      publishedDate: new Date().toISOString().slice(0, 10),
      summary: '',
      details: '',
      fileUrl: '',
    });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title) return;
    setSaving(true);
    try {
      await upsertResult({
        id: editing.id,
        title: editing.title,
        type: (editing.type as AcademicRecordType) || 'Date Sheet',
        className: editing.className || 'Intermediate',
        year: editing.year || '2026',
        publishedDate: editing.publishedDate || new Date().toISOString().slice(0, 10),
        summary: editing.summary || editing.title,
        details: editing.details || '',
        fileUrl: editing.fileUrl || '',
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#0F284E]">
            Results &amp; Date Sheets
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Publish examination schedules, result summaries, and downloadable file links.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E]"
        >
          <Plus className="w-4 h-4" />
          Add Result / Date Sheet
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h3 className="font-serif text-lg font-bold text-[#0F284E]">
            {editing.id ? 'Edit Record' : 'New Result / Date Sheet'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Title *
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
                Type *
              </label>
              <select
                value={editing.type || 'Date Sheet'}
                onChange={(e) =>
                  setEditing({ ...editing, type: e.target.value as AcademicRecordType })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Date Sheet">Date Sheet</option>
                <option value="Result">Result</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Class / Group *
              </label>
              <input
                type="text"
                required
                value={editing.className || ''}
                onChange={(e) => setEditing({ ...editing, className: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Year / Session *
              </label>
              <input
                type="text"
                required
                value={editing.year || ''}
                onChange={(e) => setEditing({ ...editing, year: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Published Date *
              </label>
              <input
                type="date"
                required
                value={editing.publishedDate || ''}
                onChange={(e) =>
                  setEditing({ ...editing, publishedDate: e.target.value })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Summary *
            </label>
            <input
              type="text"
              required
              value={editing.summary || ''}
              onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Schedule / Result Details
            </label>
            <textarea
              rows={4}
              value={editing.details || ''}
              onChange={(e) => setEditing({ ...editing, details: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Downloadable File URL (optional)
            </label>
            <input
              type="url"
              value={editing.fileUrl || ''}
              onChange={(e) => setEditing({ ...editing, fileUrl: e.target.value })}
              placeholder="https://..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold bg-[#0F284E] text-white rounded-lg"
            >
              {saving ? 'Saving...' : 'Save Record'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-xs font-medium text-slate-600 border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        {results.map((r) => (
          <div
            key={r.id}
            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <p className="text-xs font-mono text-slate-500">
                {r.publishedDate} ·{' '}
                <span className="font-sans font-semibold text-[#A8821B]">{r.type}</span> ·{' '}
                {r.className} ({r.year})
              </p>
              <p className="font-serif text-base font-semibold text-[#0F284E] mt-0.5">
                {r.title}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditing(r)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => deleteResult(r.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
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
