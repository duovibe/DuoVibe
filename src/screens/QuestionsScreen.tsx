import { Send } from 'lucide-react';
import { BondPicker, getBond } from '../components/Bond';
import { markSeen, seenQuestions } from '../data/unlimitedGenerator';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  RotateCcw,
  Heart,
  Copy,
  Share2,
  ArrowRight,
  Plus,
  Infinity as InfinityIcon,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Clipboard } from '@capacitor/clipboard';
import { Share } from '@capacitor/share';
import { CURATED_QUESTIONS } from '../data/questions';
import { generateUnlimitedQuestions } from '../data/unlimitedGenerator';
import { SwipeCard } from '../components/SwipeCard';
import { ModalSheet } from '../components/ModalSheet';
import { storage } from '../lib/storage';
import { haptics } from '../lib/haptics';
import type { Audience, QuestionCategory, QuestionItem } from '../types';

import { Friends, type Friend } from '../components/Friends';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

interface QuestionsScreenProps {
  initialAudience: Audience;
  favorites: QuestionItem[];
  customQuestions: QuestionItem[];
  onToggleFavorite: (q: QuestionItem) => void;
  onAddCustom: (q: QuestionItem) => void;
  onRemoveCustom: (id: string) => void;
  onSwiped: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
  sheetOpen: boolean;
  setSheetOpen: (open: boolean) => void;
}

type DeckTab = Audience | 'saved';

const TABS: Array<{ id: DeckTab; label: string }> = [
  { id: 'mixed-bff', label: 'Besties' },
  { id: 'female-bff', label: 'For Her' },
  { id: 'male-bff', label: 'For Him' },
  { id: 'couple', label: 'Couples' },
  { id: 'deep', label: 'Deep' },
  { id: 'saved', label: 'Saved' },
];

