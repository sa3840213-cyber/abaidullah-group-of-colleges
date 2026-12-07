import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon, Maximize2, X } from 'lucide-react';
import { useCollege } from '../../context/CollegeContext';
import { sanitizeImageSrc } from '../../lib/urlSafety';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const FacultyAndGallery: React.FC = () => {
  const { faculty, gallery } = useCollege();
  const [galleryCategory, setGalleryCategory] = useState<string>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [brokenGalleryUrls, setBrokenGalleryUrls] = useState<Record<string, boolean>>({});
  const [brokenFacultyUrls, setBrokenFacultyUrls] = useState<Record<string, boolean>>({});

  const categories = ['All', ...Array.from(new Set(gallery.map((g) => g.category)))];
  const filteredGallery =
    galleryCategory === 'All'
      ? gallery
      : gallery.filter((g) => g.category === galleryCategory);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((idx) =>
          idx === null ? null : (idx + 1) % filteredGallery.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((idx) =>
          idx === null
            ? null
            : (idx - 1 + filteredGallery.length) % filteredGallery.length
        );
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex, filteredGallery.length]);

  const activePhoto =
    lightboxIndex !== null ? filteredGallery[lightboxIndex] || null : null;

  return (
    <>
      {/* Faculty Section */}
      <section id="faculty" className="py-16 lg:py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-mono tracking-widest uppercase text-[#A8821B] mb-2">
              08. Academic Mentors
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F284E] mb-3">
              Faculty Directory
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Placeholder faculty cards shown for preview. Update names, subjects, qualifications, and portraits from the Admin Panel.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {faculty.map((member) => {
              const safePhoto = sanitizeImageSrc(member.photoUrl);
              const showPhoto = Boolean(safePhoto) && !brokenFacultyUrls[safePhoto];
              return (
                <article
                  key={member.id}
                  className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-6 flex items-start gap-4"
                >
                  <div className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200 bg-[#0F284E] text-white shrink-0 flex items-center justify-center">
                    {showPhoto ? (
                      <img
                        src={safePhoto}
                        alt={member.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenFacultyUrls((prev) => ({ ...prev, [safePhoto]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-serif text-lg font-semibold text-[#D8B44A]">
                        {getInitials(member.name)}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-mono text-[#A8821B] mb-1 truncate">
                      {member.department}
                    </p>
                    <h3 className="font-serif text-lg font-bold text-[#0F284E] truncate">
                      {member.name}
                    </h3>
                    <p className="text-sm font-medium text-slate-700 mt-0.5">
                      {member.subject}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {member.qualification}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Gallery Section */}
      <section id="gallery" className="py-16 lg:py-20 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-mono tracking-widest uppercase text-[#A8821B] mb-2">
                09. Campus Life
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F284E]">
                Campus Gallery
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setGalleryCategory(cat);
                    setLightboxIndex(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    galleryCategory === cat
                      ? 'bg-white text-[#0F284E] shadow-sm'
                      : 'text-slate-600 hover:text-[#0F284E]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredGallery.map((item, idx) => {
              const safeImg = sanitizeImageSrc(item.imageUrl);
              const isBroken = !safeImg || brokenGalleryUrls[safeImg];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="group text-left bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-[#C59B27] transition-colors"
                >
                  <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                    {!isBroken ? (
                      <img
                        src={safeImg}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenGalleryUrls((prev) => ({ ...prev, [safeImg]: true }))
                        }
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#0F284E] to-[#16396E] text-white">
                        <ImageIcon className="w-10 h-10 text-[#D8B44A] mb-2" />
                        <p className="text-sm font-medium">{item.title}</p>
                      </div>
                    )}
                    <div className="absolute top-3 right-3 p-2 rounded-lg bg-[#091830]/70 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                      <Maximize2 className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                      <span className="font-semibold text-[#A8821B]">{item.category}</span>
                      {item.resolution && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{item.resolution}</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-serif text-base font-semibold text-[#0F284E]">
                      {item.title}
                    </h3>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Lightbox Modal */}
      {activePhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          className="fixed inset-0 z-50 bg-[#091830]/92 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="max-w-5xl w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between text-white mb-4">
              <div>
                <p className="text-xs font-mono text-[#D8B44A]">
                  {activePhoto.category}
                  {activePhoto.resolution ? ` · ${activePhoto.resolution}` : ''}
                </p>
                <h3 className="font-serif text-lg sm:text-xl font-semibold">
                  {activePhoto.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close lightbox"
                className="p-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative w-full bg-black/40 rounded-xl overflow-hidden border border-white/15 flex items-center justify-center max-h-[72vh]">
              <img
                src={sanitizeImageSrc(activePhoto.imageUrl)}
                alt={activePhoto.title}
                referrerPolicy="no-referrer"
                className="max-h-[72vh] w-auto object-contain"
              />

              {filteredGallery.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex - 1 + filteredGallery.length) %
                          filteredGallery.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-lg bg-[#091830]/80 text-white hover:bg-[#091830] transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() =>
                      setLightboxIndex((lightboxIndex + 1) % filteredGallery.length)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-lg bg-[#091830]/80 text-white hover:bg-[#091830] transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {activePhoto.caption && (
              <p className="text-sm text-slate-300 mt-4 text-center max-w-2xl">
                {activePhoto.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
};
