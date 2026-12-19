import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type {
  AIConversation,
  AppSettings,
  BackupSnapshot,
  Book,
  Bookmark,
  Collection,
  Flashcard,
  Highlight,
  ReadingSession,
  SavedTranslation,
} from "@/types";
import {
  DEFAULT_SETTINGS,
  SAMPLE_BOOKMARKS,
  SAMPLE_BOOKS,
  SAMPLE_COLLECTIONS,
  SAMPLE_FLASHCARDS,
  SAMPLE_HIGHLIGHTS,
  SAMPLE_SESSIONS,
} from "@/data/sampleBooks";

interface FolioDBSchema extends DBSchema {
  books: {
    key: string;
    value: Book;
  };
  bookFiles: {
    key: string;
    value: {
      bookId: string;
      mimeType: string;
      data: ArrayBuffer;
    };
  };
  highlights: {
    key: string;
    value: Highlight;
    indexes: { "by-book": string };
  };
  bookmarks: {
    key: string;
    value: Bookmark;
    indexes: { "by-book": string };
  };
  flashcards: {
    key: string;
    value: Flashcard;
    indexes: { "by-book": string };
  };
  sessions: {
    key: string;
    value: ReadingSession;
    indexes: { "by-date": string; "by-book": string };
  };
  conversations: {
    key: string;
    value: AIConversation;
  };
  collections: {
    key: string;
    value: Collection;
  };
  settings: {
    key: string;
    value: AppSettings;
  };
  savedTranslations: {
    key: string;
    value: SavedTranslation;
    indexes: { "by-book": string };
  };
}

const DB_NAME = "folio-reading-studio";
const DB_VERSION = 2;

let dbPromise: Promise<IDBPDatabase<FolioDBSchema>> | null = null;

function getDB(): Promise<IDBPDatabase<FolioDBSchema>> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("IndexedDB is only available in browser"));
  }
  if (!dbPromise) {
    dbPromise = openDB<FolioDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("books")) {
          db.createObjectStore("books", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("bookFiles")) {
          db.createObjectStore("bookFiles", { keyPath: "bookId" });
        }
        if (!db.objectStoreNames.contains("highlights")) {
          const store = db.createObjectStore("highlights", { keyPath: "id" });
          store.createIndex("by-book", "bookId");
        }
        if (!db.objectStoreNames.contains("bookmarks")) {
          const store = db.createObjectStore("bookmarks", { keyPath: "id" });
          store.createIndex("by-book", "bookId");
        }
        if (!db.objectStoreNames.contains("flashcards")) {
          const store = db.createObjectStore("flashcards", { keyPath: "id" });
          store.createIndex("by-book", "bookId");
        }
        if (!db.objectStoreNames.contains("sessions")) {
          const store = db.createObjectStore("sessions", { keyPath: "id" });
          store.createIndex("by-date", "date");
          store.createIndex("by-book", "bookId");
        }
        if (!db.objectStoreNames.contains("conversations")) {
          db.createObjectStore("conversations", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("collections")) {
          db.createObjectStore("collections", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("savedTranslations")) {
          const store = db.createObjectStore("savedTranslations", {
            keyPath: "id",
          });
          store.createIndex("by-book", "bookId");
        }
      },
    });
  }
  return dbPromise;
}

export interface HydratedStore {
  books: Book[];
  highlights: Highlight[];
  bookmarks: Bookmark[];
  flashcards: Flashcard[];
  sessions: ReadingSession[];
  conversations: AIConversation[];
  collections: Collection[];
  settings: AppSettings;
  savedTranslations: SavedTranslation[];
}

async function seedIfEmpty(db: IDBPDatabase<FolioDBSchema>): Promise<void> {
  const existingSettings = await db.get("settings", "app-settings");
  const existingBooks = await db.count("books");
  if (existingSettings || existingBooks > 0) return;

  const tx = db.transaction(
    [
      "books",
      "highlights",
      "bookmarks",
      "flashcards",
      "sessions",
      "collections",
      "settings",
    ],
    "readwrite"
  );

  await Promise.all([
    ...SAMPLE_BOOKS.map((b) => tx.objectStore("books").put(b)),
    ...SAMPLE_HIGHLIGHTS.map((h) => tx.objectStore("highlights").put(h)),
    ...SAMPLE_BOOKMARKS.map((bm) => tx.objectStore("bookmarks").put(bm)),
    ...SAMPLE_FLASHCARDS.map((fc) => tx.objectStore("flashcards").put(fc)),
    ...SAMPLE_SESSIONS.map((s) => tx.objectStore("sessions").put(s)),
    ...SAMPLE_COLLECTIONS.map((c) => tx.objectStore("collections").put(c)),
    tx.objectStore("settings").put(DEFAULT_SETTINGS),
  ]);
  await tx.done;
}

export async function loadAllData(): Promise<HydratedStore> {
  const db = await getDB();
  await seedIfEmpty(db);

  const [
    books,
    highlights,
    bookmarks,
    flashcards,
    sessions,
    conversations,
    collections,
    settings,
    savedTranslations,
  ] = await Promise.all([
    db.getAll("books"),
    db.getAll("highlights"),
    db.getAll("bookmarks"),
    db.getAll("flashcards"),
    db.getAll("sessions"),
    db.getAll("conversations"),
    db.getAll("collections"),
    db.get("settings", "app-settings"),
    db.getAll("savedTranslations"),
  ]);

  let resolvedSettings = settings ?? DEFAULT_SETTINGS;
  if (typeof window !== "undefined") {
    const migratedKey = "folio-split-bilingual-migrated-v1";
    if (!window.localStorage.getItem(migratedKey)) {
      window.localStorage.setItem(migratedKey, "1");
      if (resolvedSettings.reader.bilingualLayout !== "side-by-side") {
        resolvedSettings = {
          ...resolvedSettings,
          reader: {
            ...resolvedSettings.reader,
            bilingualLayout: "side-by-side",
          },
        };
        await db.put("settings", resolvedSettings);
      }
    }
  }

  return {
    books,
    highlights,
    bookmarks,
    flashcards,
    sessions,
    conversations,
    collections,
    settings: resolvedSettings,
    savedTranslations,
  };
}

