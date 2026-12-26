import { Capacitor } from '@capacitor/core';
import { Clipboard } from '@capacitor/clipboard';
import { Share } from '@capacitor/share';
import { Copy, Share2, Sparkles } from 'lucide-react';
import { haptics } from '../lib/haptics';

interface InviteCodeCardProps {
  code: string;
  gameTitle: string;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

export function InviteCodeCard({ code, gameTitle, onNotify }: InviteCodeCardProps) {
  const formatted = `${code.slice(0, 3)} ${code.slice(3)}`;

  const handleCopy = async () => {
    haptics.light();
    try {
      if (Capacitor.isNativePlatform()) {
        await Clipboard.write({ string: code });
      } else {
        await navigator.clipboard.writeText(code);
      }
      onNotify(`Invite code ${code} copied!`, 'success');
    } catch {
      onNotify(`Code: ${code}`, 'info');
    }
  };

  const handleShare = async () => {
    haptics.medium();
    const text = `Join my ${gameTitle} room on DuoVibe! ✨\nInvite code: ${code}`;
    try {
      if (Capacitor.isNativePlatform()) {
        await Share.share({
          title: 'Join me on DuoVibe',
          text,
          dialogTitle: 'Share room code',
        });
      } else if (navigator.share) {
        await navigator.share({ title: 'Join me on DuoVibe', text });
      } else {
        await navigator.clipboard.writeText(text);
        onNotify('Invite message copied — paste it to your bestie!', 'success');
      }
    } catch {
      // user cancelled share sheet
    }
  };

  return (
    <div className="glass-card rounded-[26px] p-5 text-center relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#F5CDB8]/60 to-transparent" />
      <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F5CDB8]/14 px-3 py-1 text-[11px] font-semibold text-[#F5CDB8]">
        <Sparkles className="h-3 w-3" />
        ROOM INVITE CODE
      </div>
      <div className="mt-3 font-display text-4xl font-extrabold tracking-[0.22em] rg-text select-text">
        {formatted}
      </div>
      <p className="mt-2 text-xs text-[#B9A8B8]">
        Send this code so both of you can play simultaneously
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center justify-center gap-2 rounded-2xl bg-white/8 border border-[#F5CDB8]/18 py-2.5 text-sm font-semibold text-[#FAF2EE] active:scale-[0.97] transition"
        >
          <Copy className="h-4 w-4 text-[#F5CDB8]" />
          Copy Code
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="flex items-center justify-center gap-2 rounded-2xl rg-gradient py-2.5 text-sm font-bold text-[#1A0E16] active:scale-[0.97] transition"
        >
          <Share2 className="h-4 w-4" />
          Share Invite
        </button>
      </div>
    </div>
  );
}
