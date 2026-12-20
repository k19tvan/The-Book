"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  List,
  Type,
  Bookmark,
  BookmarkCheck,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  X,
  Trash2,
  BookOpen,
  Languages,
  Loader2,
  Columns2,
  AlignJustify,
  RotateCw,
  Bold,
  HelpCircle,
  StickyNote,
  Undo2,
  ArrowLeftRight,
  MapPin,
  Pencil,
  Plus,
  Check,
} from "lucide-react";
import type {
  BilingualLayout,
  ChapterBlockType,
  FontFamily,
  MarginWidth,
  ReaderTheme,
  ReadingPointer,
  SavedPhraseSide,
  SavedTranslation,
  SplitRatio,
} from "@/types";
import { useFolio, type PointerPosition } from "@/context/FolioContext";
import { graphemes, pointerColors } from "@/lib/readingPointers";
import {
  BILINGUAL_LANGUAGES,
  getCachedTranslation,
  getLanguageLabel,
  splitParagraphIntoSentences,
  tokenizeSentenceWords,
  translateSentencesBatch,
  translateWithGoogle,
} from "@/lib/translate";
import {
  cn,
  createId,
  estimateRemainingMinutes,
  formatDuration,
} from "@/lib/utils";
import { Button } from "@/components/ui/primitives";

const THEME_STYLES: Record<
  ReaderTheme,
  {
    label: string;
    translatedSheetColor: string;
    textClass: string;
    trTextClass: string;
    mutedClass: string;
    chromeBg: string;
    borderClass: string;
    popoverClass: string;
    popoverSubtleClass: string;
    activeSentenceBg: string;
    activeTrSentenceBg: string;
    cursorClass: string;
    selectedRangeClass: string;
    swatch: string;
    isDark: boolean;
  }
> = {
  light: {
    label: "Ivory",
    translatedSheetColor: "#F1EDE4",
    textClass: "text-[#1F1E1A]",
    trTextClass: "text-[#35332E]",
    mutedClass: "text-[#747067]",
    chromeBg: "bg-[#FAF8F4]/95",
    borderClass: "border-[#E5E0D3]",
    popoverClass: "bg-[#FFFFFF] text-[#1F1E1A] border-[#E4DFD2]",
    popoverSubtleClass: "bg-[#F3F0E8] text-[#59554D]",
    activeSentenceBg: "bg-[#F7E3A1]/55",
    activeTrSentenceBg: "bg-[#F7E3A1]/70 text-[#1F1E1A]",
    cursorClass:
      "border-b-[2.5px] border-[#C8643A] pb-[1px] bg-[#C8643A]/12 rounded-t-[3px]",
    selectedRangeClass: "bg-[#C8643A]/24 text-[#1F1E1A]",
    swatch: "#FAF8F4",
    isDark: false,
  },
  paper: {
    label: "Giấy ấm",
    translatedSheetColor: "#EAE0CE",
    textClass: "text-[#2A251D]",
    trTextClass: "text-[#3D362B]",
    mutedClass: "text-[#7B7160]",
    chromeBg: "bg-[#F4ECE0]/95",
    borderClass: "border-[#DFD4C0]",
    popoverClass: "bg-[#FBF7EE] text-[#2A251D] border-[#DFD4C0]",
    popoverSubtleClass: "bg-[#EFE6D6] text-[#5C5243]",
    activeSentenceBg: "bg-[#EED58B]/55",
    activeTrSentenceBg: "bg-[#EED58B]/70 text-[#2A251D]",
    cursorClass:
      "border-b-[2.5px] border-[#B8542B] pb-[1px] bg-[#B8542B]/12 rounded-t-[3px]",
    selectedRangeClass: "bg-[#B8542B]/24 text-[#2A251D]",
    swatch: "#F4ECE0",
    isDark: false,
  },
  sepia: {
    label: "Hổ phách",
    translatedSheetColor: "#E0CFAF",
    textClass: "text-[#35281A]",
    trTextClass: "text-[#463624]",
    mutedClass: "text-[#7B664D]",
    chromeBg: "bg-[#EADCC3]/95",
    borderClass: "border-[#D5C1A0]",
    popoverClass: "bg-[#F3E7D2] text-[#35281A] border-[#D5C1A0]",
    popoverSubtleClass: "bg-[#E4D3B5] text-[#5D4933]",
    activeSentenceBg: "bg-[#D9B669]/45",
    activeTrSentenceBg: "bg-[#D9B669]/60 text-[#2C2014]",
    cursorClass:
      "border-b-[2.5px] border-[#A3421B] pb-[1px] bg-[#A3421B]/14 rounded-t-[3px]",
    selectedRangeClass: "bg-[#A3421B]/25 text-[#2C2014]",
    swatch: "#EADCC3",
    isDark: false,
  },
  dusk: {
    label: "Chiều tà",
    translatedSheetColor: "#161B26",
    textClass: "text-[#E6EBF5]",
    trTextClass: "text-[#C7D0E2]",
    mutedClass: "text-[#8B97B0]",
    chromeBg: "bg-[#1D2330]/95",
    borderClass: "border-[#2D364A]",
    popoverClass: "bg-[#232A3A] text-[#E6EBF5] border-[#333E54]",
    popoverSubtleClass: "bg-[#1A202D] text-[#A4B0C9]",
    activeSentenceBg: "bg-[#4F5BD5]/28",
    activeTrSentenceBg: "bg-[#4F5BD5]/34 text-[#F3F6FD]",
    cursorClass:
      "border-b-[2.5px] border-[#F0935B] pb-[1px] bg-[#F0935B]/16 rounded-t-[3px]",
    selectedRangeClass: "bg-[#F0935B]/30 text-[#FFFFFF]",
    swatch: "#1D2330",
    isDark: true,
  },
  dark: {
    label: "Đêm sâu",
    translatedSheetColor: "#1C2023",
    textClass: "text-[#E8E5DD]",
    trTextClass: "text-[#C7C4BC]",
    mutedClass: "text-[#929089]",
    chromeBg: "bg-[#15181A]/95",
    borderClass: "border-[#2B3034]",
    popoverClass: "bg-[#1E2327] text-[#E8E5DD] border-[#31383D]",
    popoverSubtleClass: "bg-[#161A1D] text-[#A5A39C]",
    activeSentenceBg: "bg-[#2D6A5B]/36",
    activeTrSentenceBg: "bg-[#2D6A5B]/42 text-[#F5F4F0]",
    cursorClass:
      "border-b-[2.5px] border-[#E88B63] pb-[1px] bg-[#E88B63]/16 rounded-t-[3px]",
    selectedRangeClass: "bg-[#E88B63]/30 text-[#FFFFFF]",
    swatch: "#15181A",
    isDark: true,
  },
};

const SPLIT_GRID_MAP: Record<SplitRatio, string> = {
  "45-55": "md:grid-cols-[45fr_55fr]",
  "50-50": "md:grid-cols-2",
  "55-45": "md:grid-cols-[55fr_45fr]",
};

/**
 * Bionic Reading helper: bolds the leading fixation letters of each word
 * so eyes track faster across both English and Vietnamese prose.
 */
