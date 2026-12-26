import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { haptics } from '../lib/haptics';
import { validateEmail } from '../lib/supabase';

interface AuthScreenProps {
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export function AuthScreen({ onNotify }: AuthScreenProps) {
  const { signInWithEmail, signUpWithEmail, signInWithGoogle, supabaseReady } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmed = email.trim();

    if (!validateEmail(trimmed)) {
      haptics.warning();
      setErrorMsg('Please enter a valid email ID (e.g. you@gmail.com).');
      return;
    }
    if (password.length < 6) {
      haptics.warning();
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setBusy(true);
    haptics.light();
    const res =
      mode === 'signup'
        ? await signUpWithEmail(trimmed, password)
        : await signInWithEmail(trimmed, password);
    setBusy(false);

    if (!res.ok) {
      haptics.warning();
      setErrorMsg(res.message || 'Authentication failed. Please try again.');
      return;
    }

    if (res.message) {
      onNotify(res.message, 'info');
    } else {
      haptics.success();
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setBusy(true);
    haptics.light();
    const res = await signInWithGoogle();
    setBusy(false);
    if (!res.ok) {
      haptics.warning();
      setErrorMsg(res.message || 'Google login failed.');
    } else if (res.message) {
      onNotify(res.message, 'info');
    }
  };

  return (
    <div className="scroll-y-smooth flex h-full w-full flex-col justify-between px-6 py-8 safe-pt safe-pb">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        {/* Brand mark */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mb-8 text-center"
        >
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-[22px] rg-gradient shadow-[0_14px_38px_-10px_rgba(217,140,142,0.65)] animate-float-slow">
            <Sparkles className="h-8 w-8 text-[#1A0E16]" strokeWidth={2.2} />
          </div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight">
            <span className="rg-text">DuoVibe</span>
          </h1>
          <p className="mt-2 text-sm text-[#C4B2C4]">
            Play live guessing games & unlock unlimited questions for your best friend or partner
          </p>
        </motion.div>

        {/* Auth Glass Card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08 }}
          className="glass-card rounded-[30px] p-6"
        >
          {/* Toggle pill */}
          <div className="mb-5 grid grid-cols-2 rounded-2xl bg-black/28 p-1 border border-white/8">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMsg(null);
              }}
              className={`rounded-xl py-2.5 text-sm font-semibold transition-all ${
                mode === 'signup'
                  ? 'rg-gradient text-[#1A0E16] shadow-md'
                  : 'text-[#B9A8B8] hover:text-white'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`rounded-xl py-2.5 text-sm font-semibold transition-all ${
                mode === 'login'
                  ? 'rg-gradient text-[#1A0E16] shadow-md'
                  : 'text-[#B9A8B8] hover:text-white'
              }`}
            >
              Sign In
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#D6C6D8]">
                Valid Email ID
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C89DA3]" />
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="velvet-input w-full rounded-2xl py-3.5 pl-10 pr-4 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#D6C6D8]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C89DA3]" />
                <input
                  type={showPass ? 'text' : 'password'}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="velvet-input w-full rounded-2xl py-3.5 pl-10 pr-11 text-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#B9A8B8] hover:text-white p-1"
                  aria-label="Toggle password visibility"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-[#F28482]/35 bg-[#F28482]/12 px-3.5 py-2.5 text-xs text-[#F9C7C6]">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-2xl rg-gradient py-3.5 text-sm font-bold text-[#1A0E16] shadow-[0_12px_30px_-10px_rgba(217,140,142,0.55)] active:scale-[0.98] transition disabled:opacity-60"
            >
              <span>{busy ? 'Please wait...' : mode === 'signup' ? 'Continue with Email' : 'Sign In'}</span>
              {!busy && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          {/* Divider */}
          <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-widest text-[#9C8BA0]">
            <span className="h-px flex-1 bg-white/10" />
            or
            <span className="h-px flex-1 bg-white/10" />
          </div>

          {/* Google Login Button */}
          <button
            type="button"
            disabled={busy}
            onClick={handleGoogle}
            className="flex w-full items-center justify-center gap-3 rounded-2xl border border-[#F5CDB8]/22 bg-white/7 py-3.5 text-sm font-semibold text-[#FAF2EE] hover:bg-white/12 active:scale-[0.98] transition disabled:opacity-60"
          >
            <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 5.04c1.68 0 3.19.58 4.38 1.71l3.28-3.28C17.68 1.62 15.08.5 12 .5 7.31.5 3.26 3.19 1.29 7.1l3.84 2.98C6.04 7.34 8.77 5.04 12 5.04z"
              />
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.46a5.52 5.52 0 0 1-2.4 3.63l3.7 2.87c2.16-1.99 3.73-4.93 3.73-8.53z"
              />
              <path
                fill="#FBBC05"
                d="M5.13 14.92A7.18 7.18 0 0 1 4.75 12c0-1.01.18-1.99.38-2.92L1.29 6.1A11.49 11.49 0 0 0 .5 12c0 2.09.5 4.06 1.38 5.8l3.25-2.88z"
              />
              <path
                fill="#34A853"
                d="M12 23.5c3.1 0 5.71-1.03 7.61-2.79l-3.7-2.87c-1.03.69-2.34 1.1-3.91 1.1-3.23 0-5.96-2.3-6.87-5.04L1.88 16.8C3.85 20.81 7.61 23.5 12 23.5z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>
        </motion.div>

        {/* Status badge */}
        <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-[#A997AE]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#D98C8E]" />
          {supabaseReady ? (
            <span>Secured with Supabase Email & Google Auth</span>
          ) : (
            <span>Instant preview mode · Add Supabase keys for live sync</span>
          )}
        </div>
      </div>
    </div>
  );
}
