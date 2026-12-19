"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Upload,
  Search,
  LayoutGrid,
  List as ListIcon,
  Clock,
  Trash2,
  Loader2,
  FileUp,
  Languages,
  BookOpen,
} from "lucide-react";
import { useFolio } from "@/context/FolioContext";
import { BookCover } from "@/components/BookCover";
import { Button, Card, Dialog, Input } from "@/components/ui/primitives";
import { cn, estimateRemainingMinutes, formatDuration } from "@/lib/utils";
import type { Book } from "@/types";

export function LibraryScreen() {
  const {
    books,
    activeBook,
    openBook,
    importFile,
    deleteBook,
    updateReaderSettings,
    notify,
  } = useFolio();

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openBilingual = (bookId: string) => {
    void updateReaderSettings({
      bilingualEnabled: true,
      bilingualLayout: "side-by-side",
    });
    openBook(bookId);
  };

  const sortedBooks = useMemo(
    () =>
      [...books].sort(
        (a, b) =>
          new Date(b.lastReadAt ?? b.addedAt).getTime() -
          new Date(a.lastReadAt ?? a.addedAt).getTime()
      ),
    [books]
  );

  const continueBook = activeBook ?? sortedBooks[0] ?? null;

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sortedBooks;
    return sortedBooks.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q)
    );
  }, [sortedBooks, search]);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setImporting(true);
    try {
      let lastImported: Book | null = null;
      for (const file of Array.from(fileList)) {
        lastImported = await importFile(file);
      }
      setImportOpen(false);
      if (lastImported && fileList.length === 1) {
        openBook(lastImported.id);
      }
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Không thể nhập file EPUB",
        "error"
      );
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const continueChapterTitle = useMemo(() => {
    if (!continueBook) return "";
    const ch =
      continueBook.chapters[continueBook.progress.chapterIndex] ??
      continueBook.chapters[0];
    return ch?.title ?? "";
  }, [continueBook]);

  return (
    <div
      className={cn(
        continueBook
          ? "grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[328px_minmax(0,1fr)] gap-6 lg:gap-8 items-start"
          : "space-y-6"
      )}
    >
      {/* Left Spotlight Rail (Landscape) / Compact Top Card (Mobile) */}
      {continueBook && (
        <aside className="lg:sticky lg:top-20 space-y-4">
          <Card className="p-5 relative overflow-hidden">
            <div
              className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full blur-3xl opacity-16"
              style={{ backgroundColor: continueBook.coverStyle.background }}
            />

            <div className="relative z-10 flex flex-row lg:flex-col items-center lg:items-stretch gap-5">
              {/* Properly constrained cover */}
              <div
                onClick={() => openBook(continueBook.id)}
                className="shrink-0 lg:mx-auto cursor-pointer transition-transform duration-300 hover:-translate-y-1"
              >
                <BookCover
                  book={continueBook}
                  size="md"
                  className="w-24 sm:w-28 lg:w-40 shadow-[0_14px_30px_rgba(0,0,0,0.16)]"
                />
              </div>

              <div className="flex-1 min-w-0 space-y-3 w-full">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] uppercase tracking-[0.14em] text-[var(--folio-terra)] font-semibold">
                    Đang đọc dở
                  </span>
                  <span className="text-[11px] text-[var(--folio-text-muted)] tabular-nums">
                    {continueBook.progress.percentComplete}%
                  </span>
                </div>

                <div>
                  <h2
                    onClick={() => openBook(continueBook.id)}
                    className="font-serif text-lg sm:text-xl font-medium leading-snug text-[var(--folio-text)] line-clamp-2 cursor-pointer hover:text-[var(--folio-accent)] transition-colors"
                  >
                    {continueBook.title}
                  </h2>
                  <p className="text-xs text-[var(--folio-text-muted)] mt-1 truncate">
                    {continueBook.author}
                  </p>
                  {continueChapterTitle && (
                    <p className="text-[11px] text-[var(--folio-text-muted)]/85 mt-1 truncate">
                      {continueChapterTitle}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="h-1.5 w-full rounded-full bg-[var(--folio-surface-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--folio-accent)] transition-all"
                      style={{
                        width: `${continueBook.progress.percentComplete}%`,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--folio-text-muted)] tabular-nums">
                    <span>
                      Chương {continueBook.progress.chapterIndex + 1}/
                      {continueBook.chapters.length}
                    </span>
                    <span>
                      {continueBook.progress.percentComplete >= 100
                        ? "Đã đọc xong"
                        : `Còn ${formatDuration(estimateRemainingMinutes(continueBook))}`}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-1 gap-2 pt-1">
                  <Button
                    size="sm"
                    onClick={() => openBook(continueBook.id)}
                    className="w-full"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Đọc tiếp
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openBilingual(continueBook.id)}
                    className="w-full"
                  >
                    <Languages className="h-3.5 w-3.5 text-[var(--folio-accent)]" />
                    Đọc song ngữ
                  </Button>
                </div>
              </div>
            </div>
          </Card>

          {/* Subtle Desktop Quick Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!importing) setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              if (!importing) void handleFiles(e.dataTransfer.files);
            }}
            onClick={() => !importing && fileInputRef.current?.click()}
            className={cn(
              "hidden lg:flex items-center gap-3 rounded-2xl border border-dashed px-4 py-3.5 transition-colors",
              importing
                ? "border-[var(--folio-border)] bg-[var(--folio-surface-subtle)] cursor-wait"
                : dragActive
                  ? "border-[var(--folio-accent)] bg-[var(--folio-accent-soft)] cursor-pointer"
                  : "border-[var(--folio-border)] bg-[var(--folio-surface)]/95 hover:border-[var(--folio-accent)]/60 hover:bg-[var(--folio-surface)] cursor-pointer"
            )}
          >
            <div className="h-9 w-9 shrink-0 rounded-xl bg-[var(--folio-surface-subtle)] border border-[var(--folio-border)] flex items-center justify-center text-[var(--folio-accent)]">
              {importing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileUp className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[var(--folio-text)] truncate">
                {importing ? "Đang nhập EPUB…" : "Thả file .epub vào đây"}
              </p>
              <p className="text-[11px] text-[var(--folio-text-muted)] truncate">
                hoặc nhấn để thêm sách mới
              </p>
            </div>
          </div>
        </aside>
      )}

      {/* Right Wide Bookshelf */}
      <section className="min-w-0 space-y-5">
        {/* Minimalist Library Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h1 className="font-serif text-2xl font-medium tracking-tight text-[var(--folio-text)]">
              Thư viện
            </h1>
            <span className="text-xs text-[var(--folio-text-muted)] tabular-nums">
              {books.length} cuốn
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative basis-full sm:basis-auto sm:flex-1 sm:w-64 lg:w-72">
              <Search className="h-3.5 w-3.5 text-[var(--folio-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo tên sách hoặc tác giả…"
                className="h-10 sm:h-9 pl-8 text-xs max-sm:text-base bg-[var(--folio-surface)]"
              />
            </div>

            <div className="inline-flex rounded-xl bg-[var(--folio-surface-subtle)] p-0.5 border border-[var(--folio-border)]">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Xem dạng lưới"
                className={cn(
                  "p-1.5 rounded-lg transition-colors cursor-pointer",
                  viewMode === "grid"
                    ? "bg-[var(--folio-surface)] text-[var(--folio-text)] shadow-xs"
                    : "text-[var(--folio-text-muted)]"
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-label="Xem dạng danh sách"
                className={cn(
                  "p-1.5 rounded-lg transition-colors cursor-pointer",
                  viewMode === "list"
                    ? "bg-[var(--folio-surface)] text-[var(--folio-text)] shadow-xs"
                    : "text-[var(--folio-text-muted)]"
                )}
              >
                <ListIcon className="h-3.5 w-3.5" />
              </button>
            </div>

            <Button size="sm" className="ml-auto sm:ml-0" onClick={() => setImportOpen(true)}>
              <Upload className="h-3.5 w-3.5" />
              Nhập EPUB
            </Button>
          </div>
        </div>

        {/* Books Display */}
        {filteredBooks.length === 0 ? (
          <Card className="p-12 text-center space-y-3">
            <p className="font-serif text-lg text-[var(--folio-text)]">
              {books.length === 0
                ? "Thư viện đang trống"
                : "Không tìm thấy cuốn sách phù hợp"}
            </p>
            <p className="text-xs text-[var(--folio-text-muted)]">
              Nhập file .epub từ máy tính để bắt đầu đọc.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setImportOpen(true)}
            >
              <Upload className="h-3.5 w-3.5" />
              Nhập sách EPUB
            </Button>
          </Card>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
            {filteredBooks.map((book) => {
              const remaining = estimateRemainingMinutes(book);
              const isCurrent = continueBook?.id === book.id;
              return (
                <Card
                  key={book.id}
                  className={cn(
                    "p-3 flex flex-col justify-between gap-2.5 hover:border-[var(--folio-accent)]/45 hover:shadow-[0_10px_24px_rgba(0,0,0,0.07)] transition-all group",
                    isCurrent && "border-[var(--folio-accent)]/35"
                  )}
                >
                  <div className="space-y-2.5">
                    <div className="relative overflow-hidden rounded-xl">
                      <div
                        onClick={() => openBook(book.id)}
                        className="cursor-pointer transition-transform duration-300 group-hover:scale-[1.02]"
                      >
                        <BookCover book={book} size="md" />
                      </div>
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/75 via-black/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openBook(book.id)}
                          className="pointer-events-auto flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-white text-[#1C1B18] text-[11px] font-semibold hover:bg-[#F5F2EB] cursor-pointer shadow-xs"
                        >
                          <BookOpen className="h-3 w-3" />
                          Đọc
                        </button>
                        <button
                          type="button"
                          onClick={() => openBilingual(book.id)}
                          className="pointer-events-auto inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-[#2D6A5B] text-white text-[11px] font-semibold hover:bg-[#225447] cursor-pointer shadow-xs"
                          title="Mở ngay chế độ Song ngữ chia đôi"
                        >
                          <Languages className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <div
                      onClick={() => openBook(book.id)}
                      className="cursor-pointer"
                    >
                      <h3 className="font-serif text-[14.5px] font-medium leading-snug text-[var(--folio-text)] line-clamp-1 group-hover:text-[var(--folio-accent)] transition-colors">
                        {book.title}
                      </h3>
                      <p className="text-[11px] text-[var(--folio-text-muted)] truncate mt-0.5">
                        {book.author}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="h-1 rounded-full bg-[var(--folio-surface-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${book.progress.percentComplete}%`,
                          backgroundColor:
                            book.coverStyle.accent || "var(--folio-accent)",
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[var(--folio-text-muted)]">
                      <span className="tabular-nums">
                        {book.progress.percentComplete}% ·{" "}
                        {book.progress.percentComplete >= 100
                          ? "Xong"
                          : formatDuration(remaining)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void deleteBook(book.id)}
                        aria-label={`Xoá ${book.title}`}
                        className="p-0.5 opacity-0 group-hover:opacity-100 text-[var(--folio-text-muted)] hover:text-[#C14D3F] transition-all cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            {filteredBooks.map((book) => {
              const remaining = estimateRemainingMinutes(book);
              return (
                <Card
                  key={book.id}
                  className="p-3.5 flex items-center gap-4 hover:border-[var(--folio-accent)]/45 transition-all group"
                >
                  <div
                    onClick={() => openBook(book.id)}
                    className="cursor-pointer shrink-0"
                  >
                    <BookCover book={book} size="sm" />
                  </div>
                  <div
                    onClick={() => openBook(book.id)}
                    className="flex-1 min-w-0 cursor-pointer"
                  >
                    <h3 className="font-serif text-[15px] font-medium text-[var(--folio-text)] truncate group-hover:text-[var(--folio-accent)]">
                      {book.title}
                    </h3>
                    <p className="text-xs text-[var(--folio-text-muted)] truncate mt-0.5">
                      {book.author} · {book.chapters.length} chương
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-1 flex-1 rounded-full bg-[var(--folio-surface-subtle)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--folio-accent)]"
                          style={{
                            width: `${book.progress.percentComplete}%`,
                          }}
                        />
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[var(--folio-text-muted)] tabular-nums shrink-0">
                        <Clock className="h-3 w-3" />
                        {book.progress.percentComplete}% ·{" "}
                        {book.progress.percentComplete >= 100
                          ? "Xong"
                          : formatDuration(remaining)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openBilingual(book.id)}
                      title="Đọc song ngữ"
                    >
                      <Languages className="h-3.5 w-3.5 text-[var(--folio-accent)]" />
                    </Button>
                    <Button size="sm" onClick={() => openBook(book.id)}>
                      Đọc
                    </Button>
                    <button
                      type="button"
                      onClick={() => void deleteBook(book.id)}
                      aria-label="Xoá sách"
                      className="p-2 rounded-lg text-[var(--folio-text-muted)] hover:text-[#C14D3F] hover:bg-[var(--folio-surface-subtle)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Hidden shared EPUB file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".epub,application/epub+zip"
        multiple
        className="hidden"
        onChange={(e) => void handleFiles(e.target.files)}
      />

      {/* EPUB Import Dialog */}
      <Dialog
        open={importOpen}
        onClose={() => !importing && setImportOpen(false)}
        title="Nhập sách EPUB"
        description="Thêm file .epub trực tiếp vào thư viện offline trên máy bạn."
      >
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!importing) setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            if (!importing) void handleFiles(e.dataTransfer.files);
          }}
          onClick={() => !importing && fileInputRef.current?.click()}
          className={cn(
            "border-2 border-dashed rounded-2xl p-10 text-center transition-colors space-y-3",
            importing
              ? "border-[var(--folio-border)] bg-[var(--folio-surface-subtle)] cursor-wait"
              : dragActive
                ? "border-[var(--folio-accent)] bg-[var(--folio-accent-soft)] cursor-pointer"
                : "border-[var(--folio-border)] hover:border-[var(--folio-accent)] bg-[var(--folio-surface-subtle)] cursor-pointer"
          )}
        >
          {importing ? (
            <div className="flex flex-col items-center gap-2 py-2">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--folio-accent)]" />
              <p className="text-sm font-medium text-[var(--folio-text)]">
                Đang tách chương EPUB…
              </p>
            </div>
          ) : (
            <>
              <div className="h-12 w-12 mx-auto rounded-2xl bg-[var(--folio-surface)] border border-[var(--folio-border)] flex items-center justify-center text-[var(--folio-accent)]">
                <FileUp className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-[var(--folio-text)]">
                  Kéo thả file .epub vào đây
                </p>
                <p className="text-xs text-[var(--folio-text-muted)] mt-1">
                  hoặc nhấn để chọn từ máy tính · Chỉ nhận định dạng .epub
                </p>
              </div>
            </>
          )}
        </div>
      </Dialog>
    </div>
  );
}