function renderBionicWord(
  word: string,
  enabled: boolean,
  render: (text: string, offset: number) => React.ReactNode = (text) => text
): React.ReactNode {
  if (!enabled || !word) return render(word, 0);
  const match = word.match(/^([^\p{L}\p{N}]*)([\p{L}\p{N}\p{M}'’\-]+)(.*)$/u);
  if (!match) return render(word, 0);
  const [, lead, core, tail] = match;
  const chars = Array.from(graphemes.segment(core), ({ segment }) => segment);
  const len = chars.length;
  const boldLen =
    len <= 1
      ? 1
      : len <= 3
        ? 1
        : len <= 5
          ? 2
          : len <= 8
            ? 3
            : Math.ceil(len * 0.42);
  const boldPart = chars.slice(0, boldLen).join("");
  const restPart = chars.slice(boldLen).join("");

  return (
    <>
      {render(lead, 0)}
      <strong className="font-semibold tracking-[-0.005em]">
        {render(boldPart, lead.length)}
      </strong>
      {restPart ? (
        <span className="opacity-[0.86]">
          {render(restPart, lead.length + boldPart.length)}
        </span>
      ) : null}
      {render(tail, lead.length + core.length)}
    </>
  );
}

type PointerMark = { offset: number; color: string; name: string };
type PointerAnchor = Pick<ReadingPointer, "chapterIndex" | "paragraphIndex" | "characterOffset">;

function isOwnScroller(el: HTMLElement | null): el is HTMLElement {
  return Boolean(el && el.scrollHeight > el.clientHeight + 2);
}

function renderPointerMarks(text: string, offset: number, marks: PointerMark[]) {
  if (!marks.some((mark) => mark.offset >= offset && mark.offset < offset + text.length)) {
    return text;
  }
  const parts: React.ReactNode[] = [];
  let start = 0;
  for (const { index, segment } of graphemes.segment(text)) {
    const here = marks.filter((mark) => mark.offset === offset + index);
    if (!here.length) continue;
    const names = here.map(({ name }) => name).join(", ");
    const colors = here.flatMap(({ color }, i) => [
      `${color} ${(i / here.length) * 100}%`,
      `${color} ${((i + 1) / here.length) * 100}%`,
    ]).join(", ");
    parts.push(text.slice(start, index), (
      <span
        key={index}
        data-reading-pointer={offset + index}
        title={names}
        style={{
          backgroundImage: `linear-gradient(to right, ${colors})`,
          backgroundSize: "100% 4px",
          backgroundPosition: "left bottom",
          backgroundRepeat: "no-repeat",
        }}
      >
        {segment}
      </span>
    ));
    start = index + segment.length;
  }
  parts.push(text.slice(start));
  return parts;
}

function clickedCharacter(event: React.MouseEvent<HTMLSpanElement>, word: string) {
  const { clientX: x, clientY: y, currentTarget } = event;
  const caret = document.caretPositionFromPoint?.(x, y);
  const range = caret ? null : document.caretRangeFromPoint?.(x, y);
  const node = caret?.offsetNode ?? range?.startContainer;
  if (!node || !currentTarget.contains(node)) return 0;

  const prefix = document.createRange();
  prefix.selectNodeContents(currentTarget);
  prefix.setEnd(node, caret?.offset ?? range?.startOffset ?? 0);
  const offset = prefix.toString().length;
  const segments = graphemes.segment(word);
  const before = segments.containing(offset - 1);
  const after = segments.containing(offset);
  const walker = document.createTreeWalker(currentTarget, NodeFilter.SHOW_TEXT);
  let start = 0;
  for (let text = walker.nextNode(); text; text = walker.nextNode()) {
    const end = start + (text.textContent?.length ?? 0);
    for (const candidate of [before, after]) {
      if (!candidate || candidate.index < start || candidate.index >= end) continue;
      const character = document.createRange();
      character.setStart(text, candidate.index - start);
      character.setEnd(text, Math.min(end, candidate.index + candidate.segment.length) - start);
      if (Array.from(character.getClientRects()).some((rect) =>
        x >= rect.left && x < rect.right && y >= rect.top && y <= rect.bottom
      )) return candidate.index;
    }
    start = end;
  }
  return after?.index ?? before?.index ?? 0;
}

function renderBionicText(text: string, enabled: boolean): React.ReactNode {
  if (!enabled || !text) return text;
  const parts = text.split(/(\s+)/);
  return parts.map((part, idx) =>
    /^\s+$/.test(part) ? (
      <React.Fragment key={idx}>{part}</React.Fragment>
    ) : (
      <React.Fragment key={idx}>{renderBionicWord(part, true)}</React.Fragment>
    )
  );
}

const FONT_CLASS_MAP: Record<FontFamily, string> = {
  literata: "reader-font-literata",
  newsreader: "reader-font-newsreader",
  crimson: "reader-font-crimson",
  inter: "reader-font-inter",
};

const MARGIN_WIDTH_MAP: Record<MarginWidth, string> = {
  narrow: "max-w-[620px]",
  medium: "max-w-[740px]",
  wide: "max-w-[880px]",
};

const READER_SHEET_CLASS =
  "reader-sheet mx-auto w-full rounded-md border shadow-[0_12px_30px_-14px_rgba(0,0,0,0.42)]";

type ReaderSheetStyle = React.CSSProperties & { "--reader-sheet-color": string };

interface ActiveSelection {
  text: string;
  x: number;
  y: number;
}

interface PageWordModel {
  globalWordIdx: number;
  word: string;
  trail: string;
  start: number;
  end: number;
}

interface PageSentenceModel {
  globalSentenceIdx: number;
  paraIdx: number;
  localSentenceIdx: number;
  text: string;
  words: PageWordModel[];
}

const SCROLL_INITIAL_PARAGRAPHS = 18;
const SCROLL_BATCH_PARAGRAPHS = 16;

interface PageParagraphModel {
  paraIdx: number;
  text: string;
  blockType: ChapterBlockType;
  sentences: PageSentenceModel[];
  firstWordIdx: number;
  lastWordIdx: number;
  firstSentenceIdx: number;
  lastSentenceIdx: number;
}

function isHeadingBlock(type?: ChapterBlockType): boolean {
  return type === "h1" || type === "h2" || type === "h3";
}

function isKickerLabel(text: string): boolean {
  const trimmed = text.trim();
  return (
    trimmed.length <= 36 &&
    /^(chapter|part|section|book|act|appendix|prologue|epilogue|chương|phần|mục)\b/i.test(
      trimmed
    )
  );
}

function getBlockContainerClass(
  blockType: ChapterBlockType,
  isDark: boolean,
  borderClass: string,
  pane: "orig" | "tr",
  isFirstOnPage: boolean,
  prevBlockType?: ChapterBlockType,
  nextBlockType?: ChapterBlockType,
  text = "",
  prevText = ""
): { className: string; showDot: boolean } {
  const followsHeading = isHeadingBlock(prevBlockType);
  const prevWasKicker = followsHeading && isKickerLabel(prevText);
  const followsRealHeading = followsHeading && !prevWasKicker;
  const followedByHeading = isHeadingBlock(nextBlockType);
  const isKicker =
    isHeadingBlock(blockType) && followedByHeading && isKickerLabel(text);

  if (isKicker) {
    return {
      showDot: false,
      className: cn(
        "font-sans text-[0.7em] font-semibold uppercase tracking-[0.18em] leading-snug opacity-70",
        !isFirstOnPage && !followsHeading && cn("pt-7 mt-9 border-t", borderClass),
        followsHeading && "-mt-4"
      ),
    };
  }

  switch (blockType) {
    case "h1":
      return {
        showDot: !followsHeading,
        className: cn(
          followsRealHeading
            ? "text-[1.08em] font-medium italic opacity-85 tracking-tight leading-snug text-pretty -mt-4"
            : "text-[1.34em] font-semibold tracking-tight leading-snug text-pretty",
          !isFirstOnPage &&
            !followsHeading &&
            cn("pt-7 mt-9 border-t", borderClass),
          prevWasKicker && "-mt-4"
        ),
      };
    case "h2":
      return {
        showDot: !followsHeading,
        className: cn(
          followsRealHeading
            ? "text-[1.04em] font-medium italic opacity-85 tracking-tight leading-snug text-pretty -mt-4"
            : "text-[1.22em] font-semibold tracking-tight leading-snug text-pretty",
          !isFirstOnPage &&
            !followsHeading &&
            cn("pt-6 mt-8 border-t", borderClass),
          prevWasKicker && "-mt-4"
        ),
      };
    case "h3":
      return {
        showDot: false,
        className: cn(
          followsHeading
            ? "text-[0.98em] font-normal italic opacity-80 leading-snug text-pretty -mt-4"
            : cn(
                "text-[1.04em] font-semibold tracking-tight leading-snug text-pretty",
                !isFirstOnPage && "pt-3",
                pane === "orig"
                  ? isDark
                    ? "text-[#E7A282]"
                    : "text-[#8F4728]"
                  : isDark
                    ? "text-[#7CC4B0]"
                    : "text-[#22584B]"
              )
        ),
      };
    case "quote":
      return {
        showDot: false,
        className: cn(
          "pl-4 sm:pl-5 py-2 rounded-r-xl border-l-[3px] italic opacity-92 text-pretty",
          isDark
            ? "border-white/25 bg-white/[0.03]"
            : "border-black/20 bg-black/[0.028]"
        ),
      };
    case "list":
      return {
        showDot: false,
        className:
          "relative pl-5 text-pretty tracking-[0.004em] before:content-['•'] before:absolute before:left-1.5 before:opacity-50",
      };
    default:
      return {
        showDot: false,
        className: "text-pretty tracking-[0.004em]",
      };
  }
}

/**
 * Renders a paragraph split into sentences & words with underline cursor,
 * active sentence tint, and Shift-arrow range selection.
 * Memoized with paragraph-scoped indices so moving the cursor only re-renders 1–2 paragraphs.
 */
const InteractiveParagraph = React.memo(function InteractiveParagraph({
  para,
  activeWordIdx,
  activeSentenceIdx,
  selectedRange,
  themeKey,
  bionicReading,
  pointerMarks,
  onWordClick,
}: {
  para: PageParagraphModel;
  activeWordIdx: number;
  activeSentenceIdx: number;
  selectedRange: { start: number; end: number } | null;
  themeKey: ReaderTheme;
  bionicReading: boolean;
  pointerMarks?: PointerMark[];
  onWordClick: (wordIdx: number, shiftKey: boolean, characterOffset: number) => void;
}) {
  const style = THEME_STYLES[themeKey] ?? THEME_STYLES.light;

  return (
    <>
      {para.sentences.map((sent) => {
        const isSentActive = sent.globalSentenceIdx === activeSentenceIdx;
        return (
          <span
            key={sent.globalSentenceIdx}
            data-orig-sentence={sent.globalSentenceIdx}
            className={cn(
              "rounded-[5px] box-decoration-clone transition-colors duration-150",
              isSentActive && style.activeSentenceBg
            )}
          >
            {sent.words.map((w) => {
              const isWordActive = w.globalWordIdx === activeWordIdx;
              const isInSelectedRange =
                selectedRange !== null &&
                w.globalWordIdx >= selectedRange.start &&
                w.globalWordIdx <= selectedRange.end;
              const isTrailInSelectedRange =
                selectedRange !== null &&
                w.globalWordIdx >= selectedRange.start &&
                w.globalWordIdx < selectedRange.end;

              return (
                <React.Fragment key={w.globalWordIdx}>
                  <span
                    data-cursor-word={w.globalWordIdx}
                    onClick={(e) => {
                      const sel = window.getSelection();
                      if (sel && !sel.isCollapsed) return;
                      e.stopPropagation();
                      onWordClick(w.globalWordIdx, e.shiftKey, w.start + clickedCharacter(e, w.word));
                    }}
                    className={cn(
                      "cursor-pointer transition-colors duration-100",
                      isInSelectedRange && style.selectedRangeClass,
                      isInSelectedRange &&
                        w.globalWordIdx === selectedRange?.start &&
                        "rounded-l-[4px] pl-[1px]",
                      isInSelectedRange &&
                        w.globalWordIdx === selectedRange?.end &&
                        "rounded-r-[4px] pr-[1px]",
                      isWordActive && style.cursorClass
                    )}
                  >
                    {renderBionicWord(
                      w.word,
                      bionicReading,
                      pointerMarks
                        ? (text, offset) => renderPointerMarks(text, w.start + offset, pointerMarks)
                        : undefined
                    )}
                  </span>
                  {w.trail ? (
                    isTrailInSelectedRange ? (
                      <span className={style.selectedRangeClass}>{w.trail}</span>
                    ) : (
                      w.trail
                    )
                  ) : null}
                </React.Fragment>
              );
            })}
          </span>
        );
      })}
    </>
  );
});

export function ReaderScreen() {
  const {
    activeBook,
    books,
    bookmarks,
    savedTranslations,
    settings,
    setScreen,
    notify,
    updateBookProgress,
    updateReaderSettings,
    addBookmark,
    removeBookmark,
    pointers,
    getActivePointer,
    recordPointerPosition,
    createPointer,
    selectPointer,
    renamePointer,
    removePointer,
    saveTranslation,
    removeSavedTranslation,
  } = useFolio();

  const book = activeBook ?? books[0] ?? null;
  const reader = settings.reader;
  const theme = THEME_STYLES[reader.theme] ?? THEME_STYLES.light;
  const sheetStyle: ReaderSheetStyle = { "--reader-sheet-color": theme.swatch };
  const translatedSheetStyle: ReaderSheetStyle = { "--reader-sheet-color": theme.translatedSheetColor };
  const bilingualEnabled = Boolean(reader.bilingualEnabled);
  const bilingualLayout: BilingualLayout =
    reader.bilingualLayout ?? "side-by-side";
  const bilingualTargetLang = reader.bilingualTargetLang ?? "vi";
  const bionicReading = Boolean(reader.bionicReading);
  const showSavedTranslations = reader.showSavedTranslations ?? true;
  const splitRatio: SplitRatio = reader.splitRatio ?? "50-50";
  const isSplitBilingual = bilingualEnabled && bilingualLayout === "side-by-side";

  const readSavedPosition = () => {
    if (!book || typeof window === "undefined") return null;
    try {
      const raw = window.sessionStorage.getItem(`folio-reader-pos:${book.id}`);
      if (!raw) return null;
      return JSON.parse(raw) as {
        chapterIndex?: number;
        pageIndex?: number;
        pageKey?: string;
        wordIdx?: number;
        scrollCount?: number;
      };
    } catch {
      return null;
    }
  };

  const [startPointer] = useState(() => book ? getActivePointer(book.id) : null);
  const pendingPointerJumpRef = useRef<PointerAnchor | null>(startPointer);
  const pendingBookmarkJumpRef = useRef<{ chapter: number; para: number } | null>(null);
  const positionRef = useRef<PointerPosition | null>(null);
  const scrollCaptureTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCursorScroll = useRef("");

  const [chapterIndex, setChapterIndex] = useState(() => {
    if (!book) return 0;
    const saved = readSavedPosition();
    const raw =
      startPointer?.chapterIndex ??
      saved?.chapterIndex ??
      book.progress.chapterIndex ??
      0;
    return Math.min(Math.max(0, raw), Math.max(0, book.chapters.length - 1));
  });
  const [pageIndex, setPageIndex] = useState(() => {
    const saved = readSavedPosition();
    if (startPointer) return 0;
    return Math.max(0, saved?.pageIndex ?? book?.progress.pageIndex ?? 0);
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [tocTab, setTocTab] = useState<"contents" | "bookmarks" | "pointers">(
    "contents"
  );
  const [editingPointerId, setEditingPointerId] = useState<string | null>(null);
  const [editingPointerName, setEditingPointerName] = useState("");
  const [typographyOpen, setTypographyOpen] = useState(false);
  const [bilingualMenuOpen, setBilingualMenuOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  // Reading underline cursor + optional Shift-arrow range anchor keyed by current page
  const [cursorState, setCursorState] = useState<{
    pageKey: string;
    wordIdx: number;
    anchorWordIdx: number | null;
    characterOffset?: number;
  }>(() => {
    const saved = startPointer ? null : readSavedPosition();
    if (saved?.pageKey && typeof saved.wordIdx === "number" && saved.wordIdx >= 0) {
      return {
        pageKey: saved.pageKey,
        wordIdx: saved.wordIdx,
        anchorWordIdx: null,
      };
    }
    return { pageKey: "", wordIdx: 0, anchorWordIdx: null };
  });
  const preferredXRef = useRef<number | null>(null);

  // Instant floating translation popup for the underlined word OR selected passage (Enter / D / Mouse)
  const [wordLookup, setWordLookup] = useState<{
    word: string;
    wordCount: number;
    isPassage: boolean;
    translated: string | null;
    loading: boolean;
    x: number;
    y: number;
  } | null>(null);

  // Bilingual Google Translate sentence cache (keyed by chapter:lang:sentenceIdx)
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  // Mouse drag selection for quick one-click Google Translate
  const [selection, setSelection] = useState<ActiveSelection | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const rightScrollRef = useRef<HTMLDivElement | null>(null);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);
  const rightLoadMoreSentinelRef = useRef<HTMLDivElement | null>(null);

  // Lazy-loaded paragraph window for continuous scroll mode
  const [scrollLoaded, setScrollLoaded] = useState<{
    key: string;
    count: number;
  }>(() => {
    const saved = readSavedPosition();
    if (
      saved?.pageKey &&
      typeof saved.scrollCount === "number" &&
      saved.scrollCount > SCROLL_INITIAL_PARAGRAPHS
    ) {
      return { key: saved.pageKey, count: saved.scrollCount };
    }
    return { key: "", count: SCROLL_INITIAL_PARAGRAPHS };
  });

  // Listen for browser fullscreen exit
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const currentChapter = book?.chapters[chapterIndex] ?? book?.chapters[0];

  // Paginate paragraphs into comfortable reading pages based on font size
  const pages = useMemo(() => {
    if (!currentChapter) return [[]];
    const targetCharsPerPage = Math.max(
      620,
      Math.round(1650 - (reader.fontSize - 15) * 72)
    );
    const result: Array<
      Array<{ idx: number; text: string; blockType: ChapterBlockType }>
    > = [];
    let current: Array<{
      idx: number;
      text: string;
      blockType: ChapterBlockType;
    }> = [];
    let chars = 0;

    currentChapter.paragraphs.forEach((text, idx) => {
      const blockType: ChapterBlockType =
        currentChapter.blockTypes?.[idx] ?? "p";
      const isHeading =
        blockType === "h1" || blockType === "h2" || blockType === "h3";
      // Avoid leaving a section heading orphaned at the bottom of a page
      const shouldBreakBefore =
        current.length > 0 &&
        (chars + text.length > targetCharsPerPage ||
          (isHeading && chars > targetCharsPerPage * 0.65));

      if (shouldBreakBefore) {
        result.push(current);
        current = [];
        chars = 0;
      }
      current.push({ idx, text, blockType });
      chars += blockType === "divider" ? 40 : text.length;
    });
    if (current.length > 0) result.push(current);
    return result.length > 0 ? result : [[]];
  }, [currentChapter, reader.fontSize]);

  // Extract section outline (h1/h2/h3) inside the current chapter for quick navigation
  const chapterSections = useMemo(() => {
    if (!currentChapter?.blockTypes) return [];
    const list: Array<{ paraIdx: number; title: string; level: "h1" | "h2" | "h3" }> = [];
    currentChapter.blockTypes.forEach((bt, idx) => {
      if (bt === "h1" || bt === "h2" || bt === "h3") {
        const title = currentChapter.paragraphs[idx]?.trim();
        if (title) list.push({ paraIdx: idx, title, level: bt });
      }
    });
    return list;
  }, [currentChapter]);

  const safePageIndex = Math.min(pageIndex, Math.max(0, pages.length - 1));

  const currentPageKey = `${book?.id ?? ""}:${chapterIndex}:${
    reader.mode === "paginated" ? safePageIndex : "scroll"
  }`;

  const totalChapterParagraphs = currentChapter?.paragraphs.length ?? 0;
  const scrollLoadedCount =
    reader.mode === "scroll"
      ? Math.min(
          totalChapterParagraphs,
          scrollLoaded.key === currentPageKey
            ? scrollLoaded.count
            : SCROLL_INITIAL_PARAGRAPHS
        )
      : totalChapterParagraphs;
  const hasMoreScrollParagraphs =
    reader.mode === "scroll" && scrollLoadedCount < totalChapterParagraphs;

  const loadMoreScrollParagraphs = useCallback(() => {
    if (reader.mode !== "scroll") return;
    setScrollLoaded((prev) => {
      const base =
        prev.key === currentPageKey ? prev.count : SCROLL_INITIAL_PARAGRAPHS;
      if (base >= totalChapterParagraphs) return prev;
      return {
        key: currentPageKey,
        count: Math.min(totalChapterParagraphs, base + SCROLL_BATCH_PARAGRAPHS),
      };
    });
  }, [reader.mode, currentPageKey, totalChapterParagraphs]);

  // Lazy-load the next batch of paragraphs as the user approaches the bottom in scroll mode
  useEffect(() => {
    if (!hasMoreScrollParagraphs) return;
    const observers: IntersectionObserver[] = [];
    const targets: Array<{ el: HTMLDivElement | null; root: HTMLElement | null }> = [
      {
        el: loadMoreSentinelRef.current,
        root: isSplitBilingual ? scrollRef.current : null,
      },
      {
        el: rightLoadMoreSentinelRef.current,
        root: isSplitBilingual ? rightScrollRef.current : null,
      },
    ];

    for (const { el, root } of targets) {
      if (!el) continue;
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            loadMoreScrollParagraphs();
          }
        },
        { root, rootMargin: "750px 0px" }
      );
      obs.observe(el);
      observers.push(obs);
    }

    return () => {
      observers.forEach((o) => o.disconnect());
    };
  }, [hasMoreScrollParagraphs, isSplitBilingual, loadMoreScrollParagraphs, scrollLoadedCount]);

  const visibleParagraphs = useMemo(() => {
    if (!currentChapter) return [];
    if (reader.mode === "paginated") {
      return pages[safePageIndex] ?? [];
    }
    return currentChapter.paragraphs
      .slice(0, scrollLoadedCount)
      .map((text, idx) => ({
        idx,
        text,
        blockType: (currentChapter.blockTypes?.[idx] ?? "p") as ChapterBlockType,
      }));
  }, [currentChapter, reader.mode, pages, safePageIndex, scrollLoadedCount]);

  // Tokenize visible paragraphs into sentences & words for underline cursor + synced bilingual highlighting
  const pageModel = useMemo(() => {
    const paragraphs: PageParagraphModel[] = [];
    const allSentences: PageSentenceModel[] = [];
    const wordToSentence: number[] = [];
    const wordLookupInfo: Array<{
      word: string;
      trail: string;
      paraIdx: number;
      sentenceIdx: number;
      start: number;
      end: number;
    }> = [];
    const sentenceFirstWord: number[] = [];
    let wordCounter = 0;
    let sentenceCounter = 0;

    for (const { idx: paraIdx, text, blockType } of visibleParagraphs) {
      if (blockType === "divider" || !text.trim()) {
        paragraphs.push({
          paraIdx,
          text: "",
          blockType: "divider",
          sentences: [],
          firstWordIdx: -1,
          lastWordIdx: -1,
          firstSentenceIdx: -1,
          lastSentenceIdx: -1,
        });
        continue;
      }

      const firstWordIdx = wordCounter;
      const firstSentenceIdx = sentenceCounter;
      const sentenceSpans = splitParagraphIntoSentences(text);
      const sentences: PageSentenceModel[] = [];

      sentenceSpans.forEach((span, localSentenceIdx) => {
        const rawWords = tokenizeSentenceWords(span);
        if (rawWords.length === 0) return;
        const globalSentenceIdx = sentenceCounter++;
        sentenceFirstWord[globalSentenceIdx] = wordCounter;

        const words: PageWordModel[] = rawWords.map((tw) => {
          const globalWordIdx = wordCounter++;
          wordToSentence[globalWordIdx] = globalSentenceIdx;
          wordLookupInfo[globalWordIdx] = {
            word: tw.word,
            trail: tw.trail,
            paraIdx,
            sentenceIdx: globalSentenceIdx,
            start: tw.start,
            end: tw.end,
          };
          return {
            globalWordIdx,
            word: tw.word,
            trail: tw.trail,
            start: tw.start,
            end: tw.end,
          };
        });

        const sentModel: PageSentenceModel = {
          globalSentenceIdx,
          paraIdx,
          localSentenceIdx,
          text: span.text.trim(),
          words,
        };
        sentences.push(sentModel);
        allSentences.push(sentModel);
      });

      paragraphs.push({
        paraIdx,
        text,
        blockType,
        sentences,
        firstWordIdx,
        lastWordIdx: wordCounter - 1,
        firstSentenceIdx,
        lastSentenceIdx: sentenceCounter - 1,
      });
    }

    return {
      paragraphs,
      allSentences,
      wordToSentence,
      wordLookupInfo,
      sentenceFirstWord,
      totalWords: wordCounter,
    };
  }, [visibleParagraphs]);

  const activeWordIdx =
    cursorState.pageKey === currentPageKey
      ? Math.min(cursorState.wordIdx, Math.max(0, pageModel.totalWords - 1))
      : 0;
  const activeCharacterOffset =
    cursorState.pageKey === currentPageKey ? cursorState.characterOffset : undefined;
  const activeAnchorIdx =
    cursorState.pageKey === currentPageKey && cursorState.anchorWordIdx !== null
      ? Math.min(
          cursorState.anchorWordIdx,
          Math.max(0, pageModel.totalWords - 1)
        )
      : null;
  const selectedRange = useMemo(
    () =>
      activeAnchorIdx !== null
        ? {
            start: Math.min(activeAnchorIdx, activeWordIdx),
            end: Math.max(activeAnchorIdx, activeWordIdx),
          }
        : null,
    [activeAnchorIdx, activeWordIdx]
  );
  const hasRangeSelection =
    selectedRange !== null && selectedRange.end > selectedRange.start;
  const selectedWordCount = selectedRange
    ? selectedRange.end - selectedRange.start + 1
    : 0;
  const activeSentenceIdx = pageModel.wordToSentence[activeWordIdx] ?? 0;

  // Helpers to scroll either a scrollable split pane or the window cleanly
  // all the way to max top (0), max bottom (scrollHeight), or safe viewport bounds
  const scrollPaneToEdge = useCallback(
    (pane: HTMLElement | null, edge: "top" | "bottom") => {
      if (isOwnScroller(pane)) {
        pane.scrollTo({
          top: edge === "top" ? 0 : pane.scrollHeight,
          behavior: "smooth",
        });
      } else if (typeof window !== "undefined") {
        window.scrollTo({
          top: edge === "top" ? 0 : document.documentElement.scrollHeight,
          behavior: "smooth",
        });
      }
    },
    []
  );

  const ensureComfortablyVisible = useCallback(
    (
      pane: HTMLElement | null,
      el: HTMLElement,
      topMargin = 96,
      bottomMargin = 64
    ) => {
      const elRect = el.getBoundingClientRect();
      if (isOwnScroller(pane)) {
        const paneRect = pane.getBoundingClientRect();
        const minTop = paneRect.top + topMargin;
        const maxBottom = paneRect.bottom - bottomMargin;
        if (elRect.top < minTop) {
          pane.scrollTo({
            top: Math.max(0, pane.scrollTop - (minTop - elRect.top)),
            behavior: "smooth",
          });
        } else if (elRect.bottom > maxBottom) {
          const maxScroll = Math.max(0, pane.scrollHeight - pane.clientHeight);
          pane.scrollTo({
            top: Math.min(maxScroll, pane.scrollTop + (elRect.bottom - maxBottom)),
            behavior: "smooth",
          });
        }
      } else if (typeof window !== "undefined") {
        const minTop = topMargin;
        const maxBottom = window.innerHeight - bottomMargin;
        if (elRect.top < minTop) {
          window.scrollTo({
            top: Math.max(0, window.scrollY - (minTop - elRect.top)),
            behavior: "smooth",
          });
        } else if (elRect.bottom > maxBottom) {
          const maxScroll = Math.max(
            0,
            document.documentElement.scrollHeight - window.innerHeight
          );
          window.scrollTo({
            top: Math.min(maxScroll, window.scrollY + (elRect.bottom - maxBottom)),
            behavior: "smooth",
          });
        }
      }
    },
    []
  );

  // Keep active word & synced translated sentence smoothly scrolled into view
  // (reaching full max-top on the first line and full max-bottom on the last line)
  useEffect(() => {
    if (pageModel.totalWords === 0 || pendingPointerJumpRef.current) return;
    const scrollKey = `${currentPageKey}:${activeWordIdx}:${activeSentenceIdx}:${bilingualEnabled}:${isSplitBilingual}`;
    if (lastCursorScroll.current === scrollKey) return;
    lastCursorScroll.current = scrollKey;
    const pane = scrollRef.current;
    const wordEl = pane?.querySelector(`[data-cursor-word="${activeWordIdx}"]`);

    if (wordEl instanceof HTMLElement && pane) {
      const curRect = wordEl.getBoundingClientRect();
      const lineThreshold = Math.max(6, curRect.height * 0.45);
      const firstWordEl = pane.querySelector('[data-cursor-word="0"]');
      const lastWordEl = pane.querySelector(
        `[data-cursor-word="${pageModel.totalWords - 1}"]`
      );
      const isOnFirstVisualLine =
        activeWordIdx === 0 ||
        (firstWordEl instanceof HTMLElement &&
          Math.abs(curRect.top - firstWordEl.getBoundingClientRect().top) <=
            lineThreshold);
      const isOnLastVisualLine =
        activeWordIdx === pageModel.totalWords - 1 ||
        (lastWordEl instanceof HTMLElement &&
          Math.abs(curRect.top - lastWordEl.getBoundingClientRect().top) <=
            lineThreshold);

      if (isOnFirstVisualLine) {
        scrollPaneToEdge(pane, "top");
      } else if (isOnLastVisualLine) {
        scrollPaneToEdge(pane, "bottom");
      } else {
        ensureComfortablyVisible(pane, wordEl, 96, 64);
      }
    }

    if (bilingualEnabled) {
      const trContainer = isSplitBilingual
        ? rightScrollRef.current
        : scrollRef.current;
      const trEl = trContainer?.querySelector(
        `[data-tr-sentence="${activeSentenceIdx}"]`
      );
      if (isSplitBilingual && trContainer) {
        if (activeSentenceIdx === 0) {
          scrollPaneToEdge(trContainer, "top");
        } else if (
          activeSentenceIdx >= Math.max(0, pageModel.allSentences.length - 1)
        ) {
          scrollPaneToEdge(trContainer, "bottom");
        } else if (trEl instanceof HTMLElement) {
          ensureComfortablyVisible(trContainer, trEl, 96, 64);
        }
      } else if (trEl instanceof HTMLElement && !isSplitBilingual) {
        ensureComfortablyVisible(trContainer, trEl, 96, 64);
      }
    }
  }, [
    activeWordIdx,
    currentPageKey,
    activeSentenceIdx,
    bilingualEnabled,
    isSplitBilingual,
    pageModel.totalWords,
    pageModel.allSentences.length,
    scrollPaneToEdge,
    ensureComfortablyVisible,
  ]);

  // Batch-translate chapter title + every visible sentence in ONE Google Translate request
  useEffect(() => {
    if (!bilingualEnabled || !currentChapter) return;

    const controller = new AbortController();
    const items: Array<{ key: string; text: string }> = [
      {
        key: `${currentPageKey}:${bilingualTargetLang}:title`,
        text: currentChapter.title,
      },
      ...pageModel.allSentences.map((s) => ({
        key: `${currentPageKey}:${bilingualTargetLang}:s:${s.globalSentenceIdx}`,
        text: s.text,
      })),
    ];

    const missing = items.filter(
      (item) =>
        item.text.trim().length > 0 &&
        !getCachedTranslation(item.text, bilingualTargetLang)
    );

    if (missing.length === 0) {
      return () => controller.abort();
    }

    void (async () => {
      try {
        const translatedList = await translateSentencesBatch(
          missing.map((m) => m.text),
          bilingualTargetLang,
          { signal: controller.signal }
        );
        if (controller.signal.aborted) return;
        const patch: Record<string, string> = {};
        for (let i = 0; i < missing.length; i++) {
          if (translatedList[i]) {
            patch[missing[i].key] = translatedList[i];
          }
        }
        setTranslations((prev) => ({ ...prev, ...patch }));
        setTranslationError(null);
      } catch (err) {
        if (controller.signal.aborted) return;
        setTranslationError(
          err instanceof Error
            ? err.message
            : "Không thể kết nối Google Translate"
        );
      }
    })();

    return () => controller.abort();
  }, [
    bilingualEnabled,
    bilingualTargetLang,
    currentPageKey,
    currentChapter,
    pageModel.allSentences,
    retryNonce,
  ]);

  const bookId = book?.id;
  const chapterCount = book?.chapters.length ?? 0;
  const savePointerPosition = useCallback((paragraphIndex: number, characterOffset: number) => {
    if (!bookId || !currentChapter || pendingPointerJumpRef.current || pendingBookmarkJumpRef.current) return;
    const chapterFraction = reader.mode === "paginated"
      ? (safePageIndex + 1) / pages.length
      : (paragraphIndex + 1) / Math.max(1, totalChapterParagraphs);
    const position = {
      chapterIndex,
      chapterTitle: currentChapter.title,
      paragraphIndex,
      characterOffset,
      percentComplete: Math.min(100, Math.max(1, Math.round(
        ((chapterIndex + chapterFraction) / Math.max(1, chapterCount)) * 100
      ))),
    };
    const previous = positionRef.current;
    positionRef.current = position;
    recordPointerPosition(bookId, position);
    if (!previous || previous.chapterIndex !== chapterIndex ||
        previous.paragraphIndex !== paragraphIndex ||
        previous.percentComplete !== position.percentComplete) {
      void updateBookProgress(bookId, {
        chapterIndex,
        pageIndex: safePageIndex,
        paragraphIndex,
        percentComplete: position.percentComplete,
      });
    }
  }, [bookId, chapterCount, currentChapter, reader.mode, safePageIndex, pages.length,
    totalChapterParagraphs, chapterIndex, recordPointerPosition, updateBookProgress]);

  const activeWord = pageModel.wordLookupInfo[activeWordIdx];
  const cursorParagraph = activeWord?.paraIdx ?? pages[safePageIndex]?.[0]?.idx ?? 0;
  const cursorOffset = activeCharacterOffset ?? activeWord?.start ?? 0;
  useEffect(() => {
    savePointerPosition(cursorParagraph, cursorOffset);
  }, [cursorParagraph, cursorOffset, cursorState, savePointerPosition]);

  const handlePointerScroll = useCallback(() => {
    if (reader.mode !== "scroll" || pendingPointerJumpRef.current) return;
    if (scrollCaptureTimer.current !== null) clearTimeout(scrollCaptureTimer.current);
    scrollCaptureTimer.current = setTimeout(() => {
      const pane = scrollRef.current;
      const previous = positionRef.current;
      if (!pane || pendingPointerJumpRef.current ||
          previous?.chapterIndex !== chapterIndex) return;
      const bounds = pane.getBoundingClientRect();
      const top = Math.max(bounds.top, 56);
      const bottom = Math.min(bounds.bottom, window.innerHeight - 44);
      const previousWord = pageModel.wordLookupInfo.findIndex((word) =>
        word.paraIdx === previous.paragraphIndex &&
        word.start <= previous.characterOffset && word.end > previous.characterOffset
      );
      const anchor = pane.querySelector(`[data-cursor-word="${previousWord}"]`)?.getBoundingClientRect();
      if (anchor && anchor.bottom > top && anchor.top < bottom) return;

      const words = pane.querySelectorAll<HTMLElement>("[data-cursor-word]");
      let low = 0;
      let high = words.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (words[mid].getBoundingClientRect().bottom <= top) low = mid + 1;
        else high = mid;
      }
      const word = words[low];
      if (!word || word.getBoundingClientRect().top >= bottom) return;
      const info = pageModel.wordLookupInfo[Number(word.dataset.cursorWord)];
      if (info) savePointerPosition(info.paraIdx, info.start);
    }, 140);
  }, [chapterIndex, pageModel.wordLookupInfo, reader.mode, savePointerPosition]);

  useEffect(() => {
    if (reader.mode !== "scroll" || isSplitBilingual) return;
    window.addEventListener("scroll", handlePointerScroll, { passive: true });
    return () => window.removeEventListener("scroll", handlePointerScroll);
  }, [handlePointerScroll, isSplitBilingual, reader.mode]);

  useEffect(() => () => {
    if (scrollCaptureTimer.current !== null) clearTimeout(scrollCaptureTimer.current);
  }, [currentPageKey, pageModel]);

  // Mirror exact chapter, page, scroll window, and underline cursor to sessionStorage for instant F5 recovery
  useEffect(() => {
    if (!book || typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(
        `folio-reader-pos:${book.id}`,
        JSON.stringify({
          chapterIndex,
          pageIndex: safePageIndex,
          pageKey: currentPageKey,
          wordIdx: activeWordIdx,
          scrollCount: scrollLoadedCount,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [
    book,
    chapterIndex,
    safePageIndex,
    currentPageKey,
    activeWordIdx,
    scrollLoadedCount,
  ]);

  const jumpToSection = useCallback(
    (targetParaIdx: number) => {
      setTocOpen(false);
      if (reader.mode === "paginated") {
        const foundPage = pages.findIndex((p) =>
          p.some((item) => item.idx === targetParaIdx)
        );
        if (foundPage >= 0) {
          setPageIndex(foundPage);
        }
        requestAnimationFrame(() => {
          const el = scrollRef.current?.querySelector(
            `[data-para-idx="${targetParaIdx}"]`
          );
          if (el instanceof HTMLElement) {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        });
      } else {
        // Ensure lazy scroll mode has loaded past the target paragraph
        if (targetParaIdx >= scrollLoadedCount) {
          setScrollLoaded({
            key: currentPageKey,
            count: Math.min(totalChapterParagraphs, targetParaIdx + 12),
          });
        }
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const el = scrollRef.current?.querySelector(
              `[data-para-idx="${targetParaIdx}"]`
            );
            if (el instanceof HTMLElement) {
              el.scrollIntoView({ behavior: "smooth", block: "center" });
            }
          });
        });
      }
    },
    [
      currentPageKey,
      pages,
      reader.mode,
      scrollLoadedCount,
      totalChapterParagraphs,
    ]
  );

  const goNextPage = useCallback(() => {
    if (!book) return;
    setSelection(null);
    setWordLookup(null);
    preferredXRef.current = null;
    if (reader.mode === "paginated") {
      if (safePageIndex < pages.length - 1) {
        setPageIndex(safePageIndex + 1);
      } else if (chapterIndex < book.chapters.length - 1) {
        setChapterIndex(chapterIndex + 1);
        setPageIndex(0);
      }
    } else if (chapterIndex < book.chapters.length - 1) {
      setChapterIndex(chapterIndex + 1);
      setPageIndex(0);
      scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      rightScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [book, reader.mode, safePageIndex, pages.length, chapterIndex]);

  const goPrevPage = useCallback(() => {
    if (!book) return;
    setSelection(null);
    setWordLookup(null);
    preferredXRef.current = null;
    if (reader.mode === "paginated") {
      if (safePageIndex > 0) {
        setPageIndex(safePageIndex - 1);
      } else if (chapterIndex > 0) {
        setChapterIndex(chapterIndex - 1);
        setPageIndex(0);
      }
    } else if (chapterIndex > 0) {
      setChapterIndex(chapterIndex - 1);
      setPageIndex(0);
      scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      rightScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [book, reader.mode, safePageIndex, chapterIndex]);

  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const handleSwipeStart = useCallback((e: React.TouchEvent) => {
    const t = e.touches[0];
    const blocked = (e.target as HTMLElement).closest(
      "button, input, textarea, select, a, [role='dialog']"
    );
    swipeStartRef.current =
      e.touches.length === 1 && t && !blocked ? { x: t.clientX, y: t.clientY } : null;
  }, []);

  const handleSwipeEnd = useCallback(
    (e: React.TouchEvent) => {
      const start = swipeStartRef.current;
      swipeStartRef.current = null;
      const t = e.changedTouches[0];
      if (!start || !t || reader.mode !== "paginated") return;
      if (window.getSelection()?.toString()) return;
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
      if (dx < 0) goNextPage();
      else goPrevPage();
    },
    [reader.mode, goNextPage, goPrevPage]
  );

  // Cross-chapter bookmark jumps wait until the target chapter's pages exist
  useEffect(() => {
    const pending = pendingBookmarkJumpRef.current;
    if (!pending || pending.chapter !== chapterIndex) return;
    pendingBookmarkJumpRef.current = null;
    jumpToSection(pending.para);
  }, [chapterIndex, jumpToSection]);

  const openBookmark = useCallback(
    (bm: { chapterIndex: number; paragraphIndex: number }) => {
      if (bm.chapterIndex === chapterIndex) {
        jumpToSection(bm.paragraphIndex);
        return;
      }
      pendingBookmarkJumpRef.current = {
        chapter: bm.chapterIndex,
        para: bm.paragraphIndex,
      };
      setChapterIndex(bm.chapterIndex);
      setPageIndex(0);
      setTocOpen(false);
    },
    [chapterIndex, jumpToSection]
  );

  useEffect(() => {
    const target = pendingPointerJumpRef.current;
    if (!target || !currentChapter || !chapterCount ||
        Math.min(Math.max(0, target.chapterIndex), chapterCount - 1) !== chapterIndex) return;
    const paragraph = Math.min(Math.max(0, target.paragraphIndex), Math.max(0, totalChapterParagraphs - 1));
    const frame = requestAnimationFrame(() => {
      if (pendingPointerJumpRef.current !== target) return;
      if (reader.mode === "paginated") {
        const page = pages.findIndex((items) => items.some(({ idx }) => idx === paragraph));
        if (page >= 0 && page !== safePageIndex) {
          setPageIndex(page);
          return;
        }
      } else if (paragraph >= scrollLoadedCount && paragraph < totalChapterParagraphs) {
        setScrollLoaded({
          key: currentPageKey,
          count: Math.min(totalChapterParagraphs, paragraph + 12),
        });
        return;
      }

      const offset = target.characterOffset ?? 0;
      const words = pageModel.wordLookupInfo;
      const exactWord = words.findIndex((word) =>
        word.paraIdx === paragraph && offset >= word.start && offset < word.end
      );
      const nearbyWord = exactWord < 0
        ? words.findIndex((word) => word.paraIdx >= paragraph && (word.paraIdx > paragraph || word.start >= offset))
        : exactWord;
      const wordIdx = nearbyWord < 0 ? Math.max(0, words.length - 1) : nearbyWord;
      const word = words[wordIdx];
      const characterOffset = exactWord >= 0
        ? word.start + (graphemes.segment(word.word).containing(offset - word.start)?.index ?? 0)
        : word?.start ?? 0;

      if (word) {
        const pane = scrollRef.current;
        const el = pane?.querySelector(`[data-cursor-word="${wordIdx}"]`);
        if (el instanceof HTMLElement && pane) {
          const top = el.getBoundingClientRect().top;
          if (isOwnScroller(pane)) {
            pane.scrollTop += top - pane.getBoundingClientRect().top - pane.clientHeight / 3;
          } else {
            window.scrollTo({ top: window.scrollY + top - window.innerHeight / 3 });
          }
        }
      }
      pendingPointerJumpRef.current = null;
      setCursorState({ pageKey: currentPageKey, wordIdx, characterOffset, anchorWordIdx: null });
    });
    return () => cancelAnimationFrame(frame);
  }, [
    chapterCount, chapterIndex, currentChapter, currentPageKey, pageModel.wordLookupInfo,
    pages, reader.mode, safePageIndex, scrollLoadedCount, tocOpen, totalChapterParagraphs,
  ]);

  const openPointer = (pointer: ReadingPointer) => {
    if (!bookId || !chapterCount) return;
    selectPointer(bookId, pointer.id);
    pendingPointerJumpRef.current = pointer;
    setChapterIndex(Math.min(Math.max(0, pointer.chapterIndex), chapterCount - 1));
    setTocOpen(false);
  };

  const changePointerLayout = (patch: { mode?: typeof reader.mode; fontSize?: number }) => {
    if (patch.mode === reader.mode || patch.fontSize === reader.fontSize) return;
    pendingPointerJumpRef.current ??= positionRef.current;
    void updateReaderSettings(patch);
  };

  const moveWordHorizontal = useCallback(
    (delta: -1 | 1, extendSelection = false) => {
      if (pageModel.totalWords === 0) return;
      preferredXRef.current = null;
      setWordLookup(null);
      if (extendSelection) {
        window.getSelection()?.removeAllRanges();
        setSelection(null);
      }
      const next = Math.max(
        0,
        Math.min(pageModel.totalWords - 1, activeWordIdx + delta)
      );
      if (hasMoreScrollParagraphs && next >= pageModel.totalWords - 45) {
        loadMoreScrollParagraphs();
      }
      setCursorState({
        pageKey: currentPageKey,
        wordIdx: next,
        anchorWordIdx: extendSelection
          ? activeAnchorIdx ?? activeWordIdx
          : null,
      });
    },
    [
      activeAnchorIdx,
      activeWordIdx,
      currentPageKey,
      hasMoreScrollParagraphs,
      loadMoreScrollParagraphs,
      pageModel.totalWords,
    ]
  );

  /**
   * Moves the underline cursor vertically to the nearest word on the
   * previous or next rendered visual line (preserving horizontal column).
   * Hold Shift to extend keyboard selection across lines.
   */
  const moveWordVertical = useCallback(
    (direction: -1 | 1, extendSelection = false) => {
      const container = scrollRef.current;
      if (!container || pageModel.totalWords === 0) return;

      const currentEl = container.querySelector(
        `[data-cursor-word="${activeWordIdx}"]`
      );
      if (!(currentEl instanceof HTMLElement)) return;

      const curRect = currentEl.getBoundingClientRect();
      const targetX =
        preferredXRef.current ?? curRect.left + curRect.width / 2;
      if (preferredXRef.current === null) {
        preferredXRef.current = targetX;
      }

      const lineThreshold = Math.max(6, curRect.height * 0.45);
      const candidates: Array<{ idx: number; top: number; cx: number }> = [];
      let targetLineTop: number | null = null;

      // Scan only nearby words instead of querying every word in the chapter
      const maxScan = 180;
      for (let step = 1; step <= maxScan; step++) {
        const idx = activeWordIdx + direction * step;
        if (idx < 0 || idx >= pageModel.totalWords) break;
        const el = container.querySelector<HTMLElement>(
          `[data-cursor-word="${idx}"]`
        );
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (direction === 1 && r.top > curRect.top + lineThreshold) {
          if (targetLineTop === null) {
            targetLineTop = r.top;
          } else if (r.top > targetLineTop + lineThreshold) {
            break;
          }
          candidates.push({ idx, top: r.top, cx: r.left + r.width / 2 });
        } else if (direction === -1 && r.top < curRect.top - lineThreshold) {
          if (targetLineTop === null) {
            targetLineTop = r.top;
          } else if (r.top < targetLineTop - lineThreshold) {
            break;
          }
          candidates.push({ idx, top: r.top, cx: r.left + r.width / 2 });
        }
      }

      if (candidates.length === 0) {
        if (direction === 1 && hasMoreScrollParagraphs) {
          loadMoreScrollParagraphs();
          return;
        }
        // Already on the topmost or bottommost line: ensure viewport reaches true max top/bottom
        const edge = direction === -1 ? "top" : "bottom";
        scrollPaneToEdge(container, edge);
        if (isSplitBilingual) {
          scrollPaneToEdge(rightScrollRef.current, edge);
        }
        return;
      }

      candidates.sort(
        (a, b) => Math.abs(a.cx - targetX) - Math.abs(b.cx - targetX)
      );

      if (candidates[0]) {
        if (
          hasMoreScrollParagraphs &&
          candidates[0].idx >= pageModel.totalWords - 45
        ) {
          loadMoreScrollParagraphs();
        }
        setWordLookup(null);
        if (extendSelection) {
          window.getSelection()?.removeAllRanges();
          setSelection(null);
        }
        setCursorState({
          pageKey: currentPageKey,
          wordIdx: candidates[0].idx,
          anchorWordIdx: extendSelection
            ? activeAnchorIdx ?? activeWordIdx
            : null,
        });
      }
    },
    [
      activeAnchorIdx,
      activeWordIdx,
      currentPageKey,
      hasMoreScrollParagraphs,
      isSplitBilingual,
      loadMoreScrollParagraphs,
      pageModel.totalWords,
      scrollPaneToEdge,
    ]
  );

  const handleWordClick = useCallback(
    (wordIdx: number, shiftKey = false, characterOffset?: number) => {
      preferredXRef.current = null;
      setWordLookup(null);
      setCursorState({
        pageKey: currentPageKey,
        wordIdx,
        characterOffset,
        anchorWordIdx: shiftKey ? activeAnchorIdx ?? activeWordIdx : null,
      });
    },
    [activeAnchorIdx, activeWordIdx, currentPageKey]
  );

  const handleTranslatedSentenceClick = useCallback(
    (globalSentenceIdx: number) => {
      const firstWord = pageModel.sentenceFirstWord[globalSentenceIdx];
      if (typeof firstWord === "number") {
        preferredXRef.current = null;
        setWordLookup(null);
        setCursorState({
          pageKey: currentPageKey,
          wordIdx: firstWord,
          anchorWordIdx: null,
        });
      }
    },
    [currentPageKey, pageModel.sentenceFirstWord]
  );

  const handleCanvasClick = useCallback((e: React.MouseEvent) => {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) return;
    if (
      e.target instanceof HTMLElement &&
      e.target.closest(
        "button, mark, input, textarea, [data-cursor-word], [data-tr-sentence]"
      )
    ) {
      return;
    }
    setTypographyOpen(false);
    setBilingualMenuOpen(false);
    setShortcutsOpen(false);
    setWordLookup(null);
    setSelection(null);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        const reader = containerRef.current;
        await (reader.closest("[data-folio-shell]") ?? reader).requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // ignore fullscreen denial
    }
  }, []);

  const returnToLibrary = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch((error) => console.warn("Could not exit fullscreen:", error));
    }
    setScreen("library");
  };

  const toggleBilingual = useCallback(() => {
    void updateReaderSettings({ bilingualEnabled: !bilingualEnabled });
  }, [bilingualEnabled, updateReaderSettings]);

  const toggleBionicReading = useCallback(() => {
    void updateReaderSettings({ bionicReading: !bionicReading });
  }, [bionicReading, updateReaderSettings]);

  const visibleParaIdxSet = useMemo(
    () => new Set(pageModel.paragraphs.map((p) => p.paraIdx)),
    [pageModel.paragraphs]
  );

  const pageSavedTranslations = useMemo(() => {
    if (!book) return [];
    return savedTranslations.filter((item) => {
      if (item.bookId !== book.id || item.chapterIndex !== chapterIndex) {
        return false;
      }
      if (reader.mode === "paginated") {
        if (typeof item.paragraphIndex === "number") {
          return visibleParaIdxSet.has(item.paragraphIndex);
        }
        return (item.pageIndex ?? 0) === safePageIndex;
      }
      return true;
    });
  }, [
    book,
    savedTranslations,
    chapterIndex,
    reader.mode,
    visibleParaIdxSet,
    safePageIndex,
  ]);

  const leftSavedTranslations = useMemo(
    () => pageSavedTranslations.filter((item) => item.side === "left"),
    [pageSavedTranslations]
  );

  const rightSavedTranslations = useMemo(
    () => pageSavedTranslations.filter((item) => item.side === "right"),
    [pageSavedTranslations]
  );

  type SavedUndoAction =
    | { type: "add"; item: SavedTranslation }
    | { type: "delete"; item: SavedTranslation }
    | { type: "move"; id: string; prevSide: SavedPhraseSide };

  const savedUndoByPageRef = useRef<Record<string, SavedUndoAction[]>>({});
  const [savedUndoCounts, setSavedUndoCounts] = useState<
    Record<string, number>
  >({});
  const currentPageUndoCount = savedUndoCounts[currentPageKey] ?? 0;
  const cancelledSavedIdsRef = useRef<Set<string>>(new Set());
  const savedTranslationsRef = useRef<SavedTranslation[]>(savedTranslations);
  useEffect(() => {
    savedTranslationsRef.current = savedTranslations;
  }, [savedTranslations]);

  const toggleSavedTranslationsVisibility = useCallback(() => {
    const next = !showSavedTranslations;
    void updateReaderSettings({ showSavedTranslations: next });
    if (next && pageSavedTranslations.length === 0) {
      notify(
        "Trang này chưa có cụm từ nào · Chọn bằng Shift + mũi tên rồi nhấn Ctrl + Shift + ← / →"
      );
    }
  }, [
    showSavedTranslations,
    updateReaderSettings,
    pageSavedTranslations.length,
    notify,
  ]);

  const openGoogleTranslatePopup = useCallback(
    (
      text: string,
      opts: { wordCount: number; isPassage: boolean; x: number; y: number }
    ) => {
      const clean = text.trim();
      if (!clean) return;
      const cached = getCachedTranslation(clean, bilingualTargetLang);
      setWordLookup({
        word: clean,
        wordCount: opts.wordCount,
        isPassage: opts.isPassage,
        translated: cached,
        loading: !cached,
        x: opts.x,
        y: opts.y,
      });

      if (!cached) {
        void translateWithGoogle(clean, bilingualTargetLang)
          .then(({ translatedText }) => {
            setWordLookup((curr) =>
              curr && curr.word === clean
                ? { ...curr, translated: translatedText, loading: false }
                : curr
            );
          })
          .catch(() => {
            setWordLookup((curr) =>
              curr && curr.word === clean
                ? {
                    ...curr,
                    translated: opts.isPassage
                      ? "Không thể dịch đoạn văn này"
                      : "Không thể tra nghĩa từ này",
                    loading: false,
                  }
                : curr
            );
          });
      }
    },
    [bilingualTargetLang]
  );

  const getSelectedPassageInfo = useCallback(() => {
    if (!hasRangeSelection || !selectedRange) return null;
    const tokens = pageModel.wordLookupInfo.slice(
      selectedRange.start,
      selectedRange.end + 1
    );
    if (tokens.length === 0) return null;

    let text = "";
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      text += t.word;
      if (i < tokens.length - 1) {
        text += tokens[i + 1].paraIdx !== t.paraIdx ? "\n" : t.trail || " ";
      }
    }
    const cleanText = text.trim();
    if (!cleanText) return null;

    return {
      text: cleanText,
      wordCount: tokens.length,
      anchorWordIdx: selectedRange.start,
      paraIdx: tokens[0].paraIdx,
    };
  }, [hasRangeSelection, selectedRange, pageModel.wordLookupInfo]);

  const lookupCurrentWord = useCallback(() => {
    const passage = getSelectedPassageInfo();

    if (passage) {
      const anchorEl =
        scrollRef.current?.querySelector(
          `[data-cursor-word="${activeWordIdx}"]`
        ) ??
        scrollRef.current?.querySelector(
          `[data-cursor-word="${passage.anchorWordIdx}"]`
        );
      const rect =
        anchorEl instanceof HTMLElement
          ? anchorEl.getBoundingClientRect()
          : {
              left: window.innerWidth / 2,
              top: window.innerHeight / 2,
              width: 0,
            };

      openGoogleTranslatePopup(passage.text, {
        wordCount: passage.wordCount,
        isPassage: true,
        x: rect.left + rect.width / 2,
        y: rect.top,
      });
      return;
    }

    const info = pageModel.wordLookupInfo[activeWordIdx];
    if (!info) return;

    const cleanWord = info.word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
    if (!cleanWord) return;

    const wordEl = scrollRef.current?.querySelector(
      `[data-cursor-word="${activeWordIdx}"]`
    );
    const rect =
      wordEl instanceof HTMLElement
        ? wordEl.getBoundingClientRect()
        : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0 };

    openGoogleTranslatePopup(cleanWord, {
      wordCount: 1,
      isPassage: false,
      x: rect.left + rect.width / 2,
      y: rect.top,
    });
  }, [
    activeWordIdx,
    getSelectedPassageInfo,
    openGoogleTranslatePopup,
    pageModel.wordLookupInfo,
  ]);

  const tossPhraseToSide = useCallback(
    (
      side: SavedPhraseSide,
      explicitSource?: string,
      explicitTranslation?: string | null
    ) => {
      if (!book || !currentChapter) return;

      let source = explicitSource?.trim() ?? "";
      let resolvedParaIdx: number | undefined;
      if (!source) {
        const passage = getSelectedPassageInfo();
        if (passage) {
          source = passage.text;
          resolvedParaIdx = passage.paraIdx;
        } else if (wordLookup?.word) {
          source = wordLookup.word;
          resolvedParaIdx = pageModel.wordLookupInfo[activeWordIdx]?.paraIdx;
        } else {
          const info = pageModel.wordLookupInfo[activeWordIdx];
          if (info) {
            source = info.word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
            resolvedParaIdx = info.paraIdx;
          }
        }
      } else {
        const passage = getSelectedPassageInfo();
        resolvedParaIdx =
          passage?.paraIdx ?? pageModel.wordLookupInfo[activeWordIdx]?.paraIdx;
      }
      if (resolvedParaIdx === undefined) {
        resolvedParaIdx = pageModel.paragraphs[0]?.paraIdx ?? 0;
      }

      const cleanSource = source.replace(/\s+/g, " ").trim();
      if (!cleanSource) return;

      const resolvedInitial =
        explicitTranslation?.trim() ||
        (wordLookup &&
        wordLookup.word === cleanSource &&
        !wordLookup.loading &&
        wordLookup.translated
          ? wordLookup.translated
          : "") ||
        getCachedTranslation(cleanSource, bilingualTargetLang) ||
        "";

      const newItem: SavedTranslation = {
        id: createId("sv"),
        bookId: book.id,
        chapterIndex,
        chapterTitle: currentChapter.title,
        pageIndex: safePageIndex,
        paragraphIndex: resolvedParaIdx,
        sourceText: cleanSource,
        translatedText: resolvedInitial,
        targetLang: bilingualTargetLang,
        side,
        createdAt: new Date().toISOString(),
      };

      const pageKeyAtSave = currentPageKey;
      void saveTranslation(newItem);
      const prevPageStack = savedUndoByPageRef.current[pageKeyAtSave] ?? [];
      const nextPageStack: SavedUndoAction[] = [
        ...prevPageStack.slice(-49),
        { type: "add", item: newItem },
      ];
      savedUndoByPageRef.current[pageKeyAtSave] = nextPageStack;
      setSavedUndoCounts((prev) => ({
        ...prev,
        [pageKeyAtSave]: nextPageStack.length,
      }));

      // Clear active selection & popup so the user can continue reading immediately
      setCursorState((prev) =>
        prev.anchorWordIdx !== null ? { ...prev, anchorWordIdx: null } : prev
      );
      setWordLookup(null);
      setSelection(null);

      const sideLabel = side === "left" ? "trái" : "phải";
      const snippet =
        cleanSource.length > 34
          ? `${cleanSource.slice(0, 34)}…`
          : cleanSource;
      if (showSavedTranslations) {
        notify(
          `Đã quăng sang ${sideLabel}: "${snippet}" · Ctrl+Z hoàn tác`,
          "accent"
        );
      } else {
        notify(
          `Đã lưu sang ${sideLabel} (bật Cụm từ để xem) · Ctrl+Z hoàn tác`
        );
      }

      if (!resolvedInitial) {
        void translateWithGoogle(cleanSource, bilingualTargetLang)
          .then(({ translatedText }) => {
            if (cancelledSavedIdsRef.current.has(newItem.id)) return;
            const latest =
              savedTranslationsRef.current.find((x) => x.id === newItem.id) ??
              newItem;
            const updated: SavedTranslation = {
              ...latest,
              translatedText,
            };
            void saveTranslation(updated);
            const currStack = savedUndoByPageRef.current[pageKeyAtSave];
            if (currStack) {
              savedUndoByPageRef.current[pageKeyAtSave] = currStack.map((act) =>
                act.type === "add" && act.item.id === newItem.id
                  ? { ...act, item: updated }
                  : act
              );
            }
          })
          .catch(() => {
            if (cancelledSavedIdsRef.current.has(newItem.id)) return;
            const latest =
              savedTranslationsRef.current.find((x) => x.id === newItem.id) ??
              newItem;
            void saveTranslation({
              ...latest,
              translatedText: "Không thể dịch cụm từ này",
            });
          });
      }
    },
    [
      book,
      currentChapter,
      chapterIndex,
      safePageIndex,
      currentPageKey,
      bilingualTargetLang,
      getSelectedPassageInfo,
      wordLookup,
      pageModel.wordLookupInfo,
      pageModel.paragraphs,
      activeWordIdx,
      saveTranslation,
      showSavedTranslations,
      notify,
    ]
  );

  const handleDeleteSavedTranslation = useCallback(
    (item: SavedTranslation) => {
      cancelledSavedIdsRef.current.add(item.id);
      void removeSavedTranslation(item.id);
      const prevStack = savedUndoByPageRef.current[currentPageKey] ?? [];
      const nextStack: SavedUndoAction[] = [
        ...prevStack.slice(-49),
        { type: "delete", item },
      ];
      savedUndoByPageRef.current[currentPageKey] = nextStack;
      setSavedUndoCounts((prev) => ({
        ...prev,
        [currentPageKey]: nextStack.length,
      }));
      notify("Đã xoá cụm từ · Ctrl+Z hoàn tác");
    },
    [currentPageKey, removeSavedTranslation, notify]
  );

  const handleMoveSavedTranslation = useCallback(
    (item: SavedTranslation) => {
      const nextSide: SavedPhraseSide = item.side === "left" ? "right" : "left";
      void saveTranslation({ ...item, side: nextSide });
      const prevStack = savedUndoByPageRef.current[currentPageKey] ?? [];
      const nextStack: SavedUndoAction[] = [
        ...prevStack.slice(-49),
        { type: "move", id: item.id, prevSide: item.side },
      ];
      savedUndoByPageRef.current[currentPageKey] = nextStack;
      setSavedUndoCounts((prev) => ({
        ...prev,
        [currentPageKey]: nextStack.length,
      }));
    },
    [currentPageKey, saveTranslation]
  );

  const handleUndoSavedTranslation = useCallback(() => {
    const stack = savedUndoByPageRef.current[currentPageKey] ?? [];
    if (stack.length === 0) return false;
    const action = stack[stack.length - 1];
    const nextStack = stack.slice(0, -1);
    savedUndoByPageRef.current[currentPageKey] = nextStack;
    setSavedUndoCounts((prev) => ({
      ...prev,
      [currentPageKey]: nextStack.length,
    }));

    if (action.type === "add") {
      cancelledSavedIdsRef.current.add(action.item.id);
      void removeSavedTranslation(action.item.id);
      const snippet =
        action.item.sourceText.length > 30
          ? `${action.item.sourceText.slice(0, 30)}…`
          : action.item.sourceText;
      notify(`Đã hoàn tác: "${snippet}"`);
    } else if (action.type === "delete") {
      cancelledSavedIdsRef.current.delete(action.item.id);
      void saveTranslation(action.item);
      const snippet =
        action.item.sourceText.length > 30
          ? `${action.item.sourceText.slice(0, 30)}…`
          : action.item.sourceText;
      notify(`Đã khôi phục: "${snippet}"`, "accent");
    } else if (action.type === "move") {
      const current = savedTranslationsRef.current.find(
        (x) => x.id === action.id
      );
      if (current) {
        void saveTranslation({ ...current, side: action.prevSide });
        notify("Đã hoàn tác chuyển bên");
      }
    }
    return true;
  }, [currentPageKey, removeSavedTranslation, saveTranslation, notify]);

  // Keyboard navigation: 4 arrows move underline cursor, Shift + arrows select passage,
  // Ctrl + Shift + Left/Right tosses translated phrase to left/right rail, Ctrl + Z undoes,
  // Ctrl + Left/Right turns pages, Enter/D = translate word or selected passage,
  // V = toggle saved phrases, G = bionic bold, B = bilingual, F = fullscreen
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      if (e.key === "ArrowRight") {
        e.preventDefault();
        if ((e.ctrlKey || e.metaKey) && e.shiftKey) {
          tossPhraseToSide("right");
        } else if (e.ctrlKey || e.metaKey) {
          goNextPage();
        } else {
          moveWordHorizontal(1, e.shiftKey);
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if ((e.ctrlKey || e.metaKey) && e.shiftKey) {
          tossPhraseToSide("left");
        } else if (e.ctrlKey || e.metaKey) {
          goPrevPage();
        } else {
          moveWordHorizontal(-1, e.shiftKey);
        }
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        moveWordVertical(1, e.shiftKey);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        moveWordVertical(-1, e.shiftKey);
      } else if (
        (e.ctrlKey || e.metaKey) &&
        !e.shiftKey &&
        !e.altKey &&
        e.key.toLowerCase() === "z"
      ) {
        if ((savedUndoByPageRef.current[currentPageKey]?.length ?? 0) > 0) {
          e.preventDefault();
          handleUndoSavedTranslation();
        }
      } else if (
        (e.key === "Enter" || e.key.toLowerCase() === "d") &&
        !e.ctrlKey &&
        !e.metaKey
      ) {
        e.preventDefault();
        lookupCurrentWord();
      } else if (e.key.toLowerCase() === "g" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        toggleBionicReading();
      } else if (e.key.toLowerCase() === "v" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        toggleSavedTranslationsVisibility();
      } else if (e.key === "Escape") {
        setSelection(null);
        setWordLookup(null);
        setCursorState((prev) =>
          prev.anchorWordIdx !== null ? { ...prev, anchorWordIdx: null } : prev
        );
        setTypographyOpen(false);
        setBilingualMenuOpen(false);
        setShortcutsOpen(false);
        setTocOpen(false);
      } else if (e.key.toLowerCase() === "f" && !e.ctrlKey && !e.metaKey) {
        void toggleFullscreen();
      } else if (e.key.toLowerCase() === "b" && !e.ctrlKey && !e.metaKey) {
        toggleBilingual();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    goNextPage,
    goPrevPage,
    moveWordHorizontal,
    moveWordVertical,
    lookupCurrentWord,
    tossPhraseToSide,
    handleUndoSavedTranslation,
    currentPageKey,
    toggleSavedTranslationsVisibility,
    toggleBionicReading,
    toggleFullscreen,
    toggleBilingual,
  ]);

  const bookBookmarks = useMemo(
    () =>
      book
        ? bookmarks
            .filter((bm) => bm.bookId === book.id)
            .sort(
              (a, b) =>
                a.chapterIndex - b.chapterIndex ||
                a.paragraphIndex - b.paragraphIndex
            )
        : [],
    [book, bookmarks]
  );

  // A bookmark belongs to the page that contains its paragraph (whole chapter in scroll mode)
  const pageBookmarks = bookBookmarks.filter(
    (bm) =>
      bm.chapterIndex === chapterIndex &&
      (reader.mode !== "paginated" ||
        (pages[safePageIndex] ?? []).some((p) => p.idx === bm.paragraphIndex))
  );
  const currentBookmark = pageBookmarks[0];

  const bookPointers = useMemo(() => pointers
    .filter((pointer) => pointer.bookId === bookId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [bookId, pointers]);
  const colors = useMemo(() => pointerColors(bookPointers), [bookPointers]);
  const marksByParagraph = useMemo(() => {
    const marks = new Map<number, PointerMark[]>();
    for (const pointer of bookPointers) {
      if (pointer.chapterIndex !== chapterIndex) continue;
      const paragraph = currentChapter?.paragraphs[pointer.paragraphIndex];
      const color = colors.get(pointer.id);
      if (!paragraph || !color) continue;
      const offset = pointer.characterOffset ?? paragraph.search(/\S/);
      if (offset < 0 || offset >= paragraph.length) continue;
      const list = marks.get(pointer.paragraphIndex) ?? [];
      list.push({ name: pointer.name, color, offset });
      marks.set(pointer.paragraphIndex, list);
    }
    return marks;
  }, [bookPointers, chapterIndex, colors, currentChapter]);
  const activePointerId = book ? getActivePointer(book.id)?.id : undefined;

  const handleToggleBookmark = async () => {
    if (!book || !currentChapter) return;
    if (currentBookmark) {
      await Promise.all(pageBookmarks.map((bm) => removeBookmark(bm.id)));
    } else {
      const firstPara =
        reader.mode === "paginated"
          ? pages[safePageIndex]?.[0]
          : { idx: 0, text: currentChapter.paragraphs[0] ?? "" };
      await addBookmark({
        bookId: book.id,
        chapterIndex,
        chapterTitle: currentChapter.title,
        paragraphIndex: firstPara?.idx ?? 0,
        excerpt: (firstPara?.text ?? "").slice(0, 110) + "…",
        label: `${currentChapter.title}`,
      });
    }
  };

  // Detect mouse text selection inside paragraphs for quick Google Translate
  const handleTextMouseUp = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      setSelection(null);
      return;
    }
    const text = sel.toString().replace(/\s+/g, " ").trim();
    if (text.length < 2) {
      setSelection(null);
      return;
    }

    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    let node: Node | null = range.startContainer;
    let paraEl: HTMLElement | null = null;
    while (node && node !== document.body) {
      if (node instanceof HTMLElement && node.dataset.paraIdx !== undefined) {
        paraEl = node;
        break;
      }
      node = node.parentNode;
    }

    if (!paraEl) {
      setSelection(null);
      return;
    }

    setSelection({
      text,
      x: rect.left + rect.width / 2,
      y: rect.top,
    });
  };

  const handleTranslateMouseSelection = () => {
    if (!selection) return;
    const { text, x, y } = selection;
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    window.getSelection()?.removeAllRanges();
    setSelection(null);
    openGoogleTranslatePopup(text, {
      wordCount,
      isPassage: wordCount > 1,
      x,
      y,
    });
  };

  if (!book || !currentChapter) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center text-[var(--folio-text)] p-8 text-center">
        <BookOpen className="h-10 w-10 text-[var(--folio-accent)] mb-3" />
        <h2 className="font-serif text-xl font-medium">
          Chưa mở cuốn sách nào
        </h2>
        <p className="text-sm text-[var(--folio-text-muted)] mt-1 mb-5">
          Chọn một cuốn sách trong thư viện hoặc nhập file EPUB (.epub).
        </p>
        <Button onClick={returnToLibrary}>Mở Thư viện</Button>
      </div>
    );
  }

  const remainingMinutes = estimateRemainingMinutes(book);

  return (
    <div
      ref={containerRef}
      onTouchStart={handleSwipeStart}
      onTouchEnd={handleSwipeEnd}
      className={cn(
        "w-full relative flex flex-col transition-colors duration-300",
        isSplitBilingual ? "h-dvh overflow-hidden" : "min-h-dvh",
        theme.textClass
      )}
    >
      {/* Persistent Top Reading Header */}
      <header
        className={cn(
          "fixed top-0 inset-x-0 z-40 h-14 px-4 sm:px-6 flex items-center justify-between border-b backdrop-blur-md transition-colors duration-300",
          theme.chromeBg,
          theme.borderClass
        )}
      >
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={returnToLibrary}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1.5 max-sm:min-h-9 rounded-xl text-xs font-medium transition-colors cursor-pointer",
              theme.isDark ? "hover:bg-white/10" : "hover:bg-black/5"
            )}
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Thư viện</span>
          </button>
          <div className="h-4 w-px bg-current opacity-15 hidden sm:block" />
          <div className="min-w-0 hidden sm:block">
            <div className="font-serif text-sm font-medium truncate">
              {book.title}
            </div>
            <div className={cn("text-[11px] truncate", theme.mutedClass)}>
              {currentChapter.title}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5">
          {/* Saved Translated Phrases Toggle (per page) — shortcut V */}
          <button
            type="button"
            onClick={toggleSavedTranslationsVisibility}
            title="Bật/tắt hiển thị các cụm từ đã dịch của trang này (phím V · Ctrl+Shift+←/→ để lưu)"
            className={cn(
              "inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 max-sm:min-h-9 max-sm:min-w-9 rounded-xl text-xs font-medium border transition-all cursor-pointer",
              showSavedTranslations && pageSavedTranslations.length > 0
                ? "border-[#2C4E7A] bg-[#2C4E7A] text-white shadow-[0_2px_8px_rgba(44,78,122,0.28)] hover:bg-[#223E63]"
                : showSavedTranslations
                  ? cn(
                      theme.borderClass,
                      theme.isDark
                        ? "bg-white/[0.08] hover:bg-white/12"
                        : "bg-black/[0.04] hover:bg-black/[0.07]"
                    )
                  : cn(
                      theme.borderClass,
                      "opacity-60 hover:opacity-100",
                      theme.isDark ? "hover:bg-white/10" : "hover:bg-black/5"
                    )
            )}
          >
            <StickyNote className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Cụm từ</span>
            {pageSavedTranslations.length > 0 && (
              <span
                className={cn(
                  "px-1.5 py-0.2 rounded-full text-[10px] font-semibold tabular-nums leading-4",
                  showSavedTranslations
                    ? "bg-white/20 text-white"
                    : theme.isDark
                      ? "bg-white/12 text-white/80"
                      : "bg-black/8 text-black/70"
                )}
              >
                {pageSavedTranslations.length}
              </span>
            )}
          </button>

          {/* Bionic Reading (Đậm đầu từ) Toggle — shortcut G */}
          <button
            type="button"
            onClick={toggleBionicReading}
            title="Bật/tắt chế độ Đậm chữ đầu mỗi từ — Bionic Reading (phím G)"
            className={cn(
              "inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 max-sm:min-h-9 max-sm:min-w-9 rounded-xl text-xs font-medium border transition-all cursor-pointer",
              bionicReading
                ? "border-[#C8643A] bg-[#C8643A] text-white shadow-[0_2px_8px_rgba(200,100,58,0.28)] hover:bg-[#B2532B]"
                : cn(
                    theme.borderClass,
                    theme.isDark ? "hover:bg-white/10" : "hover:bg-black/5"
                  )
            )}
          >
            <Bold className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Đậm đầu từ</span>
          </button>

          {/* Bilingual (Song ngữ) Toggle & Quick Settings */}
          <div className="inline-flex items-center mr-0.5">
            <button
              type="button"
              onClick={toggleBilingual}
              title="Bật/tắt đọc song ngữ chia đôi (phím B)"
              className={cn(
                "inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 max-sm:min-h-9 max-sm:min-w-9 text-xs font-medium border transition-all cursor-pointer",
                bilingualEnabled
                  ? "rounded-l-xl border-[#2D6A5B] bg-[#2D6A5B] text-white shadow-[0_2px_8px_rgba(45,106,91,0.26)] hover:bg-[#225447]"
                  : cn(
                      "rounded-xl",
                      theme.borderClass,
                      theme.isDark ? "hover:bg-white/10" : "hover:bg-black/5"
                    )
              )}
            >
              <Languages className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Song ngữ</span>
            </button>
            {bilingualEnabled && (
              <button
                type="button"
                onClick={() => {
                  setBilingualMenuOpen((v) => !v);
                  setTypographyOpen(false);
                  setTocOpen(false);
                }}
                title="Tuỳ chọn ngôn ngữ & tỉ lệ chia cột song ngữ"
                className={cn(
                  "px-2 py-1.5 rounded-r-xl text-[11px] font-semibold uppercase tracking-wider border border-l-0 transition-colors cursor-pointer",
                  bilingualMenuOpen
                    ? "border-[#1D473C] bg-[#1D473C] text-white"
                    : "border-[#2D6A5B] bg-[#235548] text-white/95 hover:bg-[#1D473C]"
                )}
              >
                {BILINGUAL_LANGUAGES.find((l) => l.code === bilingualTargetLang)
                  ?.shortLabel ?? bilingualTargetLang.toUpperCase()}
              </button>
            )}
          </div>
          <IconBtn
            dark={theme.isDark}
            label="Mục lục & Dấu trang"
            active={tocOpen}
            onClick={() => {
              setTocOpen((v) => !v);
              setTypographyOpen(false);
              setBilingualMenuOpen(false);
            }}
          >
            <List className="h-4 w-4" />
          </IconBtn>
          <IconBtn
            dark={theme.isDark}
            label="Giao diện & Kiểu chữ"
            active={typographyOpen}
            onClick={() => {
              setTypographyOpen((v) => !v);
              setBilingualMenuOpen(false);
              setTocOpen(false);
            }}
          >
            <Type className="h-4 w-4" />
          </IconBtn>
          <IconBtn
            dark={theme.isDark}
            label={currentBookmark ? "Xoá dấu trang" : "Đánh dấu trang này"}
            active={Boolean(currentBookmark)}
            onClick={() => void handleToggleBookmark()}
          >
            {currentBookmark ? (
              <BookmarkCheck className="h-4 w-4 text-[#C8643A]" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
          </IconBtn>
          <IconBtn
            dark={theme.isDark}
            label={isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình (F)"}
            onClick={() => void toggleFullscreen()}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </IconBtn>
        </div>
      </header>

      {/* Theme-Aware Bilingual (Song ngữ) Settings Popover */}
      {bilingualMenuOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "fixed top-16 right-4 sm:right-24 z-50 w-80 rounded-2xl border shadow-2xl p-4 space-y-4 animate-folio-in",
            theme.popoverClass
          )}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Languages className="h-4 w-4 text-[#2D6A5B]" />
              <span className="text-xs font-semibold uppercase tracking-wider opacity-85">
                Cài đặt Song Ngữ
              </span>
            </div>
            <button
              type="button"
              onClick={() => setBilingualMenuOpen(false)}
              className={cn(
                "p-1 rounded-lg cursor-pointer",
                theme.isDark ? "hover:bg-white/10" : "hover:bg-black/5"
              )}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5 opacity-80">
              Dịch sang (Google Translate)
            </label>
            <select
              value={bilingualTargetLang}
              onChange={(e) =>
                void updateReaderSettings({
                  bilingualTargetLang: e.target.value,
                })
              }
              className={cn(
                "w-full h-9 rounded-xl border px-2.5 text-xs focus:border-[#2D6A5B] focus:outline-none",
                theme.popoverSubtleClass,
                theme.borderClass
              )}
            >
              {BILINGUAL_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="text-xs font-medium mb-1.5 opacity-80">
              Bố cục hiển thị
            </div>
            <div
              className={cn(
                "grid grid-cols-2 gap-1.5 p-1 rounded-xl",
                theme.popoverSubtleClass
              )}
            >
              <button
                type="button"
                onClick={() =>
                  void updateReaderSettings({ bilingualLayout: "side-by-side" })
                }
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer",
                  bilingualLayout === "side-by-side"
                    ? "bg-[#2D6A5B] text-white shadow-xs"
                    : "opacity-75 hover:opacity-100"
                )}
              >
                <Columns2 className="h-3.5 w-3.5" />
                Chia đôi
              </button>
              <button
                type="button"
                onClick={() =>
                  void updateReaderSettings({ bilingualLayout: "interleaved" })
                }
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer",
                  bilingualLayout === "interleaved"
                    ? "bg-[#2D6A5B] text-white shadow-xs"
                    : "opacity-75 hover:opacity-100"
                )}
              >
                <AlignJustify className="h-3.5 w-3.5" />
                Xen kẽ
              </button>
            </div>
          </div>

          {bilingualLayout === "side-by-side" && (
            <div>
              <div className="text-xs font-medium mb-1.5 opacity-80">
                Tỉ lệ chia 2 cột (Gốc / Dịch)
              </div>
              <div
                className={cn(
                  "grid grid-cols-3 gap-1.5 p-1 rounded-xl",
                  theme.popoverSubtleClass
                )}
              >
                {(
                  [
                    { id: "45-55", label: "45 / 55" },
                    { id: "50-50", label: "50 / 50" },
                    { id: "55-45", label: "55 / 45" },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() =>
                      void updateReaderSettings({ splitRatio: r.id })
                    }
                    className={cn(
                      "py-1.5 rounded-lg text-xs font-medium tabular-nums transition-all cursor-pointer",
                      splitRatio === r.id
                        ? "bg-[#2D6A5B] text-white shadow-xs"
                        : "opacity-75 hover:opacity-100"
                    )}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div
            className={cn(
              "flex items-center justify-between pt-2.5 border-t text-[11px]",
              theme.borderClass,
              theme.mutedClass
            )}
          >
            <span>Phím tắt: B</span>
            <button
              type="button"
              onClick={() => {
                setTranslationError(null);
                setRetryNonce((n) => n + 1);
              }}
              className="inline-flex items-center gap-1 text-[#2D6A5B] hover:underline font-medium cursor-pointer"
            >
              <RotateCw className="h-3 w-3" />
              Dịch lại trang
            </button>
          </div>
        </div>
      )}

      {/* Theme-Aware Typography & Theme Popover */}
      {typographyOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "fixed top-16 right-4 sm:right-8 z-50 w-84 rounded-2xl border shadow-2xl p-5 space-y-4 animate-folio-in max-h-[82vh] overflow-y-auto",
            theme.popoverClass
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider opacity-75">
              Giao diện & Kiểu chữ
            </span>
            <button
              type="button"
              onClick={() => setTypographyOpen(false)}
              className={cn(
                "p-1 rounded-lg cursor-pointer",
                theme.isDark ? "hover:bg-white/10" : "hover:bg-black/5"
              )}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* 5 Themes */}
          <div>
            <div className="text-xs font-medium mb-2 opacity-80">Màu trang đọc</div>
            <div className="grid grid-cols-5 gap-1.5">
              {(Object.keys(THEME_STYLES) as ReaderTheme[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => void updateReaderSettings({ theme: t })}
                  className={cn(
                    "flex flex-col items-center gap-1.5 py-2 px-1 rounded-xl border text-[10.5px] font-medium transition-all cursor-pointer",
                    reader.theme === t
                      ? "border-[#C8643A] ring-2 ring-[#C8643A]/25"
                      : cn(theme.borderClass, "opacity-80 hover:opacity-100")
                  )}
                >
                  <span
                    style={{ backgroundColor: THEME_STYLES[t].swatch }}
                    className="h-5 w-5 rounded-full border border-black/20 shadow-xs"
                  />
                  <span className="truncate max-w-full">
                    {THEME_STYLES[t].label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Bionic Reading Toggle Card */}
          <button
            type="button"
            onClick={toggleBionicReading}
            className={cn(
              "w-full flex items-center justify-between gap-3 p-3 rounded-xl border transition-all cursor-pointer text-left",
              bionicReading
                ? "border-[#C8643A] bg-[#C8643A]/12"
                : cn(theme.borderClass, theme.popoverSubtleClass)
            )}
          >
            <div>
              <div className="text-xs font-semibold flex items-center gap-1.5">
                <Bold className="h-3.5 w-3.5 text-[#C8643A]" />
                <span>
                  <strong>Đậ</strong>m <strong>ch</strong>ữ <strong>đầ</strong>u từ
                </span>
              </div>
              <div className={cn("text-[11px] mt-0.5", theme.mutedClass)}>
                Bionic Reading giúp mắt lướt nhanh hơn (phím G)
              </div>
            </div>
            <span
              className={cn(
                "px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0",
                bionicReading
                  ? "bg-[#C8643A] text-white"
                  : "bg-black/10 opacity-75"
              )}
            >
              {bionicReading ? "BẬT" : "TẮT"}
            </span>
          </button>

          {/* Reading Mode */}
          <div>
            <div className="text-xs font-medium mb-2 opacity-80">
              Chế độ lật trang
            </div>
            <div
              className={cn(
                "grid grid-cols-2 gap-1.5 p-1 rounded-xl",
                theme.popoverSubtleClass
              )}
            >
              {(["paginated", "scroll"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => changePointerLayout({ mode: m })}
                  className={cn(
                    "py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer",
                    reader.mode === m
                      ? "bg-[#2D6A5B] text-white shadow-xs"
                      : "opacity-75 hover:opacity-100"
                  )}
                >
                  {m === "paginated" ? "Từng trang" : "Cuộn liên tục"}
                </button>
              ))}
            </div>
          </div>

          {/* Typeface */}
          <div>
            <div className="text-xs font-medium mb-2 opacity-80">Phông chữ</div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "literata", label: "Literata" },
                  { id: "newsreader", label: "Newsreader" },
                  { id: "crimson", label: "Crimson Pro" },
                  { id: "inter", label: "Inter Sans" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => void updateReaderSettings({ fontFamily: f.id })}
                  className={cn(
                    "py-2 px-3 rounded-xl border text-xs transition-all cursor-pointer",
                    FONT_CLASS_MAP[f.id],
                    reader.fontFamily === f.id
                      ? "border-[#2D6A5B] bg-[#2D6A5B]/14 font-semibold"
                      : cn(theme.borderClass, "opacity-80 hover:opacity-100")
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Font Size */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium opacity-80">Cỡ chữ</span>
              <span className={cn("tabular-nums", theme.mutedClass)}>
                {reader.fontSize}px
              </span>
            </div>
            <input
              type="range"
              min={15}
              max={26}
              step={1}
              value={reader.fontSize}
              onChange={(e) =>
                changePointerLayout({ fontSize: Number(e.target.value) })
              }
              className="w-full accent-[#C8643A] cursor-pointer"
            />
          </div>

          {/* Line Spacing */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium opacity-80">Giãn dòng</span>
              <span className={cn("tabular-nums", theme.mutedClass)}>
                {reader.lineHeight.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={1.45}
              max={2.1}
              step={0.05}
              value={reader.lineHeight}
              onChange={(e) =>
                void updateReaderSettings({
                  lineHeight: Number(e.target.value),
                })
              }
              className="w-full accent-[#C8643A] cursor-pointer"
            />
          </div>

          {/* Margins */}
          <div>
            <div className="text-xs font-medium mb-2 opacity-80">Độ rộng lề</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "narrow", label: "Hẹp" },
                  { id: "medium", label: "Vừa" },
                  { id: "wide", label: "Rộng" },
                ] as Array<{ id: MarginWidth; label: string }>
              ).map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() =>
                    void updateReaderSettings({ marginWidth: w.id })
                  }
                  className={cn(
                    "py-1.5 rounded-xl border text-xs cursor-pointer transition-colors",
                    reader.marginWidth === w.id
                      ? "border-[#2D6A5B] bg-[#2D6A5B]/14 font-semibold"
                      : cn(theme.borderClass, "opacity-80 hover:opacity-100")
                  )}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Theme-Aware Left TOC / Bookmarks / Highlights Drawer */}
      {tocOpen && (
        <aside
          className={cn(
            "fixed top-0 left-0 bottom-0 z-50 w-full sm:w-88 border-r shadow-2xl flex flex-col animate-folio-in",
            theme.popoverClass
          )}
        >
          <div
            className={cn(
              "px-5 py-4 border-b flex items-center justify-between",
              theme.borderClass
            )}
          >
            <div className="min-w-0">
              <div className="font-serif text-sm font-semibold truncate">
                {book.title}
              </div>
              <div className={cn("text-[11px] truncate", theme.mutedClass)}>
                {book.author}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTocOpen(false)}
              className={cn(
                "p-1.5 rounded-lg cursor-pointer",
                theme.isDark ? "hover:bg-white/10" : "hover:bg-black/5"
              )}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            className={cn(
              "px-4 pt-3 pb-2 border-b flex gap-1",
              theme.borderClass
            )}
          >
            {(
              [
                { id: "contents", label: "Mục lục", count: book.chapters.length },
                { id: "bookmarks", label: "Dấu trang", count: bookBookmarks.length },
                { id: "pointers", label: "Con trỏ", count: bookPointers.length },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTocTab(tab.id)}
                className={cn(
                  "flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                  tocTab === tab.id
                    ? "bg-[#2D6A5B] text-white"
                    : "opacity-75 hover:opacity-100"
                )}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
            {tocTab === "contents" &&
              book.chapters.map((ch) => {
                const isActiveChapter = ch.index === chapterIndex;
                return (
                  <div key={ch.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setChapterIndex(ch.index);
                        setPageIndex(0);
                        setTocOpen(false);
                        scrollRef.current?.scrollTo({ top: 0 });
                        rightScrollRef.current?.scrollTo({ top: 0 });
                      }}
                      className={cn(
                        "w-full text-left px-3.5 py-2.5 rounded-xl transition-colors cursor-pointer",
                        isActiveChapter
                          ? "bg-[#2D6A5B]/16 border border-[#2D6A5B]/35 font-medium"
                          : theme.isDark
                            ? "hover:bg-white/6 opacity-85"
                            : "hover:bg-black/4 opacity-85"
                      )}
                    >
                      <div className="text-xs font-medium leading-snug">
                        {ch.title}
                      </div>
                      {ch.subtitle && (
                        <div
                          className={cn(
                            "text-[11px] mt-0.5 line-clamp-1",
                            theme.mutedClass
                          )}
                        >
                          {ch.subtitle}
                        </div>
                      )}
                    </button>

                    {isActiveChapter && chapterSections.length > 0 && (
                      <div
                        className={cn(
                          "ml-3 pl-2.5 border-l space-y-0.5 py-0.5",
                          theme.borderClass
                        )}
                      >
                        {chapterSections.map((sec) => (
                          <button
                            key={sec.paraIdx}
                            type="button"
                            onClick={() => jumpToSection(sec.paraIdx)}
                            className={cn(
                              "w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] leading-snug transition-colors cursor-pointer line-clamp-2",
                              sec.level === "h3" && "pl-4 opacity-80",
                              theme.isDark
                                ? "text-[#C5C3BA] hover:bg-white/6 hover:text-white"
                                : "text-[#57544D] hover:bg-black/5 hover:text-[#1C1B18]"
                            )}
                          >
                            {sec.title}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

            {tocTab === "bookmarks" &&
              (bookBookmarks.length === 0 ? (
                <p className={cn("text-xs text-center py-8", theme.mutedClass)}>
                  Chưa có dấu trang. Nhấn biểu tượng dấu trang (thanh trên, hoặc thanh dưới trên điện thoại) để lưu trang đang đọc.
                </p>
              ) : (
                bookBookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className={cn(
                      "p-3 rounded-xl border flex items-start justify-between gap-2",
                      theme.popoverSubtleClass,
                      theme.borderClass
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => openBookmark(bm)}
                      className="text-left flex-1 cursor-pointer max-sm:py-1"
                    >
                      <div className="text-xs font-medium">{bm.label}</div>
                      <p
                        className={cn(
                          "text-[11px] mt-1 line-clamp-2 font-serif italic",
                          theme.mutedClass
                        )}
                      >
                        {bm.excerpt}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeBookmark(bm.id)}
                      className={cn(
                        "p-1 max-sm:p-2.5 hover:text-[#C14D3F] cursor-pointer",
                        theme.mutedClass
                      )}
                      aria-label="Xoá dấu trang"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              ))}

            {tocTab === "pointers" && (
              <div className="space-y-2">
                <p className={cn("text-[11px] leading-relaxed", theme.mutedClass)}>
                  Chạm vào một chữ để đặt con trỏ đang dùng. Các con trỏ trên cùng đoạn văn hiện cùng nhau bằng màu riêng.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (!book || !positionRef.current) return;
                    createPointer(
                      book.id,
                      `Con trỏ ${bookPointers.length + 1}`,
                      positionRef.current
                    );
                    notify("Đã tạo con trỏ mới tại trang này");
                  }}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium bg-[#2D6A5B] text-white cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Tạo con trỏ mới tại đây
                </button>
                {bookPointers.map((ptr) => {
                  const isActive = ptr.id === activePointerId;
                  const pageNo =
                    reader.mode === "paginated" && ptr.chapterIndex === chapterIndex
                      ? pages.findIndex((pg) =>
                          pg.some((item) => item.idx === ptr.paragraphIndex)
                        ) + 1
                      : 0;
                  const editing = editingPointerId === ptr.id;
                  const paragraph = book?.chapters[ptr.chapterIndex]?.paragraphs[ptr.paragraphIndex];
                  const letterNumber = paragraph && ptr.characterOffset !== undefined
                    ? Array.from(graphemes.segment(paragraph.slice(0, ptr.characterOffset))).length + 1
                    : null;
                  return (
                    <div
                      key={ptr.id}
                      className={cn(
                        "p-3 rounded-xl border",
                        theme.popoverSubtleClass,
                        isActive ? "border-[#2D6A5B]" : theme.borderClass
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <MapPin
                          className={cn(
                            "h-4 w-4 shrink-0",
                            isActive ? "text-[#2D6A5B]" : theme.mutedClass
                          )}
                          style={{ color: colors.get(ptr.id) }}
                        />
                        {editing ? (
                          <input
                            autoFocus
                            value={editingPointerName}
                            onChange={(e) => setEditingPointerName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                renamePointer(ptr.id, editingPointerName);
                                setEditingPointerId(null);
                              }
                              if (e.key === "Escape") setEditingPointerId(null);
                            }}
                            className="flex-1 min-w-0 px-2 py-1 rounded-md border text-xs bg-transparent"
                          />
                        ) : (
                          <span className="flex-1 min-w-0 truncate text-xs font-medium">
                            {ptr.name}
                            {isActive && (
                              <span className="ml-1.5 text-[10px] text-[#2D6A5B]">
                                (đang dùng)
                              </span>
                            )}
                          </span>
                        )}
                        {editing ? (
                          <button
                            type="button"
                            aria-label="Lưu tên"
                            onClick={() => {
                              renamePointer(ptr.id, editingPointerName);
                              setEditingPointerId(null);
                            }}
                            className="p-1 max-sm:p-2.5 cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label="Đổi tên con trỏ"
                            onClick={() => {
                              setEditingPointerId(ptr.id);
                              setEditingPointerName(ptr.name);
                            }}
                            className={cn("p-1 max-sm:p-2.5 cursor-pointer", theme.mutedClass)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {bookPointers.length > 1 && (
                          <button
                            type="button"
                            aria-label="Xoá con trỏ"
                            onClick={() => removePointer(ptr.id)}
                            className={cn(
                              "p-1 max-sm:p-2.5 hover:text-[#C14D3F] cursor-pointer",
                              theme.mutedClass
                            )}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => openPointer(ptr)}
                        className="mt-1.5 w-full text-left cursor-pointer max-sm:py-1"
                      >
                        <div className="text-[11px]">
                          {ptr.chapterTitle || book?.chapters[ptr.chapterIndex]?.title}
                        </div>
                        <div className={cn("text-[10.5px] mt-0.5", theme.mutedClass)}>
                          Chương {ptr.chapterIndex + 1}
                          {pageNo > 0 && ` · Trang ${pageNo}/${pages.length}`}
                          {` · Đoạn ${ptr.paragraphIndex + 1}`}
                          {letterNumber && ` · Ký tự ${letterNumber}`}
                          {` · ${ptr.percentComplete}%`}
                          {ptr.device ? ` · ${ptr.device}` : ""}
                          {` · ${new Date(ptr.updatedAt).toLocaleString("vi-VN", {
                            day: "2-digit",
                            month: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}`}
                        </div>
                        <div className="text-[10.5px] mt-1 text-[#2D6A5B]">
                          {isActive ? "Đi tới vị trí con trỏ" : "Chuyển sang con trỏ này"}
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Main Reading Canvas — Upgraded 50/50 Split Screen when Split Bilingual is active */}
      {(() => {
        const titleKey = `${currentPageKey}:${bilingualTargetLang}:title`;
        const translatedTitle = bilingualEnabled
          ? translations[titleKey] ??
            getCachedTranslation(currentChapter.title, bilingualTargetLang)
          : null;

        const renderTranslatedParagraphSentences = (para: PageParagraphModel) => {
          if (para.sentences.length === 0) return null;
          const anyTranslated = para.sentences.some(
            (s) =>
              translations[
                `${currentPageKey}:${bilingualTargetLang}:s:${s.globalSentenceIdx}`
              ] ?? getCachedTranslation(s.text, bilingualTargetLang)
          );

          if (!anyTranslated && translationError) {
            return (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setTranslationError(null);
                  setRetryNonce((n) => n + 1);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-[#C14D3F] hover:underline cursor-pointer"
              >
                <RotateCw className="h-3 w-3" />
                Không thể dịch đoạn này · Nhấn để thử lại
              </button>
            );
          }

          if (!anyTranslated) {
            return (
              <span className="block space-y-2 py-1" aria-label="Đang dịch…">
                <span className="block h-3.5 w-[94%] rounded-md folio-shimmer" />
                <span className="block h-3.5 w-[78%] rounded-md folio-shimmer" />
              </span>
            );
          }

          return para.sentences.map((sent, idx) => {
            const sKey = `${currentPageKey}:${bilingualTargetLang}:s:${sent.globalSentenceIdx}`;
            const trText =
              translations[sKey] ??
              getCachedTranslation(sent.text, bilingualTargetLang);
            const isActive = sent.globalSentenceIdx === activeSentenceIdx;

            return (
              <React.Fragment key={sent.globalSentenceIdx}>
                <span
                  data-tr-sentence={sent.globalSentenceIdx}
                  onClick={(e) => {
                    const sel = window.getSelection();
                    if (sel && !sel.isCollapsed) return;
                    e.stopPropagation();
                    handleTranslatedSentenceClick(sent.globalSentenceIdx);
                  }}
                  className={cn(
                    "rounded-[5px] px-[2px] -mx-[2px] box-decoration-clone cursor-pointer transition-colors duration-150",
                    isActive
                      ? theme.activeTrSentenceBg
                      : theme.isDark
                        ? "hover:bg-white/6"
                        : "hover:bg-black/[0.04]"
                  )}
                >
                  {trText ? renderBionicText(trText, bionicReading) : "…"}
                </span>
                {idx < para.sentences.length - 1 ? " " : ""}
              </React.Fragment>
            );
          });
        };

        if (isSplitBilingual) {
          return (
            <div
              className={cn(
                "flex-1 min-h-0 w-full grid grid-cols-1 grid-rows-2 md:grid-rows-1",
                SPLIT_GRID_MAP[splitRatio]
              )}
            >
              {/* LEFT PANE: Original Text with Underline Cursor & Bionic Support */}
              <div
                ref={scrollRef}
                onScroll={handlePointerScroll}
                onClick={handleCanvasClick}
                onMouseUp={handleTextMouseUp}
                className="min-h-0 min-w-0 overflow-y-auto px-2 sm:px-5 lg:px-8 pt-[4.5rem] pb-2 md:pb-14"
              >
                <article
                  style={sheetStyle}
                  className={cn(
                    READER_SHEET_CLASS,
                    "max-w-[724px] px-3 py-5 sm:px-8 sm:py-7",
                    reader.theme === "paper" && "paper-texture",
                    theme.borderClass,
                    FONT_CLASS_MAP[reader.fontFamily]
                  )}
                >
                  <div
                    className={cn(
                      "flex items-center justify-between mb-6 pb-2.5 border-b font-sans text-[11px]",
                      theme.borderClass,
                      theme.mutedClass
                    )}
                  >
                    <span className="inline-flex items-center gap-2 uppercase tracking-[0.14em] font-semibold">
                      <span className="h-2 w-2 rounded-full bg-[#C8643A]" />
                      Nguyên bản
                    </span>
                    <span className="tabular-nums font-medium">
                      Câu {Math.min(activeSentenceIdx + 1, Math.max(1, pageModel.allSentences.length))} /{" "}
                      {Math.max(1, pageModel.allSentences.length)}
                    </span>
                  </div>

                  {(reader.mode === "scroll" || safePageIndex === 0) && (
                    <header className="mb-8 pt-1">
                      <div
                        className={cn(
                          "font-sans text-[11px] uppercase tracking-[0.16em] mb-2",
                          theme.mutedClass
                        )}
                      >
                        {book.title}
                      </div>
                      <h1 className="text-xl sm:text-2xl font-medium tracking-tight leading-snug">
                        {currentChapter.title}
                      </h1>
                      {currentChapter.subtitle && (
                        <p
                          className={cn(
                            "mt-2 text-sm italic opacity-85",
                            theme.mutedClass
                          )}
                        >
                          {currentChapter.subtitle}
                        </p>
                      )}
                      <div className="mt-5 h-0.5 w-10 rounded-full bg-[#C8643A]/60" />
                    </header>
                  )}

                  <div
                    style={{
                      fontSize: `${reader.fontSize}px`,
                      lineHeight: reader.lineHeight,
                    }}
                    className="space-y-6"
                  >
                    {pageModel.paragraphs.map((para, renderIdx) => {
                      if (para.blockType === "divider") {
                        return (
                          <div
                            key={para.paraIdx}
                            data-para-idx={para.paraIdx}
                            aria-hidden="true"
                            className={cn(
                              "py-3 text-center select-none tracking-[0.55em] text-sm opacity-45",
                              theme.mutedClass
                            )}
                          >
                            ···
                          </div>
                        );
                      }

                      const paraActiveWordIdx =
                        para.firstWordIdx >= 0 &&
                        activeWordIdx >= para.firstWordIdx &&
                        activeWordIdx <= para.lastWordIdx
                          ? activeWordIdx
                          : -1;
                      const paraActiveSentenceIdx =
                        para.firstSentenceIdx >= 0 &&
                        activeSentenceIdx >= para.firstSentenceIdx &&
                        activeSentenceIdx <= para.lastSentenceIdx
                          ? activeSentenceIdx
                          : -1;
                      const paraSelectedRange =
                        selectedRange &&
                        para.firstWordIdx >= 0 &&
                        selectedRange.end >= para.firstWordIdx &&
                        selectedRange.start <= para.lastWordIdx
                          ? selectedRange
                          : null;
                      const useLazyPaint =
                        reader.mode === "scroll" &&
                        paraActiveWordIdx === -1 &&
                        !paraSelectedRange;

                      const prevPara =
                        renderIdx > 0
                          ? pageModel.paragraphs[renderIdx - 1]
                          : undefined;
                      const nextBlockType =
                        pageModel.paragraphs[renderIdx + 1]?.blockType;
                      const { className: blockClass, showDot } =
                        getBlockContainerClass(
                          para.blockType,
                          theme.isDark,
                          theme.borderClass,
                          "orig",
                          renderIdx === 0,
                          prevPara?.blockType,
                          nextBlockType,
                          para.text,
                          prevPara?.text ?? ""
                        );

                      return (
                        <div
                          key={para.paraIdx}
                          data-para-idx={para.paraIdx}
                          data-block-type={para.blockType}
                          style={
                            useLazyPaint
                              ? {
                                  contentVisibility: "auto",
                                  containIntrinsicSize: "auto 96px",
                                }
                              : undefined
                          }
                          className={blockClass}
                        >
                          {showDot && (
                            <span
                              aria-hidden="true"
                              className="inline-block align-middle mr-2.5 h-2 w-2 rounded-full bg-[#C8643A]/75"
                            />
                          )}
                          <InteractiveParagraph
                            para={para}
                            activeWordIdx={paraActiveWordIdx}
                            activeSentenceIdx={paraActiveSentenceIdx}
                            selectedRange={paraSelectedRange}
                            themeKey={reader.theme}
                            bionicReading={bionicReading}
                            pointerMarks={marksByParagraph.get(para.paraIdx)}
                            onWordClick={handleWordClick}
                          />
                        </div>
                      );
                    })}
                  </div>

                  {hasMoreScrollParagraphs && (
                    <div
                      ref={loadMoreSentinelRef}
                      className={cn(
                        "py-8 text-center font-sans text-xs",
                        theme.mutedClass
                      )}
                    >
                      <button
                        type="button"
                        onClick={loadMoreScrollParagraphs}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:underline cursor-pointer opacity-80"
                      >
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Đang tải thêm đoạn ({scrollLoadedCount}/{totalChapterParagraphs})…
                      </button>
                    </div>
                  )}
                </article>
              </div>

              {/* RIGHT PANE: Distinct Paper-Tinted Synced Google Translate Pane */}
              <div
                ref={rightScrollRef}
                onClick={handleCanvasClick}
                className="min-h-0 min-w-0 overflow-y-auto px-2 sm:px-5 lg:px-8 pt-2 md:pt-[4.5rem] pb-14"
              >
                <article
                  style={translatedSheetStyle}
                  className={cn(
                    READER_SHEET_CLASS,
                    "max-w-[724px] px-3 py-5 sm:px-8 sm:py-7",
                    theme.borderClass,
                    FONT_CLASS_MAP[reader.fontFamily]
                  )}
                >
                  <div
                    className={cn(
                      "flex items-center justify-between mb-6 pb-2.5 border-b font-sans text-[11px]",
                      theme.borderClass,
                      theme.mutedClass
                    )}
                  >
                    <span className="inline-flex items-center gap-2 uppercase tracking-[0.14em] font-semibold">
                      <span className="h-2 w-2 rounded-full bg-[#2D6A5B]" />
                      Bản dịch · {getLanguageLabel(bilingualTargetLang)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setTranslationError(null);
                        setRetryNonce((n) => n + 1);
                      }}
                      className={cn(
                        "inline-flex items-center gap-1 font-medium hover:underline cursor-pointer",
                        theme.isDark ? "text-[#4BA38C]" : "text-[#2D6A5B]"
                      )}
                    >
                      <RotateCw className="h-3 w-3" />
                      Dịch lại
                    </button>
                  </div>

                  {(reader.mode === "scroll" || safePageIndex === 0) && (
                    <header className="mb-8 pt-1">
                      <div
                        className={cn(
                          "font-sans text-[11px] uppercase tracking-[0.16em] mb-2",
                          theme.mutedClass
                        )}
                      >
                        Google Translate
                      </div>
                      <h2 className="text-xl sm:text-2xl font-medium tracking-tight leading-snug">
                        {translatedTitle ?? currentChapter.title}
                      </h2>
                      <div className="mt-5 h-0.5 w-10 rounded-full bg-[#2D6A5B]/60" />
                    </header>
                  )}

                  {translationError && (
                    <div className="mb-5 rounded-xl border border-[#E6C5BE] bg-[#FDF5F3] px-3.5 py-2.5 font-sans text-xs text-[#9C4236] flex items-center justify-between gap-3">
                      <span>Google Translate tạm thời bận: {translationError}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setTranslationError(null);
                          setRetryNonce((n) => n + 1);
                        }}
                        className="shrink-0 font-medium underline cursor-pointer"
                      >
                        Thử lại
                      </button>
                    </div>
                  )}

                  <div
                    style={{
                      fontSize: `${reader.fontSize}px`,
                      lineHeight: reader.lineHeight,
                    }}
                    className={cn("space-y-6", theme.trTextClass)}
                  >
                    {pageModel.paragraphs.map((para, renderIdx) => {
                      if (para.blockType === "divider") {
                        return (
                          <div
                            key={para.paraIdx}
                            aria-hidden="true"
                            className={cn(
                              "py-3 text-center select-none tracking-[0.55em] text-sm opacity-45",
                              theme.mutedClass
                            )}
                          >
                            ···
                          </div>
                        );
                      }

                      const isParaActive =
                        para.firstSentenceIdx >= 0 &&
                        activeSentenceIdx >= para.firstSentenceIdx &&
                        activeSentenceIdx <= para.lastSentenceIdx;
                      const prevPara =
                        renderIdx > 0
                          ? pageModel.paragraphs[renderIdx - 1]
                          : undefined;
                      const nextBlockType =
                        pageModel.paragraphs[renderIdx + 1]?.blockType;
                      const { className: blockClass, showDot } =
                        getBlockContainerClass(
                          para.blockType,
                          theme.isDark,
                          theme.borderClass,
                          "tr",
                          renderIdx === 0,
                          prevPara?.blockType,
                          nextBlockType,
                          para.text,
                          prevPara?.text ?? ""
                        );

                      return (
                        <div
                          key={para.paraIdx}
                          data-block-type={para.blockType}
                          style={
                            reader.mode === "scroll" && !isParaActive
                              ? {
                                  contentVisibility: "auto",
                                  containIntrinsicSize: "auto 96px",
                                }
                              : undefined
                          }
                          className={blockClass}
                        >
                          {showDot && (
                            <span
                              aria-hidden="true"
                              className="inline-block align-middle mr-2.5 h-2 w-2 rounded-full bg-[#2D6A5B]/75"
                            />
                          )}
                          {renderTranslatedParagraphSentences(para)}
                        </div>
                      );
                    })}
                  </div>

                  {hasMoreScrollParagraphs && (
                    <div
                      ref={rightLoadMoreSentinelRef}
                      className={cn(
                        "py-8 text-center font-sans text-xs opacity-70",
                        theme.mutedClass
                      )}
                    >
                      Đang tải thêm ({scrollLoadedCount}/{totalChapterParagraphs})…
                    </div>
                  )}
                </article>
              </div>
            </div>
          );
        }

        // Single-Column Mode (or Interleaved Bilingual) — with Underline Cursor & Bionic Reading
        return (
          <div
            ref={scrollRef}
            onClick={handleCanvasClick}
            onMouseUp={handleTextMouseUp}
            className="flex-1 w-full overflow-y-auto px-2 sm:px-8 pt-[4.5rem] pb-14"
          >
            <article
              style={sheetStyle}
              className={cn(
                READER_SHEET_CLASS,
                "min-h-[calc(100dvh-8rem)] px-3 py-6 sm:px-10 sm:py-9",
                MARGIN_WIDTH_MAP[reader.marginWidth],
                FONT_CLASS_MAP[reader.fontFamily],
                reader.theme === "paper" && "paper-texture",
                theme.borderClass
              )}
            >
              {(reader.mode === "scroll" || safePageIndex === 0) && (
                <header className="mb-10 pt-4 text-center">
                  <div
                    className={cn(
                      "font-sans text-[11px] uppercase tracking-[0.18em] mb-2.5",
                      theme.mutedClass
                    )}
                  >
                    {book.title}
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-medium tracking-tight leading-snug">
                    {currentChapter.title}
                  </h1>
                  {bilingualEnabled &&
                    translatedTitle &&
                    translatedTitle !== currentChapter.title && (
                      <p
                        className={cn(
                          "mt-2 font-sans text-sm sm:text-base font-normal",
                          theme.mutedClass
                        )}
                      >
                        {translatedTitle}
                      </p>
                    )}
                  {currentChapter.subtitle && (
                    <p
                      className={cn(
                        "mt-2.5 text-sm italic opacity-85",
                        theme.mutedClass
                      )}
                    >
                      {currentChapter.subtitle}
                    </p>
                  )}
                  <div className="mt-6 mx-auto h-0.5 w-12 rounded-full bg-[#C8643A]/55" />
                </header>
              )}

              <div
                style={{
                  fontSize: `${reader.fontSize}px`,
                  lineHeight: reader.lineHeight,
                }}
                className="space-y-6"
              >
                {pageModel.paragraphs.map((para, renderIdx) => {
                  if (para.blockType === "divider") {
                    return (
                      <div
                        key={para.paraIdx}
                        data-para-idx={para.paraIdx}
                        aria-hidden="true"
                        className={cn(
                          "py-3 text-center select-none tracking-[0.55em] text-sm opacity-45",
                          theme.mutedClass
                        )}
                      >
                        ···
                      </div>
                    );
                  }

                  const paraActiveWordIdx =
                    para.firstWordIdx >= 0 &&
                    activeWordIdx >= para.firstWordIdx &&
                    activeWordIdx <= para.lastWordIdx
                      ? activeWordIdx
                      : -1;
                  const paraActiveSentenceIdx =
                    para.firstSentenceIdx >= 0 &&
                    activeSentenceIdx >= para.firstSentenceIdx &&
                    activeSentenceIdx <= para.lastSentenceIdx
                      ? activeSentenceIdx
                      : -1;
                  const paraSelectedRange =
                    selectedRange &&
                    para.firstWordIdx >= 0 &&
                    selectedRange.end >= para.firstWordIdx &&
                    selectedRange.start <= para.lastWordIdx
                      ? selectedRange
                      : null;
                  const useLazyPaint =
                    reader.mode === "scroll" &&
                    paraActiveWordIdx === -1 &&
                    !paraSelectedRange;

                  const prevPara =
                    renderIdx > 0
                      ? pageModel.paragraphs[renderIdx - 1]
                      : undefined;
                  const nextBlockType =
                    pageModel.paragraphs[renderIdx + 1]?.blockType;
                  const { className: blockClass, showDot } =
                    getBlockContainerClass(
                      para.blockType,
                      theme.isDark,
                      theme.borderClass,
                      "orig",
                      renderIdx === 0,
                      prevPara?.blockType,
                      nextBlockType,
                      para.text,
                      prevPara?.text ?? ""
                    );

                  const originalEl = (
                    <div
                      data-para-idx={para.paraIdx}
                      data-block-type={para.blockType}
                      style={
                        !bilingualEnabled && useLazyPaint
                          ? {
                              contentVisibility: "auto",
                              containIntrinsicSize: "auto 96px",
                            }
                          : undefined
                      }
                      className={blockClass}
                    >
                      {showDot && (
                        <span
                          aria-hidden="true"
                          className="inline-block align-middle mr-2.5 h-2 w-2 rounded-full bg-[#C8643A]/75"
                        />
                      )}
                      <InteractiveParagraph
                        para={para}
                        activeWordIdx={paraActiveWordIdx}
                        activeSentenceIdx={paraActiveSentenceIdx}
                        selectedRange={paraSelectedRange}
                        themeKey={reader.theme}
                        bionicReading={bionicReading}
                        pointerMarks={marksByParagraph.get(para.paraIdx)}
                        onWordClick={handleWordClick}
                      />
                    </div>
                  );

                  if (!bilingualEnabled) {
                    return (
                      <React.Fragment key={para.paraIdx}>
                        {originalEl}
                      </React.Fragment>
                    );
                  }

                  return (
                    <div
                      key={para.paraIdx}
                      style={
                        useLazyPaint
                          ? {
                              contentVisibility: "auto",
                              containIntrinsicSize: "auto 160px",
                            }
                          : undefined
                      }
                      className="space-y-2.5"
                    >
                      {originalEl}
                      <div
                        className={cn(
                          "pl-4 py-1.5 rounded-r-xl border-l-2 font-sans text-[0.86em] leading-relaxed text-pretty",
                          (para.blockType === "h1" ||
                            para.blockType === "h2" ||
                            para.blockType === "h3") &&
                            "font-semibold",
                          theme.isDark
                            ? "border-[#4BA38C]/75 bg-white/[0.03] text-[#BDB9B0]"
                            : "border-[#2D6A5B]/60 bg-black/[0.025] text-[#4C4942]"
                        )}
                      >
                        {renderTranslatedParagraphSentences(para)}
                      </div>
                    </div>
                  );
                })}
              </div>

              {hasMoreScrollParagraphs && (
                <div
                  ref={loadMoreSentinelRef}
                  className={cn(
                    "py-8 text-center font-sans text-xs",
                    theme.mutedClass
                  )}
                >
                  <button
                    type="button"
                    onClick={loadMoreScrollParagraphs}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:underline cursor-pointer opacity-80"
                  >
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Đang tải thêm đoạn ({scrollLoadedCount}/{totalChapterParagraphs})…
                  </button>
                </div>
              )}

              {reader.mode === "scroll" && !hasMoreScrollParagraphs && (
                <div
                  className={cn(
                    "mt-14 pt-6 border-t flex items-center justify-between font-sans text-xs",
                    theme.borderClass
                  )}
                >
                  <button
                    type="button"
                    disabled={chapterIndex === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      goPrevPage();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl hover:bg-black/5 disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Chương trước
                  </button>
                  <button
                    type="button"
                    disabled={chapterIndex >= book.chapters.length - 1}
                    onClick={(e) => {
                      e.stopPropagation();
                      goNextPage();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl hover:bg-black/5 disabled:opacity-35 cursor-pointer"
                  >
                    Chương sau
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </article>
          </div>
        );
      })()}

      {/* Saved Translated Phrases Floating Left & Right Rails (per page) */}
      {showSavedTranslations && leftSavedTranslations.length > 0 && (
        <SavedPhraseRail
          side="left"
          items={leftSavedTranslations}
          theme={theme}
          canUndo={currentPageUndoCount > 0}
          onUndo={handleUndoSavedTranslation}
          onMove={handleMoveSavedTranslation}
          onDelete={handleDeleteSavedTranslation}
        />
      )}
      {showSavedTranslations && rightSavedTranslations.length > 0 && (
        <SavedPhraseRail
          side="right"
          items={rightSavedTranslations}
          theme={theme}
          canUndo={currentPageUndoCount > 0}
          onUndo={handleUndoSavedTranslation}
          onMove={handleMoveSavedTranslation}
          onDelete={handleDeleteSavedTranslation}
        />
      )}

      {/* Instant Floating Translation Card (triggered via Enter / D on underlined word or Shift-selected passage) */}
      {wordLookup && (
        <div
          style={{
            left:
              typeof window !== "undefined"
                ? Math.max(
                    wordLookup.isPassage ? 200 : 155,
                    Math.min(
                      window.innerWidth - (wordLookup.isPassage ? 200 : 155),
                      wordLookup.x
                    )
                  )
                : wordLookup.x,
            top:
              wordLookup.y < 240
                ? Math.max(70, wordLookup.y + 32)
                : wordLookup.y,
          }}
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "fixed z-50 -translate-x-1/2 animate-toolbar-pop",
            wordLookup.y < 240 ? "pt-2" : "-translate-y-full pb-2.5"
          )}
        >
          <div
            className={cn(
              "rounded-2xl bg-[#1D2227] text-[#F4F2EC] border border-white/12 shadow-[0_14px_36px_rgba(0,0,0,0.42)] p-3.5 space-y-2.5 font-sans",
              wordLookup.isPassage ? "w-88 sm:w-96" : "w-72"
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-[#F0935B] font-semibold">
                  {wordLookup.isPassage
                    ? `Dịch đoạn đã chọn · ${wordLookup.wordCount} từ`
                    : "Tra nhanh từ đang trỏ"}
                </div>
                <div
                  className={cn(
                    "font-serif font-semibold mt-0.5",
                    wordLookup.isPassage
                      ? "text-xs text-white/80 line-clamp-3 leading-relaxed"
                      : "text-base truncate"
                  )}
                >
                  {wordLookup.word}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWordLookup(null)}
                className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="rounded-xl bg-white/[0.07] px-3 py-2.5 text-xs leading-relaxed text-[#E6E3DC] max-h-48 overflow-y-auto whitespace-pre-line">
              {wordLookup.loading ? (
                <span className="inline-flex items-center gap-1.5 opacity-75">
                  <Loader2 className="h-3 w-3 animate-spin text-[#4BA38C]" />
                  Đang dịch bằng Google Translate…
                </span>
              ) : (
                wordLookup.translated
              )}
            </div>
            <div className="flex items-center justify-between gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() =>
                  tossPhraseToSide(
                    "left",
                    wordLookup.word,
                    wordLookup.loading ? null : wordLookup.translated
                  )
                }
                title="Quăng cụm từ sang bên trái (Ctrl + Shift + ←)"
                className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-white/[0.08] hover:bg-[#C8643A] text-[11px] font-medium text-white/90 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-3 w-3" />
                <span>Lưu trái</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  tossPhraseToSide(
                    "right",
                    wordLookup.word,
                    wordLookup.loading ? null : wordLookup.translated
                  )
                }
                title="Quăng cụm từ sang bên phải (Ctrl + Shift + →)"
                className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-white/[0.08] hover:bg-[#2D6A5B] text-[11px] font-medium text-white/90 hover:text-white transition-colors cursor-pointer"
              >
                <span>Lưu phải</span>
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ultra-Compact Kindle-Style Docked Bottom Status Bar (zero text overlap) */}
      <footer
        className={cn(
          "fixed bottom-0 inset-x-0 z-30 h-8 max-sm:h-[calc(2.75rem+env(safe-area-inset-bottom))] max-sm:pb-[env(safe-area-inset-bottom)] border-t backdrop-blur-md font-sans select-none transition-colors",
          theme.chromeBg,
          theme.borderClass
        )}
      >
        {/* 1.5px reading progress hairline */}
        <div className="absolute top-0 inset-x-0 h-[1.5px] bg-black/5 overflow-hidden">
          <div
            style={{ width: `${book.progress.percentComplete}%` }}
            className={cn(
              "h-full transition-all duration-300",
              theme.isDark ? "bg-[#4BA38C]" : "bg-[#2D6A5B]"
            )}
          />
        </div>

        <div className="h-full px-3 sm:px-5 flex items-center justify-between gap-2 text-[11px]">
          {/* Left: Compact page turn + TOC trigger */}
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={goPrevPage}
              disabled={chapterIndex === 0 && safePageIndex === 0}
              title="Trang trước (Ctrl + ←)"
              className={cn(
                "p-1 max-sm:p-2.5 rounded-md transition-colors cursor-pointer disabled:opacity-30",
                theme.isDark ? "hover:bg-white/10" : "hover:bg-black/6"
              )}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setTocOpen(true)}
              title="Mở mục lục"
              className={cn(
                "px-1.5 py-0.5 max-sm:py-2 rounded-md font-medium tabular-nums transition-colors cursor-pointer",
                theme.isDark ? "hover:bg-white/10" : "hover:bg-black/5"
              )}
            >
              {reader.mode === "paginated"
                ? `${safePageIndex + 1} / ${pages.length}`
                : currentChapter.title}
            </button>
            <button
              type="button"
              onClick={goNextPage}
              disabled={
                chapterIndex >= book.chapters.length - 1 &&
                safePageIndex >= pages.length - 1
              }
              title="Trang sau (Ctrl + →)"
              className={cn(
                "p-1 max-sm:p-2.5 rounded-md transition-colors cursor-pointer disabled:opacity-30",
                theme.isDark ? "hover:bg-white/10" : "hover:bg-black/6"
              )}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Center: Dynamic Shift-selection action chip (hidden when idle) */}
          <div className="flex items-center justify-center gap-1.5 min-w-0">
            {hasRangeSelection ? (
              <>
                <button
                  type="button"
                  onClick={() => tossPhraseToSide("left")}
                  title="Quăng cụm từ sang trái (Ctrl + Shift + ←)"
                  className={cn(
                    "hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-colors cursor-pointer",
                    theme.borderClass,
                    theme.isDark ? "hover:bg-white/10" : "hover:bg-black/6"
                  )}
                >
                  <ChevronLeft className="h-3 w-3" />
                  <span>Trái</span>
                </button>
                <button
                  type="button"
                  onClick={lookupCurrentWord}
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#C8643A] hover:bg-[#B2532B] text-white text-[10.5px] font-medium shadow-xs cursor-pointer transition-colors"
                >
                  <span>Đã chọn {selectedWordCount} từ · Enter dịch</span>
                </button>
                <button
                  type="button"
                  onClick={() => tossPhraseToSide("right")}
                  title="Quăng cụm từ sang phải (Ctrl + Shift + →)"
                  className={cn(
                    "hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition-colors cursor-pointer",
                    theme.borderClass,
                    theme.isDark ? "hover:bg-white/10" : "hover:bg-black/6"
                  )}
                >
                  <span>Phải</span>
                  <ChevronRight className="h-3 w-3" />
                </button>
              </>
            ) : (
              <span
                className={cn(
                  "hidden md:inline truncate max-w-[320px] text-[10.5px] opacity-75",
                  theme.mutedClass
                )}
              >
                {currentChapter.title}
              </span>
            )}
          </div>

          {/* Right: Progress % + remaining time + compact shortcuts popover trigger */}
          <div className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleToggleBookmark()}
              aria-label={currentBookmark ? "Xoá dấu trang" : "Đánh dấu trang này"}
              aria-pressed={Boolean(currentBookmark)}
              className={cn(
                "sm:hidden inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-[11px] font-medium cursor-pointer transition-colors",
                currentBookmark
                  ? "text-[#C8643A]"
                  : theme.isDark
                    ? "hover:bg-white/10"
                    : "hover:bg-black/5"
              )}
            >
              {currentBookmark ? (
                <BookmarkCheck className="h-4 w-4" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
              <span>{currentBookmark ? "Đã lưu" : "Lưu trang"}</span>
            </button>
            <span className={cn("tabular-nums text-[10.5px]", theme.mutedClass)}>
              {book.progress.percentComplete}% · {formatDuration(remainingMinutes)}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShortcutsOpen((v) => !v);
              }}
              title="Phím tắt đọc sách"
              aria-label="Phím tắt đọc sách"
              className={cn(
                "p-1 rounded-md transition-colors cursor-pointer",
                shortcutsOpen ? "text-[#C8643A]" : theme.mutedClass,
                theme.isDark ? "hover:bg-white/10" : "hover:bg-black/6"
              )}
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>

            {shortcutsOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className={cn(
                  "absolute bottom-9 right-0 z-50 w-76 rounded-2xl border shadow-2xl p-3.5 space-y-2 text-[11px] animate-folio-in",
                  theme.popoverClass
                )}
              >
                <div className="font-semibold text-xs flex items-center justify-between">
                  <span>Phím tắt đọc nhanh</span>
                  <button
                    type="button"
                    onClick={() => setShortcutsOpen(false)}
                    className="opacity-60 hover:opacity-100 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-1.5">
                  {[
                    ["↑ ↓ ← →", "Di chuyển con trỏ từ"],
                    ["Shift + ↑↓←→", "Chọn đoạn văn bản"],
                    ["Enter / D", "Dịch từ hoặc đoạn chọn"],
                    ["Ctrl+Shift+←/→", "Quăng cụm từ sang trái / phải"],
                    ["Ctrl + Z", "Hoàn tác lưu / xoá cụm từ"],
                    ["V", "Bật / tắt cụm từ đã lưu"],
                    ["Ctrl + ← / →", "Lật trang trước / sau"],
                    ["G / B", "Đậm đầu từ / Song ngữ"],
                    ["F / Esc", "Toàn màn hình / Bỏ chọn"],
                  ].map(([k, desc]) => (
                    <div
                      key={k}
                      className="flex items-center justify-between gap-2"
                    >
                      <kbd
                        className={cn(
                          "px-1.5 py-0.5 rounded-md font-mono text-[10px] border",
                          theme.popoverSubtleClass,
                          theme.borderClass
                        )}
                      >
                        {k}
                      </kbd>
                      <span className={cn("text-right", theme.mutedClass)}>
                        {desc}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </footer>

      {/* Minimalist One-Click Translate Pill on Mouse Text Selection */}
      {selection && (
        <div
          style={{
            left:
              typeof window !== "undefined"
                ? Math.max(70, Math.min(window.innerWidth - 70, selection.x))
                : selection.x,
            top: Math.max(68, selection.y),
          }}
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          className="fixed z-50 -translate-x-1/2 -translate-y-full pb-2 animate-toolbar-pop select-none"
        >
          <button
            type="button"
            onClick={handleTranslateMouseSelection}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C2127] hover:bg-[#2D6A5B] text-[#F5F2EB] text-xs font-medium shadow-xl border border-white/12 transition-colors cursor-pointer"
          >
            <Languages className="h-3.5 w-3.5 text-[#4BA38C]" />
            Dịch
          </button>
        </div>
      )}
    </div>
  );
}

function IconBtn({
  children,
  label,
  active,
  dark,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  active?: boolean;
  dark: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "h-8 w-8 max-sm:h-9 max-sm:w-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer",
        active
          ? dark
            ? "bg-white/15"
            : "bg-[#EBF0EC]"
          : dark
          ? "hover:bg-white/10"
          : "hover:bg-black/5"
      )}
    >
      {children}
    </button>
  );
}

function SavedPhraseRail({
  side,
  items,
  theme,
  canUndo,
  onUndo,
  onMove,
  onDelete,
}: {
  side: SavedPhraseSide;
  items: SavedTranslation[];
  theme: (typeof THEME_STYLES)[ReaderTheme];
  canUndo: boolean;
  onUndo: () => void;
  onMove: (item: SavedTranslation) => void;
  onDelete: (item: SavedTranslation) => void;
}) {
  const isLeft = side === "left";

  return (
    <aside
      aria-label={isLeft ? "Cụm từ đã lưu bên trái" : "Cụm từ đã lưu bên phải"}
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "fixed top-[68px] bottom-11 z-20 w-56 xl:w-64 flex flex-col pointer-events-none font-sans",
        isLeft ? "left-3 xl:left-5" : "right-3 xl:right-5"
      )}
    >
      <div
        className={cn(
          "pointer-events-auto max-h-full flex flex-col rounded-2xl border backdrop-blur-md overflow-hidden transition-colors",
          theme.popoverClass,
          theme.isDark
            ? "shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
            : "shadow-[0_10px_28px_rgba(24,36,52,0.09)]"
        )}
      >
        <div
          className={cn(
            "px-3 py-2 border-b flex items-center justify-between gap-2 text-[11px] shrink-0",
            theme.borderClass
          )}
        >
          <span className="inline-flex items-center gap-1.5 font-semibold tracking-wide">
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                isLeft ? "bg-[#C8643A]" : "bg-[#2D6A5B]"
              )}
            />
            <span>{isLeft ? "Bên trái" : "Bên phải"}</span>
            <span
              className={cn(
                "px-1.5 py-0.2 rounded-full text-[10px] font-semibold tabular-nums",
                theme.popoverSubtleClass,
                theme.mutedClass
              )}
            >
              {items.length}
            </span>
          </span>

          {canUndo && (
            <button
              type="button"
              onClick={onUndo}
              title="Hoàn tác thao tác gần nhất (Ctrl + Z)"
              className={cn(
                "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium transition-colors cursor-pointer",
                theme.mutedClass,
                theme.isDark ? "hover:bg-white/10 hover:text-white" : "hover:bg-black/6 hover:text-black"
              )}
            >
              <Undo2 className="h-3 w-3" />
              <span>Undo</span>
            </button>
          )}
        </div>

        <div className="overflow-y-auto p-2 space-y-2">
          {items.map((item) => (
            <div
              key={item.id}
              className={cn(
                "group rounded-xl border p-2.5 transition-all",
                isLeft
                  ? "animate-toss-left border-l-[3px] border-l-[#C8643A]"
                  : "animate-toss-right border-l-[3px] border-l-[#2D6A5B]",
                theme.popoverSubtleClass,
                theme.borderClass
              )}
            >
              <div className="flex items-start justify-between gap-1.5">
                <p className="font-serif text-[12.5px] font-semibold leading-snug break-words min-w-0">
                  {item.sourceText}
                </p>
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                  <button
                    type="button"
                    onClick={() => onMove(item)}
                    title={isLeft ? "Chuyển sang bên phải" : "Chuyển sang bên trái"}
                    className={cn(
                      "p-1 rounded-md transition-colors cursor-pointer",
                      theme.mutedClass,
                      theme.isDark ? "hover:bg-white/12 hover:text-white" : "hover:bg-black/8 hover:text-black"
                    )}
                  >
                    <ArrowLeftRight className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item)}
                    title="Xoá (Ctrl + Z để hoàn tác)"
                    className={cn(
                      "p-1 rounded-md transition-colors cursor-pointer",
                      theme.mutedClass,
                      "hover:bg-[#C14D3F]/15 hover:text-[#C14D3F]"
                    )}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div
                className={cn(
                  "mt-1 text-[11.5px] leading-relaxed break-words",
                  theme.mutedClass
                )}
              >
                {item.translatedText ? (
                  item.translatedText
                ) : (
                  <span className="inline-flex items-center gap-1 opacity-75">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Đang dịch…
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
