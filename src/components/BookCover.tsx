"use client";

import React from "react";
import type { Book } from "@/types";
import { cn } from "@/lib/utils";

interface BookCoverProps {
  book: Book;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function BookCover({ book, size = "md", className }: BookCoverProps) {
  const { coverStyle, coverDataUrl, title, author, format } = book;

  const sizeClasses = {
    sm: "w-14 h-20 rounded-md text-[9px]",
    md: "w-full aspect-[2/3] rounded-xl text-xs",
    lg: "w-36 sm:w-44 aspect-[2/3] rounded-xl text-sm",
  };

  if (coverDataUrl) {
    return (
      <div
        className={cn(
          "relative overflow-hidden bg-[#ECE9E1] shadow-[0_6px_18px_rgba(41,40,36,0.12)] ring-1 ring-black/5 shrink-0",
          sizeClasses[size],
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverDataUrl}
          alt={title}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/20 via-black/5 to-transparent" />
      </div>
    );
  }

  return (
    <div
      style={{
        backgroundColor: coverStyle.background,
        color: coverStyle.textColor,
      }}
      className={cn(
        "relative overflow-hidden flex flex-col justify-between select-none shrink-0 shadow-[0_8px_22px_rgba(41,40,36,0.14)] ring-1 ring-black/8",
        size === "sm" ? "p-2" : "p-4 sm:p-5",
        sizeClasses[size],
        className
      )}
    >
      {/* Book spine crease */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/20 via-white/8 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 left-3 w-px bg-black/10" />

      {/* Subtle decorative geometric motif */}
      {coverStyle.pattern === "arch" && size !== "sm" && (
        <div
          style={{ borderColor: coverStyle.accent }}
          className="pointer-events-none absolute inset-3.5 rounded-t-full border opacity-25"
        />
      )}
      {coverStyle.pattern === "linen" && (
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, currentColor 0px, currentColor 1px, transparent 1px, transparent 6px)",
          }}
        />
      )}
      {coverStyle.pattern === "botanical" && size !== "sm" && (
        <svg
          viewBox="0 0 120 120"
          className="pointer-events-none absolute -bottom-4 -right-4 w-28 h-28 opacity-15"
          fill="none"
          stroke={coverStyle.accent}
          strokeWidth="1.2"
        >
          <circle cx="72" cy="72" r="42" />
          <circle cx="72" cy="72" r="26" />
          <path d="M72 30 V114 M30 72 H114" />
        </svg>
      )}

      {/* Top rule & format pill */}
      <div className="relative z-10 flex items-center justify-between pl-1.5">
        <span
          style={{ backgroundColor: coverStyle.accent }}
          className={cn(
            "inline-block rounded-full opacity-80",
            size === "sm" ? "h-0.5 w-4" : "h-0.5 w-7"
          )}
        />
        {size !== "sm" && format !== "sample" && (
          <span
            style={{
              borderColor: coverStyle.accent,
              color: coverStyle.accent,
            }}
            className="text-[9px] uppercase tracking-widest border rounded px-1.5 py-0.5 opacity-80"
          >
            {format}
          </span>
        )}
      </div>

      {/* Title & Author */}
      <div className="relative z-10 pl-1.5 my-auto">
        <div
          className={cn(
            "font-serif font-medium leading-snug tracking-tight line-clamp-3",
            size === "sm"
              ? "text-[9px]"
              : size === "lg"
              ? "text-lg"
              : "text-base"
          )}
        >
          {title}
        </div>
        {size !== "sm" && book.subtitle && (
          <div className="mt-1.5 text-[10px] opacity-70 line-clamp-2 leading-relaxed">
            {book.subtitle}
          </div>
        )}
      </div>

      <div className="relative z-10 pl-1.5">
        {size !== "sm" && (
          <div
            style={{ color: coverStyle.accent }}
            className="text-[11px] font-medium tracking-wide opacity-90 truncate"
          >
            {author}
          </div>
        )}
      </div>
    </div>
  );
}