export async function putBook(book: Book): Promise<void> {
  const db = await getDB();
  await db.put("books", book);
}

export async function deleteBookRecord(bookId: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(
    [
      "books",
      "bookFiles",
      "highlights",
      "bookmarks",
      "flashcards",
      "savedTranslations",
    ],
    "readwrite"
  );
  await tx.objectStore("books").delete(bookId);
  await tx.objectStore("bookFiles").delete(bookId);

  const hlKeys = await tx
    .objectStore("highlights")
    .index("by-book")
    .getAllKeys(bookId);
  for (const k of hlKeys) await tx.objectStore("highlights").delete(k);

  const bmKeys = await tx
    .objectStore("bookmarks")
    .index("by-book")
    .getAllKeys(bookId);
  for (const k of bmKeys) await tx.objectStore("bookmarks").delete(k);

  const fcKeys = await tx
    .objectStore("flashcards")
    .index("by-book")
    .getAllKeys(bookId);
  for (const k of fcKeys) await tx.objectStore("flashcards").delete(k);

  const stKeys = await tx
    .objectStore("savedTranslations")
    .index("by-book")
    .getAllKeys(bookId);
  for (const k of stKeys) await tx.objectStore("savedTranslations").delete(k);

  await tx.done;
}

export async function putBookFile(
  bookId: string,
  mimeType: string,
  data: ArrayBuffer
): Promise<void> {
  const db = await getDB();
  await db.put("bookFiles", { bookId, mimeType, data });
}

export async function getBookFile(
  bookId: string
): Promise<{ bookId: string; mimeType: string; data: ArrayBuffer } | undefined> {
  const db = await getDB();
  return db.get("bookFiles", bookId);
}

export async function putHighlight(hl: Highlight): Promise<void> {
  const db = await getDB();
  await db.put("highlights", hl);
}

export async function deleteHighlightRecord(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("highlights", id);
}

export async function putBookmark(bm: Bookmark): Promise<void> {
  const db = await getDB();
  await db.put("bookmarks", bm);
}

export async function deleteBookmarkRecord(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("bookmarks", id);
}

export async function putFlashcard(fc: Flashcard): Promise<void> {
  const db = await getDB();
  await db.put("flashcards", fc);
}

export async function deleteFlashcardRecord(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("flashcards", id);
}

export async function putSession(session: ReadingSession): Promise<void> {
  const db = await getDB();
  await db.put("sessions", session);
}

export async function putConversation(conv: AIConversation): Promise<void> {
  const db = await getDB();
  await db.put("conversations", conv);
}

export async function deleteConversationRecord(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("conversations", id);
}

export async function putCollection(col: Collection): Promise<void> {
  const db = await getDB();
  await db.put("collections", col);
}

export async function deleteCollectionRecord(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("collections", id);
}

export async function putSettings(settings: AppSettings): Promise<void> {
  const db = await getDB();
  await db.put("settings", settings);
}

export async function putSavedTranslation(
  item: SavedTranslation
): Promise<void> {
  const db = await getDB();
  await db.put("savedTranslations", item);
}

export async function deleteSavedTranslationRecord(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("savedTranslations", id);
}

export async function resetToSampleData(): Promise<HydratedStore> {
  const db = await getDB();
  const stores = [
    "books",
    "bookFiles",
    "highlights",
    "bookmarks",
    "flashcards",
    "sessions",
    "conversations",
    "collections",
    "settings",
    "savedTranslations",
  ] as const;
  const tx = db.transaction([...stores], "readwrite");
  await Promise.all(stores.map((s) => tx.objectStore(s).clear()));
  await tx.done;
  return loadAllData();
}

export async function importBackupSnapshot(
  snapshot: BackupSnapshot
): Promise<HydratedStore> {
  const db = await getDB();
  const stores = [
    "books",
    "highlights",
    "bookmarks",
    "flashcards",
    "sessions",
    "conversations",
    "collections",
    "settings",
  ] as const;
  const tx = db.transaction([...stores], "readwrite");
  await Promise.all(stores.map((s) => tx.objectStore(s).clear()));

  await Promise.all([
    ...snapshot.books.map((b) => tx.objectStore("books").put(b)),
    ...snapshot.highlights.map((h) => tx.objectStore("highlights").put(h)),
    ...snapshot.bookmarks.map((bm) => tx.objectStore("bookmarks").put(bm)),
    ...snapshot.flashcards.map((fc) => tx.objectStore("flashcards").put(fc)),
    ...snapshot.sessions.map((s) => tx.objectStore("sessions").put(s)),
    ...snapshot.conversations.map((c) => tx.objectStore("conversations").put(c)),
    ...snapshot.collections.map((c) => tx.objectStore("collections").put(c)),
    tx.objectStore("settings").put({ ...DEFAULT_SETTINGS, ...snapshot.settings, id: "app-settings" }),
  ]);
  await tx.done;
  return loadAllData();
}
