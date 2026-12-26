import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Heart, Users, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { haptics } from '../lib/haptics';
import type { Gender, VibeMode } from '../types';

const AVATARS = ['✨', '🦋', '💗', '🔥', '🌙', '👑', '🫶', '🍓', '⚡', '🎧', '🌹', '💫'];

const GENDERS: Array<{ value: Gender; label: string }> = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'non-binary', label: 'Non-binary' },
  { value: 'prefer-not-to-say', label: 'Prefer not to say' },
];

const VIBES: Array<{ value: VibeMode; title: string; subtitle: string; icon: typeof Heart }> = [
  { value: 'best-friend', title: 'Best Friends', subtitle: 'Fun, chaos & real talk', icon: Users },
  { value: 'couple', title: 'Couple', subtitle: 'Sweet, deep & flirty', icon: Heart },
  { value: 'both', title: 'Both Vibes', subtitle: 'Unlock every deck & game', icon: Sparkles },
];

export function OnboardingScreen() {
  const { pendingAuthEmail, completeOnboarding } = useAuth();
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender>('female');
  const [vibeMode, setVibeMode] = useState<VibeMode>('both');
  const [avatarEmoji, setAvatarEmoji] = useState('✨');
  const [busy, setBusy] = useState(false);

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      haptics.warning();
      return;
    }
    setBusy(true);
    haptics.success();
    await completeOnboarding({
      name: name.trim(),
      gender,
      vibeMode,
      avatarEmoji,
    });
    setBusy(false);
  };

  return (
    <div className="scroll-y-smooth flex h-full w-full flex-col px-6 py-8 safe-pt safe-pb">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 text-center"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5CDB8]/14 border border-[#F5CDB8]/22 px-3 py-1 text-[11px] font-semibold text-[#F5CDB8]">
            ALMOST READY
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-[#FAF2EE]">
            Tell us about <span className="rg-text">you</span>
          </h1>
          <p className="mt-1.5 text-xs text-[#B9A8B8]">
            Signed in as {pendingAuthEmail || 'your account'}
          </p>
        </motion.div>

        <motion.form
          onSubmit={handleContinue}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="glass-card rounded-[30px] p-6 space-y-5"
        >
          {/* Avatar picker */}
          <div>
            <label className="mb-2 block text-xs font-medium text-[#D6C6D8]">
              Pick your vibe badge
            </label>
            <div className="flex flex-wrap gap-2">
              {AVATARS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setAvatarEmoji(emoji);
                  }}
                  className={`flex h-10 w-10 items-center justify-center rounded-2xl text-lg transition active:scale-90 ${
                    avatarEmoji === emoji
                      ? 'rg-gradient shadow-lg scale-105'
                      : 'bg-white/6 border border-white/10 hover:bg-white/12'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#D6C6D8]">
              Your Name / Nickname
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ananya, Aarav, Alex"
              maxLength={28}
              required
              className="velvet-input w-full rounded-2xl px-4 py-3.5 text-sm font-medium"
            />
          </div>

          {/* Gender */}
          <div>
            <label className="mb-2 block text-xs font-medium text-[#D6C6D8]">
              Gender
            </label>
            <div className="grid grid-cols-2 gap-2">
              {GENDERS.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setGender(g.value);
                  }}
                  className={`rounded-2xl border px-3 py-2.5 text-xs font-semibold transition active:scale-[0.98] ${
                    gender === g.value
                      ? 'border-[#F5CDB8]/60 bg-[#D98C8E]/24 text-[#FCE4D6]'
                      : 'border-white/10 bg-white/4 text-[#C4B2C4] hover:bg-white/8'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Relationship Vibe */}
          <div>
            <label className="mb-2 block text-xs font-medium text-[#D6C6D8]">
              Who are you playing with?
            </label>
            <div className="space-y-2">
              {VIBES.map((v) => {
                const Icon = v.icon;
                const active = vibeMode === v.value;
                return (
                  <button
                    key={v.value}
                    type="button"
                    onClick={() => {
                      haptics.light();
                      setVibeMode(v.value);
                    }}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition active:scale-[0.99] ${
                      active
                        ? 'border-[#F5CDB8]/60 bg-[#D98C8E]/20'
                        : 'border-white/10 bg-white/4 hover:bg-white/8'
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        active ? 'rg-gradient text-[#1A0E16]' : 'bg-white/8 text-[#D6C6D8]'
                      }`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#FAF2EE]">{v.title}</div>
                      <div className="text-[11px] text-[#B9A8B8]">{v.subtitle}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={busy || name.trim().length < 2}
            className="flex w-full items-center justify-center gap-2 rounded-2xl rg-gradient py-3.5 text-sm font-bold text-[#1A0E16] shadow-[0_12px_30px_-10px_rgba(217,140,142,0.55)] active:scale-[0.98] transition disabled:opacity-50"
          >
            <span>{busy ? 'Setting up...' : 'Enter DuoVibe'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </motion.form>
      </div>
    </div>
  );
}