const CATEGORIES: QuestionCategory[] = [
  'All',
  'Fun',
  'Deep',
  'Flirty',
  'Memories',
  'Hot Takes',
  'Dreams',
  'Childhood',
  'Secret',
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function QuestionsScreen({
  initialAudience,
  favorites,
  customQuestions,
  onToggleFavorite,
  onAddCustom,
  onRemoveCustom,
  onSwiped,
  onNotify,
  sheetOpen,
  setSheetOpen,
}: QuestionsScreenProps) {
  const [friend, setFriend] = useState<Friend | null>(null);
  const [tab, setTab] = useState<DeckTab>(getBond() || initialAudience);
  const [bond, setBond] = useState(getBond());
  const [category, setCategory] = useState<QuestionCategory>('All');
  const [deck, setDeck] = useState<QuestionItem[]>([]);
  const [index, setIndex] = useState(0);
  const [generatedCount, setGeneratedCount] = useState(0);
  const seenTextsRef = useRef<Set<string>>(new Set());

  // Custom question form state
  const [customText, setCustomText] = useState('');
  const [customAudience, setCustomAudience] = useState<Audience>(initialAudience);
  const [customCategory, setCustomCategory] = useState<Exclude<QuestionCategory, 'All'>>('Fun');

  useEffect(() => {
    setTab(initialAudience);
  }, [initialAudience]);

  const buildDeck = useCallback(
    (targetTab: DeckTab, targetCategory: QuestionCategory) => {
      if (targetTab === 'saved') return;
      const used = seenQuestions();
      const base = [...customQuestions, ...CURATED_QUESTIONS.filter((q) => !used.has(q.text.toLowerCase().split(' · ')[0]))].filter(
        (q) => q.audience === targetTab && (targetCategory === 'All' || q.category === targetCategory),
      );
      const shuffled = shuffleArray(base);
      const seen = new Set(shuffled.map((q) => q.text.toLowerCase()));
      seenTextsRef.current = seen;

      // Top up immediately with fresh generated questions so the stack always feels unlimited
      const extraNeeded = Math.max(8, 16 - shuffled.length);
      const generated = generateUnlimitedQuestions(targetTab, targetCategory, extraNeeded, seen);
      setDeck([...shuffled, ...generated]);
      setIndex(0);
    },
    [customQuestions],
  );

  useEffect(() => {
    buildDeck(tab, category);
  }, [tab, category, buildDeck]);

  useEffect(() => {
    const b = getBond(friend?.user_id);
    setBond(b);
    if (b) setTab(b);
  }, [friend?.user_id]);

  useEffect(() => {
    const sync = () => {
      const b = getBond(localStorage.getItem('duovibe_friend') || undefined);
      setBond(b);
      if (b) setTab(b);
    };
    window.addEventListener('duovibe-pick', sync);
    return () => window.removeEventListener('duovibe-pick', sync);
  }, []);

  // Remember every card that was shown, even after the app is closed
  useEffect(() => {
    if (tab !== 'saved') markSeen(deck[index]?.text);
  }, [deck, index, tab]);

  // Automatically replenish the queue before the user ever reaches the end!
  useEffect(() => {
    if (tab === 'saved') return;
    if (deck.length - index < 6 && deck.length > 0) {
      const batch = generateUnlimitedQuestions(tab, category, 12, seenTextsRef.current);
      if (batch.length > 0) {
        setDeck((prev) => [...prev, ...batch]);
        setGeneratedCount((c) => c + batch.length);
      } else {
        // Everything has been used: start again so the cards never run out
        buildDeck(tab, category);
      }
    }
  }, [index, deck.length, tab, category, buildDeck]);

  const visibleCards = useMemo(() => deck.slice(index, index + 3), [deck, index]);
  const topCard = visibleCards[0] || null;
  const favIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);

  const handleNext = () => {
    if (!topCard) return;
    setIndex((i) => i + 1);
    onSwiped();
    storage.bumpStat('questionsSwiped', 1);
  };

  const { user } = useAuth();

  // The send button: puts the question in the chosen person's chat
  const handleSend = async () => {
    if (!topCard) return;
    if (!supabase || !user || !friend) return onNotify('Connect and choose a person first', 'info');
    const { error } = await supabase
      .from('messages')
      .insert({ sender: user.id, receiver: friend.user_id, body: topCard.text, is_question: true });
    onNotify(error ? 'Could not send' : `Sent to ${friend.name}`, error ? 'error' : 'success');
    if (!error) setIndex((i) => i + 1);
  };

  // Swiping right only saves
  const handleSaveAndNext = () => {
    if (!topCard) return;
    if (!favIds.has(topCard.id)) {
      onToggleFavorite(topCard);
      onNotify('Saved to your favorites!', 'success');
    } else {
      onNotify('Already in your favorites', 'info');
    }
    setIndex((i) => i + 1);
    onSwiped();
    storage.bumpStat('questionsSwiped', 1);
  };

  const handleRewind = () => {
    if (index === 0) return;
    haptics.light();
    setIndex((i) => Math.max(0, i - 1));
  };

  const handleCopy = async (text: string) => {
    haptics.light();
    try {
      if (Capacitor.isNativePlatform()) {
        await Clipboard.write({ string: text });
      } else {
        await navigator.clipboard.writeText(text);
      }
      onNotify('Question copied!', 'success');
    } catch {
      onNotify('Could not copy automatically.', 'error');
    }
  };

  const handleShare = async (text: string) => {
    haptics.medium();
    try {
      if (Capacitor.isNativePlatform()) {
        await Share.share({ title: 'DuoVibe Question', text });
      } else if (navigator.share) {
        await navigator.share({ title: 'DuoVibe Question', text });
      } else {
        await handleCopy(text);
      }
    } catch {
      // cancelled
    }
  };

  const handleAddFreshBatch = () => {
    if (tab === 'saved') return;
    haptics.medium();
    const batch = generateUnlimitedQuestions(tab, category, 10, seenTextsRef.current);
    setDeck((prev) => [...prev.slice(0, index), ...batch, ...prev.slice(index)]);
    setGeneratedCount((c) => c + batch.length);
    onNotify('Generated 10 brand-new questions ✨', 'success');
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customText.trim();
    if (cleaned.length < 8) {
      onNotify('Write a slightly longer question (8+ chars).', 'error');
      return;
    }
    const newQ: QuestionItem = {
      id: `custom_${Date.now()}`,
      text: cleaned.endsWith('?') ? cleaned : `${cleaned}?`,
      audience: customAudience,
      category: customCategory,
      intensity: 'warm',
      isCustom: true,
    };
    onAddCustom(newQ);
    setCustomText('');
    setSheetOpen(false);
    haptics.success();
    onNotify('Custom question added to your deck!', 'success');
    if (tab === customAudience) {
      setDeck((prev) => [newQ, ...prev.slice(index)]);
      setIndex(0);
    }
  };

  return (
    <div className="flex h-full flex-col px-5 pb-24 safe-pt">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col min-h-0">
        {/* Header */}
        <div className="flex items-center justify-between pt-1 mb-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#E2A198]">
              <InfinityIcon className="h-3.5 w-3.5" />
              Unlimited Questions
            </div>
            <h1 className="font-display text-2xl font-extrabold text-[#FAF2EE]">
              Ask Dashboard
            </h1>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics.light();
              setCustomAudience(tab === 'saved' ? 'female-bff' : tab);
              setSheetOpen(true);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-2xl rg-gradient text-[#1A0E16] shadow-lg active:scale-95 transition"
            aria-label="Add custom question"
          >
            <Plus className="h-5 w-5" strokeWidth={2.5} />
          </button>
        </div>

        <Friends friend={friend} onSelect={setFriend} onNotify={onNotify} />


        {!bond && <BondPicker full friendId={friend?.user_id} value={bond} onPick={(b) => { setBond(b); setTab(b); }} />}

        {/* Audience tabs */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2.5">
          {TABS.filter((t) => t.id === (bond || initialAudience) || t.id === 'saved').map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  haptics.light();
                  setTab(t.id);
                }}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition active:scale-95 ${
                  active
                    ? 'rg-gradient text-[#1A0E16] shadow-md'
                    : 'glass-soft text-[#C9B8CA] hover:text-white'
                }`}
              >
                {t.label}
                {t.id === 'saved' && favorites.length > 0 ? ` (${favorites.length})` : ''}
              </button>
            );
          })}
        </div>

        {/* Saved Favorites List View */}
        {tab === 'saved' ? (
          <div className="scroll-y-smooth flex-1 space-y-3 pb-4 mt-1">
            {favorites.length === 0 ? (
              <div className="glass-card rounded-[28px] p-8 text-center mt-6">
                <Heart className="mx-auto h-10 w-10 text-[#E2A198]/70 mb-3" />
                <h3 className="font-display text-lg font-bold text-[#FAF2EE]">No saved questions yet</h3>
                <p className="mt-1 text-xs text-[#B9A8B8]">
                  Swipe right on any card in For Her, For Him, Couples, or Deep to save it here forever.
                </p>
              </div>
            ) : (
              favorites.map((q) => (
                <div key={q.id} className="glass-card rounded-[24px] p-4">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="rounded-full bg-[#D98C8E]/18 px-2.5 py-0.5 text-[10px] font-semibold text-[#F5CDB8]">
                      {q.category}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopy(q.text)}
                        className="rounded-full bg-white/8 p-1.5 text-[#D6C6D8]"
                        aria-label="Copy"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShare(q.text)}
                        className="rounded-full bg-white/8 p-1.5 text-[#D6C6D8]"
                        aria-label="Share"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          haptics.light();
                          onToggleFavorite(q);
                          if (q.isCustom) onRemoveCustom(q.id);
                        }}
                        className="rounded-full bg-white/8 p-1.5 text-[#F28482]"
                        aria-label="Remove"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm font-medium leading-relaxed text-[#FAF2EE]">{q.text}</p>
                </div>
              ))
            )}
          </div>
        ) : (
          <>
            {/* Category filter chips */}
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-3">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setCategory(cat);
                  }}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-semibold transition ${
                    category === cat
                      ? 'bg-[#D98C8E]/25 border border-[#F5CDB8]/45 text-[#FCE4D6]'
                      : 'bg-white/4 border border-white/8 text-[#B9A8B8]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Swipeable Card Stack */}
            <div className="relative flex-1 min-h-[290px] max-h-[390px] my-1">
              <AnimatePresence mode="popLayout">
                {visibleCards
                  .slice()
                  .reverse()
                  .map((q) => {
                    const stackIdx = visibleCards.findIndex((item) => item.id === q.id);
                    return (
                      <SwipeCard
                        key={q.id}
                        question={q}
                        isTop={stackIdx === 0}
                        stackIndex={stackIdx}
                        isFavorite={favIds.has(q.id)}
                        onSwipeLeft={handleNext}
                        onSwipeRight={handleSaveAndNext}
                      />
                    );
                  })}
              </AnimatePresence>
            </div>

            {/* Action Buttons Row */}
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleRewind}
                disabled={index === 0}
                className="flex h-12 w-12 items-center justify-center rounded-full glass-soft text-[#D6C6D8] active:scale-90 transition disabled:opacity-35"
                aria-label="Previous question"
              >
                <RotateCcw className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => topCard && handleCopy(topCard.text)}
                className="flex h-12 w-12 items-center justify-center rounded-full glass-soft text-[#D6C6D8] active:scale-90 transition"
                aria-label="Copy question"
              >
                <Copy className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={handleSend}
                className="flex h-14 w-14 items-center justify-center rounded-full rg-gradient text-[#1A0E16] shadow-[0_12px_30px_-8px_rgba(217,140,142,0.65)] active:scale-90 transition"
                aria-label="Send to chat"
              >
                <Send className="h-6 w-6" />
              </button>

              <button
                type="button"
                onClick={() => topCard && handleShare(topCard.text)}
                className="flex h-12 w-12 items-center justify-center rounded-full glass-soft text-[#D6C6D8] active:scale-90 transition"
                aria-label="Share question"
              >
                <Share2 className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  handleNext();
                }}
                className="flex h-12 w-12 items-center justify-center rounded-full glass-soft text-[#F5CDB8] active:scale-90 transition"
                aria-label="Next question"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>

            {/* Fresh infinite generator button */}
            <div className="mt-3 flex items-center justify-between text-[11px] text-[#A997AE] px-1">
              <span>Asked #{index + 1} · {generatedCount > 0 ? `+${generatedCount} generated` : 'Infinite mode on'}</span>
              <button
                type="button"
                onClick={handleAddFreshBatch}
                className="inline-flex items-center gap-1 font-bold text-[#F5CDB8] active:scale-95 transition"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Fresh Batch
              </button>
            </div>
          </>
        )}
      </div>

      {/* Add Custom Question Sheet */}
      <ModalSheet
        open={sheetOpen}
        title="Add Your Own Question"
        subtitle="Personalize your deck for your best friend or partner"
        onClose={() => setSheetOpen(false)}
      >
        <form onSubmit={handleCreateCustom} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#D6C6D8]">Your Question</label>
            <textarea
              rows={3}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="e.g. What was the moment you knew we'd stay close forever?"
              className="velvet-input w-full rounded-2xl p-3.5 text-sm resize-none"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#D6C6D8]">Deck</label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['female-bff', 'Female Bestie'],
                  ['male-bff', 'Male Bestie'],
                  ['couple', 'Couple'],
                  ['deep', 'Late Night'],
                ] as Array<[Audience, string]>
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setCustomAudience(val)}
                  className={`rounded-xl border py-2 text-xs font-semibold ${
                    customAudience === val
                      ? 'border-[#F5CDB8]/60 bg-[#D98C8E]/22 text-[#FCE4D6]'
                      : 'border-white/10 bg-white/4 text-[#B9A8B8]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#D6C6D8]">Category</label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCustomCategory(cat as Exclude<QuestionCategory, 'All'>)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                    customCategory === cat
                      ? 'rg-gradient text-[#1A0E16]'
                      : 'bg-white/6 text-[#C4B2C4]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
          <button
            type="submit"
            className="w-full rounded-2xl rg-gradient py-3.5 text-sm font-bold text-[#1A0E16] active:scale-[0.98] transition"
          >
            Add Question to Deck
          </button>
        </form>
      </ModalSheet>
    </div>
  );
}
