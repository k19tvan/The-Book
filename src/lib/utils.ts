import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Book, Highlight, HighlightColor } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const WORDS_PER_MINUTE = 225;

export function estimateRemainingMinutes(book: Book): number {
  const remainingFraction = Math.max(
    0,
    1 - (book.progress.percentComplete || 0) / 100
  );
  const remainingWords = book.totalWords * remainingFraction;
  return Math.max(1, Math.round(remainingWords / WORDS_PER_MINUTE));
}

export function formatDuration(minutes: number): string {
  if (minutes < 1) return "< 1m";
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function formatSeconds(seconds: number): string {
  return formatDuration(Math.max(0, seconds / 60));
}

export function todayDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function daysAgoDateString(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return todayDateString(d);
}

export function formatRelativeDate(iso?: string): string {
  if (!iso) return "Never";
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function createId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export const HIGHLIGHT_COLORS: Record<
  HighlightColor,
  { label: string; bg: string; darkBg: string; border: string; dot: string }
> = {
  gold: {
    label: "Warm Gold",
    bg: "#F5E6A8",
    darkBg: "rgba(245, 230, 168, 0.28)",
    border: "#DFC86E",
    dot: "#E9D17A",
  },
  sage: {
    label: "Sage Leaf",
    bg: "#D4E5D6",
    darkBg: "rgba(143, 184, 148, 0.28)",
    border: "#9FB8A2",
    dot: "#82A386",
  },
  terracotta: {
    label: "Clay Rose",
    bg: "#F3D4C8",
    darkBg: "rgba(232, 168, 144, 0.28)",
    border: "#DDA996",
    dot: "#D9947C",
  },
  sky: {
    label: "Mist Blue",
    bg: "#D3E3F0",
    darkBg: "rgba(147, 190, 224, 0.28)",
    border: "#9EBED8",
    dot: "#7BA5C9",
  },
};

export function exportHighlightsToMarkdown(
  highlights: Highlight[],
  booksById: Record<string, Book>
): string {
  const grouped = new Map<string, Highlight[]>();
  for (const h of highlights) {
    const arr = grouped.get(h.bookId) ?? [];
    arr.push(h);
    grouped.set(h.bookId, arr);
  }

  const lines: string[] = [
    "# Folio Reading Notebook",
    "",
    `_Exported on ${new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })} · ${highlights.length} highlight${highlights.length === 1 ? "" : "s"}_`,
    "",
  ];

  for (const [bookId, items] of grouped.entries()) {
    const book = booksById[bookId];
    lines.push(`## ${book ? book.title : "Untitled Book"}`);
    if (book?.author) {
      lines.push(`*by ${book.author}*`);
    }
    lines.push("");

    const sorted = [...items].sort(
      (a, b) =>
        a.chapterIndex - b.chapterIndex || a.paragraphIndex - b.paragraphIndex
    );

    for (const item of sorted) {
      lines.push(`### ${item.chapterTitle}`);
      lines.push(`> ${item.text.replace(/\n+/g, "\n> ")}`);
      lines.push("");
      if (item.note.trim()) {
        lines.push(`**Note:** ${item.note.trim()}`);
        lines.push("");
      }
      if (item.tags.length > 0) {
        lines.push(`Tags: ${item.tags.map((t) => `\`#${t}\``).join(" ")}`);
        lines.push("");
      }
      lines.push("---");
      lines.push("");
    }
  }

  return lines.join("\n");
}
