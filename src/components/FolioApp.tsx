"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BookOpen } from "lucide-react";
import { FolioProvider, useFolio } from "@/context/FolioContext";
import { AppShell } from "@/components/AppShell";
import { LibraryScreen } from "@/components/screens/LibraryScreen";
import { ReaderScreen } from "@/components/reader/ReaderScreen";
import { LoginScreen } from "@/components/screens/LoginScreen";
import { clearLocalData, syncNow } from "@/lib/db";
import {
  AUTH_EXPIRED_EVENT,
  checkSession,
  clearAuth,
  flushQueue,
  getCachedUser,
  getToken,
  logout,
  syncEnabled,
  type AuthUser,
} from "@/lib/sync";

function Splash({ text }: { text: string }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F7F4] text-[#292824] gap-3">
      <div className="h-11 w-11 rounded-2xl bg-[#2D6A5B] text-[#FAF9F6] flex items-center justify-center shadow-sm">
        <BookOpen className="h-5 w-5" />
      </div>
      <div className="font-serif text-lg tracking-tight">{text}</div>
    </div>
  );
}

function ScreenRouter() {
  const { ready, screen, activeBookId } = useFolio();

  if (!ready) return <Splash text="Đang mở The Book…" />;

  return (
    <AppShell>
      {screen === "library" && <LibraryScreen />}
      {screen === "reader" && <ReaderScreen key={activeBookId ?? "none"} />}
    </AppShell>
  );
}

const SYNC_TIMEOUT_MS = 8000;

function useAuthGate() {
  const [phase, setPhase] = useState<"checking" | "anon" | "syncing" | "authed">(
    syncEnabled ? "checking" : "authed"
  );
  const [user, setUser] = useState<AuthUser | null>(null);

  const startSync = useCallback(async (u: AuthUser) => {
    setUser(u);
    setPhase("syncing");
    try {
      await Promise.race([
        syncNow(u.id),
        new Promise((resolve) => setTimeout(resolve, SYNC_TIMEOUT_MS)),
      ]);
    } catch (err) {
      console.warn("Initial sync failed, continuing with local data:", err);
    }
    setPhase("authed");
  }, []);

  useEffect(() => {
    if (!syncEnabled) return;
    void (async () => {
      const cached = getCachedUser();
      if (!getToken() || !cached) {
        setPhase("anon");
        return;
      }
      const result = await checkSession();
      if (result === null) {
        clearAuth();
        setPhase("anon");
      } else {
        await startSync(result ?? cached);
      }
    })();
  }, [startSync]);

  useEffect(() => {
    if (!syncEnabled) return;
    const onExpired = () => {
      clearAuth();
      setPhase("anon");
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  const signOut = useCallback(async () => {
    await flushQueue();
    await logout();
    await clearLocalData();
    window.location.reload();
  }, []);

  return { phase, user, startSync, signOut };
}

export function FolioApp() {
  const { phase, user, startSync, signOut } = useAuthGate();

  if (phase === "checking") return <Splash text="Đang mở The Book…" />;
  if (phase === "syncing") return <Splash text="Đang đồng bộ thư viện…" />;
  if (phase === "anon") return <LoginScreen onAuthed={(u) => void startSync(u)} />;

  return (
    <FolioProvider>
      <ScreenRouter />
      {syncEnabled && user && (
        <button
          type="button"
          onClick={() => void signOut()}
          title={user.email}
          className="fixed bottom-3 left-3 z-40 rounded-lg border border-[var(--folio-border)] bg-[var(--folio-surface)] px-2.5 py-1 text-[11px] text-[var(--folio-text-muted)] hover:text-[var(--folio-text)] cursor-pointer"
        >
          Đăng xuất ({user.email})
        </button>
      )}
    </FolioProvider>
  );
}
