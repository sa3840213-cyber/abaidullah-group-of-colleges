import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldAlert } from 'lucide-react';
import { useCollege } from '../../context/CollegeContext';
import { BOOTSTRAP_ADMIN_EMAIL } from '../../lib/firebase';

export const AdminLogin: React.FC = () => {
  const {
    settings,
    firebaseUser,
    isFirebaseAdmin,
    googleAuthLoading,
    authError,
    clearAuthError,
    signInWithGoogle,
    signOutAdmin,
    loginDemoAdmin,
  } = useCollege();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    clearAuthError();
    setLoadingDemo(true);
    try {
      await loginDemoAdmin(username, password);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoadingDemo(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    clearAuthError();
    await signInWithGoogle();
  };

  const displayedError = errorMsg || authError;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto">
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F284E] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to College Website
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-7 sm:p-8 shadow-sm">
          <div className="mb-6">
            <p className="text-xs font-mono tracking-widest uppercase text-[#A8821B] mb-1.5">
              Administration Portal
            </p>
            <h1 className="font-serif text-2xl font-bold text-[#0F284E]">
              {settings.collegeName}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Sign in to manage notices, programs, fees, faculty, gallery, results, and admission inquiries.
            </p>
          </div>

          {firebaseUser && !isFirebaseAdmin && (
            <div className="mb-5 p-4 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 space-y-1">
                <p className="font-semibold">
                  Signed in as {firebaseUser.email}, which is not authorized for Cloud Firestore admin writes.
                </p>
                <p>
                  Sign in with {BOOTSTRAP_ADMIN_EMAIL} for live Firestore admin access, or use the demo credentials below.
                </p>
                <button
                  type="button"
                  onClick={() => signOutAdmin()}
                  className="underline font-semibold mt-1"
                >
                  Switch Google Account
                </button>
              </div>
            </div>
          )}

          {displayedError && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
            >
              {displayedError}
            </div>
          )}

          {/* Google Sign-In for Live Cloud Firestore */}
          <div className="mb-6">
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={googleAuthLoading}
              className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-semibold bg-[#0F284E] text-white rounded-lg hover:bg-[#16396E] disabled:opacity-60 transition-colors min-h-[44px]"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#ffffff"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              {googleAuthLoading ? 'Connecting Google...' : 'Sign in with Google (Cloud Firestore)'}
            </button>
            <p className="text-[11px] text-slate-500 mt-2 text-center">
              Use authorized admin email ({BOOTSTRAP_ADMIN_EMAIL}) for persistent Cloud Firestore writes.
            </p>
          </div>

          <div className="relative flex py-2 items-center mb-6">
            <div className="flex-grow border-t border-slate-200" />
            <span className="shrink mx-3 text-xs text-slate-400 uppercase tracking-wider">
              or demo credentials
            </span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          {/* Demo Username / Password Login */}
          <form onSubmit={handleDemoSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-user"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Username
              </label>
              <input
                id="admin-user"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C59B27]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-pass"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Password
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C59B27]"
              />
            </div>

            <button
              type="submit"
              disabled={loadingDemo}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0F284E] bg-[#F8F1DA] border border-[#C59B27]/50 rounded-lg hover:bg-[#F3E7BE] disabled:opacity-60 transition-colors min-h-[44px]"
            >
              <Lock className="w-4 h-4 text-[#A8821B]" />
              {loadingDemo ? 'Signing in...' : 'Sign in with Demo Credentials'}
            </button>
          </form>

          <div className="mt-5 p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs text-slate-600 leading-relaxed">
            <p className="font-semibold text-[#0F284E] mb-1">Preview Demo Credentials</p>
            <p>
              Username: <code className="font-mono text-[#0F284E]">admin</code> · Password:{' '}
              <code className="font-mono text-[#0F284E]">admin123</code> (changeable inside Settings or via environment variables).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
