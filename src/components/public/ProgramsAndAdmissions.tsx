import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { useCollege } from '../../context/CollegeContext';

interface ProgramsAndAdmissionsProps {
  onSelectProgramForApply: (programTitle: string) => void;
}

export const ProgramsAndAdmissions: React.FC<ProgramsAndAdmissionsProps> = ({
  onSelectProgramForApply,
}) => {
  const { programs, fees, settings } = useCollege();

  return (
    <>
      {/* Courses & Programs Section */}
      <section id="programs" className="py-16 lg:py-20 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-mono tracking-widest uppercase text-[#A8821B] mb-2">
              03. Academic Offerings
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F284E] mb-3">
              Courses &amp; Intermediate Programs
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Structured two-year intermediate tracks aligned with board examination syllabi. Program details and eligibility criteria are managed from the Admin Panel.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {programs.map((program) => (
              <article
                key={program.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-[#C59B27] transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-mono mb-3">
                    <span className="font-semibold text-[#A8821B]">{program.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{program.duration}</span>
                  </div>
                  <h3 className="font-serif text-xl font-bold text-[#0F284E] mb-2">
                    {program.title}
                  </h3>
                  <p className="text-xs font-medium text-slate-500 mb-3">
                    Eligibility: {program.eligibility}
                  </p>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {program.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  <a
                    href="#apply"
                    onClick={() => onSelectProgramForApply(program.title)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F284E] hover:text-[#A8821B] transition-colors"
                  >
                    Apply for {program.code}
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Admissions Process & Fee Structure */}
      <section id="admissions" className="py-16 lg:py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-mono tracking-widest uppercase text-[#A8821B] mb-2">
              04. Enrollment Guide
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F284E] mb-3">
              Admissions &amp; Fee Structure
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Follow the four-step enrollment sequence below. Fee figures displayed here are sample placeholders and can be updated anytime in the Admin Panel.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-14">
            {/* Step-by-Step Process */}
            <div className="lg:col-span-7 bg-[#F8FAFC] border border-slate-200 rounded-xl p-7">
              <h3 className="font-serif text-xl font-semibold text-[#0F284E] mb-5">
                Step-by-Step Admission Process
              </h3>
              <ol className="space-y-4">
                {settings.admissionSteps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-4">
                    <span className="font-mono text-sm font-semibold text-[#A8821B] tabular-nums shrink-0 mt-0.5">
                      0{idx + 1}.
                    </span>
                    <span className="text-sm sm:text-base text-slate-700 leading-relaxed">
                      {step}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Required Documents */}
            <div className="lg:col-span-5 bg-[#0F284E] text-white rounded-xl p-7">
              <h3 className="font-serif text-xl font-semibold text-white mb-5">
                Required Documents
              </h3>
              <ul className="space-y-3">
                {settings.requiredDocuments.map((docItem, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-slate-200 leading-relaxed">
                    <Check className="w-4 h-4 text-[#D8B44A] shrink-0 mt-1" />
                    <span>{docItem}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Fee Structure Table */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <h3 className="font-serif text-2xl font-semibold text-[#0F284E]">
                Fee Structure (Sample Figures)
              </h3>
              <p className="text-xs text-slate-500">
                Sample placeholder fees — editable in Admin Panel
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <th className="py-3.5 px-5">Program</th>
                    <th className="py-3.5 px-5">Admission Fee</th>
                    <th className="py-3.5 px-5">Monthly Tuition</th>
                    <th className="py-3.5 px-5">Annual Charges</th>
                    <th className="py-3.5 px-5">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {fees.map((fee) => (
                    <tr key={fee.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-5 font-semibold text-[#0F284E]">
                        {fee.programTitle}
                      </td>
                      <td className="py-4 px-5 font-mono tabular-nums text-slate-700">
                        {fee.admissionFee}
                      </td>
                      <td className="py-4 px-5 font-mono tabular-nums text-slate-700">
                        {fee.tuitionFeePerMonth}
                      </td>
                      <td className="py-4 px-5 font-mono tabular-nums text-slate-700">
                        {fee.annualCharges}
                      </td>
                      <td className="py-4 px-5 text-slate-500">
                        {fee.notes || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
