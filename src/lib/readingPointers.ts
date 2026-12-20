import type { ReadingPointer } from "@/types";

const palette = [
  "#c2410c", "#2563eb", "#047857", "#a21caf",
  "#b91c1c", "#036977", "#927000", "#6d28d9",
];

export const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

export function pointerColors(pointers: ReadingPointer[]): Map<string, string> {
  const colors = new Map<string, string>();
  const used = new Set<string>();
  const ordered = [...pointers].sort(
    (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)
  );
  const nextColor = () => {
    const available = palette.find((color) => !used.has(color));
    if (available) return available;
    for (let i = 0; ; i++) {
      const color = `hsl(${(i * 137.508) % 360} 75% 42%)`;
      if (!used.has(color)) return color;
    }
  };
  for (const pointer of ordered) {
    if (pointer.color && !used.has(pointer.color)) {
      colors.set(pointer.id, pointer.color);
      used.add(pointer.color);
    }
  }
  for (const pointer of ordered) {
    if (!colors.has(pointer.id)) {
      const color = nextColor();
      colors.set(pointer.id, color);
      used.add(color);
    }
  }
  return colors;
}
