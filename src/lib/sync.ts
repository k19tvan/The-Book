export type SyncStore =
  | "books"
  | "highlights"
  | "bookmarks"
  | "flashcards"
  | "sessions"
  | "conversations"
  | "collections"
  | "settings"
  | "savedTranslations"
  | "pointers"
  | "bookFiles";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
export const syncEnabled = API_URL !== "";

const TOKEN_KEY = "folio-auth-token";
const USER_KEY = "folio-auth-user";
const QUEUE_KEY = "folio-sync-queue";
const FLUSH_DELAY_MS = 2500;

export const AUTH_EXPIRED_EVENT = "folio-auth-expired";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
  }
}

function ls(): Storage | null {
  return typeof window === "undefined" ? null : window.localStorage;
}

export function getToken(): string | null {
  return ls()?.getItem(TOKEN_KEY) ?? null;
}

export function getCachedUser(): AuthUser | null {
  const raw = ls()?.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

function setAuth(token: string, user: AuthUser): void {
  ls()?.setItem(TOKEN_KEY, token);
  ls()?.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth(): void {
  ls()?.removeItem(TOKEN_KEY);
  ls()?.removeItem(USER_KEY);
}

export async function apiFetch(
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("ngrok-skip-browser-warning", "1");
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (res.status === 401 && token && !path.startsWith("/auth/")) {
    window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
  }
  return res;
}

async function jsonOrThrow<T>(res: Response): Promise<T> {
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new ApiError(body.error ?? `Request failed (${res.status})`, res.status);
  return body as T;
}

async function authRequest(
  path: string,
  payload: Record<string, string>
): Promise<AuthUser> {
  const res = await apiFetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await jsonOrThrow<{ token: string; user: AuthUser }>(res);
  setAuth(data.token, data.user);
  return data.user;
}

export const login = (email: string, password: string) =>
  authRequest("/auth/login", { email, password });

export const register = (email: string, password: string, name: string) =>
  authRequest("/auth/register", { email, password, name });

export async function logout(): Promise<void> {
  try {
    await apiFetch("/auth/logout", { method: "POST" });
  } catch {
    // Token is dropped locally either way
  }
  clearAuth();
}

/** Returns the user, null when the session is invalid, or undefined when the server is unreachable. */
export async function checkSession(): Promise<AuthUser | null | undefined> {
  try {
    const res = await apiFetch("/auth/me");
    if (res.status === 401) return null;
    if (!res.ok) return undefined;
    const data = (await res.json()) as { user: AuthUser };
    return data.user;
  } catch {
    return undefined;
  }
}

/* ---------- pending-operation queue (survives reloads / offline) ---------- */

type Op = "put" | "del";

function readQueue(): Record<string, Op> {
  try {
    return JSON.parse(ls()?.getItem(QUEUE_KEY) ?? "{}") as Record<string, Op>;
  } catch {
    return {};
  }
}

function writeQueue(q: Record<string, Op>): void {
  ls()?.setItem(QUEUE_KEY, JSON.stringify(q));
}

export function clearQueue(): void {
  ls()?.removeItem(QUEUE_KEY);
}

export function isQueued(store: SyncStore, id: string): boolean {
  return `${store}/${id}` in readQueue();
}

export interface LocalReader {
  getDoc(store: Exclude<SyncStore, "bookFiles">, id: string): Promise<unknown | undefined>;
  getFile(id: string): Promise<{ mimeType: string; data: ArrayBuffer } | undefined>;
}

let reader: LocalReader | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let flushing = false;

export function registerLocalReader(r: LocalReader): void {
  reader = r;
}

export function queueOp(store: SyncStore, id: string, op: Op): void {
  if (!syncEnabled || !getToken()) return;
  const q = readQueue();
  q[`${store}/${id}`] = op;
  writeQueue(q);
  scheduleFlush();
}

export function scheduleFlush(delay = FLUSH_DELAY_MS): void {
  if (!syncEnabled || typeof window === "undefined") return;
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => void flushQueue(), delay);
}

export async function flushQueue(): Promise<void> {
  if (flushing || !reader || !getToken()) return;
  flushing = true;
  try {
    const entries = Object.entries(readQueue());
    for (const [key, op] of entries) {
      const slash = key.indexOf("/");
      const store = key.slice(0, slash) as SyncStore;
      const id = key.slice(slash + 1);
      try {
        await sendOp(store, id, op);
      } catch (err) {
        console.warn("Sync paused:", err);
        return;
      }
      const q = readQueue();
      if (q[key] === op) {
        delete q[key];
        writeQueue(q);
      }
    }
  } finally {
    flushing = false;
  }
}

async function sendOp(store: SyncStore, id: string, op: Op): Promise<void> {
  const enc = encodeURIComponent(id);
  if (store === "bookFiles") {
    if (op === "del") return; // Server removes the file together with its book
    const file = await reader!.getFile(id);
    if (!file) return;
    const res = await apiFetch(`/sync/files/${enc}`, {
      method: "PUT",
      headers: { "X-Mime-Type": file.mimeType },
      body: file.data,
    });
    if (!res.ok) throw new ApiError("File upload failed", res.status);
    return;
  }
  const value = op === "put" ? await reader!.getDoc(store, id) : undefined;
  const res =
    value === undefined
      ? await apiFetch(`/sync/docs/${store}/${enc}`, { method: "DELETE" })
      : await apiFetch(`/sync/docs/${store}/${enc}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(value),
        });
  if (!res.ok) throw new ApiError("Sync request failed", res.status);
}

export interface RemoteDoc {
  store: Exclude<SyncStore, "bookFiles">;
  id: string;
  data: unknown;
}

export async function fetchRemoteDocs(): Promise<{
  docs: RemoteDoc[];
  fileBookIds: string[];
}> {
  return jsonOrThrow(await apiFetch("/sync/docs"));
}

export async function fetchRemoteFile(
  bookId: string
): Promise<{ mimeType: string; data: ArrayBuffer } | null> {
  const res = await apiFetch(`/sync/files/${encodeURIComponent(bookId)}`);
  if (!res.ok) return null;
  return {
    mimeType: res.headers.get("X-Mime-Type") ?? "application/octet-stream",
    data: await res.arrayBuffer(),
  };
}

export async function wipeRemote(): Promise<void> {
  const res = await apiFetch("/sync/all", { method: "DELETE" });
  if (!res.ok) throw new ApiError("Reset failed", res.status);
}

export function onceOnline(): void {
  if (typeof window === "undefined") return;
  window.addEventListener("online", () => scheduleFlush(500));
}
