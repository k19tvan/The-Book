import JSZip from "jszip";
import type {
  Book,
  BookCoverStyle,
  Chapter,
  ChapterBlockType,
} from "@/types";
import { createId } from "@/lib/utils";

export const EPUB_STRUCTURE_VERSION = 3;

const COVER_PALETTES: BookCoverStyle[] = [
  { background: "#3A493E", accent: "#D8CBA8", textColor: "#F6F3EC", pattern: "arch" },
  { background: "#4A3F37", accent: "#E3CFAF", textColor: "#F9F5EE", pattern: "linen" },
  { background: "#3B4A58", accent: "#D5C6A5", textColor: "#F4F1EA", pattern: "botanical" },
  { background: "#E6DFD1", accent: "#657A68", textColor: "#292824", pattern: "minimal" },
  { background: "#5B4440", accent: "#E6D2B5", textColor: "#FAF6EF", pattern: "arch" },
];

function pickCoverStyle(seed: string): BookCoverStyle {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return COVER_PALETTES[hash % COVER_PALETTES.length];
}

function countWords(paragraphs: string[]): number {
  return paragraphs.reduce(
    (sum, p) => sum + p.trim().split(/\s+/).filter(Boolean).length,
    0
  );
}

function cleanFileTitle(filename: string): string {
  return filename
    .replace(/\.epub$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface ImportedBookResult {
  book: Book;
  binary?: { mimeType: string; data: ArrayBuffer };
}

/**
 * Resolves relative paths inside an EPUB zip archive.
 */
function resolveEpubPath(baseDir: string, href: string): string {
  const cleanHref = href.split("#")[0];
  if (!baseDir) return cleanHref.replace(/^\/+/, "");
  const parts = `${baseDir}/${cleanHref}`.split("/");
  const stack: string[] = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") stack.pop();
    else stack.push(part);
  }
  return stack.join("/");
}

interface ExtractedBlock {
  type: ChapterBlockType;
  text: string;
  sourceKey?: string;
}

const BLOCK_CONTAINERS = new Set([
  "BODY",
  "DIV",
  "SECTION",
  "ARTICLE",
  "MAIN",
  "HEADER",
  "FOOTER",
  "ASIDE",
  "FIGURE",
  "UL",
  "OL",
  "DL",
  "DD",
  "DT",
  "NAV",
]);

const SKIP_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "SVG",
  "MATH",
  "NOSCRIPT",
  "TEMPLATE",
  "IFRAME",
]);

const ORNAMENT_REGEX = /^[\s*•·◦○●—–\-~=_§◊❦✦❖✧#†‡]+$/;
const DIVIDER_CLASS_REGEX =
  /(^|[\s_-])(ornament|scene-?break|space-?break|spacebreak|asterism|divider|separator|dingbat|fleuron|sb|break)([\s_-]|$)/i;
const QUOTE_CLASS_REGEX =
  /(^|[\s_-])(blockquote|block-?quote|quote|epigraph|extract|pull-?quote|callout|citation|verse|poem|letter)([\s_-]|$)/i;
const H1_CLASS_REGEX =
  /(^|[\s_-])(h1|chapter-?title|ch-?title|part-?title|book-?title|ct|cn|chap-?head|title-?main)([\s_-]|$)/i;
const H2_CLASS_REGEX =
  /(^|[\s_-])(h2|sub-?head|subhead|section-?head|section-?title|sect-?head|sect1|a-?head|head-?1|heading-?1|heading|level-?1)([\s_-]|$)/i;
const H3_CLASS_REGEX =
  /(^|[\s_-])(h3|h4|h5|h6|b-?head|c-?head|head-?2|head-?3|heading-?2|heading-?3|sect2|sect3|level-?2|level-?3|sub-?sub-?head|minor-?head|cst|ch-?sub|chapter-?sub|subtitle)([\s_-]|$)/i;
const NEW_LABEL_PREFIX_REGEX =
  /^(chapter|part|section|book|appendix|prologue|epilogue|introduction|chương|phần|mục)\b/i;

function normalizeText(raw: string | null | undefined): string {
  return (raw ?? "").replace(/\u00A0/g, " ").replace(/\s+/g, " ").trim();
}

function isPureBoldElement(el: Element): boolean {
  const walker = el.ownerDocument.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let hasText = false;
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const val = (node.textContent ?? "").trim();
    if (!val) continue;
    hasText = true;
    let parent: Element | null = node.parentElement;
    let insideBold = false;
    while (parent && parent !== el) {
      const tag = parent.tagName.toUpperCase();
      const style = (parent.getAttribute("style") ?? "").toLowerCase();
      const cls = parent.getAttribute("class") ?? "";
      if (
        tag === "B" ||
        tag === "STRONG" ||
        /font-weight\s*:\s*(bold|[6-9]00)/.test(style) ||
        /(^|[\s_-])(bold|strong|semibold)([\s_-]|$)/i.test(cls)
      ) {
        insideBold = true;
        break;
      }
      parent = parent.parentElement;
    }
    if (!insideBold) return false;
  }
  return hasText;
}

