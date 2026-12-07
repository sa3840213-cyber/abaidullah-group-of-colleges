import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useCollege } from '../../context/CollegeContext';

const PRIMARY_NAV = [
  { label: 'About', href: '#about' },
  { label: 'Programs', href: '#programs' },
  { label: 'Admissions', href: '#admissions' },
  { label: 'Notices', href: '#notices' },
  { label: 'Contact', href: '#contact' },
];

const ALL_MOBILE_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About College', href: '#about' },
  { label: "Principal's Message", href: '#principal' },
  { label: 'Courses & Programs', href: '#programs' },
  { label: 'Admissions & Fee Structure', href: '#admissions' },
  { label: 'Online Admission Form', href: '#apply' },
  { label: 'Notices & News', href: '#notices' },
  { label: 'Results & Date Sheets', href: '#results' },
  { label: 'Faculty', href: '#faculty' },
  { label: 'Campus Gallery', href: '#gallery' },
  { label: 'Contact Us', href: '#contact' },
];

export const Navbar: React.FC = () => {
  const { settings } = useCollege();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Wordmark */}
        <a
          href="#home"
          className="font-serif text-base sm:text-lg font-bold tracking-tight text-[#0F284E] whitespace-nowrap shrink-0 truncate max-w-[230px] sm:max-w-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27] rounded"
        >
          {settings.collegeName}
        </a>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          {PRIMARY_NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-[#0F284E] hover:underline underline-offset-4 decoration-[#C59B27] decoration-2 transition-colors whitespace-nowrap shrink-0 py-1"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 Primary CTA + Mobile Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#apply"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold tracking-wide bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            Apply Now
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-200 text-[#0F284E] hover:bg-slate-50 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 shadow-lg max-h-[80vh] overflow-y-auto">
          <nav
            aria-label="Mobile navigation"
            className="max-w-7xl mx-auto px-4 py-4 grid grid-cols-1 gap-1"
          >
            {ALL_MOBILE_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F284E] rounded-lg transition-colors"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-3 mt-2 border-t border-slate-200 flex items-center justify-between gap-3">
              <a
                href="#apply"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center px-4 py-2.5 text-sm font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E] transition-colors"
              >
                Apply Now
              </a>
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="px-4 py-2.5 text-sm font-medium text-[#0F284E] border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Admin Panel
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
