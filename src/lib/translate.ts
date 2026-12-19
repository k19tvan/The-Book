export interface BilingualLanguageOption {
  code: string;
  label: string;
  shortLabel: string;
}

export const BILINGUAL_LANGUAGES: BilingualLanguageOption[] = [
  { code: "vi", label: "Tiếng Việt", shortLabel: "VI" },
  { code: "en", label: "English", shortLabel: "EN" },
  { code: "ja", label: "日本語 (Japanese)", shortLabel: "JA" },
  { code: "zh-CN", label: "中文 (Chinese)", shortLabel: "ZH" },
  { code: "ko", label: "한국어 (Korean)", shortLabel: "KO" },
  { code: "fr", label: "Français (French)", shortLabel: "FR" },
  { code: "de", label: "Deutsch (German)", shortLabel: "DE" },
  { code: "es", label: "Español (Spanish)", shortLabel: "ES" },
];

const NAME_TO_CODE: Record<string, string> = {
  vietnamese: "vi",
  "tiếng việt": "vi",
  vi: "vi",
  english: "en",
  en: "en",
  japanese: "ja",
  ja: "ja",
  chinese: "zh-CN",
  "zh-cn": "zh-CN",
  zh: "zh-CN",
  korean: "ko",
  ko: "ko",
  french: "fr",
  fr: "fr",
  german: "de",
  de: "de",
  spanish: "es",
  es: "es",
};

export function normalizeTranslateLangCode(langOrName: string): string {
  const key = langOrName.trim().toLowerCase();
  return NAME_TO_CODE[key] ?? (langOrName.trim() || "vi");
}

export function getLanguageLabel(code: string): string {
  const norm = normalizeTranslateLangCode(code);
  return (
    BILINGUAL_LANGUAGES.find((l) => l.code === norm)?.label ?? code
  );
}

export interface SentenceSpan {
  text: string;
  start: number;
  end: number;
}

export interface WordToken {
  word: string;
  trail: string;
  start: number; // offset inside paragraph
  end: number; // end of word (excluding trailing whitespace) inside paragraph
}

/**
 * Splits a paragraph into natural sentences while preserving exact character offsets
 * inside the paragraph (so inline user highlights stay aligned).
 */
export function splitParagraphIntoSentences(paragraph: string): SentenceSpan[] {
  if (!paragraph.trim()) return [];

  const spans: SentenceSpan[] = [];

  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    try {
      const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
      for (const seg of segmenter.segment(paragraph)) {
        const raw = seg.segment;
        const start = seg.index;
        const end = start + raw.length;
        if (!raw.trim()) {
          if (spans.length > 0) {
            spans[spans.length - 1].end = end;
            spans[spans.length - 1].text = paragraph.slice(
              spans[spans.length - 1].start,
              end
            );
          }
          continue;
        }
        // Merge common abbreviation fragments like "LL.D.", "Mr.", "Dr.", "Vol."
        if (
          spans.length > 0 &&
          /(?:\b(?:Mr|Mrs|Ms|Dr|Prof|St|Vol|No|Ed|vs|etc|LL|Ph)\.\s*)$/i.test(
            spans[spans.length - 1].text
          )
        ) {
          spans[spans.length - 1].end = end;
          spans[spans.length - 1].text = paragraph.slice(
            spans[spans.length - 1].start,
            end
          );
        } else {
          spans.push({ text: raw, start, end });
        }
      }
      if (spans.length > 0) return spans;
    } catch {
      // Fallback to regex below
    }
  }

  const regex = /[^.!?。！？]+(?:[.!?。！？]+["”'’)\]]*)?\s*/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(paragraph)) !== null) {
    if (match[0].trim()) {
      spans.push({
        text: match[0],
        start: match.index,
        end: match.index + match[0].length,
      });
    }
  }

  return spans.length > 0
    ? spans
    : [{ text: paragraph, start: 0, end: paragraph.length }];
}

/**
 * Tokenizes a sentence span into word + trailing-space tokens with paragraph offsets.
 */
