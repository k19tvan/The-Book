import { NextResponse } from "next/server";

interface TranslateRequest {
  text?: string;
  texts?: string[];
  targetLang?: string;
  sourceLang?: string;
}

const AT_UA =
  "AndroidTranslate/5.3.0.RC02.130475354-53000263 5.1 phone TRANSLATE_OPM5_TEST_1";
const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

// Server-side LRU-style memory cache so repeated page flips are instant
const SERVER_CACHE = new Map<string, string>();
const MAX_SERVER_CACHE = 4000;

function getCacheKey(sl: string, tl: string, text: string): string {
  return `${sl}|${tl}|${text}`;
}

function setServerCache(key: string, value: string): void {
  if (SERVER_CACHE.size >= MAX_SERVER_CACHE) {
    const firstKey = SERVER_CACHE.keys().next().value;
    if (firstKey !== undefined) SERVER_CACHE.delete(firstKey);
  }
  SERVER_CACHE.set(key, value);
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, dec: string) =>
      String.fromCodePoint(parseInt(dec, 10))
    );
}

function parseGoogleSingleResponse(data: unknown): {
  translated: string;
  detectedSourceLang?: string;
} {
  if (!Array.isArray(data)) return { translated: "" };
  const segments = Array.isArray(data[0])
    ? (data[0] as Array<[unknown, unknown]>)
    : [];
  const translated = segments
    .map((seg) =>
      Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""
    )
    .join("");
  const detectedSourceLang =
    typeof data[2] === "string" ? data[2] : undefined;
  return { translated, detectedSourceLang };
}

/**
 * Calls Google Translate via `client=at` POST (reliable, supports long batches),
 * with `client=gtx` and mobile web fallback.
 */
async function callGoogleTranslateRaw(
  payload: string,
  targetLang: string,
  sourceLang: string
): Promise<{ translated: string; detectedSourceLang?: string }> {
  const clean = payload.trim();
  if (!clean) return { translated: "" };

  const formBody = new URLSearchParams({ q: clean }).toString();

  // 1. Primary: Google Translate `client=at` POST (verified HTTP 200 JSON)
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=at&sl=${encodeURIComponent(
      sourceLang
    )}&tl=${encodeURIComponent(targetLang)}&dt=t`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "User-Agent": AT_UA,
        "Content-Type": "application/x-www-form-urlencoded;charset=utf-8",
      },
      body: formBody,
      cache: "no-store",
    });

    if (res.ok && (res.headers.get("content-type") ?? "").includes("json")) {
      const json = (await res.json()) as unknown;
      const parsed = parseGoogleSingleResponse(json);
      if (parsed.translated.trim()) {
        return parsed;
      }
    }
  } catch {
    // Fall through to secondary endpoint
  }

  // 2. Secondary: `client=gtx` POST
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      sourceLang
    )}&tl=${encodeURIComponent(targetLang)}&dt=t`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "User-Agent": BROWSER_UA,
        "Content-Type": "application/x-www-form-urlencoded;charset=utf-8",
      },
      body: formBody,
      cache: "no-store",
    });

    if (res.ok && (res.headers.get("content-type") ?? "").includes("json")) {
      const json = (await res.json()) as unknown;
      const parsed = parseGoogleSingleResponse(json);
      if (parsed.translated.trim()) {
        return parsed;
      }
    }
  } catch {
    // Fall through to mobile web
  }

  // 3. Fallback: Google Translate mobile HTML
  const mobileUrl = `https://translate.google.com/m?sl=${encodeURIComponent(
    sourceLang
  )}&tl=${encodeURIComponent(targetLang)}&q=${encodeURIComponent(clean)}`;

  const mobileRes = await fetch(mobileUrl, {
    headers: { "User-Agent": BROWSER_UA },
    cache: "no-store",
  });

  if (!mobileRes.ok) {
    throw new Error(`Google Translate returned HTTP ${mobileRes.status}`);
  }

  const html = await mobileRes.text();
  const match = html.match(/<div class="result-container">([\s\S]*?)<\/div>/i);
  if (!match?.[1]) {
    throw new Error("Google Translate did not return a valid translation");
  }

  return { translated: decodeHtmlEntities(match[1]).trim() };
}

