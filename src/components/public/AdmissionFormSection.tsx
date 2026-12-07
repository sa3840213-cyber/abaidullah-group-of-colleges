import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, MessageCircle, Send } from 'lucide-react';
import { useCollege } from '../../context/CollegeContext';
import { formatWhatsAppUrl } from '../../lib/urlSafety';
import { FIELD_LIMITS } from '../../types/college';

interface AdmissionFormSectionProps {
  selectedProgram: string;
}

const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const AdmissionFormSection: React.FC<AdmissionFormSectionProps> = ({
  selectedProgram,
}) => {
  const { programs, settings, submitInquiry } = useCollege();

  const [studentName, setStudentName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [program, setProgram] = useState(programs[0]?.title || 'FSc Pre-Medical');
  const [previousMarks, setPreviousMarks] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const formStartedAtRef = useRef<number>(Date.now());

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    if (selectedProgram) {
      setProgram(selectedProgram);
    }
  }, [selectedProgram]);

  const whatsappSummary = [
    `Admission Inquiry — ${settings.collegeName}`,
    `Student Name: ${studentName || '[Not entered]'}`,
    `Father Name: ${fatherName || '[Not entered]'}`,
    `Phone: ${phone || '[Not entered]'}`,
    `Email: ${email || '[Not provided]'}`,
    `Program: ${program || '[Not selected]'}`,
    `Previous Marks: ${previousMarks || '[Not provided]'}`,
    message ? `Message: ${message}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const whatsappHref = formatWhatsAppUrl(settings.whatsappNumber, whatsappSummary);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmittedSuccess(false);

    if (studentName.trim().length < 2) {
      setErrorMsg('Please enter the student full name (at least 2 characters).');
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phone.trim().length < 5 || phoneDigits.length < 7) {
      setErrorMsg('Please enter a valid contact phone number (at least 7 digits).');
      return;
    }
    if (email.trim() && !SIMPLE_EMAIL_REGEX.test(email.trim())) {
      setErrorMsg('Please enter a valid email address or leave the field blank.');
      return;
    }

    setSubmitting(true);
    try {
      await submitInquiry({
        type: 'admission',
        studentName: studentName.trim(),
        fatherName: fatherName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        program: program.trim(),
        previousMarks: previousMarks.trim(),
        message: message.trim(),
        website,
        formStartedAt: formStartedAtRef.current,
      });
      setSubmittedSuccess(true);
      setStudentName('');
      setFatherName('');
      setPhone('');
      setEmail('');
      setPreviousMarks('');
      setMessage('');
      setWebsite('');
      formStartedAtRef.current = Date.now();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not submit inquiry right now. Please try again or send via WhatsApp.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="apply" className="py-16 lg:py-20 bg-[#F8FAFC] border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Guidance Column */}
          <div className="lg:col-span-5">
            <p className="text-xs font-mono tracking-widest uppercase text-[#A8821B] mb-2">
              05. Online Registration
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F284E] mb-4">
              Admission Inquiry Form
            </h2>
            <p className="text-base text-slate-600 leading-relaxed mb-6">
              Complete this online form to register your admission inquiry. Submissions are stored directly in the college database for review by the admissions office, or you can send the same details instantly on WhatsApp.
            </p>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
                  Admissions Helpline
                </p>
                <p className="font-mono text-base font-semibold text-[#0F284E] tabular-nums mt-1">
                  {settings.phone}
                </p>
              </div>
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
                  Official Email
                </p>
                <p className="text-sm font-medium text-[#0F284E] mt-1">
                  {settings.email}
                </p>
              </div>
            </div>
          </div>

          {/* Right Form Column */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            {submittedSuccess && (
              <div
                role="status"
                className="mb-6 p-4 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start gap-3"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-emerald-900">
                    Admission inquiry submitted successfully
                  </p>
                  <p className="text-xs text-emerald-800 mt-1">
                    Your application details have been recorded. Our admissions office will contact you on the provided phone number.
                  </p>
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Spam honeypot field — hidden from visitors and screen readers */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="adm-website">Website</label>
                <input
                  id="adm-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="adm-student-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    Student Full Name *
                  </label>
                  <input
                    id="adm-student-name"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.inquiryName}
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Muhammad Ali"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C59B27] focus:border-[#0F284E]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="adm-father-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    Father / Guardian Name *
                  </label>
                  <input
                    id="adm-father-name"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.inquiryName}
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                    placeholder="e.g. Tariq Mahmood"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C59B27] focus:border-[#0F284E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="adm-phone"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    Phone / WhatsApp Number *
                  </label>
                  <input
                    id="adm-phone"
                    type="tel"
                    required
                    maxLength={FIELD_LIMITS.phone}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 3XX XXXXXXX"
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C59B27] focus:border-[#0F284E]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="adm-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="adm-email"
                    type="email"
                    maxLength={FIELD_LIMITS.email}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C59B27] focus:border-[#0F284E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="adm-program"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    Desired Program *
                  </label>
                  <select
                    id="adm-program"
                    value={program}
                    onChange={(e) => setProgram(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#C59B27] focus:border-[#0F284E]"
                  >
                    {programs.map((p) => (
                      <option key={p.id} value={p.title}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="adm-marks"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    Previous Marks (Matric / O-Level)
                  </label>
                  <input
                    id="adm-marks"
                    type="text"
                    maxLength={60}
                    value={previousMarks}
                    onChange={(e) => setPreviousMarks(e.target.value)}
                    placeholder="e.g. 945 / 1100"
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C59B27] focus:border-[#0F284E]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="adm-message"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  Additional Message or Questions
                </label>
                <textarea
                  id="adm-message"
                  rows={3}
                  maxLength={FIELD_LIMITS.inquiryMessage}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Optional notes regarding morning/evening shift or scholarship inquiry..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C59B27] focus:border-[#0F284E]"
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E] disabled:opacity-60 transition-colors min-h-[44px]"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Submitting...' : 'Submit Admission Inquiry'}
                </button>

                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#0F284E] bg-[#F8F1DA] border border-[#C59B27]/50 rounded-lg hover:bg-[#F3E7BE] transition-colors min-h-[44px]"
                >
                  <MessageCircle className="w-4 h-4 text-[#A8821B]" />
                  Send Same Details via WhatsApp
                </a>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};
