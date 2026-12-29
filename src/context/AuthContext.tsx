import { say } from '../lib/dialog';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { isSupabaseConfigured, supabase, validateEmail } from '../lib/supabase';
import { storage } from '../lib/storage';
import type { Gender, UserProfile, VibeMode } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  pendingAuthEmail: string | null;
  needsOnboarding: boolean;
  loading: boolean;
  supabaseReady: boolean;
  signInWithEmail: (email: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  signUpWithEmail: (email: string, password: string) => Promise<{ ok: boolean; message?: string; needsVerification?: boolean }>;
  signInWithGoogle: () => Promise<{ ok: boolean; message?: string }>;
  completeOnboarding: (data: {
    name: string;
    gender: Gender;
    vibeMode: VibeMode;
    avatarEmoji: string;
  }) => Promise<void>;
  updateProfile: (patch: Partial<Pick<UserProfile, 'name' | 'gender' | 'vibeMode' | 'avatarEmoji'>>) => Promise<void>;
  signOut: () => Promise<void>;
}

const NATIVE_REDIRECT = 'com.duovibe.app://login-callback';

const AuthContext = createContext<AuthContextValue | null>(null);

function makeLocalId(email: string): string {
  const safe = email.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
  return `usr_${safe}_${Date.now().toString(36).slice(-4)}`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [pendingAuthEmail, setPendingAuthEmail] = useState<string | null>(null);
  const [supabaseUserId, setSupabaseUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadRemoteProfile = useCallback(async (uid: string, email: string) => {
    if (!supabase) return;
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();

    if (data && data.name && data.gender) {
      const stats = storage.getStats();
      const profile: UserProfile = {
        id: String(data.id),
        email: String(data.email || email),
        name: String(data.name),
        gender: data.gender as Gender,
        vibeMode: (data.vibe_mode as VibeMode) || 'both',
        avatarEmoji: String(data.avatar_emoji || '✨'),
        streakCount: Number(data.streak_count || stats.streakCount || 1),
        isDemo: false,
        createdAt: String(data.created_at || new Date().toISOString()),
      };
      setUser(profile);
      setPendingAuthEmail(null);
      storage.setProfile(profile);
    } else {
      setUser(null);
      setSupabaseUserId(uid);
      setPendingAuthEmail(email);
    }
  }, []);

  // Android app: receive the Google login coming back from the browser
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !supabase) return;
    const client = supabase;

    const handleUrl = async (url: string) => {
      if (!url.startsWith(NATIVE_REDIRECT)) return;
      await Browser.close().catch(() => {});

      // Google can answer with a code, or with tokens after the # sign
      const link = new URL(url);
      const hash = new URLSearchParams(link.hash.slice(1));
      const code = link.searchParams.get('code');
      const access_token = hash.get('access_token');
      const refresh_token = hash.get('refresh_token');

      let problem = link.searchParams.get('error_description') || hash.get('error_description');
      if (code) {
        const { error } = await client.auth.exchangeCodeForSession(code);
        problem = error?.message || null;
      } else if (access_token && refresh_token) {
        const { error } = await client.auth.setSession({ access_token, refresh_token });
        problem = error?.message || null;
      } else if (!problem) {
        problem = 'No login details came back.';
      }
      if (problem) say('Login failed: ' + problem);
    };

    const listener = CapApp.addListener('appUrlOpen', ({ url }) => handleUrl(url));
    return () => {
      listener.then((l) => l.remove());
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        const sessionUser = data.session?.user;
        if (sessionUser && active) {
          setSupabaseUserId(sessionUser.id);
          await loadRemoteProfile(sessionUser.id, sessionUser.email || '');
        } else if (active) {
          const cached = storage.getProfile();
          if (cached?.isDemo) {
            setUser(cached);
          }
        }
      } else if (active) {
        const cached = storage.getProfile();
        if (cached) {
          setUser(cached);
        }
      }
      if (active) setLoading(false);
    }

    init();

    if (isSupabaseConfigured && supabase) {
      const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          const { id, email } = session.user;
          setSupabaseUserId(id);
          // Supabase calls inside this callback can freeze, so run them after it returns
          setTimeout(() => loadRemoteProfile(id, email || ''), 0);
        } else {
          setSupabaseUserId(null);
          setPendingAuthEmail(null);
          setUser((prev) => (prev?.isDemo ? prev : null));
        }
      });
      return () => {
        active = false;
        sub.subscription.unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, [loadRemoteProfile]);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const trimmed = email.trim().toLowerCase();
    if (!validateEmail(trimmed)) {
      return { ok: false, message: 'Please enter a valid email address.' };
    }
    if (password.length < 6) {
      return { ok: false, message: 'Password must be at least 6 characters.' };
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmed,
        password,
      });
      if (error) {
        return { ok: false, message: error.message };
      }
      if (data.user) {
        setSupabaseUserId(data.user.id);
        await loadRemoteProfile(data.user.id, data.user.email || trimmed);
      }
      return { ok: true };
    }

    // Instant local preview mode when Supabase env keys are not added yet
    const cached = storage.getProfile();
    if (cached && cached.email.toLowerCase() === trimmed) {
      setUser(cached);
      setPendingAuthEmail(null);
      return { ok: true };
    }
    setPendingAuthEmail(trimmed);
    return { ok: true };
  }, [loadRemoteProfile]);

  const signUpWithEmail = useCallback(async (email: string, password: string) => {
    const trimmed = email.trim().toLowerCase();
    if (!validateEmail(trimmed)) {
      return { ok: false, message: 'Please enter a valid email address.' };
    }
    if (password.length < 6) {
      return { ok: false, message: 'Create a password with at least 6 characters.' };
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: trimmed,
        password,
        options: {
          emailRedirectTo: Capacitor.isNativePlatform()
            ? NATIVE_REDIRECT
            : window.location.origin + window.location.pathname,
        },
      });
      if (error) {
        return { ok: false, message: error.message };
      }
      if (data.user && !data.session) {
        return {
          ok: true,
          needsVerification: true,
          message: 'Check your email inbox to verify your account, then sign in.',
        };
      }
      if (data.user) {
        setSupabaseUserId(data.user.id);
        setPendingAuthEmail(trimmed);
      }
      return { ok: true };
    }

    setPendingAuthEmail(trimmed);
    return { ok: true };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      const native = Capacitor.isNativePlatform();
      const redirectTo = native
        ? NATIVE_REDIRECT
        : window.location.origin + window.location.pathname;
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: native,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });
      if (error) {
        return { ok: false, message: error.message };
      }
      if (native && data.url) {
        await Browser.open({ url: data.url });
      }
      return { ok: true };
    }

    // Preview fallback when Supabase keys aren't configured yet
    setPendingAuthEmail('google.guest@duovibe.app');
    return {
      ok: true,
      message: 'Preview Google login active. Connect Supabase keys anytime for real Google OAuth.',
    };
  }, []);

  const completeOnboarding = useCallback(
    async (data: { name: string; gender: Gender; vibeMode: VibeMode; avatarEmoji: string }) => {
      const email = pendingAuthEmail || user?.email || 'guest@duovibe.app';
      const stats = storage.getStats();

      if (isSupabaseConfigured && supabase && supabaseUserId) {
        const payload = {
          id: supabaseUserId,
          email,
          name: data.name.trim(),
          gender: data.gender,
          vibe_mode: data.vibeMode,
          avatar_emoji: data.avatarEmoji,
          streak_count: stats.streakCount,
        };
        await supabase.from('profiles').upsert(payload);
        const profile: UserProfile = {
          id: supabaseUserId,
          email,
          name: payload.name,
          gender: data.gender,
          vibeMode: data.vibeMode,
          avatarEmoji: data.avatarEmoji,
          streakCount: stats.streakCount,
          isDemo: false,
          createdAt: new Date().toISOString(),
        };
        setUser(profile);
        setPendingAuthEmail(null);
        storage.setProfile(profile);
        return;
      }

      const profile: UserProfile = {
        id: makeLocalId(email),
        email,
        name: data.name.trim(),
        gender: data.gender,
        vibeMode: data.vibeMode,
        avatarEmoji: data.avatarEmoji,
        streakCount: stats.streakCount,
        isDemo: true,
        createdAt: new Date().toISOString(),
      };
      setUser(profile);
      setPendingAuthEmail(null);
      storage.setProfile(profile);
    },
    [pendingAuthEmail, supabaseUserId, user?.email],
  );

  const updateProfile = useCallback(
    async (patch: Partial<Pick<UserProfile, 'name' | 'gender' | 'vibeMode' | 'avatarEmoji'>>) => {
      if (!user) return;
      const next: UserProfile = { ...user, ...patch };
      setUser(next);
      storage.setProfile(next);

      if (isSupabaseConfigured && supabase && !user.isDemo) {
        await supabase
          .from('profiles')
          .update({
            name: next.name,
            gender: next.gender,
            vibe_mode: next.vibeMode,
            avatar_emoji: next.avatarEmoji,
          })
          .eq('id', user.id);
      }
    },
    [user],
  );

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setPendingAuthEmail(null);
    setSupabaseUserId(null);
    storage.setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        pendingAuthEmail,
        needsOnboarding: Boolean(pendingAuthEmail && !user),
        loading,
        supabaseReady: isSupabaseConfigured,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        completeOnboarding,
        updateProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