async function translateSingleCached(
  text: string,
  targetLang: string,
  sourceLang: string
): Promise<{ translated: string; detectedSourceLang?: string }> {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return { translated: "" };

  const key = getCacheKey(sourceLang, targetLang, clean);
  const hit = SERVER_CACHE.get(key);
  if (hit !== undefined) {
    return { translated: hit };
  }

  const r = await callGoogleTranslateRaw(clean, targetLang, sourceLang);
  const out = r.translated.trim();
  if (out) setServerCache(key, out);
  return { translated: out, detectedSourceLang: r.detectedSourceLang };
}

/**
 * Translates an array of sentences efficiently in newline-delimited batches
 * while guaranteeing exact 1-to-1 sentence index alignment.
 */
async function translateBatchExact(
  texts: string[],
  targetLang: string,
  sourceLang: string
): Promise<{ translations: string[]; detectedSourceLang?: string }> {
  const results = new Array<string>(texts.length).fill("");
  const missing: Array<{ index: number; clean: string }> = [];
  let detectedSourceLang: string | undefined;

  for (let i = 0; i < texts.length; i++) {
    const clean = (texts[i] ?? "").replace(/[\r\n]+/g, " ").trim();
    if (!clean) {
      results[i] = "";
      continue;
    }
    const hit = SERVER_CACHE.get(getCacheKey(sourceLang, targetLang, clean));
    if (hit !== undefined) {
      results[i] = hit;
    } else {
      missing.push({ index: i, clean });
    }
  }

  // Group missing sentences into ~2400-char batches separated by `\n`
  const batches: Array<Array<{ index: number; clean: string }>> = [];
  let current: Array<{ index: number; clean: string }> = [];
  let currentLen = 0;

  for (const item of missing) {
    if (current.length > 0 && currentLen + item.clean.length + 1 > 2400) {
      batches.push(current);
      current = [];
      currentLen = 0;
    }
    current.push(item);
    currentLen += item.clean.length + 1;
  }
  if (current.length > 0) batches.push(current);

  for (const batch of batches) {
    if (batch.length === 1) {
      const one = batch[0];
      const r = await translateSingleCached(one.clean, targetLang, sourceLang);
      results[one.index] = r.translated;
      if (!detectedSourceLang && r.detectedSourceLang) {
        detectedSourceLang = r.detectedSourceLang;
      }
      continue;
    }

    const joined = batch.map((b) => b.clean).join("\n");
    const r = await callGoogleTranslateRaw(joined, targetLang, sourceLang);
    if (!detectedSourceLang && r.detectedSourceLang) {
      detectedSourceLang = r.detectedSourceLang;
    }

    const lines = r.translated
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map((l) => l.trim())
      .filter((l, idx, arr) => !(l === "" && idx === arr.length - 1));

    if (lines.length === batch.length) {
      for (let j = 0; j < batch.length; j++) {
        const translated = lines[j];
        results[batch[j].index] = translated;
        if (translated) {
          setServerCache(
            getCacheKey(sourceLang, targetLang, batch[j].clean),
            translated
          );
        }
      }
    } else {
      // Exact fallback per sentence if Google merged or split a newline
      for (const item of batch) {
        const single = await translateSingleCached(
          item.clean,
          targetLang,
          sourceLang
        );
        results[item.index] = single.translated;
      }
    }
  }

  return { translations: results, detectedSourceLang };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as TranslateRequest;
    const targetLang = (body.targetLang || "vi").trim();
    const sourceLang = (body.sourceLang || "auto").trim();

    if (Array.isArray(body.texts)) {
      const { translations, detectedSourceLang } = await translateBatchExact(
        body.texts,
        targetLang,
        sourceLang
      );
      return NextResponse.json({
        translations,
        detectedSourceLang,
      });
    }

    if (typeof body.text === "string" && body.text.trim()) {
      const r = await translateSingleCached(body.text, targetLang, sourceLang);
      return NextResponse.json({
        translatedText: r.translated,
        detectedSourceLang: r.detectedSourceLang,
      });
    }

    return NextResponse.json(
      { error: "Missing 'text' or 'texts' payload" },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to translate via Google Translate",
      },
      { status: 502 }
    );
  }
}
