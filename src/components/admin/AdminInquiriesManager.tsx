import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Eye,
  Lock,
  MailOpen,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useCollege } from '../../context/CollegeContext';
import { BOOTSTRAP_ADMIN_EMAIL } from '../../lib/firebase';

export const AdminInquiriesManager: React.FC = () => {
  const {
    inquiries,
    inquiriesLoading,
    inquiriesError,
    refreshInquiries,
    toggleInquiryStatus,
    deleteInquiry,
    isFirebaseAdmin,
    signInWithGoogle,
    googleAuthLoading,
  } = useCollege();
  const [filter, setFilter] = useState<'all' | 'unread' | 'admission' | 'contact'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filtered = inquiries.filter((inq) => {
    if (filter === 'unread') return inq.status === 'unread';
    if (filter === 'admission') return inq.type === 'admission';
    if (filter === 'contact') return inq.type === 'contact';
    return true;
  });

  const handleToggle = async (id: string, current: 'read' | 'unread') => {
    setBusyId(id);
    setActionError(null);
    try {
      await toggleInquiryStatus(id, current === 'unread' ? 'read' : 'unread');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to update inquiry status.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setActionError(null);
    try {
      await deleteInquiry(id);
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to delete inquiry.'
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#0F284E]">
            Admission &amp; Contact Inquiries
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Review online admission applications and contact messages from Cloud Firestore.
          </p>
        </div>

        {isFirebaseAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              {(
                [
                  { id: 'all', label: `All (${inquiries.length})` },
                  {
                    id: 'unread',
                    label: `Unread (${inquiries.filter((i) => i.status === 'unread').length})`,
                  },
                  { id: 'admission', label: 'Admissions' },
                  { id: 'contact', label: 'Contact' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    filter === tab.id
                      ? 'bg-white text-[#0F284E] shadow-sm'
                      : 'text-slate-600 hover:text-[#0F284E]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={inquiriesLoading}
              onClick={() => void refreshInquiries()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F284E] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${inquiriesLoading ? 'animate-spin' : ''}`}
              />
              {inquiriesLoading ? 'Syncing...' : 'Refresh'}
            </button>
          </div>
        )}
      </div>

      {!isFirebaseAdmin ? (
        <div className="bg-white border border-amber-200 rounded-xl p-8 text-center max-w-xl mx-auto">
          <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-5 h-5 text-amber-800" />
          </div>
          <h3 className="font-serif text-xl font-bold text-[#0F284E]">
            Google Admin Sign-In Required
          </h3>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            All student inquiries submitted from any browser or device are stored centrally in Cloud Firestore and are never cached in browser storage. Sign in with the authorized Google administrator account ({BOOTSTRAP_ADMIN_EMAIL}) to view, update, or delete submissions.
          </p>
          <button
            type="button"
            disabled={googleAuthLoading}
            onClick={() => void signInWithGoogle()}
            className="mt-5 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E] disabled:opacity-60 transition-colors"
          >
            {googleAuthLoading ? 'Signing in...' : 'Sign in with Google'}
          </button>
        </div>
      ) : (
        <>
          {(inquiriesError || actionError) && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <span>{actionError || inquiriesError}</span>
            </div>
          )}

          {inquiriesLoading && inquiries.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <RefreshCw className="w-7 h-7 text-[#0F284E] animate-spin mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">
                Loading inquiries from Cloud Firestore...
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <MailOpen className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">No inquiries found</p>
              <p className="text-xs text-slate-500 mt-1">
                Submit the Admission Form or Contact Form on the public site to see records appear here.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Student / Sender</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4">Program &amp; Marks</th>
                    <th className="py-3 px-4">Message</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filtered.map((inq) => (
                    <tr
                      key={inq.id}
                      className={
                        inq.status === 'unread' ? 'bg-[#F8F1DA]/35' : 'hover:bg-slate-50'
                      }
                    >
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {inq.createdAtIso.slice(0, 10)}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-[#0F284E] capitalize whitespace-nowrap">
                        {inq.type}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#0F284E]">{inq.studentName}</p>
                        {inq.fatherName && (
                          <p className="text-xs text-slate-500">S/O {inq.fatherName}</p>
                        )}
                        {inq.email && (
                          <p className="text-xs text-slate-500">{inq.email}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {inq.phone}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">
                        <p className="font-medium">{inq.program || '—'}</p>
                        {inq.previousMarks && (
                          <p className="font-mono text-slate-500 mt-0.5">
                            Marks: {inq.previousMarks}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                        {inq.message || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                        {inq.status === 'unread' ? (
                          <span className="text-[#A8821B] font-semibold">Unread</span>
                        ) : (
                          <span className="text-slate-500">Read</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === inq.id}
                            onClick={() => handleToggle(inq.id, inq.status)}
                            title={inq.status === 'unread' ? 'Mark as Read' : 'Mark as Unread'}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-slate-200 rounded-md hover:bg-slate-100 text-slate-700 disabled:opacity-50"
                          >
                            {inq.status === 'unread' ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-700" />
                                Mark Read
                              </>
                            ) : (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                Unread
                              </>
                            )}
                          </button>

                          {confirmDeleteId === inq.id ? (
                            <button
                              type="button"
                              disabled={busyId === inq.id}
                              onClick={() => handleDelete(inq.id)}
                              className="px-2.5 py-1.5 text-xs font-semibold bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(inq.id)}
                              aria-label="Delete inquiry"
                              className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};
