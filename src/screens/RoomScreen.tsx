import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  KeyRound,
  Plus,
  Play,
  Users,
  Check,
  Sparkles,
  Trophy,
  LogOut,
  ArrowRight,
  Clock,
  Smartphone,
  Wifi,
} from 'lucide-react';
import { GAMES } from '../data/games';
import { InviteCodeCard } from '../components/InviteCodeCard';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { normalizeCode, roomService } from '../lib/roomService';
import { haptics } from '../lib/haptics';
import type { GameRoom, GameType, UserProfile } from '../types';

interface RoomScreenProps {
  user: UserProfile;
  room: GameRoom | null;
  onRoomChange: (room: GameRoom | null) => void;
  onOpenCreate: (gameType?: GameType) => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
  onFinishExit: () => void;
}

export function RoomScreen({
  user,
  room,
  onRoomChange,
  onOpenCreate,
  onNotify,
  onFinishExit,
}: RoomScreenProps) {
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);

  // Per-round interactive state
  const [selfPick, setSelfPick] = useState<string>('');
  const [guessPick, setGuessPick] = useState<string>('');
  const [sliderSelf, setSliderSelf] = useState<number>(7);
  const [sliderGuess, setSliderGuess] = useState<number>(7);
  const [passTurnIndex, setPassTurnIndex] = useState<0 | 1>(0);
  const [privacyShield, setPrivacyShield] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Reset per-round selections when round changes
  useEffect(() => {
    setSelfPick('');
    setGuessPick('');
    setSliderSelf(7);
    setSliderGuess(7);
    setPassTurnIndex(0);
    setPrivacyShield(false);
  }, [room?.id, room?.currentRound]);

  // Trigger subtle celebration when revealed
  useEffect(() => {
    if (room?.status === 'revealed') {
      haptics.success();
      setConfetti(true);
      const t = window.setTimeout(() => setConfetti(false), 1100);
      return () => window.clearTimeout(t);
    }
  }, [room?.status, room?.currentRound]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoining(true);
    haptics.light();
    try {
      const joined = await roomService.joinRoomByCode(joinCode, user);
      onRoomChange(joined);
      setJoinCode('');
      haptics.success();
      onNotify(`Joined room ${joined.code}!`, 'success');
    } catch (err) {
      haptics.warning();
      onNotify(err instanceof Error ? err.message : 'Could not join room.', 'error');
    } finally {
      setJoining(false);
    }
  };

  // ==================== NO ACTIVE ROOM VIEW ====================
  if (!room) {
    return (
      <div className="scroll-y-smooth h-full px-5 pb-28 safe-pt">
        <div className="mx-auto max-w-md space-y-5">
          <div className="pt-1">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#E2A198]">
              Multiplayer Sync
            </p>
            <h1 className="font-display text-2xl font-extrabold text-[#FAF2EE]">
              Game Room
            </h1>
            <p className="mt-1 text-xs text-[#B9A8B8]">
              Create a room and share the code, or join your best friend / partner’s room right now.
            </p>
          </div>

          {/* Join by Code Card */}
          <form onSubmit={handleJoin} className="glass-card rounded-[28px] p-5 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F5CDB8]/14 text-[#F5CDB8]">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-[#FAF2EE]">
                  Join with Invitation Code
                </h2>
                <p className="text-[11px] text-[#B9A8B8]">Enter the 6-character code from your host</p>
              </div>
            </div>
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(normalizeCode(e.target.value))}
              placeholder="A B 7 K 9 P"
              maxLength={6}
              className="velvet-input w-full rounded-2xl py-3.5 text-center font-display text-2xl font-extrabold tracking-[0.28em] uppercase"
            />
            <button
              type="submit"
              disabled={joining || joinCode.length < 6}
              className="w-full rounded-2xl rg-gradient py-3.5 text-sm font-bold text-[#1A0E16] active:scale-[0.98] transition disabled:opacity-50"
            >
              {joining ? 'Joining...' : 'Join Room'}
            </button>
          </form>

          {/* Create New Room Card */}
          <div className="glass-card rounded-[28px] p-5 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl rg-gradient text-[#1A0E16]">
                <Plus className="h-5 w-5" strokeWidth={2.5} />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-[#FAF2EE]">
                  Create a New Room
                </h2>
                <p className="text-[11px] text-[#B9A8B8]">Pick any game &amp; get an instant invite code</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  haptics.medium();
                  onOpenCreate('guess-my-vibe');
                }}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#F5CDB8]/24 bg-white/6 py-3 text-xs font-bold text-[#FAF2EE] active:scale-[0.97] transition"
              >
                <Wifi className="h-3.5 w-3.5 text-[#F5CDB8]" />
                Online Room
              </button>
              <button
                type="button"
                onClick={() => {
                  haptics.medium();
                  onOpenCreate('this-or-that');
                }}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#F5CDB8]/24 bg-white/6 py-3 text-xs font-bold text-[#FAF2EE] active:scale-[0.97] transition"
              >
                <Smartphone className="h-3.5 w-3.5 text-[#F5CDB8]" />
                Pass &amp; Play
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const gameMeta = GAMES.find((g) => g.id === room.gameType) || GAMES[0];
  const currentRound = room.rounds[room.currentRound];
  const roundAnswers = room.answers[room.currentRound] || {};
  const isPassPlay = room.playMode === 'pass-and-play';
  const activePlayer = isPassPlay ? room.players[passTurnIndex] : room.players.find((p) => p.id === user.id) || room.players[0];
  const partnerPlayer = room.players.find((p) => p.id !== activePlayer?.id);
  const myAnswer = activePlayer ? roundAnswers[activePlayer.id] : undefined;

  const handleLeave = () => {
    haptics.light();
    onRoomChange(null);
    onFinishExit();
  };

  const handleStartGame = async () => {
    haptics.success();
    try {
      const started = await roomService.startGame(room);
      onRoomChange(started);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not start game.', 'error');
    }
  };

  const handleAddDemoPartner = async () => {
    haptics.medium();
    const updated = await roomService.addDemoPartner(
      room,
      room.relationshipMode === 'male-bff' ? 'Aarav' : 'Aria',
      room.relationshipMode === 'male-bff' ? 'male' : 'female',
    );
    onRoomChange(updated);
    onNotify(`${updated.players[1].name} joined your preview room!`, 'success');
  };

  const handleLockAnswer = async () => {
    if (!currentRound || !activePlayer) return;

    let finalSelf = selfPick;
    let finalGuess = guessPick;

    if (currentRound.kind === 'slider-guess') {
      finalSelf = String(sliderSelf);
      finalGuess = String(sliderGuess);
    }

    if (!finalSelf) {
      haptics.warning();
      onNotify('Choose your answer first!', 'error');
      return;
    }
    if (currentRound.kind === 'choice-guess' && !finalGuess) {
      haptics.warning();
      onNotify('Now guess what your partner picked!', 'error');
      return;
    }

    setSubmitting(true);
    haptics.medium();
    try {
      const updated = await roomService.submitAnswer(
        room,
        activePlayer.id,
        finalSelf,
        finalGuess || undefined,
      );
      onRoomChange(updated);

      // In Pass & Play, hand phone smoothly to Player 2
      if (isPassPlay && updated.status === 'playing' && passTurnIndex === 0) {
        setSelfPick('');
        setGuessPick('');
        setPrivacyShield(true);
      }

      // Solo demo partner auto-picks if user added a preview bot
      if (
        !isPassPlay &&
        updated.status === 'playing' &&
        partnerPlayer?.id === 'demo_partner'
      ) {
        window.setTimeout(async () => {
          const opts = currentRound.options;
          const pSelf = opts[Math.floor(Math.random() * opts.length)];
          const pGuess = opts[Math.floor(Math.random() * opts.length)];
          const afterPartner = await roomService.submitAnswer(
            updated,
            'demo_partner',
            pSelf,
            currentRound.kind === 'choice-guess' || currentRound.kind === 'slider-guess' ? pGuess : undefined,
          );
          onRoomChange(afterPartner);
        }, 1200);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to submit answer.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextRound = async () => {
    haptics.light();
    try {
      const next = await roomService.nextRound(room);
      onRoomChange(next);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not advance round.', 'error');
    }
  };

  // ==================== LOBBY (WAITING) ====================
  if (room.status === 'waiting') {
    return (
      <div className="scroll-y-smooth h-full px-5 pb-28 safe-pt">
        <div className="mx-auto max-w-md space-y-5">
          <div className="flex items-center justify-between pt-1">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#E2A198]">
                Room Lobby
              </p>
              <h1 className="font-display text-2xl font-extrabold text-[#FAF2EE]">
                {gameMeta.title}
              </h1>
            </div>
            <button
              type="button"
              onClick={handleLeave}
              className="flex h-10 w-10 items-center justify-center rounded-2xl glass-soft text-[#D6C6D8]"
              aria-label="Leave room"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>

          <InviteCodeCard code={room.code} gameTitle={gameMeta.title} onNotify={onNotify} />

          {/* Players in room */}
          <div className="glass-card rounded-[26px] p-5 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[#D6C6D8]">
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-[#F5CDB8]" />
                Players ({room.players.length}/2)
              </span>
              <span className="text-[#F5CDB8]">{room.totalRounds} Rounds</span>
            </div>

            {room.players.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-2xl bg-white/6 border border-white/10 p-3"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#D98C8E]/20 text-lg">
                    {p.avatarEmoji}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-[#FAF2EE]">
                      {p.name} {p.isHost && <span className="text-[10px] text-[#F5CDB8]">· Host</span>}
                    </div>
                    <div className="text-[11px] capitalize text-[#B9A8B8]">{p.gender}</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                  <Check className="h-3 w-3" /> Ready
                </span>
              </div>
            ))}

            {room.players.length < 2 && (
              <div className="rounded-2xl border border-dashed border-[#F5CDB8]/28 bg-white/2 p-4 text-center">
                <div className="inline-flex items-center gap-2 text-xs text-[#C4B2C4]">
                  <Clock className="h-3.5 w-3.5 text-[#E2A198] animate-pulse" />
                  Waiting for your bestie or partner to enter code <strong className="text-[#F5CDB8]">{room.code}</strong>
                </div>
                <button
                  type="button"
                  onClick={handleAddDemoPartner}
                  className="mt-3 rounded-xl bg-white/8 border border-white/12 px-3.5 py-2 text-[11px] font-semibold text-[#F5CDB8] hover:bg-white/12 active:scale-95 transition"
                >
                  + Test Solo with Preview Partner
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={room.players.length < 2}
            onClick={handleStartGame}
            className="flex w-full items-center justify-center gap-2 rounded-2xl rg-gradient py-4 text-sm font-bold text-[#1A0E16] shadow-[0_14px_34px_-12px_rgba(217,140,142,0.6)] active:scale-[0.98] transition disabled:opacity-45"
          >
            <Play className="h-4 w-4 fill-current" />
            {room.players.length < 2 ? 'Waiting for 2nd Player...' : 'Start Game Together'}
          </button>
        </div>
      </div>
    );
  }

  // ==================== FINISHED SUMMARY ====================
  if (room.status === 'finished') {
    const [p1, p2] = room.players;
    const maxScore = Math.max(100, room.totalRounds * 125);
    const total = (p1?.score || 0) + (p2?.score || 0);
    const syncPct = Math.min(99, Math.max(48, Math.round((total / (maxScore * 1.4)) * 100)));
    const winner = p1 && p2 ? (p1.score === p2.score ? null : p1.score > p2.score ? p1 : p2) : p1;

    return (
      <div className="scroll-y-smooth h-full px-5 pb-28 safe-pt">
        <ConfettiBurst active />
        <div className="mx-auto max-w-md flex flex-col justify-center min-h-[75vh] space-y-5">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-card rounded-[32px] p-7 text-center space-y-5"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl rg-gradient text-[#1A0E16] shadow-xl">
              <Trophy className="h-8 w-8" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#E2A198]">
                Game Complete
              </p>
              <h1 className="mt-1 font-display text-3xl font-extrabold rg-text">
                {syncPct}% Vibe Sync!
              </h1>
              <p className="mt-1 text-xs text-[#B9A8B8]">
                {winner ? `${winner.name} wins this match 🏆` : "It's an iconic tie! 🫶"}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {room.players.map((p) => (
                <div key={p.id} className="rounded-2xl bg-white/6 border border-white/10 p-4">
                  <div className="text-2xl">{p.avatarEmoji}</div>
                  <div className="mt-1 text-sm font-bold text-[#FAF2EE]">{p.name}</div>
                  <div className="font-display text-2xl font-extrabold rg-text mt-0.5">{p.score}</div>
                  <div className="text-[10px] text-[#B9A8B8]">points</div>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  haptics.medium();
                  onOpenCreate(room.gameType);
                }}
                className="w-full rounded-2xl rg-gradient py-3.5 text-sm font-bold text-[#1A0E16] active:scale-[0.98] transition"
              >
                Play Another Round
              </button>
              <button
                type="button"
                onClick={handleLeave}
                className="w-full rounded-2xl glass-soft py-3.5 text-sm font-semibold text-[#FAF2EE] active:scale-[0.98] transition"
              >
                Back to Games Hub
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  // ==================== PASS & PLAY PRIVACY SHIELD ====================
  if (isPassPlay && privacyShield && room.status === 'playing') {
    const nextPlayer = room.players[1];
    return (
      <div className="flex h-full items-center justify-center px-6 pb-20 safe-pt">
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card w-full max-w-md rounded-[32px] p-8 text-center space-y-5"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#D98C8E]/22 text-3xl">
            {nextPlayer?.avatarEmoji || '🫶'}
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#E2A198]">
              Pass the Phone
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-[#FAF2EE]">
              Hand to {nextPlayer?.name || 'Player 2'}
            </h2>
            <p className="mt-2 text-xs text-[#B9A8B8]">
              Player 1’s answer is safely locked &amp; hidden! Tap below when only {nextPlayer?.name} is looking.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics.medium();
              setPassTurnIndex(1);
              setPrivacyShield(false);
            }}
            className="w-full rounded-2xl rg-gradient py-4 text-sm font-bold text-[#1A0E16] active:scale-[0.98] transition"
          >
            I’m {nextPlayer?.name} — Show My Turn
          </button>
        </motion.div>
      </div>
    );
  }

  // ==================== REVEALED STATE ====================
  if (room.status === 'revealed' && currentRound) {
    const [p1, p2] = room.players;
    const a1 = p1 ? roundAnswers[p1.id] : undefined;
    const a2 = p2 ? roundAnswers[p2.id] : undefined;
    const isExactMatch = a1 && a2 && a1.selfAnswer === a2.selfAnswer;

    return (
      <div className="scroll-y-smooth h-full px-5 pb-28 safe-pt">
        <ConfettiBurst active={confetti} />
        <div className="mx-auto max-w-md space-y-4">
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#F5CDB8]">
              Round {room.currentRound + 1} of {room.totalRounds} · Reveal
            </span>
            <span className="rounded-full glass-soft px-3 py-1 text-[11px] font-bold text-[#FAF2EE]">
              {room.code}
            </span>
          </div>

          {/* Score bar */}
          <div className="grid grid-cols-2 gap-2.5">
            {room.players.map((p) => (
              <div key={p.id} className="glass-soft flex items-center justify-between rounded-2xl px-3.5 py-2.5">
                <span className="t
