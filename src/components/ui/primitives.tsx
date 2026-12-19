"use client";

import React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "outline" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-[var(--folio-accent)] text-white hover:bg-[var(--folio-accent-hover)] shadow-[0_2px_8px_rgba(45,106,91,0.22)] border border-transparent",
      secondary:
        "bg-[var(--folio-surface-subtle)] text-[var(--folio-text)] hover:brightness-95 border border-transparent",
      outline:
        "bg-[var(--folio-surface)] text-[var(--folio-text)] border border-[var(--folio-border)] hover:bg-[var(--folio-surface-subtle)]",
      ghost:
        "bg-transparent text-[var(--folio-text-muted)] hover:bg-[var(--folio-surface-subtle)] hover:text-[var(--folio-text)] border border-transparent",
      danger:
        "bg-[#C14D3F] text-white hover:bg-[#A63F33] border border-transparent",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
      md: "h-9 px-4 text-sm rounded-xl gap-2",
      lg: "h-11 px-5 text-sm rounded-xl gap-2",
      icon: "h-9 w-9 rounded-xl justify-center",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center whitespace-nowrap font-medium transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--folio-accent)]/40 active:scale-[0.98]",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "bg-[var(--folio-surface)] text-[var(--folio-text)] border border-[var(--folio-border)] rounded-2xl shadow-[0_2px_10px_rgba(31,30,26,0.045)] transition-colors",
        className
      )}
      {...props}
    />
  );
}

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?:
    | "default"
    | "accent"
    | "subtle"
    | "highlight"
    | "terra"
    | "indigo";
}) {
  const styles = {
    default:
      "bg-[var(--folio-surface-subtle)] text-[var(--folio-text-muted)] border border-[var(--folio-border)]",
    accent:
      "bg-[var(--folio-accent-soft)] text-[var(--folio-accent-text)] border border-[var(--folio-accent)]/20",
    subtle:
      "bg-transparent text-[var(--folio-text-muted)] border border-[var(--folio-border)]",
    highlight:
      "bg-[var(--folio-amber-soft)] text-[var(--folio-amber-text)] border border-[var(--folio-amber)]/25",
    terra:
      "bg-[var(--folio-terra-soft)] text-[var(--folio-terra-text)] border border-[var(--folio-terra)]/25",
    indigo:
      "bg-[var(--folio-indigo-soft)] text-[var(--folio-indigo-text)] border border-[var(--folio-indigo)]/25",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-wide",
        styles[variant],
        className
      )}
      {...props}
    />
  );
}

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "h-9 w-full rounded-xl border border-[var(--folio-border)] bg-[var(--folio-surface)] px-3 text-sm max-sm:text-base text-[var(--folio-text)] placeholder:text-[var(--folio-text-muted)]/75 transition-colors focus:border-[var(--folio-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--folio-accent)]/20",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "w-full rounded-xl border border-[var(--folio-border)] bg-[var(--folio-surface)] px-3 py-2 text-sm text-[var(--folio-text)] placeholder:text-[var(--folio-text-muted)]/75 transition-colors focus:border-[var(--folio-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--folio-accent)]/20 resize-none",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export function Switch({
  checked,
  onCheckedChange,
  label,
}: {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--folio-accent)]/40",
        checked ? "bg-[var(--folio-accent)]" : "bg-[var(--folio-border)]"
      )}
    >
      <span
        className={cn(
          "inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform duration-200",
          checked ? "translate-x-5.5" : "translate-x-0.5"
        )}
      />
    </button>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[3px] animate-folio-in"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          "w-full rounded-2xl bg-[var(--folio-surface)] text-[var(--folio-text)] border border-[var(--folio-border)] shadow-2xl overflow-hidden",
          maxWidth
        )}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-[var(--folio-border)]">
          <div>
            <h2 className="text-base font-semibold text-[var(--folio-text)]">
              {title}
            </h2>
            {description && (
              <p className="text-xs text-[var(--folio-text-muted)] mt-0.5">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="p-1 rounded-lg text-[var(--folio-text-muted)] hover:text-[var(--folio-text)] hover:bg-[var(--folio-surface-subtle)] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
