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
  ReadingPointer,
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
import {
  clearQueue,
  fetchRemoteDocs,
  fetchRemoteFile,
  flushQueue,
  getToken,
  isQueued,
  onceOnline,
  queueOp,
  registerLocalReader,
  syncEnabled,
  wipeRemote,
  type SyncStore,
} from "@/lib/sync";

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
  pointers: {
    key: string;
    value: ReadingPointer;
    indexes: { "by-book": string };
  };
}

const DB_NAME = "folio-reading-studio";
const DB_VERSION = 3;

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
        if (!db.objectStoreNames.contains("pointers")) {
          const store = db.createObjectStore("pointers", { keyPath: "id" });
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
  pointers: ReadingPointer[];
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
    pointers,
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
    db.getAll("pointers"),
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
    pointers,
  };
}

export async function putPointer(p: ReadingPointer): Promise<void> {
  const db = await getDB();
  await db.put("pointers", p);
  queueOp("pointers", p.id, "put");
}

export async function deletePointerRecord(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("pointers", id);
  queueOp("pointers", id, "del");
}

export async function putBook(book: Book): Promise<void> {
  const db = await getDB();
  await db.put("books", book);
  queueOp("books", book.id, "put");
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
      "pointers",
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
  const removed: Array<[SyncStore, string]> = [["books", bookId]];
  hlKeys.forEach((k) => removed.push(["highlights", k]));

  const bmKeys = await tx
    .objectStore("bookmarks")
    .index("by-book")
    .getAllKeys(bookId);
  for (const k of bmKeys) await tx.objectStore("bookmarks").delete(k);
  bmKeys.forEach((k) => removed.push(["bookmarks", k]));

  const fcKeys = await tx
    .objectStore("flashcards")
    .index("by-book")
    .getAllKeys(bookId);
  for (const k of fcKeys) await tx.objectStore("flashcards").delete(k);
  fcKeys.forEach((k) => removed.push(["flashcards", k]));

  const stKeys = await tx
    .objectStore("savedTranslations")
    .index("by-book")
    .getAllKeys(bookId);
  for (const k of stKeys) await tx.objectStore("savedTranslations").delete(k);
  stKeys.forEach((k) => removed.push(["savedTranslations", k]));

  const ptKeys = await tx
    .objectStore("pointers")
    .index("by-book")
    .getAllKeys(bookId);
  for (const k of ptKeys) await tx.objectStore("pointers").delete(k);
  ptKeys.forEach((k) => removed.push(["pointers", k]));

  await tx.done;
  removed.forEach(([store, id]) => queueOp(store, id, "del"));
}

export async function putBookFile(
  bookId: string,
  mimeType: string,
  data: ArrayBuffer
): Promise<void> {
  const db = await getDB();
  await db.put("bookFiles", { bookId, mimeType, data });
  queueOp("bookFiles", bookId, "put");
}

export async function getBookFile(
  bookId: string
): Promise<{ bookId: string; mimeType: string; data: ArrayBuffer } | undefined> {
  const db = await getDB();
  const local = await db.get("bookFiles", bookId);
  if (local || !syncEnabled || !getToken()) return local;
  try {
    const remote = await fetchRemoteFile(bookId);
    if (!remote) return undefined;
    const record = { bookId, mimeType: remote.mimeType, data: remote.data };
    await db.put("bookFiles", record);
    return record;
  } catch {
    return undefined;
  }
}

export async function putHighlight(hl: Highlight): Promise<void> {
  const db = await getDB();
  await db.put("highlights", hl);
  queueOp("highlights", hl.id, "put");
}

export async function deleteHighlightRecord(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("highlights", id);
  queueOp("highlights", id, "del");
}

export async function putBookmark(bm: Bookmark): Promise<void> {
  const db = await getDB();
  await db.put("bookmarks", bm);
  queueOp("bookmarks", bm.id, "put");
}

export async function deleteBookmarkRecord(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("bookmarks", id);
  queueOp("bookmarks", id, "del");
}

export async function putFlashcard(fc: Flashcard): Promise<void> {
  const db = await getDB();
  await db.put("flashcards", fc);
  queueOp("flashcards", fc.id, "put");
}

export async function deleteFlashcardRecord(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("flashcards", id);
  queueOp("flashcards", id, "del");
}

export async function putSession(session: ReadingSession): Promise<void> {
  const db = await getDB();
  await db.put("sessions", session);
  queueOp("sessions", session.id, "put");
}

export async function putConversation(conv: AIConversation): Promise<void> {
  const db = await getDB();
  await db.put("conversations", conv);
  queueOp("conversations", conv.id, "put");
}

export async function deleteConversationRecord(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("conversations", id);
  queueOp("conversations", id, "del");
}

export async function putCollection(col: Collection): Promise<void> {
  const db = await getDB();
  await db.put("collections", col);
  queueOp("collections", col.id, "put");
}

