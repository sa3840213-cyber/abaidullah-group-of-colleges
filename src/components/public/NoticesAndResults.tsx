import React, { useState } from 'react';
import { ChevronRight, ExternalLink, FileText, X } from 'lucide-react';
import { useCollege } from '../../context/CollegeContext';
import { sanitizeHref } from '../../lib/urlSafety';
import { AcademicRecord, Notice } from '../../types/college';

interface NoticesAndResultsProps {
  selectedNotice: Notice | null;
  onSelectNotice: (notice: Notice | null) => void;
}

export const NoticesAndResults: React.FC<NoticesAndResultsProps> = ({
  selectedNotice,
  onSelectNotice,
}) => {
  const { notices, results } = useCollege();
  const [noticeFilter, setNoticeFilter] = useState<string>('All');
  const [recordFilter, setRecordFilter] = useState<'All' | 'Result' | 'Date Sheet'>('All');
  const [selectedRecord, setSelectedRecord] = useState<AcademicRecord | null>(null);

  const categories = ['All', 'Admissions', 'Examinations', 'Events', 'General'];
  const filteredNotices =
    noticeFilter === 'All'
      ? notices
      : notices.filter((n) => n.category === noticeFilter);

  const filteredRecords =
    recordFilter === 'All'
      ? results
      : results.filter((r) => r.type === recordFilter);

  return (
    <>
      {/* Notices & News Section */}
      <section id="notices" className="py-16 lg:py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-mono tracking-widest uppercase text-[#A8821B] mb-2">
                06. Campus Bulletin
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F284E]">
                Notices &amp; News
              </h2>
            </div>

            {/* Interactive Category Filter */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setNoticeFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    noticeFilter === cat
                      ? 'bg-white text-[#0F284E] shadow-sm'
                      : 'text-slate-600 hover:text-[#0F284E]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {filteredNotices.length === 0 ? (
            <div className="p-8 text-center border border-slate-200 rounded-xl bg-[#F8FAFC] text-sm text-slate-500">
              No notices found in this category.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden bg-white">
              {filteredNotices.map((notice) => (
                <button
                  key={notice.id}
                  type="button"
                  onClick={() => onSelectNotice(notice)}
                  className="w-full text-left p-5 sm:p-6 hover:bg-[#F8FAFC] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums mb-1.5">
                      <span>{notice.date}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans font-semibold text-[#A8821B]">
                        {notice.category}
                      </span>
                      {notice.isPinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans font-semibold text-[#0F284E]">
                            Pinned
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-[#0F284E] group-hover:text-[#16396E]">
                      {notice.title}
                    </h3>
                    <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                      {notice.summary}
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F284E] shrink-0 group-hover:text-[#A8821B]">
                    Read Notice
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Results & Date Sheets Section */}
      <section id="results" className="py-16 lg:py-20 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-mono tracking-widest uppercase text-[#A8821B] mb-2">
                07. Examination Office
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F284E]">
                Results &amp; Date Sheets
              </h2>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              {(['All', 'Date Sheet', 'Result'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setRecordFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    recordFilter === tab
                      ? 'bg-white text-[#0F284E] shadow-sm'
                      : 'text-slate-600 hover:text-[#0F284E]'
                  }`}
                >
                  {tab === 'All' ? 'All Records' : `${tab}s`}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto bg-white border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <th className="py-3.5 px-5">Published</th>
                  <th className="py-3.5 px-5">Title</th>
                  <th className="py-3.5 px-5">Type</th>
                  <th className="py-3.5 px-5">Class / Group</th>
                  <th className="py-3.5 px-5">Session</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredRecords.map((rec) => {
                  const safeFile = sanitizeHref(rec.fileUrl);
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-5 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {rec.publishedDate}
                      </td>
                      <td className="py-4 px-5 font-semibold text-[#0F284E]">
                        {rec.title}
                      </td>
                      <td className="py-4 px-5 text-slate-600 whitespace-nowrap">
                        {rec.type}
                      </td>
                      <td className="py-4 px-5 text-slate-600">{rec.className}</td>
                      <td className="py-4 px-5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {rec.year}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedRecord(rec)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F284E] hover:text-[#A8821B] transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            View Details
                          </button>
                          {safeFile && (
                            <a
                              href={safeFile}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#A8821B] hover:underline"
                            >
                              Download
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Notice Detail Modal */}
      {selectedNotice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="notice-modal-title"
          className="fixed inset-0 z-50 bg-[#091830]/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => onSelectNotice(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 sm:p-8 shadow-xl max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-2 text-xs font-mono text-slate-500 tabular-nums">
                <span>{selectedNotice.date}</span>
                <span aria-hidden="true">·</span>
                <span className="font-sans font-semibold text-[#A8821B]">
                  {selectedNotice.category}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onSelectNotice(null)}
                aria-label="Close notice"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#0F284E] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h3
              id="notice-modal-title"
              className="font-serif text-2xl font-bold text-[#0F284E] mb-4"
            >
              {selectedNotice.title}
            </h3>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
              {selectedNotice.content}
            </p>
          </div>
        </div>
      )}

      {/* Result / Date Sheet Detail Modal */}
      {selectedRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="record-modal-title"
          className="fixed inset-0 z-50 bg-[#091830]/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 sm:p-8 shadow-xl max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-2 text-xs font-mono text-slate-500 tabular-nums">
                <span>{selectedRecord.publishedDate}</span>
                <span aria-hidden="true">·</span>
                <span className="font-sans font-semibold text-[#A8821B]">
                  {selectedRecord.type}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedRecord.className}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close academic record"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#0F284E] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h3
              id="record-modal-title"
              className="font-serif text-2xl font-bold text-[#0F284E] mb-3"
            >
              {selectedRecord.title}
            </h3>
            <p className="text-sm text-slate-500 mb-4">{selectedRecord.summary}</p>
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-5 text-sm text-slate-700 leading-relaxed whitespace-pre-line font-sans">
              {selectedRecord.details || 'No additional schedule details provided.'}
            </div>
            {sanitizeHref(selectedRecord.fileUrl) && (
              <div className="mt-5">
                <a
                  href={sanitizeHref(selectedRecord.fileUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E] transition-colors"
                >
                  Open Attached File
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