function isAllCapsHeading(text: string): boolean {
  if (text.length < 3 || text.length > 95) return false;
  if (/[.!?]$/.test(text) && !/\?$/.test(text)) return false;
  const letters = text.match(/\p{L}/gu);
  if (!letters || letters.length < 3) return false;
  return text === text.toUpperCase() && text !== text.toLowerCase();
}

function classifyParagraphLike(
  el: Element,
  text: string,
  inheritedQuote: boolean
): ChapterBlockType {
  const cls = el.getAttribute("class") ?? "";
  const style = (el.getAttribute("style") ?? "").toLowerCase();

  if (
    ORNAMENT_REGEX.test(text) ||
    (text.length <= 8 && DIVIDER_CLASS_REGEX.test(cls))
  ) {
    return "divider";
  }

  if (H1_CLASS_REGEX.test(cls) && text.length <= 160) return "h1";
  if (H2_CLASS_REGEX.test(cls) && text.length <= 160) return "h2";
  if (H3_CLASS_REGEX.test(cls) && text.length <= 160) return "h3";

  if (inheritedQuote || QUOTE_CLASS_REGEX.test(cls)) return "quote";

  // Check explicit bold/large heading heuristics on short paragraphs
  const isShort = text.length >= 2 && text.length <= 110;
  const endsLikeSentence = /\.\s*$/.test(text) && !/^(ch\.|no\.|pt\.|sec\.)/i.test(text);
  const wordCount = text.split(/\s+/).filter(Boolean).length;

  if (isShort && wordCount <= 16 && !endsLikeSentence) {
    if (isAllCapsHeading(text)) {
      return "h2";
    }
    if (
      /font-weight\s*:\s*(bold|[6-9]00)/.test(style) ||
      isPureBoldElement(el)
    ) {
      return wordCount <= 10 ? "h2" : "h3";
    }
  }

  return "p";
}

function hasBlockChildren(el: Element): boolean {
  for (const child of Array.from(el.children)) {
    const tag = child.tagName.toUpperCase();
    if (
      BLOCK_CONTAINERS.has(tag) ||
      tag === "P" ||
      tag === "BLOCKQUOTE" ||
      tag === "LI" ||
      tag === "HR" ||
      /^H[1-6]$/.test(tag) ||
      tag === "PRE"
    ) {
      return true;
    }
  }
  return false;
}

function extractDirectListItemText(li: Element): string {
  const clone = li.cloneNode(true) as Element;
  clone.querySelectorAll("ul, ol").forEach((sub) => sub.remove());
  return normalizeText(clone.textContent);
}

