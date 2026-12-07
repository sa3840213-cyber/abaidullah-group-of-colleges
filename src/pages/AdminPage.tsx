import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Database,
  ExternalLink,
  FileSpreadsheet,
  GraduationCap,
  Image,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useCollege } from '../context/CollegeContext';
import { AdminLogin } from '../components/admin/AdminLogin';
import {
  FacultyManager,
  FeesManager,
  NoticesManager,
  ProgramsManager,
  ResultsManager,
} from '../components/admin/AdminCatalogManagers';
import { AdminGalleryManager } from '../components/admin/AdminGalleryManager';
import { AdminHeroSettings } from '../components/admin/AdminHeroSettings';
import {
  AdminPrincipalAndAboutManager,
  AdminSettingsManager,
} from '../components/admin/AdminSettingsAndPrincipal';
import { AdminInquiriesManager } from '../components/admin/AdminInquiriesManager';

type AdminTab =
  | 'dashboard'
  | 'hero'
  | 'inquiries'
  | 'notices'
  | 'programs'
  | 'fees'
  | 'faculty'
  | 'gallery'
  | 'results'
  | 'principal'
  | 'settings';

export const AdminPage: React.FC = () => {
  const {
    isAdminAuthenticated,
    storageMode,
    firebaseUser,
    demoUsername,
    googleAuthLoading,
    authError,
    clearAuthError,
    signInWithGoogle,
    signOutAdmin,
    seedSampleDataToFirestore,
    notices,
    programs,
    faculty,
    inquiries,
    results,
    gallery,
    settings,
  } = useCollege();

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);

  if (!isAdminAuthenticated) {
    return <AdminLogin />;
  }

  const unreadAdmissionsCount = inquiries.filter(
    (i) => i.type === 'admission' && i.status === 'unread'
  ).length;
  const totalUnreadCount = inquiries.filter((i) => i.status === 'unread').length;

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    count?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'hero', label: 'Homepage Hero Settings', icon: Image },
    {
      id: 'inquiries',
      label: 'Inquiries',
      icon: Inbox,
      count: totalUnreadCount > 0 ? totalUnreadCount : undefined,
    },
    { id: 'notices', label: 'Notices & News', icon: Bell },
    { id: 'programs', label: 'Courses & Programs', icon: BookOpen },
    { id: 'fees', label: 'Fee Structure', icon: FileSpreadsheet },
    { id: 'faculty', label: 'Faculty', icon: Users },
    { id: 'gallery', label: 'Gallery & AI Studio', icon: Image },
    { id: 'results', label: 'Results & Date Sheets', icon: GraduationCap },
    { id: 'principal', label: "Principal's Message", icon: UserCheck },
    { id: 'settings', label: 'College Settings', icon: Settings },
  ];

  const handleSelectTab = (id: AdminTab) => {
    setActiveTab(id);
    setSidebarOpen(false);
  };

  const handleSeedFirestore = async () => {
    setSeeding(true);
    try {
      await seedSampleDataToFirestore();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Sidebar (Desktop & Mobile Drawer) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0F284E] text-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between">
          <div className="min-w-0">
            <p className="font-serif text-sm font-bold text-white truncate">
              {settings.collegeName}
            </p>
            <p className="text-[11px] font-mono text-[#D8B44A]">Admin Console</p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? 'bg-white/15 text-white font-semibold'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0 text-[#D8B44A]" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span className="font-mono text-[11px] text-[#D8B44A] tabular-nums">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2.5 text-xs">
          <div className="text-slate-300">
            <p className="font-medium text-white truncate">
              {firebaseUser?.email || `Demo: ${demoUsername || 'admin'}`}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {storageMode === 'firestore'
                ? 'Live Cloud Firestore'
                : 'Preview Browser Cache'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => signOutAdmin()}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-[#0F284E]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm font-medium text-slate-600">
              Admin <span className="text-slate-400">/</span>{' '}
              <span className="text-[#0F284E] font-semibold">
                {navItems.find((n) => n.id === activeTab)?.label}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            {storageMode === 'preview-local' && (
              <button
                type="button"
                disabled={googleAuthLoading}
                onClick={() => void signInWithGoogle()}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F284E] bg-[#F8F1DA] border border-[#C59B27]/50 rounded-lg hover:bg-[#F3E7BE] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5 text-[#A8821B]" />
                {googleAuthLoading ? 'Connecting Google...' : 'Connect Google for Cloud Firestore'}
              </button>
            )}
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E] transition-colors whitespace-nowrap"
            >
              View Public Site
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        {/* Viewport Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {authError && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-900 flex items-start justify-between gap-4"
            >
              <p className="leading-relaxed">{authError}</p>
              <button
                type="button"
                onClick={clearAuthError}
                aria-label="Dismiss authentication message"
                className="p-1 text-red-700 hover:text-red-900 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-serif text-3xl font-bold text-[#0F284E]">
                    Administration Dashboard
                  </h1>
                  <p className="text-sm text-slate-600 mt-1">
                    Changes saved here update the public website immediately.
                  </p>
                </div>

                {storageMode === 'firestore' && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeedFirestore}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-slate-300 bg-white text-[#0F284E] rounded-lg hover:bg-slate-50"
                  >
                    <Database className="w-4 h-4 text-[#A8821B]" />
                    {seeding ? 'Syncing...' : 'Reset / Seed Sample Data in Firestore'}
                  </button>
                )}
              </div>

              {storageMode === 'preview-local' && (
                <div className="p-4 rounded-xl bg-[#F8F1DA]/60 border border-[#C59B27]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-xs text-[#0F284E] leading-relaxed">
                    <p className="font-semibold">
                      Demo Browser Preview Mode Active
                    </p>
                    <p className="text-slate-700 mt-0.5">
                      Edits appear immediately on the public site and save to this browser&apos;s preview cache. Connect Google Sign-In (<span className="font-mono">sa3840213@gmail.com</span>) to persist changes directly in Cloud Firestore across all devices.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={googleAuthLoading}
                    onClick={() => void signInWithGoogle()}
                    className="shrink-0 px-4 py-2 text-xs font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E] disabled:opacity-60"
                  >
                    {googleAuthLoading ? 'Connecting...' : 'Connect Google Account'}
                  </button>
                </div>
              )}

              {/* Requested Dashboard Counts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <button
                  type="button"
                  onClick={() => setActiveTab('notices')}
                  className="text-left bg-white border border-slate-200 rounded-xl p-6 hover:border-[#C59B27] transition-colors"
                >
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
                    Active Notices
                  </p>
                  <p className="font-serif text-3xl font-bold text-[#0F284E] tabular-nums mt-2">
                    {notices.length}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('programs')}
                  className="text-left bg-white border border-slate-200 rounded-xl p-6 hover:border-[#C59B27] transition-colors"
                >
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
                    Courses &amp; Programs
                  </p>
                  <p className="font-serif text-3xl font-bold text-[#0F284E] tabular-nums mt-2">
                    {programs.length}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('faculty')}
                  className="text-left bg-white border border-slate-200 rounded-xl p-6 hover:border-[#C59B27] transition-colors"
                >
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
                    Faculty Members
                  </p>
                  <p className="font-serif text-3xl font-bold text-[#0F284E] tabular-nums mt-2">
                    {faculty.length}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('inquiries')}
                  className="text-left bg-white border border-slate-200 rounded-xl p-6 hover:border-[#C59B27] transition-colors"
                >
                  <p className="text-xs font-mono uppercase tracking-wider text-[#A8821B]">
                    New Admission Inquiries
                  </p>
                  <p className="font-serif text-3xl font-bold text-[#0F284E] tabular-nums mt-2">
                    {unreadAdmissionsCount}
                  </p>
                </button>
              </div>

              {/* Secondary Overview Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <p className="text-xs font-mono uppercase text-slate-500">
                    Gallery Photos
                  </p>
                  <p className="font-serif text-2xl font-bold text-[#0F284E] tabular-nums mt-1">
                    {gallery.length}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('gallery')}
                    className="text-xs font-semibold text-[#A8821B] hover:underline mt-3"
                  >
                    Open Gallery &amp; 1K/2K/4K Studio &rarr;
                  </button>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <p className="text-xs font-mono uppercase text-slate-500">
                    Results &amp; Date Sheets
                  </p>
                  <p className="font-serif text-2xl font-bold text-[#0F284E] tabular-nums mt-1">
                    {results.length}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('results')}
                    className="text-xs font-semibold text-[#A8821B] hover:underline mt-3"
                  >
                    Manage Examination Records &rarr;
                  </button>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <p className="text-xs font-mono uppercase text-slate-500">
                    Total Inquiries
                  </p>
                  <p className="font-serif text-2xl font-bold text-[#0F284E] tabular-nums mt-1">
                    {inquiries.length}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('inquiries')}
                    className="text-xs font-semibold text-[#A8821B] hover:underline mt-3"
                  >
                    Review Admissions &amp; Messages &rarr;
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'hero' && <AdminHeroSettings />}
          {activeTab === 'inquiries' && <AdminInquiriesManager />}
          {activeTab === 'notices' && <NoticesManager />}
          {activeTab === 'programs' && <ProgramsManager />}
          {activeTab === 'fees' && <FeesManager />}
          {activeTab === 'faculty' && <FacultyManager />}
          {activeTab === 'gallery' && <AdminGalleryManager />}
          {activeTab === 'results' && <ResultsManager />}
          {activeTab === 'principal' && <AdminPrincipalAndAboutManager />}
          {activeTab === 'settings' && <AdminSettingsManager />}
        </main>
      </div>
    </div>
  );
};
