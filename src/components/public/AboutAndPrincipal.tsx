import React, { useEffect, useState } from 'react';
import { UserCheck } from 'lucide-react';
import { useCollege } from '../../context/CollegeContext';
import { sanitizeImageSrc } from '../../lib/urlSafety';

export const AboutAndPrincipal: React.FC = () => {
  const { settings } = useCollege();
  const [portraitError, setPortraitError] = useState(false);

  const safePortrait = sanitizeImageSrc(settings.principalPhotoUrl);

  useEffect(() => {
    setPortraitError(false);
  }, [safePortrait]);

  return (
    <>
      {/* About Section */}
      <section id="about" className="py-16 lg:py-20 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-12">
            <p className="text-xs font-mono tracking-widest uppercase text-[#A8821B] mb-2">
              01. Institutional Profile
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F284E] mb-4">
              About {settings.collegeName}
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              {settings.aboutIntro}
            </p>
          </div>

          {/* Mission & Vision */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            <div className="bg-white border border-slate-200 rounded-xl p-7">
              <p className="text-xs font-mono uppercase tracking-wider text-[#A8821B] mb-2">
                Our Mission
              </p>
              <h3 className="font-serif text-xl font-semibold text-[#0F284E] mb-3">
                Academic Rigor &amp; Personal Guidance
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {settings.mission}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-7">
              <p className="text-xs font-mono uppercase tracking-wider text-[#A8821B] mb-2">
                Our Vision
              </p>
              <h3 className="font-serif text-xl font-semibold text-[#0F284E] mb-3">
                Regional Center of Intermediate Learning
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {settings.vision}
              </p>
            </div>
          </div>

          {/* Campus Facilities */}
          <div>
            <h3 className="font-serif text-xl font-semibold text-[#0F284E] mb-5">
              Campus Facilities
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {settings.facilities.map((facility, idx) => (
                <div
                  key={`${facility.title}-${idx}`}
                  className="bg-white border border-slate-200 rounded-xl p-6"
                >
                  <p className="text-xs font-mono text-[#A8821B] tabular-nums mb-2">
                    0{idx + 1}
                  </p>
                  <h4 className="font-sans text-base font-semibold text-[#0F284E] mb-2">
                    {facility.title}
                  </h4>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {facility.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Principal's Message Section */}
      <section id="principal" className="py-16 lg:py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Portrait Column */}
            <div className="lg:col-span-4">
              <div className="aspect-[3/4] max-w-sm mx-auto rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                {safePortrait && !portraitError ? (
                  <img
                    src={safePortrait}
                    alt={settings.principalName}
                    referrerPolicy="no-referrer"
                    onError={() => setPortraitError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#0F284E] to-[#16396E] text-white">
                    <UserCheck className="w-12 h-12 text-[#D8B44A] mb-3" />
                    <p className="font-serif text-lg font-semibold">
                      {settings.principalName}
                    </p>
                    <p className="text-xs text-slate-300 mt-1">Portrait Placeholder</p>
                  </div>
                )}
              </div>
            </div>

            {/* Editorial Message Column */}
            <div className="lg:col-span-8">
              <p className="text-xs font-mono tracking-widest uppercase text-[#A8821B] mb-2">
                02. Leadership Note
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F284E] mb-6">
                Principal&apos;s Message
              </h2>

              <blockquote className="font-serif text-lg sm:text-xl text-slate-700 leading-relaxed italic border-y border-slate-200 py-6 mb-6">
                &ldquo;{settings.principalMessage}&rdquo;
              </blockquote>

              <div>
                <p className="font-serif text-lg font-semibold text-[#0F284E]">
                  {settings.principalName}
                </p>
                <p className="text-sm text-slate-500 mt-0.5">
                  {settings.principalTitle}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