function extractChapterBlocks(htmlDoc: Document): ExtractedBlock[] {
  const blocks: ExtractedBlock[] = [];
  const root = htmlDoc.body ?? htmlDoc.documentElement;
  if (!root) return blocks;

  const isHeadingType = (t: ChapterBlockType) =>
    t === "h1" || t === "h2" || t === "h3";

  const pushBlock = (
    type: ChapterBlockType,
    rawText: string,
    sourceKey?: string
  ) => {
    if (type === "divider") {
      if (blocks.length > 0 && blocks[blocks.length - 1].type !== "divider") {
        blocks.push({ type: "divider", text: "" });
      }
      return;
    }
    const text = normalizeText(rawText);
    if (!text) return;
    if (ORNAMENT_REGEX.test(text)) {
      pushBlock("divider", "");
      return;
    }
    // Skip pure page numbers like "14" or "- 14 -"
    if (type === "p" && /^[-–—\s]*\d{1,4}[-–—\s]*$/.test(text)) return;

    // Merge consecutive wrapped heading lines exported as separate elements with the same tag/class
    // (e.g., <p class="cst">Why Everything Is Relative—Even When It</p><p class="cst">Shouldn’t Be</p>)
    const prev = blocks[blocks.length - 1];
    if (
      prev &&
      isHeadingType(type) &&
      prev.type === type &&
      sourceKey &&
      prev.sourceKey === sourceKey &&
      !NEW_LABEL_PREFIX_REGEX.test(text) &&
      !NEW_LABEL_PREFIX_REGEX.test(prev.text) &&
      prev.text.length + text.length + 1 <= 180
    ) {
      const joiner = /[-–—/]$/.test(prev.text) ? "" : " ";
      prev.text = `${prev.text}${joiner}${text}`;
      return;
    }

    blocks.push({ type, text, sourceKey });
  };

  const getSourceKey = (el: Element): string => {
    const cls = (el.getAttribute("class") ?? "").trim().replace(/\s+/g, " ");
    return `${el.tagName.toUpperCase()}:${cls}`;
  };

  const walk = (el: Element, insideQuote: boolean) => {
    const tag = el.tagName.toUpperCase();
    if (SKIP_TAGS.has(tag)) return;

    if (tag === "HR") {
      pushBlock("divider", "");
      return;
    }

    if (tag === "H1") {
      pushBlock("h1", el.textContent ?? "", getSourceKey(el));
      return;
    }
    if (tag === "H2") {
      pushBlock("h2", el.textContent ?? "", getSourceKey(el));
      return;
    }
    if (/^H[3-6]$/.test(tag)) {
      pushBlock("h3", el.textContent ?? "", getSourceKey(el));
      return;
    }

    if (tag === "BLOCKQUOTE") {
      if (hasBlockChildren(el)) {
        for (const child of Array.from(el.children)) {
          walk(child, true);
        }
      } else {
        pushBlock("quote", el.textContent ?? "", getSourceKey(el));
      }
      return;
    }

    if (tag === "LI") {
      const directText = extractDirectListItemText(el);
      if (directText) {
        pushBlock("list", directText, getSourceKey(el));
      }
      for (const child of Array.from(el.children)) {
        const cTag = child.tagName.toUpperCase();
        if (cTag === "UL" || cTag === "OL") {
          walk(child, insideQuote);
        }
      }
      return;
    }

    if (tag === "P" || tag === "PRE" || tag === "FIGCAPTION") {
      const text = normalizeText(el.textContent);
      if (!text) {
        const cls = el.getAttribute("class") ?? "";
        if (DIVIDER_CLASS_REGEX.test(cls)) {
          pushBlock("divider", "");
        }
        return;
      }
      const blockType = classifyParagraphLike(el, text, insideQuote);
      pushBlock(blockType, text, getSourceKey(el));
      return;
    }

    if (BLOCK_CONTAINERS.has(tag)) {
      const cls = el.getAttribute("class") ?? "";
      const nextQuote = insideQuote || QUOTE_CLASS_REGEX.test(cls);

      if (hasBlockChildren(el)) {
        for (const child of Array.from(el.children)) {
          walk(child, nextQuote);
        }
      } else {
        const text = normalizeText(el.textContent);
        if (text) {
          const blockType = classifyParagraphLike(el, text, nextQuote);
          pushBlock(blockType, text, getSourceKey(el));
        } else if (DIVIDER_CLASS_REGEX.test(cls)) {
          pushBlock("divider", "");
        }
      }
      return;
    }

    // Fallback for custom wrappers
    if (hasBlockChildren(el)) {
      for (const child of Array.from(el.children)) {
        walk(child, insideQuote);
      }
    }
  };

  walk(root, false);

  // Strip trailing dividers
  while (blocks.length > 0 && blocks[blocks.length - 1].type === "divider") {
    blocks.pop();
  }

  return blocks;
}

