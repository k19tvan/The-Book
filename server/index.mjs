import crypto from "node:crypto";
import express from "express";
import pg from "pg";

const {
  DATABASE_URL,
  PORT = "5208",
  ALLOWED_ORIGINS = "*",
  ALLOW_REGISTER = "true",
} = process.env;

if (!DATABASE_URL) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}

const STORES = new Set([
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
]);
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_FILE_BYTES = 200 * 1024 * 1024;

const pool = new pg.Pool({ connectionString: DATABASE_URL, max: 10 });

await pool.query(`
  CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text UNIQUE NOT NULL,
    name text NOT NULL DEFAULT '',
    password_hash text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash text PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL
  );
  CREATE TABLE IF NOT EXISTS docs (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    store text NOT NULL,
    id text NOT NULL,
    data jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, store, id)
  );
  CREATE TABLE IF NOT EXISTS book_files (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    book_id text NOT NULL,
    mime_type text NOT NULL,
    data bytea NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, book_id)
  );
`);

const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

function verifyPassword(password, stored) {
  const [saltHex, hashHex] = stored.split(":");
  const expected = Buffer.from(hashHex, "hex");
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, "hex"), 64);
  return crypto.timingSafeEqual(expected, actual);
}

async function createSession(userId) {
  const token = crypto.randomBytes(32).toString("base64url");
  await pool.query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1,$2,$3)",
    [sha256(token), userId, new Date(Date.now() + SESSION_TTL_MS)]
  );
  return token;
}

// Naive per-IP limiter for auth endpoints (single process)
const attempts = new Map();
function authLimiter(req, res, next) {
  const ip = req.headers["x-forwarded-for"]?.split(",")[0].trim() || req.ip;
  const now = Date.now();
  const entry = attempts.get(ip)?.filter((t) => now - t < 15 * 60 * 1000) ?? [];
  if (entry.length >= 20) {
    return res.status(429).json({ error: "Too many attempts, try again later" });
  }
  entry.push(now);
  attempts.set(ip, entry);
  next();
}

async function requireAuth(req, res, next) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ error: "Unauthorized" });
  const { rows } = await pool.query(
    `SELECT u.id, u.email, u.name FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)]
  );
  if (!rows[0]) return res.status(401).json({ error: "Unauthorized" });
  req.user = rows[0];
  req.tokenHash = sha256(token);
  next();
}

const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

const app = express();
app.set("trust proxy", true);

const origins = ALLOWED_ORIGINS.split(",").map((o) => o.trim());
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && (origins.includes("*") || origins.includes(origin))) {
    res.setHeader("Access-Control-Allow-Origin", origins.includes("*") ? "*" : origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type, ngrok-skip-browser-warning");
    res.setHeader("Access-Control-Allow-Methods", "GET,PUT,POST,DELETE,OPTIONS");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

const json = express.json({ limit: "60mb" });
const raw = express.raw({ type: () => true, limit: MAX_FILE_BYTES });

app.get("/health", wrap(async (_req, res) => {
  await pool.query("SELECT 1");
  res.json({ ok: true });
}));

function validCredentials(email, password) {
  return (
    typeof email === "string" &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    email.length <= 254 &&
    typeof password === "string" &&
    password.length >= 8 &&
    password.length <= 200
  );
}

app.post("/auth/register", authLimiter, json, wrap(async (req, res) => {
  if (ALLOW_REGISTER !== "true") {
    return res.status(403).json({ error: "Registration is disabled" });
  }
  const { email, password, name } = req.body ?? {};
  if (!validCredentials(email, password)) {
    return res.status(400).json({ error: "Valid email and a password of 8+ characters are required" });
  }
  const normalized = email.trim().toLowerCase();
  const { rows } = await pool.query(
    `INSERT INTO users (email, name, password_hash) VALUES ($1,$2,$3)
     ON CONFLICT (email) DO NOTHING RETURNING id, email, name`,
    [normalized, typeof name === "string" ? name.slice(0, 100) : "", hashPassword(password)]
  );
  if (!rows[0]) return res.status(409).json({ error: "Email already registered" });
  res.status(201).json({ token: await createSession(rows[0].id), user: rows[0] });
}));

app.post("/auth/login", authLimiter, json, wrap(async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Email and password are required" });
  }
  const { rows } = await pool.query(
    "SELECT id, email, name, password_hash FROM users WHERE email = $1",
    [email.trim().toLowerCase()]
  );
  const user = rows[0];
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: "Invalid email or password" });
  }
  res.json({
    token: await createSession(user.id),
    user: { id: user.id, email: user.email, name: user.name },
  });
}));

app.get("/auth/me", wrap(requireAuth), (req, res) => {
  res.json({ user: req.user });
});

app.post("/auth/logout", wrap(requireAuth), wrap(async (req, res) => {
  await pool.query("DELETE FROM sessions WHERE token_hash = $1", [req.tokenHash]);
  res.json({ ok: true });
}));

const sync = express.Router();
sync.use(wrap(requireAuth));

sync.get("/docs", wrap(async (req, res) => {
  const { rows } = await pool.query(
    "SELECT store, id, data FROM docs WHERE user_id = $1",
    [req.user.id]
  );
  const { rows: files } = await pool.query(
    "SELECT book_id FROM book_files WHERE user_id = $1",
    [req.user.id]
  );
  res.json({ docs: rows, fileBookIds: files.map((f) => f.book_id) });
}));

sync.delete("/all", wrap(async (req, res) => {
  await pool.query("DELETE FROM docs WHERE user_id = $1", [req.user.id]);
  await pool.query("DELETE FROM book_files WHERE user_id = $1", [req.user.id]);
  res.json({ ok: true });
}));

sync.put("/docs/:store/:id", json, wrap(async (req, res) => {
  const { store, id } = req.params;
  if (!STORES.has(store)) return res.status(400).json({ error: "Unknown store" });
  if (!req.body || typeof req.body !== "object") {
    return res.status(400).json({ error: "JSON object body required" });
  }
  await pool.query(
    `INSERT INTO docs (user_id, store, id, data) VALUES ($1,$2,$3,$4)
     ON CONFLICT (user_id, store, id)
     DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [req.user.id, store, id, JSON.stringify(req.body)]
  );
  res.json({ ok: true });
}));