export function tokenizeSentenceWords(span: SentenceSpan): WordToken[] {
  const tokens: WordToken[] = [];
  const regex = /(\S+)(\s*)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(span.text)) !== null) {
    const word = match[1];
    const trail = match[2] ?? "";
    const start = span.start + match.index;
    const end = start + word.length;
    tokens.push({ word, trail, start, end });
  }
  return tokens;
}

const STORAGE_KEY = "folio-google-translate-cache-v2";
const MAX_STORED_ENTRIES = 2500;

const memoryCache = new Map<string, string>();
let hydrated = false;

function hashText(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function cacheKey(targetLang: string, sourceLang: string, text: string): string {
  return `${sourceLang}:${targetLang}:${text.length}:${hashText(text)}`;
}

function hydrateCache(): void {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const entries = JSON.parse(raw) as Array<[string, string]>;
    if (Array.isArray(entries)) {
      for (const [k, v] of entries) {
        if (typeof k === "string" && typeof v === "string") {
          memoryCache.set(k, v);
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }
}

let persistTimer: ReturnType<typeof setTimeout> | null = null;

function schedulePersistCache(): void {
  if (typeof window === "undefined") return;
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      const entries = Array.from(memoryCache.entries());
      const trimmed =
        entries.length > MAX_STORED_ENTRIES
          ? entries.slice(entries.length - MAX_STORED_ENTRIES)
          : entries;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore quota errors
    }
  }, 400);
}

export function getCachedTranslation(
  text: string,
  targetLang: string,
  sourceLang = "auto"
): string | null {
  hydrateCache();
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const normTarget = normalizeTranslateLangCode(targetLang);
  return memoryCache.get(cacheKey(normTarget, sourceLang, clean)) ?? null;
}

/**
 * Translates an array of sentences in a single batched call to `/api/translate`
 * (using Google Translate `client=at` POST for fast, reliable 1-to-1 sentence mapping).
 */
export async function translateSentencesBatch(
  texts: string[],
  targetLang: string,
  options?: { sourceLang?: string; signal?: AbortSignal }
): Promise<string[]> {
  hydrateCache();
  const normTarget = normalizeTranslateLangCode(targetLang);
  const sourceLang = options?.sourceLang ?? "auto";

  const results = new Array<string>(texts.length).fill("");
  const uncached: Array<{ index: number; clean: string; key: string }> = [];

  for (let i = 0; i < texts.length; i++) {
    const clean = (texts[i] ?? "").replace(/\s+/g, " ").trim();
    if (!clean) {
      results[i] = "";
      continue;
    }
    const key = cacheKey(normTarget, sourceLang, clean);
    const hit = memoryCache.get(key);
    if (hit !== undefined) {
      results[i] = hit;
    } else {
      uncached.push({ index: i, clean, key });
    }
  }

  if (uncached.length === 0) return results;

  const res = await fetch("/api/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      texts: uncached.map((u) => u.clean),
      targetLang: normTarget,
      sourceLang,
    }),
    signal: options?.signal,
  });

  const json = (await res.json()) as {
    translations?: string[];
    error?: string;
  };

  if (!res.ok || !Array.isArray(json.translations)) {
    throw new Error(json.error || `Translate API HTTP ${res.status}`);
  }

  for (let j = 0; j < uncached.length; j++) {
    const translated = (json.translations[j] ?? "").trim();
    results[uncached[j].index] = translated;
    if (translated) {
      memoryCache.set(uncached[j].key, translated);
    }
  }
  schedulePersistCache();

  return results;
}

/**
 * Translates a single passage (used by Selection Toolbar -> Translate).
 */
export async function translateWithGoogle(
  text: string,
  targetLang: string,
  options?: { sourceLang?: string; signal?: AbortSignal }
): Promise<{ translatedText: string; detectedSourceLang?: string }> {
  const [translatedText] = await translateSentencesBatch([text], targetLang, options);
  return { translatedText: translatedText ?? "" };
}
