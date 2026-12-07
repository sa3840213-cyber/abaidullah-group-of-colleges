import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useCollege } from '../../context/CollegeContext';
import {
  formatPhoneForTel,
  formatWhatsAppUrl,
  sanitizeHref,
  sanitizeMapEmbedUrl,
} from '../../lib/urlSafety';
import { FIELD_LIMITS } from '../../types/college';

const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const ContactAndFooter: React.FC = () => {
  const { settings, submitInquiry } = useCollege();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const formStartedAtRef = useRef<number>(Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const safeMapEmbed = sanitizeMapEmbedUrl(settings.mapEmbedUrl);
  const safeMapLink = sanitizeHref(settings.mapLinkUrl);
  const safeFacebook = sanitizeHref(settings.facebookUrl);
  const safeInstagram = sanitizeHref(settings.instagramUrl);
  const safeYoutube = sanitizeHref(settings.youtubeUrl);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccess(false);

    if (name.trim().length < 2) {
      setErrorMsg('Please enter your name (at least 2 characters).');
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phone.trim().length < 5 || phoneDigits.length < 7) {
      setErrorMsg('Please enter a valid phone number (at least 7 digits).');
      return;
    }
    if (email.trim() && !SIMPLE_EMAIL_REGEX.test(email.trim())) {
      setErrorMsg('Please enter a valid email address or leave the field blank.');
      return;
    }
    if (message.trim().length < 2) {
      setErrorMsg('Please enter a short message before sending.');
      return;
    }

    setSubmitting(true);
    try {
      await submitInquiry({
        type: 'contact',
        studentName: name.trim(),
        fatherName: '',
        phone: phone.trim(),
        email: email.trim(),
        program: 'General Contact Inquiry',
        previousMarks: '',
        message: message.trim(),
        website,
        formStartedAt: formStartedAtRef.current,
      });
      setSuccess(true);
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
      setWebsite('');
      formStartedAtRef.current = Date.now();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to send message right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Contact Section */}
      <section id="contact" className="py-16 lg:py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-mono tracking-widest uppercase text-[#A8821B] mb-2">
              10. Campus Helpdesk
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F284E] mb-3">
              Contact &amp; Location
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Reach the campus administration office by phone, WhatsApp, email, or submit a direct inquiry below.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Left Info & Map */}
            <div className="lg:col-span-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <a
                  href={formatPhoneForTel(settings.phone)}
                  className="p-5 rounded-xl border border-slate-200 bg-[#F8FAFC] hover:border-[#C59B27] transition-colors"
                >
                  <Phone className="w-5 h-5 text-[#A8821B] mb-2" />
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
                    Phone
                  </p>
                  <p className="text-sm font-mono font-semibold text-[#0F284E] tabular-nums mt-1">
                    {settings.phone}
                  </p>
                </a>

                <a
                  href={formatWhatsAppUrl(settings.whatsappNumber)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-5 rounded-xl border border-slate-200 bg-[#F8FAFC] hover:border-[#C59B27] transition-colors"
                >
                  <MessageCircle className="w-5 h-5 text-[#A8821B] mb-2" />
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
                    WhatsApp
                  </p>
                  <p className="text-sm font-mono font-semibold text-[#0F284E] tabular-nums mt-1">
                    {settings.phone}
                  </p>
                </a>

                <a
                  href={`mailto:${settings.email}`}
                  className="p-5 rounded-xl border border-slate-200 bg-[#F8FAFC] hover:border-[#C59B27] transition-colors"
                >
                  <Mail className="w-5 h-5 text-[#A8821B] mb-2" />
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
                    Email
                  </p>
                  <p className="text-sm font-semibold text-[#0F284E] mt-1 break-all">
                    {settings.email}
                  </p>
                </a>

                <div className="p-5 rounded-xl border border-slate-200 bg-[#F8FAFC]">
                  <Clock className="w-5 h-5 text-[#A8821B] mb-2" />
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
                    Working Hours
                  </p>
                  <p className="text-sm font-medium text-[#0F284E] mt-1">
                    {settings.workingHours}
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-xl border border-slate-200 bg-[#F8FAFC] flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#A8821B] shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
                    Campus Address
                  </p>
                  <p className="text-sm font-medium text-[#0F284E] mt-1">
                    {settings.address}
                  </p>
                  {safeMapLink && (
                    <a
                      href={safeMapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A8821B] hover:underline mt-2"
                    >
                      Open Location in Google Maps
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {/* Embedded Google Map or Editable Placeholder */}
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-[#F8FAFC] h-64">
                {safeMapEmbed ? (
                  <iframe
                    title={`${settings.collegeName} Google Maps Location`}
                    src={safeMapEmbed}
                    className="w-full h-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                    <MapPin className="w-8 h-8 text-[#A8821B] mb-2" />
                    <p className="font-serif text-base font-semibold text-[#0F284E]">
                      Google Maps Embed Placeholder
                    </p>
                    <p className="text-xs text-slate-500 max-w-sm mt-1 leading-relaxed">
                      Paste your Google Maps embed URL in Admin Panel &rarr; Settings to display an interactive campus map here.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Right Contact Form */}
            <div className="lg:col-span-6 bg-[#F8FAFC] border border-slate-200 rounded-xl p-6 sm:p-8">
              <h3 className="font-serif text-2xl font-bold text-[#0F284E] mb-2">
                Send a Message
              </h3>
              <p className="text-sm text-slate-600 mb-6">
                Questions about admissions, scholarships, or campus visits? Write to us below.
              </p>

              {success && (
                <div
                  role="status"
                  className="mb-5 p-4 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start gap-3"
                >
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <p className="text-sm text-emerald-900 font-medium">
                    Message sent. Thank you for contacting {settings.collegeName}.
                  </p>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="mb-5 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
                >
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleContactSubmit} className="space-y-4">
                {/* Spam honeypot field — hidden from visitors and screen readers */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="contact-website">Website</label>
                  <input
                    id="contact-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    Your Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.inquiryName}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C59B27]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                    >
                      Phone Number *
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      required
                      maxLength={FIELD_LIMITS.phone}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+92 3XX XXXXXXX"
                      className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C59B27]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      maxLength={FIELD_LIMITS.email}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C59B27]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    maxLength={FIELD_LIMITS.inquiryMessage}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write your question or inquiry..."
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C59B27]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E] disabled:opacity-60 transition-colors min-h-[44px]"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0F284E] text-slate-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/10">
            <div className="md:col-span-5">
              <p className="font-serif text-xl font-bold text-white mb-2">
                {settings.collegeName}
              </p>
              <p className="text-sm text-slate-300 leading-relaxed max-w-md mb-4">
                {settings.tagline}
              </p>
              <div className="space-y-1.5 text-sm">
                <p>
                  Phone:{' '}
                  <a
                    href={formatPhoneForTel(settings.phone)}
                    className="text-white hover:text-[#D8B44A] font-mono tabular-nums"
                  >
                    {settings.phone}
                  </a>
                </p>
                <p>
                  Email:{' '}
                  <a
                    href={`mailto:${settings.email}`}
                    className="text-white hover:text-[#D8B44A]"
                  >
                    {settings.email}
                  </a>
                </p>
                <p className="text-slate-400">{settings.address}</p>
              </div>
            </div>

            <div className="md:col-span-4">
              <p className="text-xs font-mono uppercase tracking-wider text-[#D8B44A] mb-3">
                Quick Links
              </p>
              <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm">
                <a href="#about" className="hover:text-white transition-colors">
                  About
                </a>
                <a href="#principal" className="hover:text-white transition-colors">
                  Principal&apos;s Message
                </a>
                <a href="#programs" className="hover:text-white transition-colors">
                  Programs
                </a>
                <a href="#admissions" className="hover:text-white transition-colors">
                  Admissions &amp; Fees
                </a>
                <a href="#notices" className="hover:text-white transition-colors">
                  Notices &amp; News
                </a>
                <a href="#results" className="hover:text-white transition-colors">
                  Results &amp; Date Sheets
                </a>
                <a href="#faculty" className="hover:text-white transition-colors">
                  Faculty
                </a>
                <a href="#gallery" className="hover:text-white transition-colors">
                  Gallery
                </a>
              </div>
            </div>

            <div className="md:col-span-3 flex flex-col justify-between">
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-[#D8B44A] mb-3">
                  Administration
                </p>
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-white/10 text-white border border-white/20 rounded-lg hover:bg-white/20 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-[#D8B44A]" />
                  Open Admin Panel
                </Link>
              </div>

              {(safeFacebook || safeInstagram || safeYoutube) && (
                <div className="flex flex-wrap items-center gap-4 mt-6 text-xs">
                  {safeFacebook && (
                    <a
                      href={safeFacebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-300 hover:text-white"
                    >
                      Facebook
                    </a>
                  )}
                  {safeInstagram && (
                    <a
                      href={safeInstagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-300 hover:text-white"
                    >
                      Instagram
                    </a>
                  )}
                  {safeYoutube && (
                    <a
                      href={safeYoutube}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-300 hover:text-white"
                    >
                      YouTube
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
            <p>
              &copy; {new Date().getFullYear()} {settings.collegeName}. All rights reserved.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#16396E] border border-[#C59B27]/40 rounded text-[#F8F1DA] font-medium">
              Preview version — Sample content for principal review
            </div>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Button */}
      <a
        href={formatWhatsAppUrl(settings.whatsappNumber)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#15803D] text-white shadow-lg hover:bg-[#166534] transition-colors text-xs font-semibold min-h-[44px]"
      >
        <MessageCircle className="w-5 h-5" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </>
  );
};