sync.delete("/docs/:store/:id", wrap(async (req, res) => {
  const { store, id } = req.params;
  if (!STORES.has(store)) return res.status(400).json({ error: "Unknown store" });
  await pool.query(
    "DELETE FROM docs WHERE user_id = $1 AND store = $2 AND id = $3",
    [req.user.id, store, id]
  );
  if (store === "books") {
    await pool.query(
      "DELETE FROM book_files WHERE user_id = $1 AND book_id = $2",
      [req.user.id, id]
    );
  }
  res.json({ ok: true });
}));

sync.put("/files/:bookId", raw, wrap(async (req, res) => {
  if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
    return res.status(400).json({ error: "Binary body required" });
  }
  await pool.query(
    `INSERT INTO book_files (user_id, book_id, mime_type, data) VALUES ($1,$2,$3,$4)
     ON CONFLICT (user_id, book_id)
     DO UPDATE SET mime_type = EXCLUDED.mime_type, data = EXCLUDED.data, updated_at = now()`,
    [
      req.user.id,
      req.params.bookId,
      req.headers["x-mime-type"] || "application/octet-stream",
      req.body,
    ]
  );
  res.json({ ok: true });
}));

sync.get("/files/:bookId", wrap(async (req, res) => {
  const { rows } = await pool.query(
    "SELECT mime_type, data FROM book_files WHERE user_id = $1 AND book_id = $2",
    [req.user.id, req.params.bookId]
  );
  if (!rows[0]) return res.status(404).json({ error: "Not found" });
  res.setHeader("Content-Type", "application/octet-stream");
  res.setHeader("X-Mime-Type", rows[0].mime_type);
  res.setHeader("Access-Control-Expose-Headers", "X-Mime-Type");
  res.send(rows[0].data);
}));

app.use("/sync", sync);

app.use((err, _req, res, _next) => {
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Payload too large" });
  }
  console.error(err);
  res.status(500).json({ error: "Internal error" });
});

// Clean expired sessions hourly
setInterval(() => {
  pool.query("DELETE FROM sessions WHERE expires_at < now()").catch(() => {});
}, 60 * 60 * 1000);

app.listen(Number(PORT), "0.0.0.0", () => console.log(`book-api listening on :${PORT}`));
