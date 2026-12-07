import React, { useState } from 'react';
import { Lock, ShieldCheck, Smartphone } from 'lucide-react';
import { signInWithGoogle } from '../../lib/firebase';
import { PWAInstallButton } from '../common/PWAWidgets';

export const AuthScreen: React.FC = () => {
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setErrorMsg(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setErrorMsg('Sign-in was cancelled. Tap below whenever you are ready.');
      } else if (msg.includes('popup-blocked')) {
        setErrorMsg('Your browser blocked the sign-in popup. Please allow popups for this site and try again.');
      } else {
        setErrorMsg('Unable to complete Google sign-in right now. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F8FAFC] dark:bg-slate-950 flex flex-col justify-between px-4 py-8 sm:py-12">
      <div className="max-w-md w-full mx-auto my-auto space-y-6">
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#0D9488] flex items-center justify-center text-white font-semibold text-lg">
              LR
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#334155] dark:text-slate-100">
                Life Reset 2027
              </h1>
              <p className="text-base font-medium text-[#0D766E] dark:text-teal-400 mt-1">
                Rebuild. Restore. Rise.
              </p>
              <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">
                Health. Mind. Family. Growth. Independence.
              </p>
            </div>
          </div>

          <p className="text-sm text-[#334155] dark:text-slate-300 leading-relaxed">
            A calm, private space to rebuild sleep, daily routines, family rhythms, and personal well-being—one realistic step at a time.
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 p-3 text-xs text-[#DC2626] dark:text-red-300"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={handleGoogleSignIn}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#0D9488] hover:bg-[#0D766E] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-3 transition-colors"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.47-1.71 4.3-5.27 4.3-3.17 0-5.76-2.62-5.76-5.85s2.59-5.85 5.76-5.85c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.15 14.69 3.2 12.17 3.2 7.21 3.2 3.2 7.21 3.2 12.17s4.01 8.97 8.97 8.97c5.18 0 8.61-3.64 8.61-8.77 0-.59-.06-1.04-.15-1.27z"
              />
            </svg>
            <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
          </button>

          <div className="pt-2 border-t border-[#E2E8F0] dark:border-slate-800 space-y-2.5 text-xs text-[#64748B] dark:text-slate-400">
            <div className="flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
              <span>Private by default—only your verified Google account can read or update your records.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
              <span>Synced securely in Cloud Firestore across your phone, tablet, and desktop.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Smartphone className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
              <span>No separate password required. Full JSON, CSV, ZIP & PDF export included.</span>
            </div>
          </div>
        </div>

        <div className="flex justify-center">
          <div className="w-full max-w-xs">
            <PWAInstallButton />
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-[#64748B] dark:text-slate-500 mt-6">
        Recovery before intensity · Systems before willpower · Consistency before perfection
      </p>
    </div>
  );
};