async function extractTocTitleMap(
  zip: JSZip,
  parser: DOMParser,
  opfDoc: Document,
  baseDir: string,
  manifest: Map<string, { href: string; mediaType: string; properties: string }>
): Promise<Map<string, string>> {
  const titleMap = new Map<string, string>();

  // 1. Try EPUB 3 nav document
  let navItem: { href: string } | undefined;
  for (const item of manifest.values()) {
    if (item.properties.split(/\s+/).includes("nav")) {
      navItem = item;
      break;
    }
  }
  if (navItem) {
    const navPath = resolveEpubPath(baseDir, navItem.href);
    const navDir = navPath.includes("/")
      ? navPath.slice(0, navPath.lastIndexOf("/"))
      : "";
    const navFile = zip.file(navPath);
    if (navFile) {
      const navHtml = await navFile.async("text");
      const navDoc = parser.parseFromString(navHtml, "text/html");
      const links = Array.from(navDoc.querySelectorAll("nav a[href]"));
      for (const a of links) {
        const href = a.getAttribute("href");
        const label = normalizeText(a.textContent);
        if (!href || !label) continue;
        const resolved = resolveEpubPath(navDir, decodeURIComponent(href));
        if (!titleMap.has(resolved)) {
          titleMap.set(resolved, label);
        }
      }
    }
  }

  // 2. Supplement from EPUB 2 NCX if available
  const spineTocId = opfDoc.querySelector("spine")?.getAttribute("toc");
  let ncxItem = spineTocId ? manifest.get(spineTocId) : undefined;
  if (!ncxItem) {
    for (const item of manifest.values()) {
      if (
        item.mediaType === "application/x-dtbncx+xml" ||
        item.href.toLowerCase().endsWith(".ncx")
      ) {
        ncxItem = item;
        break;
      }
    }
  }
  if (ncxItem) {
    const ncxPath = resolveEpubPath(baseDir, ncxItem.href);
    const ncxDir = ncxPath.includes("/")
      ? ncxPath.slice(0, ncxPath.lastIndexOf("/"))
      : "";
    const ncxFile = zip.file(ncxPath);
    if (ncxFile) {
      const ncxXml = await ncxFile.async("text");
      const ncxDoc = parser.parseFromString(ncxXml, "application/xml");
      const navPoints = Array.from(ncxDoc.querySelectorAll("navPoint"));
      for (const np of navPoints) {
        const label = normalizeText(
          np.querySelector("navLabel text")?.textContent
        );
        const src = np.querySelector("content")?.getAttribute("src");
        if (!label || !src) continue;
        const resolved = resolveEpubPath(ncxDir, decodeURIComponent(src));
        if (!titleMap.has(resolved)) {
          titleMap.set(resolved, label);
        }
      }
    }
  }

  return titleMap;
}

export interface ParsedEpubContent {
  title: string;
  author: string;
  description: string;
  coverDataUrl?: string;
  chapters: Chapter[];
  totalWords: number;
}

/**
 * Parses an EPUB ArrayBuffer into structured chapters preserving headings,
 * section breaks, blockquotes, and list items.
 */
