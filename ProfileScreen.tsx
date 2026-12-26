import { useState } from 'react';
import { LogOut, ShieldCheck, Save, Sparkles, Database, RotateCcw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { haptics } from '../lib/haptics';
import { storage } from '../lib/storage';
import type { Gender, UserProfile, VibeMode } from '../types';

interface ProfileScreenProps {
  user: UserProfile;
  stats: { questionsSwiped: number; gamesPlayed: number; streakCount: number };
  favoritesCount: number;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

const AVATARS = ['✨', '🦋', '💗', '🔥', '🌙', '👑', '🫶', '🍓', '⚡', '🎧', '🌹', '💫'];

export function ProfileScreen({ user, stats, favoritesCount, onNotify }: ProfileScreenProps) {
  const { updateProfile, signOut, supabaseReady } = useAuth();
  const [name, setName] = useState(user.name);
  const [gender, setGender] = useState<Gender>(user.gender);
  const [vibeMode, setVibeMode] = useState<VibeMode>(user.vibeMode);
  const [avatarEmoji, setAvatarEmoji] = useState(user.avatarEmoji);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (name.trim().length < 2) {
      onNotify('Name must be at least 2 characters.', 'error');
      return;
    }
    setSaving(true);
    haptics.success();
    await updateProfile({ name: name.trim(), gender, vibeMode, avatarEmoji });
    setSaving(false);
    onNotify('Profile updated!', 'success');
  };

  return (
    <div className="scroll-y-smooth h-full px-5 pb-28 safe-pt">
      <div className="mx-auto max-w-md space-y-5">
        <div className="pt-1">
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#E2A198]">
            Your Account
          </p>
          <h1 className="font-display text-2xl font-extrabold text-[#FAF2EE]">Profile</h1>
        </div>

        {/* Identity Card */}
        <div className="glass-card rounded-[28px] p-5 flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl rg-gradient text-3xl shadow-lg">
            {avatarEmoji}
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold text-[#FAF2EE] truncate">{user.name}</h2>
            <p className="text-xs text-[#B9A8B8] truncate">{user.email}</p>
            <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#F5CDB8]/14 px-2.5 py-0.5 text-[10px] font-semibold capitalize text-[#F5CDB8]">
              <Sparkles className="h-3 w-3" />
              {user.gender} · {user.vibeMode.replace('-', ' ')}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="glass-soft rounded-2xl p-3 text-center">
            <div className="font-display text-lg font-extrabold rg-text">{stats.streakCount}d</div>
            <div className="text-[10px] text-[#B9A8B8]">Streak</div>
          </div>
          <div className="glass-soft rounded-2xl p-3 text-center">
            <div className="font-display text-lg font-extrabold rg-text">{favoritesCount}</div>
            <div className="text-[10px] text-[#B9A8B8]">Saved</div>
          </div>
          <div className="glass-soft rounded-2xl p-3 text-center">
            <div className="font-display text-lg font-extrabold rg-text">{stats.gamesPlayed}</div>
            <div className="text-[10px] text-[#B9A8B8]">Played</div>
          </div>
        </div>

        {/* Edit Profile Form */}
        <div className="glass-card rounded-[28px] p-5 space-y-4">
          <h3 className="font-display text-base font-bold text-[#FAF2EE]">Edit Details</h3>

          <div>
            <label className="mb-1.5 block text-xs text-[#C9B8CA]">Avatar</label>
            <div className="flex flex-wrap gap-2">
              {AVATARS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setAvatarEmoji(emoji);
                  }}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl text-base transition ${
                    avatarEmoji === emoji ? 'rg-gradient scale-105' : 'bg-white/6'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#C9B8CA]">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="velvet-input w-full rounded-2xl px-4 py-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#C9B8CA]">Gender</label>
            <div className="grid grid-cols-2 gap-2">
              {(['female', 'male', 'non-binary', 'prefer-not-to-say'] as Gender[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className={`rounded-xl border py-2 text-xs font-semibold capitalize ${
                    gender === g
                      ? 'border-[#F5CDB8]/60 bg-[#D98C8E]/22 text-[#FCE4D6]'
                      : 'border-white/10 bg-white/4 text-[#B9A8B8]'
                  }`}
                >
                  {g.replace(/-/g, ' ')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#C9B8CA]">Default Vibe</label>
            <div className="grid grid-cols-3 gap-2">
              {(['best-friend', 'couple', 'both'] as VibeMode[]).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVibeMode(v)}
                  className={`rounded-xl border py-2 text-[11px] font-semibold capitalize ${
                    vibeMode === v
                      ? 'border-[#F5CDB8]/60 bg-[#D98C8E]/22 text-[#FCE4D6]'
                      : 'border-white/10 bg-white/4 text-[#B9A8B8]'
                  }`}
                >
                  {v.replace('-', ' ')}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="flex w-full items-center justify-center gap-2 rounded-2xl rg-gradient py-3.5 text-sm font-bold text-[#1A0E16] active:scale-[0.98] transition"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        {/* Supabase Status */}
        <div className="glass-soft rounded-[22px] p-4 flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/8 text-[#F5CDB8]">
            {supabaseReady ? <ShieldCheck className="h-4.5 w-4.5" /> : <Database className="h-4.5 w-4.5" />}
          </div>
          <div className="text-xs leading-relaxed text-[#B9A8B8]">
            <div className="font-bold text-[#FAF2EE]">
              {supabaseReady ? 'Supabase Live Sync Connected' : 'Local Preview Mode Active'}
            </div>
            {supabaseReady
              ? 'Email login, Google OAuth, and real-time 2-phone room sync are active.'
              : 'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env (see README.md) to enable live 2-phone rooms & real Google login.'}
          </div>
        </div>

        {/* Reset Game Question History */}
        <button
          type="button"
          onClick={() => {
            haptics.light();
            storage.resetSeenGamePrompts();
            onNotify('Played game question history cleared — ready to replay!', 'success');
          }}
          className="flex w-full items-center justify-center gap-2 rounded-2xl glass-soft py-3 text-xs font-semibold text-[#E2A198] active:scale-[0.98] transition"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Played Game Questions History
        </button>

        {/* Sign Out */}
        <button
          type="button"
          onClick={() => {
            haptics.light();
            signOut();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#F28482]/30 bg-[#F28482]/10 py-3.5 text-sm font-semibold text-[#F9C7C6] active:scale-[0.98] transition"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
