"use client";

import React from "react";
import { BookOpen } from "lucide-react";
import { FolioProvider, useFolio } from "@/context/FolioContext";
import { AppShell } from "@/components/AppShell";
import { LibraryScreen } from "@/components/screens/LibraryScreen";
import { ReaderScreen } from "@/components/reader/ReaderScreen";

function ScreenRouter() {
  const { ready, screen, activeBookId } = useFolio();

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F7F4] text-[#292824] gap-3">
        <div className="h-11 w-11 rounded-2xl bg-[#2D6A5B] text-[#FAF9F6] flex items-center justify-center shadow-sm">
          <BookOpen className="h-5 w-5" />
        </div>
        <div className="font-serif text-lg tracking-tight">Đang mở The Book…</div>
      </div>
    );
  }

  return (
    <AppShell>
      {screen === "library" && <LibraryScreen />}
      {screen === "reader" && <ReaderScreen key={activeBookId ?? "none"} />}
    </AppShell>
  );
}

export function FolioApp() {
  return (
    <FolioProvider>
      <ScreenRouter />
    </FolioProvider>
  );
}
