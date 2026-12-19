"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type {
  AppSettings,
  Book,
  Bookmark,
  NavScreen,
  ReaderSettings,
  ReadingProgress,
  SavedTranslation,
} from "@/types";
import { DEFAULT_SETTINGS } from "@/data/sampleBooks";
import * as db from "@/lib/db";
import {
  EPUB_STRUCTURE_VERSION,
  importBookFile,
  parseEpubArrayBuffer,
} from "@/lib/importers";
import { createId } from "@/lib/utils";

interface ToastMessage {
  id: string;
  text: string;
  tone?: "default" | "accent" | "error";
}

interface FolioContextValue {
  ready: boolean;
  screen: NavScreen;
  setScreen: (screen: NavScreen) => void;
  activeBookId: string | null;
  activeBook: Book | null;
  openBook: (bookId: string) => void;
  books: Book[];
  bookmarks: Bookmark[];
  savedTranslations: SavedTranslation[];
  settings: AppSettings;
  toasts: ToastMessage[];
  notify: (text: string, tone?: ToastMessage["tone"]) => void;

  importFile: (file: File) => Promise<Book>;
  deleteBook: (bookId: string) => Promise<void>;
  updateBookProgress: (bookId: string, patch: Partial<ReadingProgress>) => Promise<void>;
  addBookmark: (data: Omit<Bookmark, "id" | "createdAt">) => Promise<Bookmark>;
  removeBookmark: (id: string) => Promise<void>;
  saveTranslation: (item: SavedTranslation) => Promise<void>;
  removeSavedTranslation: (id: string) => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  updateReaderSettings: (patch: Partial<ReaderSettings>) => Promise<void>;
}

const NAV_STORAGE_KEY = "folio-nav-state-v1";

function readPersistedNav(): { screen: NavScreen; bookId: string | null } {
  if (typeof window === "undefined") {
    return { screen: "library", bookId: null };
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const urlScreen = params.get("screen");
    const urlBook = params.get("book");
    if (urlBook && (!urlScreen || urlScreen === "reader")) {
      return { screen: "reader", bookId: urlBook };
    }
    if (urlScreen === "reader" || urlScreen === "library") {
      return { screen: urlScreen, bookId: urlBook || null };
    }
  } catch {
    // ignore malformed URL params
  }
  try {
    const raw = window.localStorage.getItem(NAV_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        screen?: string;
        bookId?: string | null;
      };
      const bookId = typeof parsed.bookId === "string" ? parsed.bookId : null;
      if (parsed.screen === "reader" && bookId) {
        return { screen: "reader", bookId };
      }
      return { screen: "library", bookId };
    }
  } catch {
    // ignore storage errors
  }
  return { screen: "library", bookId: null };
}

function persistNav(screen: NavScreen, bookId: string | null) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      NAV_STORAGE_KEY,
      JSON.stringify({ screen, bookId })
    );
  } catch {
    // ignore storage quota errors
  }
  try {
    const url = new URL(window.location.href);
    if (screen === "reader" && bookId) {
      url.searchParams.set("screen", "reader");
      url.searchParams.set("book", bookId);
    } else {
      url.searchParams.delete("screen");
      url.searchParams.delete("book");
    }
    const next = `${url.pathname}${url.search}${url.hash}`;
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (next !== current) {
      window.history.replaceState(null, "", next);
    }
  } catch {
    // ignore history errors
  }
}

const FolioContext = createContext<FolioContextValue | null>(null);

