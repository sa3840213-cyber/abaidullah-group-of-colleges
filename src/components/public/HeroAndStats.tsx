import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  ChevronRight,
  Mail,
  Phone,
  RefreshCw,
} from 'lucide-react';
import defaultCampusHero from '../../assets/images/campus_hero_1796227940589.jpg';
import { useCollege } from '../../context/CollegeContext';
import {
  isImageVerifiedInSession,
  markImageVerifiedInSession,
  preloadImage,
} from '../../lib/cloudinary';
import {
  appendCacheBuster,
  formatPhoneForTel,
  formatWhatsAppUrl,
  sanitizeImageSrc,
} from '../../lib/urlSafety';
import { Notice } from '../../types/college';

interface HeroAndStatsProps {
  onSelectNotice: (notice: Notice) => void;
}

const RETRY_DELAYS_MS = [1000, 2500];

export const HeroAndStats: React.FC<HeroAndStatsProps> = ({ onSelectNotice }) => {
  const { settings, settingsReady, notices, refreshSettings } = useCollege();

  const customHeroUrl = sanitizeImageSrc(settings.heroImageUrl);

  const [displayedUrl, setDisplayedUrl] = useState<string>(() =>
    customHeroUrl && isImageVerifiedInSession(customHeroUrl) ? customHeroUrl : ''
  );
  const [isLoadingCustom, setIsLoadingCustom] = useState<boolean>(() =>
    Boolean(customHeroUrl) && !isImageVerifiedInSession(customHeroUrl)
  );
  const [customLoadFailed, setCustomLoadFailed] = useState(false);
  const [defaultLoadFailed, setDefaultLoadFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  // Tracks the canonical Firestore URL backing `displayedUrl` (even if loaded via cache-busted retry)
  const displayedCanonicalUrlRef = useRef<string>(
    customHeroUrl && isImageVerifiedInSession(customHeroUrl) ? customHeroUrl : ''
  );
  const domErrorRetryRef = useRef<string>('');

  useEffect(() => {
    let cancelled = false;
    let activePreload: { promise: Promise<string>; cancel: () => void } | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const cleanupPending = () => {
      if (retryTimer !== null) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
      if (activePreload) {
        activePreload.cancel();
        activePreload = null;
      }
    };

    if (!customHeroUrl) {
      if (settingsReady) {
        displayedCanonicalUrlRef.current = '';
        setDisplayedUrl('');
        setIsLoadingCustom(false);
        setCustomLoadFailed(false);
      }
      return cleanupPending;
    }

    // Already confirmed and showing this exact canonical Firestore hero image
    if (displayedCanonicalUrlRef.current === customHeroUrl && retryCount === 0) {
      setIsLoadingCustom(false);
      setCustomLoadFailed(false);
      return cleanupPending;
    }

    // Already verified & decoded earlier in this browser session (e.g., returning from /admin)
    if (isImageVerifiedInSession(customHeroUrl) && retryCount === 0) {
      displayedCanonicalUrlRef.current = customHeroUrl;
      setDisplayedUrl(customHeroUrl);
      setIsLoadingCustom(false);
      setCustomLoadFailed(false);
      return cleanupPending;
    }

    setIsLoadingCustom(true);
    setCustomLoadFailed(false);

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        retryTimer = setTimeout(() => {
          retryTimer = null;
          resolve();
        }, ms);
      });

    const loadWithRetries = async () => {
      const attempts = [
        { url: customHeroUrl, timeoutMs: 12000 },
        { url: customHeroUrl, timeoutMs: 12000 },
        { url: appendCacheBuster(customHeroUrl, Date.now()), timeoutMs: 15000 },
      ];

      for (let i = 0; i < attempts.length; i++) {
        if (cancelled) return;
        const { url, timeoutMs } = attempts[i];
        activePreload = preloadImage(url, timeoutMs);
        try {
          const loadedUrl = await activePreload.promise;
          activePreload = null;
          if (cancelled) return;

          markImageVerifiedInSession(customHeroUrl);
          displayedCanonicalUrlRef.current = customHeroUrl;
          domErrorRetryRef.current = '';
          setDisplayedUrl(loadedUrl);
          setIsLoadingCustom(false);
          setCustomLoadFailed(false);
          return;
        } catch {
          activePreload = null;
          if (cancelled) return;
          if (i < RETRY_DELAYS_MS.length) {
            await wait(RETRY_DELAYS_MS[i]);
          }
        }
      }

      if (!cancelled) {
        // Preserve any previously displayed valid hero image rather than clearing it
        setIsLoadingCustom(false);
        setCustomLoadFailed(true);
      }
    };

    void loadWithRetries();

    return () => {
      cancelled = true;
      cleanupPending();
    };
  }, [customHeroUrl, settingsReady, retryCount]);

  // Auto-recover after transient offline state or background tab sleep
  useEffect(() => {
    if (!customHeroUrl || !customLoadFailed) return;

    const triggerRecovery = () => {
      void refreshSettings();
      setRetryCount((c) => c + 1);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        triggerRecovery();
      }
    };

    window.addEventListener('online', triggerRecovery);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('online', triggerRecovery);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [customHeroUrl, customLoadFailed, refreshSettings]);

  const handleManualRetry = () => {
    domErrorRetryRef.current = '';
    setCustomLoadFailed(false);
    void refreshSettings();
    setRetryCount((c) => c + 1);
  };

  const handleRenderedCustomImgError = () => {
    if (!customHeroUrl) return;
    if (domErrorRetryRef.current !== displayedUrl) {
      domErrorRetryRef.current = displayedUrl;
      displayedCanonicalUrlRef.current = '';
      setRetryCount((c) => c + 1);
      return;
    }
    displayedCanonicalUrlRef.current = '';
    setDisplayedUrl('');
    setCustomLoadFailed(true);
  };

  const latestNotices = notices.slice(0, 3);

  const stats = [
    { label: 'Enrolled Students', value: settings.statsStudents },
    { label: 'Faculty Members', value: settings.statsTeachers },
    { label: 'Academic Programs', value: settings.statsPrograms },
    { label: 'Years of Service', value: settings.statsYears },
  ];

  const hasConfirmedCustomImage = Boolean(displayedUrl);
  const showDefaultBanner = !hasConfirmedCustomImage && settingsReady && !customHeroUrl;
  const showCustomFailureFallback =
    !hasConfirmedCustomImage && Boolean(customHeroUrl) && customLoadFailed && !isLoadingCustom;
  const showInitialShimmer =
    !hasConfirmedCustomImage && !showDefaultBanner && !showCustomFailureFallback;

  return (
    <section id="home" className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Content Column */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-mono tracking-widest uppercase text-[#A8821B] mb-4">
              Intermediate &amp; Higher Secondary Education
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.25rem] font-bold text-[#0F284E] leading-[1.12] tracking-tight mb-5">
              {settings.collegeName}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
              {settings.tagline}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 mb-8">
              <a
                href="#apply"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E] transition-colors whitespace-nowrap min-h-[44px]"
              >
                Apply Now
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="#contact"
                className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-[#0F284E] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap min-h-[44px]"
              >
                Contact Us
              </a>
            </div>

            {/* Direct Contact Strip */}
            <div className="pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
              <a
                href={formatPhoneForTel(settings.phone)}
                className="inline-flex items-center gap-2 hover:text-[#0F284E] transition-colors tabular-nums font-medium"
              >
                <Phone className="w-4 h-4 text-[#C59B27]" />
                {settings.phone}
              </a>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <a
                href={`mailto:${settings.email}`}
                className="inline-flex items-center gap-2 hover:text-[#0F284E] transition-colors font-medium"
              >
                <Mail className="w-4 h-4 text-[#C59B27]" />
                {settings.email}
              </a>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <a
                href={formatWhatsAppUrl(settings.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#0F284E] font-semibold hover:underline underline-offset-4 decoration-[#C59B27]"
              >
                WhatsApp Desk
              </a>
            </div>
          </div>

          {/* Right Campus Photography Frame */}
          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-xl overflow-hidden border border-slate-200 bg-[#0F284E] relative min-h-[280px] sm:min-h-[340px] lg:min-h-[420px]">
              {/* Subtle shimmer while awaiting initial Firestore response or first uncached fetch */}
              {showInitialShimmer && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-br from-[#0F284E] via-[#16396E] to-[#0F284E] animate-pulse"
                />
              )}

              {/* Confirmed dynamic hero image (always full opacity; retained while any replacement preloads) */}
              {hasConfirmedCustomImage && (
                <img
                  src={displayedUrl}
                  alt={`${settings.collegeName} campus courtyard`}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  fetchPriority="high"
                  onError={handleRenderedCustomImgError}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}

              {/* Built-in default banner ONLY when Firestore confirms no custom hero image is saved */}
              {showDefaultBanner &&
                (!defaultLoadFailed ? (
                  <img
                    src={defaultCampusHero}
                    alt={`${settings.collegeName} campus courtyard`}
                    decoding="async"
                    fetchPriority="high"
                    onError={() => setDefaultLoadFailed(true)}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#0F284E] to-[#16396E] text-white">
                    <Building2 className="w-12 h-12 text-[#D8B44A] mb-4" />
                    <p className="font-serif text-xl font-semibold">{settings.collegeName}</p>
                    <p className="text-sm text-slate-300 mt-1">Main Academic Campus Preview</p>
                  </div>
                ))}

              {/* Retry fallback ONLY after all preload attempts fail and no prior image is displayed */}
              {showCustomFailureFallback && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-8 pb-20 text-center bg-gradient-to-br from-[#0F284E] to-[#16396E] text-white">
                  <Building2 className="w-11 h-11 text-[#D8B44A] mb-3" />
                  <p className="font-serif text-lg font-semibold">{settings.collegeName}</p>
                  <p className="text-xs text-slate-300 mt-1 max-w-xs">
                    Campus photograph is temporarily unavailable due to a network interruption.
                  </p>
                  <button
                    type="button"
                    onClick={handleManualRetry}
                    className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-lg transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retry Image
                  </button>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#091830]/90 via-[#091830]/45 to-transparent p-5 sm:p-6 pointer-events-none">
                <p className="text-xs font-mono tracking-wider uppercase text-[#D8B44A]">
                  Admissions &amp; Academic Portal
                </p>
                <p className="text-sm text-white/95 mt-1">
                  FSc Pre-Medical · FSc Pre-Engineering · ICS · I.Com · FA
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Quick Stats Strip */}
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl bg-[#F8FAFC] divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {stats.map((stat) => (
            <div key={stat.label} className="p-6">
              <p className="font-serif text-2xl sm:text-3xl font-bold text-[#0F284E] tabular-nums">
                {stat.value}
              </p>
              <p className="text-xs font-medium text-slate-500 mt-1.5 uppercase tracking-wider">
                {stat.label}
              </p>
            </div>
          ))}
        </div>

        {/* Latest Notices Preview Strip */}
        {latestNotices.length > 0 && (
          <div className="mt-10 pt-8 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <h2 className="font-serif text-lg font-semibold text-[#0F284E]">
                Latest Notices &amp; Announcements
              </h2>
              <a
                href="#notices"
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#0F284E] hover:text-[#A8821B] transition-colors"
              >
                View All Notices
                <ChevronRight className="w-4 h-4" />
              </a>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {latestNotices.map((notice) => (
                <button
                  key={notice.id}
                  type="button"
                  onClick={() => onSelectNotice(notice)}
                  className="text-left p-5 rounded-xl border border-slate-200 bg-white hover:border-[#C59B27] transition-colors group"
                >
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums mb-2">
                    <span>{notice.date}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#A8821B] font-sans font-semibold">
                      {notice.category}
                    </span>
                  </div>
                  <h3 className="font-sans text-sm font-semibold text-[#0F284E] group-hover:text-[#16396E] line-clamp-2 leading-snug">
                    {notice.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                    {notice.summary}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