export async function parseEpubArrayBuffer(
  buffer: ArrayBuffer,
  fallbackTitle = "Untitled EPUB"
): Promise<ParsedEpubContent> {
  const zip = await JSZip.loadAsync(buffer);
  const parser = new DOMParser();

  let title = cleanFileTitle(fallbackTitle) || "Untitled EPUB";
  let author = "Unknown Author";
  let description = `EPUB book imported from ${fallbackTitle}.`;
  let coverDataUrl: string | undefined;

  // 1. Locate OPF package path from META-INF/container.xml
  const containerFile = zip.file("META-INF/container.xml");
  let opfPath = "";
  if (containerFile) {
    const containerXml = await containerFile.async("text");
    const doc = parser.parseFromString(containerXml, "application/xml");
    const rootfile = doc.querySelector("rootfile");
    opfPath = rootfile?.getAttribute("full-path") ?? "";
  }

  if (!opfPath) {
    const found = Object.keys(zip.files).find((k) => k.endsWith(".opf"));
    opfPath = found ?? "";
  }

  const baseDir = opfPath.includes("/")
    ? opfPath.slice(0, opfPath.lastIndexOf("/"))
    : "";

  const chapters: Chapter[] = [];

  if (opfPath && zip.file(opfPath)) {
    const opfXml = await zip.file(opfPath)!.async("text");
    const opfDoc = parser.parseFromString(opfXml, "application/xml");

    const titleEl =
      opfDoc.querySelector("metadata title") ??
      opfDoc.getElementsByTagNameNS("*", "title")[0];
    if (titleEl?.textContent?.trim()) title = titleEl.textContent.trim();

    const authorEl =
      opfDoc.querySelector("metadata creator") ??
      opfDoc.getElementsByTagNameNS("*", "creator")[0];
    if (authorEl?.textContent?.trim()) author = authorEl.textContent.trim();

    const descEl =
      opfDoc.querySelector("metadata description") ??
      opfDoc.getElementsByTagNameNS("*", "description")[0];
    if (descEl?.textContent?.trim()) {
      description = descEl.textContent
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 320);
    }

    // Build manifest map
    const manifest = new Map<
      string,
      { href: string; mediaType: string; properties: string }
    >();
    const items = Array.from(opfDoc.querySelectorAll("manifest item"));
    for (const item of items) {
      const id = item.getAttribute("id");
      const href = item.getAttribute("href");
      const mediaType = item.getAttribute("media-type") ?? "";
      const properties = item.getAttribute("properties") ?? "";
      if (id && href) {
        manifest.set(id, {
          href: decodeURIComponent(href),
          mediaType,
          properties,
        });
      }
    }

    // Extract TOC titles map for accurate chapter labels
    const tocTitleMap = await extractTocTitleMap(
      zip,
      parser,
      opfDoc,
      baseDir,
      manifest
    );

    // Try extracting cover image
    const coverMeta = opfDoc.querySelector('meta[name="cover"]');
    const coverId = coverMeta?.getAttribute("content");
    let coverItem = coverId ? manifest.get(coverId) : undefined;
    if (!coverItem) {
      for (const item of manifest.values()) {
        if (
          item.properties.includes("cover-image") ||
          (item.mediaType.startsWith("image/") && /cover/i.test(item.href))
        ) {
          coverItem = item;
          break;
        }
      }
    }
    if (coverItem) {
      const coverPath = resolveEpubPath(baseDir, coverItem.href);
      const coverFile = zip.file(coverPath);
      if (coverFile) {
        const b64 = await coverFile.async("base64");
        coverDataUrl = `data:${coverItem.mediaType || "image/jpeg"};base64,${b64}`;
      }
    }

    // Read spine itemrefs in order
    const spineRefs = Array.from(opfDoc.querySelectorAll("spine itemref"));
    for (const ref of spineRefs) {
      const idref = ref.getAttribute("idref");
      if (!idref) continue;
      const entry = manifest.get(idref);
      if (!entry) continue;
      const fullPath = resolveEpubPath(baseDir, entry.href);
      const chapterFile = zip.file(fullPath);
      if (!chapterFile) continue;

      const htmlText = await chapterFile.async("text");
      const htmlDoc = parser.parseFromString(htmlText, "text/html");

      let blocks = extractChapterBlocks(htmlDoc);
      if (blocks.length === 0) {
        const fallbackParas = (htmlDoc.body?.textContent ?? "")
          .split(/\n{2,}/)
          .map((p) => normalizeText(p))
          .filter((p) => p.length > 2);
        blocks = fallbackParas.map((text) => ({ type: "p", text }));
      }

      if (blocks.length === 0) continue;

      const firstHeadingBlock = blocks.find(
        (b) => b.type === "h1" || b.type === "h2"
      );
      const domHeading = normalizeText(
        htmlDoc.querySelector("h1, h2, h3")?.textContent
      );
      const docTitle = normalizeText(htmlDoc.querySelector("title")?.textContent);
      const tocHeading = tocTitleMap.get(fullPath);

      const heading =
        tocHeading ||
        firstHeadingBlock?.text ||
        domHeading ||
        (docTitle && !/^(chapter|section|unknown|untitled|index)/i.test(docTitle)
          ? docTitle
          : "") ||
        `Chapter ${chapters.length + 1}`;

      // Remove duplicate chapter title at the very top of the body so it's not repeated under the header
      const normHead = heading.toLowerCase();
      let subtitle: string | undefined;
      if (
        blocks.length > 1 &&
        (blocks[0].type === "h1" || blocks[0].type === "h2") &&
        (blocks[0].text.toLowerCase() === normHead ||
          normHead.includes(blocks[0].text.toLowerCase()) ||
          blocks[0].text.toLowerCase().includes(normHead))
      ) {
        blocks = blocks.slice(1);
        // If immediately followed by a second heading/subtitle right at the chapter opening, promote to chapter subtitle
        if (
          blocks.length > 1 &&
          (blocks[0].type === "h1" || blocks[0].type === "h2") &&
          blocks[0].text.length <= 130 &&
          blocks[1].type === "p"
        ) {
          subtitle = blocks[0].text;
          blocks = blocks.slice(1);
        }
      }

      while (blocks.length > 0 && blocks[0].type === "divider") {
        blocks = blocks.slice(1);
      }

      if (blocks.length === 0) continue;

      const paragraphs = blocks.map((b) => b.text);
      const blockTypes = blocks.map((b) => b.type);

      chapters.push({
        id: createId("ch"),
        index: chapters.length,
        title: heading.slice(0, 110),
        subtitle,
        paragraphs,
        blockTypes,
        wordCount: countWords(paragraphs),
      });
    }
  }

  if (chapters.length === 0) {
    chapters.push({
      id: createId("ch"),
      index: 0,
      title: "Chapter 1",
      paragraphs: [
        "We imported this EPUB archive, though no standard XHTML text paragraphs were found in its spine.",
      ],
      blockTypes: ["p"],
      wordCount: 16,
    });
  }

  const totalWords = chapters.reduce((s, c) => s + c.wordCount, 0);

  return {
    title,
    author,
    description,
    coverDataUrl,
    chapters,
    totalWords,
  };
}