export async function deleteCollectionRecord(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("collections", id);
  queueOp("collections", id, "del");
}

export async function putSettings(settings: AppSettings): Promise<void> {
  const db = await getDB();
  await db.put("settings", settings);
  queueOp("settings", settings.id, "put");
}

export async function putSavedTranslation(
  item: SavedTranslation
): Promise<void> {
  const db = await getDB();
  await db.put("savedTranslations", item);
  queueOp("savedTranslations", item.id, "put");
}

export async function deleteSavedTranslationRecord(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("savedTranslations", id);
  queueOp("savedTranslations", id, "del");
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
    "pointers",
  ] as const;
  const tx = db.transaction([...stores], "readwrite");
  await Promise.all(stores.map((s) => tx.objectStore(s).clear()));
  await tx.done;
  const data = await loadAllData();
  await replaceRemoteWithLocal(db);
  return data;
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
  const data = await loadAllData();
  await replaceRemoteWithLocal(db);
  return data;
}

/* ------------------------------ server sync ------------------------------ */

const DOC_STORES = [
  "books",
  "highlights",
  "bookmarks",
  "flashcards",
  "sessions",
  "conversations",
  "collections",
  "settings",
  "savedTranslations",
  "pointers",
] as const;

const OWNER_KEY = "folio-sync-owner";
const initKey = (userId: string) => `folio-sync-init:${userId}`;

type UntypedDB = IDBPDatabase<unknown>;

registerLocalReader({
  async getDoc(store, id) {
    const db = (await getDB()) as unknown as UntypedDB;
    return db.get(store, id);
  },
  async getFile(id) {
    const db = await getDB();
    const rec = await db.get("bookFiles", id);
    return rec ? { mimeType: rec.mimeType, data: rec.data } : undefined;
  },
});

if (typeof window !== "undefined") onceOnline();

async function enqueueAllLocal(db: UntypedDB): Promise<void> {
  for (const store of DOC_STORES) {
    for (const key of await db.getAllKeys(store)) queueOp(store, String(key), "put");
  }
  for (const key of await db.getAllKeys("bookFiles")) {
    queueOp("bookFiles", String(key), "put");
  }
}

async function replaceRemoteWithLocal(typed: IDBPDatabase<FolioDBSchema>): Promise<void> {
  if (!syncEnabled || !getToken()) return;
  clearQueue();
  try {
    await wipeRemote();
    await enqueueAllLocal(typed as unknown as UntypedDB);
  } catch (err) {
    console.warn("Could not reset remote data:", err);
  }
}

/**
 * Merges server data into IndexedDB (server wins unless a local change is still
 * queued) and uploads anything that only exists locally.
 */
export async function syncNow(userId: string): Promise<void> {
  if (!syncEnabled || !getToken()) return;
  const typed = await getDB();
  const db = typed as unknown as UntypedDB;

  const owner = window.localStorage.getItem(OWNER_KEY);
  if (owner && owner !== userId) {
    // A different account used this browser before: never mix their data
    const tx = typed.transaction(
      [...DOC_STORES, "bookFiles"],
      "readwrite"
    );
    await Promise.all(
      [...DOC_STORES, "bookFiles" as const].map((s) => tx.objectStore(s).clear())
    );
    await tx.done;
    clearQueue();
  }
  window.localStorage.setItem(OWNER_KEY, userId);

  const { docs, fileBookIds } = await fetchRemoteDocs();
  const localCount = (
    await Promise.all(DOC_STORES.map((s) => db.count(s)))
  ).reduce((a, b) => a + b, 0);
  const initialized =
    window.localStorage.getItem(initKey(userId)) === "1" &&
    !(docs.length === 0 && localCount > 0);

  const remoteKeys = new Set<string>();
  for (const d of docs) {
    remoteKeys.add(`${d.store}/${d.id}`);
    if (!isQueued(d.store, d.id)) await db.put(d.store, d.data);
  }

  for (const store of DOC_STORES) {
    for (const key of await db.getAllKeys(store)) {
      const id = String(key);
      if (remoteKeys.has(`${store}/${id}`) || isQueued(store, id)) continue;
      if (initialized) await db.delete(store, id);
      else queueOp(store, id, "put");
    }
  }

  const remoteFiles = new Set(fileBookIds);
  for (const key of await db.getAllKeys("bookFiles")) {
    if (!remoteFiles.has(String(key))) queueOp("bookFiles", String(key), "put");
  }

  window.localStorage.setItem(initKey(userId), "1");
  await flushQueue();
}

/** Drops this account's local copy (used on logout so the next user starts clean). */
export async function clearLocalData(): Promise<void> {
  const typed = await getDB();
  const tx = typed.transaction([...DOC_STORES, "bookFiles"], "readwrite");
  await Promise.all(
    [...DOC_STORES, "bookFiles" as const].map((s) => tx.objectStore(s).clear())
  );
  await tx.done;
  clearQueue();
  window.localStorage.removeItem(OWNER_KEY);
}