export function FolioProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<NavScreen>("library");
  const [activeBookId, setActiveBookId] = useState<string | null>(null);

  const [books, setBooks] = useState<Book[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [savedTranslations, setSavedTranslations] = useState<SavedTranslation[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (text: string, tone: ToastMessage["tone"] = "default") => {
      const id = createId("toast");
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3000);
    },
    []
  );

  useEffect(() => {
    let mounted = true;
    db.loadAllData()
      .then((data) => {
        if (!mounted) return;
        setBooks(data.books);
        setBookmarks(data.bookmarks);
        setSavedTranslations(
          [...data.savedTranslations].sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
        );
        setSettings(data.settings);

        const mostRecent = [...data.books].sort(
          (a, b) =>
            new Date(b.lastReadAt ?? b.addedAt).getTime() -
            new Date(a.lastReadAt ?? a.addedAt).getTime()
        )[0];

        const persisted = readPersistedNav();
        const persistedBookExists =
          persisted.bookId !== null &&
          data.books.some((b) => b.id === persisted.bookId);

        if (persisted.screen === "reader" && persistedBookExists && persisted.bookId) {
          setActiveBookId(persisted.bookId);
          setScreen("reader");
        } else {
          setActiveBookId(
            persistedBookExists ? persisted.bookId : (mostRecent?.id ?? null)
          );
          setScreen("library");
        }
        setReady(true);

        // Silently upgrade already-imported EPUBs to preserve headings, quotes, lists & section breaks
        const legacyEpubs = data.books.filter(
          (b) =>
            b.format === "epub" &&
            b.hasBinaryFile &&
            (b.structureVersion ?? 0) < EPUB_STRUCTURE_VERSION
        );
        if (legacyEpubs.length > 0) {
          void (async () => {
            for (const legacy of legacyEpubs) {
              if (!mounted) return;
              try {
                const fileRec = await db.getBookFile(legacy.id);
                if (!fileRec?.data) continue;
                const parsed = await parseEpubArrayBuffer(
                  fileRec.data,
                  legacy.title
                );
                if (!mounted || parsed.chapters.length === 0) continue;
                const safeChapterIndex = Math.min(
                  legacy.progress.chapterIndex,
                  parsed.chapters.length - 1
                );
                const upgraded: Book = {
                  ...legacy,
                  chapters: parsed.chapters,
                  totalWords: parsed.totalWords,
                  coverDataUrl: legacy.coverDataUrl ?? parsed.coverDataUrl,
                  structureVersion: EPUB_STRUCTURE_VERSION,
                  progress: {
                    ...legacy.progress,
                    chapterIndex: Math.max(0, safeChapterIndex),
                  },
                };
                await db.putBook(upgraded);
                if (!mounted) return;
                setBooks((prev) =>
                  prev.map((b) => (b.id === upgraded.id ? upgraded : b))
                );
              } catch (err) {
                console.warn(
                  "Skipping EPUB structure upgrade for",
                  legacy.title,
                  err
                );
              }
            }
          })();
        }
      })
      .catch((err) => {
        console.error("Failed to initialize IndexedDB:", err);
        setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    persistNav(screen, activeBookId);
  }, [ready, screen, activeBookId]);

  const activeBook = books.find((b) => b.id === activeBookId) ?? null;

  const openBook = useCallback((bookId: string) => {
    setActiveBookId(bookId);
    setScreen("reader");

    const now = new Date().toISOString();
    setBooks((prev) =>
      prev.map((b) => {
        if (b.id !== bookId) return b;
        const updated = { ...b, lastReadAt: now };
        void db.putBook(updated);
        return updated;
      })
    );
  }, []);

  const importFile = useCallback(
    async (file: File): Promise<Book> => {
      const { book, binary } = await importBookFile(file);
      await db.putBook(book);
      if (binary) {
        await db.putBookFile(book.id, binary.mimeType, binary.data);
      }
      setBooks((prev) => [book, ...prev]);
      notify(`Đã nhập "${book.title}"`, "accent");
      return book;
    },
    [notify]
  );

  const deleteBook = useCallback(
    async (bookId: string) => {
      await db.deleteBookRecord(bookId);
      setBooks((prev) => prev.filter((b) => b.id !== bookId));
      setBookmarks((prev) => prev.filter((bm) => bm.bookId !== bookId));
      setSavedTranslations((prev) => prev.filter((st) => st.bookId !== bookId));
      if (activeBookId === bookId) {
        setActiveBookId(null);
        if (screen === "reader") setScreen("library");
      }
      notify("Đã xoá sách khỏi thư viện");
    },
    [activeBookId, screen, notify]
  );

  const updateBookProgress = useCallback(
    async (bookId: string, patch: Partial<ReadingProgress>) => {
      const now = new Date().toISOString();
      setBooks((prev) =>
        prev.map((b) => {
          if (b.id !== bookId) return b;
          const updated: Book = {
            ...b,
            lastReadAt: now,
            progress: {
              ...b.progress,
              ...patch,
              updatedAt: now,
            },
          };
          void db.putBook(updated);
          return updated;
        })
      );
    },
    []
  );

  const addBookmark = useCallback(
    async (data: Omit<Bookmark, "id" | "createdAt">): Promise<Bookmark> => {
      const bm: Bookmark = {
        ...data,
        id: createId("bm"),
        createdAt: new Date().toISOString(),
      };
      await db.putBookmark(bm);
      setBookmarks((prev) => [bm, ...prev]);
      notify("Đã đánh dấu trang", "accent");
      return bm;
    },
    [notify]
  );

  const removeBookmark = useCallback(
    async (id: string) => {
      await db.deleteBookmarkRecord(id);
      setBookmarks((prev) => prev.filter((bm) => bm.id !== id));
      notify("Đã xoá dấu trang");
    },
    [notify]
  );

  const saveTranslation = useCallback(async (item: SavedTranslation) => {
    await db.putSavedTranslation(item);
    setSavedTranslations((prev) => {
      const exists = prev.some((x) => x.id === item.id);
      const next = exists
        ? prev.map((x) => (x.id === item.id ? item : x))
        : [item, ...prev];
      return next.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    });
  }, []);

  const removeSavedTranslation = useCallback(async (id: string) => {
    await db.deleteSavedTranslationRecord(id);
    setSavedTranslations((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const updated: AppSettings = { ...prev, ...patch, id: "app-settings" };
      void db.putSettings(updated);
      return updated;
    });
  }, []);

  const updateReaderSettings = useCallback(
    async (patch: Partial<ReaderSettings>) => {
      setSettings((prev) => {
        const updated: AppSettings = {
          ...prev,
          reader: { ...prev.reader, ...patch },
          id: "app-settings",
        };
        void db.putSettings(updated);
        return updated;
      });
    },
    []
  );

  return (
    <FolioContext.Provider
      value={{
        ready,
        screen,
        setScreen,
        activeBookId,
        activeBook,
        openBook,
        books,
        bookmarks,
        savedTranslations,
        settings,
        toasts,
        notify,
        importFile,
        deleteBook,
        updateBookProgress,
        addBookmark,
        removeBookmark,
        saveTranslation,
        removeSavedTranslation,
        updateSettings,
        updateReaderSettings,
      }}
    >
      {children}
    </FolioContext.Provider>
  );
}

export function useFolio(): FolioContextValue {
  const ctx = useContext(FolioContext);
  if (!ctx) throw new Error("useFolio must be used inside FolioProvider");
  return ctx;
}