/**
 * Parses an EPUB (.epub) archive into clean readable chapters, metadata, and optional cover image,
 * while also preserving the raw binary for future upgrades.
 */
async function importEpubFile(file: File): Promise<ImportedBookResult> {
  const buffer = await file.arrayBuffer();
  const parsed = await parseEpubArrayBuffer(buffer, file.name);
  const now = new Date().toISOString();

  const book: Book = {
    id: createId("book"),
    title: parsed.title,
    author: parsed.author,
    description: parsed.description,
    format: "epub",
    coverStyle: pickCoverStyle(parsed.title),
    coverDataUrl: parsed.coverDataUrl,
    collections: [],
    chapters: parsed.chapters,
    totalWords: parsed.totalWords,
    addedAt: now,
    hasBinaryFile: true,
    structureVersion: EPUB_STRUCTURE_VERSION,
    progress: {
      chapterIndex: 0,
      paragraphIndex: 0,
      pageIndex: 0,
      scrollPercent: 0,
      percentComplete: 0,
      updatedAt: now,
      timeSpentSeconds: 0,
    },
  };

  return {
    book,
    binary: { mimeType: "application/epub+zip", data: buffer },
  };
}

export async function importBookFile(file: File): Promise<ImportedBookResult> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".epub") || file.type === "application/epub+zip") {
    return importEpubFile(file);
  }
  throw new Error("Chỉ hỗ trợ định dạng EPUB (.epub). Vui lòng chọn file .epub.");
}
