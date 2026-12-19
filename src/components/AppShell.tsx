"use client";

import React, { useEffect } from "react";
import { BookOpen, Sun, Moon, Coffee, Snowflake, LogOut } from "lucide-react";
import type { AppTheme } from "@/types";
import { useFolio } from "@/context/FolioContext";
import { SnowfallOverlay } from "@/components/SnowfallOverlay";
import { cn } from "@/lib/utils";

const APP_THEMES: Array<{
  id: AppTheme;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "light", label: "Sáng", icon: Sun },
  { id: "warm", label: "Ấm", icon: Coffee },
  { id: "dark", label: "Tối", icon: Moon },
];

export function AppShell({
  children,
  account,
}: {
  children: React.ReactNode;
  account?: { email: string; onSignOut: () => void };
}) {
  const { screen, setScreen, toasts, settings, updateSettings } = useFolio();
  const appTheme: AppTheme = settings.appTheme ?? "light";
  const snowMode = settings.snowMode ?? true;

  useEffect(() => {
    document.documentElement.setAttribute("data-app-theme", appTheme);
  }, [appTheme]);

  // Full-bleed distraction-free reader
  if (screen === "reader") {
    return (
      <div className="min-h-dvh w-full relative">
        {children}
        <ToastStack toasts={toasts} />
      </div>
    );
  }

  return (
    <div
      data-royal-frost={snowMode ? "true" : undefined}
      className={cn(
        "min-h-dvh flex flex-col text-[var(--folio-text)] transition-colors duration-300 relative isolate",
        !snowMode && "bg-[var(--folio-bg)]"
      )}
    >
      {/* Royal Frost Aristocratic Backdrop + Snowfall strictly BEHIND all UI layers */}
      {snowMode && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 royal-frost-backdrop"
          />
          <SnowfallOverlay theme={appTheme} />
        </>
      )}

      {/* Minimalist Top Bar */}
      <header
        className={cn(
          "sticky top-0 z-30 h-14 border-b border-[var(--folio-border)] backdrop-blur-md transition-colors",
          snowMode
            ? appTheme === "dark"
              ? "bg-[#0B1729]/78 shadow-[0_1px_0_rgba(216,184,116,0.16)]"
              : "bg-[#F4F8FC]/78 shadow-[0_1px_0_rgba(186,158,104,0.22)]"
            : "bg-[var(--folio-bg)]/88"
        )}
      >
        <div className="mx-auto max-w-[1440px] h-full px-5 sm:px-8 lg:px-10 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setScreen("library")}
            className="flex items-center gap-2.5 text-left group cursor-pointer"
          >
            <div
              className={cn(
                "h-8 w-8 rounded-xl text-[#FAF9F6] flex items-center justify-center shadow-xs group-hover:scale-105 transition-all",
                snowMode
                  ? "bg-gradient-to-br from-[#1E3E66] via-[#254D7D] to-[#132946] ring-1 ring-[#D8B874]/50"
                  : "bg-gradient-to-br from-[#2D6A5B] to-[#1E4B40]"
              )}
            >
              <BookOpen className="h-4 w-4" />
            </div>
            <span className="font-serif text-xl font-semibold tracking-tight text-[var(--folio-text)]">
              The Book
            </span>
          </button>

          <div className="flex items-center gap-2">
            {/* Snowfall Mode Toggle (Home Screen) */}
            <button
              type="button"
              onClick={() => void updateSettings({ snowMode: !snowMode })}
              title={snowMode ? "Tắt chế độ băng giá" : "Bật chế độ băng giá"}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium transition-all cursor-pointer",
                snowMode
                  ? appTheme === "dark"
                    ? "bg-[#162943] border-[#D8B874]/45 text-[#E8F2FF] shadow-xs"
                    : "bg-[#FFFFFF]/90 border-[#B7C9DF] text-[#1E3E66] shadow-xs"
                  : "bg-[var(--folio-surface-subtle)] border-[var(--folio-border)] text-[var(--folio-text-muted)] hover:text-[var(--folio-text)]"
              )}
            >
              <Snowflake
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-500",
                  snowMode && "rotate-45 text-[#4E8AC8]"
                )}
              />
              <span className="hidden sm:inline">Băng giá</span>
            </button>

            {/* Compact Sáng / Ấm / Tối Theme Pill */}
            <div className="p-0.5 rounded-xl bg-[var(--folio-surface-subtle)] border border-[var(--folio-border)] inline-flex items-center gap-0.5">
              {APP_THEMES.map((t) => {
                const Icon = t.icon;
                const isSelected = appTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => void updateSettings({ appTheme: t.id })}
                    className={cn(
                      "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer",
                      isSelected
                        ? "bg-[var(--folio-surface)] text-[var(--folio-text)] shadow-xs"
                        : "text-[var(--folio-text-muted)] hover:text-[var(--folio-text)]"
                    )}
                  >
                    <Icon className="h-3 w-3" />
                    <span className="hidden sm:inline">{t.label}</span>
                  </button>
                );
              })}
            </div>
            {account && (
              <button
                type="button"
                onClick={account.onSignOut}
                title={`Đăng xuất (${account.email})`}
                aria-label="Đăng xuất"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--folio-border)] bg-[var(--folio-surface-subtle)] text-[var(--folio-text-muted)] hover:text-[var(--folio-text)] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content strictly ABOVE the snowfall canvas */}
      <main className="relative z-10 flex-1 min-w-0">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-10 py-6 lg:py-8 animate-folio-in">
          {children}
        </div>
      </main>

      <ToastStack toasts={toasts} />
    </div>
  );
}

function ToastStack({
  toasts,
}: {
  toasts: Array<{ id: string; text: string; tone?: "default" | "accent" | "error" }>;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-11 right-5 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "px-4 py-2.5 rounded-xl text-xs font-medium shadow-xl border backdrop-blur-md animate-folio-in",
            t.tone === "accent"
              ? "bg-[#1F2428] text-[#FAF9F6] border-white/10"
              : t.tone === "error"
              ? "bg-[#C14D3F] text-white border-[#A63F33]"
              : "bg-[var(--folio-surface)] text-[var(--folio-text)] border-[var(--folio-border)]"
          )}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}
