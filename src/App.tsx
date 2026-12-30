import { AppLock } from './components/AppLock';
import './components/Settings';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Wifi, Smartphone } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AmbientBackground } from './components/AmbientBackground';
import { BottomNav } from './components/BottomNav';
import { Toast } from './components/Toast';
import { ModalSheet } from './components/ModalSheet';
import { AuthScreen } from './screens/AuthScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { HomeScreen } from './screens/HomeScreen';
import { QuestionsScreen } from './screens/QuestionsScreen';
import { GamesScreen } from './screens/GamesScreen';
import { RoomScreen } from './screens/RoomScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { Reactions } from './components/Extras';
import { CloudSync } from './components/Memories';
import { Notifier } from './components/Friends';
import { useBackButton } from './lib/backButton';
import { storage } from './lib/storage';
import { roomService } from './lib/roomService';
import { haptics } from './lib/haptics';
import { GAMES } from './data/games';
import type {
  Audience,
  GameRoom,
  GameType,
  QuestionItem,
  RelationshipMode,
  TabId,
  ToastMessage,
} from './types';

function DuoVibeShell() {
  const { user, needsOnboarding, loading } = useAuth();
  const [tab, setTab] = useState<TabId>('home');
  const [questionAudience, setQuestionAudience] = useState<Audience>('female-bff');
  const [favorites, setFavorites] = useState<QuestionItem[]>(() => storage.getFavorites());
  const [customQuestions, setCustomQuestions] = useState<QuestionItem[]>(() => storage.getCustomQuestions());
  const [stats, setStats] = useState(() => storage.getStats());
  const [activeRoom, setActiveRoom] = useState<GameRoom | null>(() => storage.getActiveRoom());
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Create-room bottom sheet
  const [createOpen, setCreateOpen] = useState(false);
  const [customQSheetOpen, setCustomQSheetOpen] = useState(false);
  const [selectedGame, setSelectedGame] = useState<GameType>('guess-my-vibe');
  const [relMode, setRelMode] = useState<RelationshipMode>('couple');
  const [roundCount, setRoundCount] = useState(8);
  const [playMode, setPlayMode] = useState<'online' | 'pass-and-play'>('online');
  const [partnerName, setPartnerName] = useState('');
  const [creatingRoom, setCreatingRoom] = useState(false);

  const lastBackPressRef = useRef<number>(0);

  // All five pages sit side by side, so there is never a blank screen between them
  const touchRef = useRef<{ x: number; y: number } | null>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<TabId[]>(['home']);
  const order: TabId[] = ['home', 'games', 'questions', 'room', 'profile'];
  const place = (dx: number) => {
    const current = order.indexOf(tab);
    Array.from(pagesRef.current?.children || []).forEach((node, i) => {
      const page = node as HTMLElement;
      const offset = i - current;
      page.style.transition = dx ? 'none' : 'translate .25s ease-out, visibility .25s';
      page.style.translate = offset === 0 && !dx ? 'none' : `calc(${offset * 100}% + ${dx}px)`;
      page.style.visibility = offset === 0 || (dx && Math.abs(offset) === 1) ? 'visible' : 'hidden';
    });
  };
  useLayoutEffect(() => place(0));
  useEffect(() => {
    window.dispatchEvent(new Event('duovibe-tab'));
    if (trailRef.current[trailRef.current.length - 1] !== tab) trailRef.current.push(tab);
  }, [tab]);

  const onTouchStart = (e: React.TouchEvent) => {
    const el = e.target as HTMLElement;
    // Leave cards, side-scrolling rows, typing boxes and pop-ups alone
    const skip =
      e.touches.length > 1 ||
      !e.currentTarget.contains(el) ||
      el.closest('[data-noswipe], .no-scrollbar, .fixed, input, textarea, select');
    touchRef.current = skip ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  // The pages follow your finger
  const onTouchMove = (e: React.TouchEvent<HTMLElement>) => {
    const start = touchRef.current;
    if (!start) return;
    const dx = e.touches[0].clientX - start.x;
    const dy = e.touches[0].clientY - start.y;
    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.5) place(dx);
  };

  const onTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    place(0);
    const start = touchRef.current;
    touchRef.current = null;
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const next = order[order.indexOf(tab) + (dx < 0 ? 1 : -1)];
    if (next) setTab(next);
  };

  const notify = useCallback((message: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}_${Math.random()}`;
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 2600);
  }, []);

  // Configure native Android status bar
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
      StatusBar.setBackgroundColor({ color: '#0D0A12' }).catch(() => {});
    }
  }, []);

  // Keep Supabase live room synced in real time
  useEffect(() => {
    if (!activeRoom || activeRoom.playMode !== 'online' || activeRoom.id.startsWith('room_')) {
      return;
    }
    const unsub = roomService.subscribeToRoom(activeRoom.id, (fresh) => {
      setActiveRoom(fresh);
    });
    return unsub;
  }, [activeRoom?.id, activeRoom?.playMode]);

  // Unified Android hardware back button + gesture back controller
  useBackButton(() => {
    // go to the page you were on before
    if (trailRef.current.length > 1) {
      trailRef.current.pop();
      setTab(trailRef.current[trailRef.current.length - 1]);
      return true;
    }
    if (createOpen) {
      setCreateOpen(false);
      return true;
    }
    if (customQSheetOpen) {
      setCustomQSheetOpen(false);
      return true;
    }
    if (tab !== 'home') {
      setTab('home');
      return true;
    }
    const now = Date.now();
    if (now - lastBackPressRef.current < 2000) {
      return false; // allow native exit
    }
    lastBackPressRef.current = now;
    notify('Press back again to exit DuoVibe', 'info');
    return true;
  });

  const handleToggleFavorite = useCallback((q: QuestionItem) => {
    setFavorites((prev) => {
      const exists = prev.some((item) => item.id === q.id);
      const next = exists ? prev.filter((item) => item.id !== q.id) : [q, ...prev];
      storage.setFavorites(next);
      return next;
    });
  }, []);

  const handleAddCustom = useCallback((q: QuestionItem) => {
    setCustomQuestions((prev) => {
      const next = [q, ...prev];
      storage.setCustomQuestions(next);
      return next;
    });
  }, []);

  const handleRemoveCustom = useCallback((id: string) => {
    setCustomQuestions((prev) => {
      const next = prev.filter((q) => q.id !== id);
      storage.setCustomQuestions(next);
      return next;
    });
  }, []);

  const openCreateModal = (gameType: GameType = 'guess-my-vibe') => {
    const meta = GAMES.find((g) => g.id === gameType);
    setSelectedGame(gameType);
    setRoundCount(meta?.defaultRounds || 8);
    setCreateOpen(true);
  };

  const handleCreateRoom = async () => {
    if (!user) return;
    setCreatingRoom(true);
    haptics.medium();
    try {
      const created = await roomService.createRoom({
        host: user,
        gameType: selectedGame,
        relationshipMode: relMode,
        totalRounds: roundCount,
        playMode,
        partnerName: playMode === 'pass-and-play' ? partnerName.trim() || 'Bestie' : undefined,
      });
      setActiveRoom(created);
      setCreateOpen(false);
      setTab('room');
      haptics.success();
      notify(
        playMode === 'pass-and-play'
          ? 'Pass & Play room started!'
          : `Room ${created.code} created! Share the code.`,
        'success',
      );
    } catch (err) {
      haptics.warning();
      notify(err instanceof Error ? err.message : 'Could not create room.', 'error');
    } finally {
      setCreatingRoom(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4">
        <img src="/icon.svg" alt="" className="splash-logo h-28 w-28 rounded-[28px]" />
        <div className="splash-logo font-display text-3xl font-extrabold rg-text">DuoVibe</div>
      </div>
    );
  }

  if (!user && !needsOnboarding) {
    return (
      <div className="relative h-full w-full overflow-hidden">
        <AmbientBackground />
        <Toast toast={toast} />
        <AuthScreen onNotify={notify} />
      </div>
    );
  }

  if (needsOnboarding || !user) {
    return (
      <div className="relative h-full w-full overflow-hidden">
        <AmbientBackground />
        <Toast toast={toast} />
        <OnboardingScreen />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <AmbientBackground />
      <Toast toast={toast} />

      <main className="relative h-full w-full overflow-hidden" ref={pagesRef}
        onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={() => { touchRef.current = null; place(0); }}>
        {order.map((id) => (
          <div key={id} className="absolute inset-0">
            {((tab: TabId) => (
              <>
          {tab === 'home' && (
            <HomeScreen
              user={user}
              stats={stats}
              favoritesCount={favorites.length}
              activeRoom={activeRoom}
              onNavigate={setTab}
              onOpenQuestions={(aud) => {
                setQuestionAudience(aud);
                setTab('questions');
              }}
              onLaunchGame={openCreateModal}
              onOpenJoinRoom={() => setTab('room')}
            />
          )}

          {tab === 'games' && <GamesScreen onSelectGame={openCreateModal} />}

          {tab === 'questions' && (
            <QuestionsScreen
              initialAudience={questionAudience}
              favorites={favorites}
              customQuestions={customQuestions}
              onToggleFavorite={handleToggleFavorite}
              onAddCustom={handleAddCustom}
              onRemoveCustom={handleRemoveCustom}
              onSwiped={() => setStats(storage.getStats())}
              onNotify={notify}
              sheetOpen={customQSheetOpen}
              setSheetOpen={setCustomQSheetOpen}
            />
          )}

          {tab === 'room' && (
            <RoomScreen
              user={user}
              room={activeRoom}
              onRoomChange={(next) => {
                setActiveRoom(next);
                storage.setActiveRoom(next);
                setStats(storage.getStats());
              }}
              onOpenCreate={openCreateModal}
              onNotify={notify}
              onFinishExit={() => setTab('games')}
            />
          )}

          {tab === 'profile' && (
            <ProfileScreen
              user={user}
              stats={stats}
              favoritesCount={favorites.length}
              onNotify={notify}
            />
          )}
              </>
            ))(id)}
          </div>
        ))}
      </main>

      {tab === 'room' && activeRoom?.playMode === 'online' && <Reactions roomId={activeRoom.id} />}

      <Notifier onNotify={notify} />
      <CloudSync />
      <AppLock />

      <BottomNav
        active={tab}
        onChange={setTab}
        hasActiveRoom={Boolean(activeRoom && activeRoom.status !== 'finished')}
      />

      {/* Create Game Room Modal Sheet */}
      <ModalSheet
        open={createOpen}
        title="Launch Game Room"
        subtitle="Set up your match & invite your best friend or partner"
        onClose={() => setCreateOpen(false)}
      >
        <div className="space-y-4">
          {/* Game picker */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#D6C6D8]">Choose Game</label>
            <div className="grid grid-cols-2 gap-2">
              {GAMES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setSelectedGame(g.id);
                    setRoundCount(g.defaultRounds);
                  }}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                    selectedGame === g.id
                      ? 'border-[#F5CDB8]/65 bg-[#D98C8E]/24 text-[#FCE4D6]'
                      : 'border-white/10 bg-white/4 text-[#C4B2C4]'
                  }`}
                >
                  {g.shortTitle}
                </button>
              ))}
            </div>
          </div>

          {/* Play mode */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#D6C6D8]">Play Mode</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPlayMode('online')}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold ${
                  playMode === 'online'
                    ? 'rg-gradient border-transparent text-[#1A0E16]'
                    : 'border-white/10 bg-white/4 text-[#C4B2C4]'
                }`}
              >
                <Wifi className="h-3.5 w-3.5" />
                2 Phones (Code)
              </button>
              <button
                type="button"
                onClick={() => setPlayMode('pass-and-play')}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold ${
                  playMode === 'pass-and-play'
                    ? 'rg-gradient border-transparent text-[#1A0E16]'
                    : 'border-white/10 bg-white/4 text-[#C4B2C4]'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Same Phone
              </button>
            </div>
          </div>

          {playMode === 'pass-and-play' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#D6C6D8]">
                Partner / Bestie Name
              </label>
              <input
                type="text"
                value={partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
                placeholder="e.g. Riya or Kabir"
                className="velvet-input w-full rounded-2xl px-4 py-3 text-sm"
              />
            </div>
          )}

          {/* Relationship Vibe */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#D6C6D8]">Question Vibe</label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['couple', 'Couple'],
                  ['female-bff', 'Female Bestie'],
                  ['male-bff', 'Male Bestie'],
                  ['mixed', 'All Friends'],
                ] as Array<[RelationshipMode, string]>
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setRelMode(mode)}
                  className={`rounded-xl border py-2 text-xs font-semibold ${
                    relMode === mode
                      ? 'border-[#F5CDB8]/65 bg-[#D98C8E]/24 text-[#FCE4D6]'
                      : 'border-white/10 bg-white/4 text-[#C4B2C4]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Round count */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#D6C6D8]">Rounds</label>
            <div className="grid grid-cols-3 gap-2">
              {[5, 8, 12].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setRoundCount(num)}
                  className={`rounded-xl border py-2 text-xs font-bold ${
                    roundCount === num
                      ? 'border-[#F5CDB8]/65 bg-[#D98C8E]/24 text-[#FCE4D6]'
                      : 'border-white/10 bg-white/4 text-[#C4B2C4]'
                  }`}
                >
                  {num} Rounds
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={creatingRoom}
            onClick={handleCreateRoom}
            className="w-full rounded-2xl rg-gradient py-3.5 text-sm font-bold text-[#1A0E16] shadow-[0_12px_30px_-10px_rgba(217,140,142,0.55)] active:scale-[0.98] transition disabled:opacity-60"
          >
            {creatingRoom
              ? 'Creating room...'
              : playMode === 'online'
                ? 'Create Room & Get Code'
                : 'Start Pass & Play Now'}
          </button>
        </div>
      </ModalSheet>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <DuoVibeShell />
    </AuthProvider>
  );
}
