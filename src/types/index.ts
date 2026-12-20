export type BookFormat = "sample" | "epub";

export type HighlightColor = "gold" | "sage" | "terracotta" | "sky";

export type SavedPhraseSide = "left" | "right";

export interface SavedTranslation {
  id: string;
  bookId: string;
  chapterIndex: number;
  chapterTitle: string;
  pageIndex?: number;
  paragraphIndex?: number;
  sourceText: string;
  translatedText: string;
  targetLang: string;
  side: SavedPhraseSide;
  createdAt: string;
}

export type ReaderTheme = "light" | "paper" | "sepia" | "dusk" | "dark";

export type AppTheme = "light" | "warm" | "dark";

export type SplitRatio = "45-55" | "50-50" | "55-45";

export type ReaderMode = "paginated" | "scroll";

export type BilingualLayout = "interleaved" | "side-by-side";

export type FontFamily = "literata" | "newsreader" | "crimson" | "inter";

export type MarginWidth = "narrow" | "medium" | "wide";

export type AIActionType =
  | "explain"
  | "translate"
  | "summarize"
  | "ask"
  | "define"
  | "examples";

export type NavScreen = "library" | "reader";

export type ChapterBlockType =
  | "h1"
  | "h2"
  | "h3"
  | "quote"
  | "list"
  | "divider"
  | "p";

export interface Chapter {
  id: string;
  index: number;
  title: string;
  subtitle?: string;
  paragraphs: string[];
  blockTypes?: ChapterBlockType[];
  wordCount: number;
}

export interface ReadingProgress {
  chapterIndex: number;
  paragraphIndex: number;
  pageIndex: number;
  scrollPercent: number;
  percentComplete: number;
  updatedAt: string;
  timeSpentSeconds: number;
}

export interface ReadingPointer {
  id: string;
  bookId: string;
  name: string;
  color?: string;
  chapterIndex: number;
  chapterTitle: string;
  paragraphIndex: number;
  /** UTF-16 offset in the original paragraph (at a grapheme boundary). */
  characterOffset?: number;
  percentComplete: number;
  createdAt: string;
  updatedAt: string;
  device?: string;
}

export interface BookCoverStyle {
  background: string;
  accent: string;
  textColor: string;
  pattern: "minimal" | "linen" | "arch" | "botanical";
}

export interface Book {
  id: string;
  title: string;
  author: string;
  subtitle?: string;
  description: string;
  format: BookFormat;
  coverStyle: BookCoverStyle;
  coverDataUrl?: string;
  collections: string[];
  chapters: Chapter[];
  totalWords: number;
  addedAt: string;
  lastReadAt?: string;
  progress: ReadingProgress;
  hasBinaryFile?: boolean;
  structureVersion?: number;
  year?: string;
}

export interface Highlight {
  id: string;
  bookId: string;
  chapterIndex: number;
  chapterTitle: string;
  paragraphIndex: number;
  startOffset: number;
  endOffset: number;
  text: string;
  note: string;
  color: HighlightColor;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Bookmark {
  id: string;
  bookId: string;
  chapterIndex: number;
  chapterTitle: string;
  paragraphIndex: number;
  excerpt: string;
  label: string;
  createdAt: string;
}

export interface Flashcard {
  id: string;
  bookId: string;
  bookTitle: string;
  highlightId?: string;
  front: string;
  back: string;
  context?: string;
  tags: string[];
  easeFactor: number;
  interval: number; // days
  repetitions: number;
  nextReviewAt: string;
  lastReviewedAt?: string;
  createdAt: string;
}

export interface ReadingSession {
  id: string;
  bookId: string;
  date: string; // YYYY-MM-DD
  durationSeconds: number;
  wordsRead: number;
  startedAt: string;
}

export interface Citation {
  bookId?: string;
  bookTitle?: string;
  chapterIndex: number;
  chapterTitle: string;
  paragraphIndex: number;
  excerpt: string;
}

export interface AIMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  action?: AIActionType;
  quotedText?: string;
  citations?: Citation[];
  spoilerFree?: boolean;
  provider?: "openai-compatible" | "built-in";
  timestamp: string;
}

export interface AIConversation {
  id: string;
  bookId: string | null;
  title: string;
  messages: AIMessage[];
  spoilerFree: boolean;
  updatedAt: string;
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  color: string;
  createdAt: string;
}

export interface ReaderSettings {
  theme: ReaderTheme;
  mode: ReaderMode;
  fontFamily: FontFamily;
  fontSize: number; // px, 15 - 26
  lineHeight: number; // 1.45 - 2.1
  marginWidth: MarginWidth;
  bilingualEnabled?: boolean;
  bilingualLayout?: BilingualLayout;
  bilingualTargetLang?: string;
  bionicReading?: boolean;
  splitRatio?: SplitRatio;
  showSavedTranslations?: boolean;
}

export interface AppSettings {
  id: "app-settings";
  appTheme?: AppTheme;
  snowMode?: boolean;
  reader: ReaderSettings;
  dailyGoalMinutes: number;
  aiEndpoint: string;
  aiApiKey: string;
  aiModel: string;
  defaultTranslateLanguage: string;
  spoilerFreeDefault: boolean;
  supabaseUrl: string;
  supabaseAnonKey: string;
  lastSyncedAt?: string;
}

export interface BackupSnapshot {
  version: 1;
  exportedAt: string;
  books: Book[];
  highlights: Highlight[];
  bookmarks: Bookmark[];
  flashcards: Flashcard[];
  sessions: ReadingSession[];
  conversations: AIConversation[];
  collections: Collection[];
  settings: AppSettings;
}
