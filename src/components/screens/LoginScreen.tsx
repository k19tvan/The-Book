"use client";

import React, { useState } from "react";
import { BookOpen, Loader2 } from "lucide-react";
import { Button, Input } from "@/components/ui/primitives";
import { login, register } from "@/lib/sync";
import type { AuthUser } from "@/lib/sync";

export function LoginScreen({ onAuthed }: { onAuthed: (user: AuthUser) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const user =
        mode === "login"
          ? await login(email, password)
          : await register(email, password, name);
      onAuthed(user);
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Không kết nối được máy chủ. Hãy thử lại sau."
          : err instanceof Error
            ? err.message
            : "Đã xảy ra lỗi"
      );
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F7F4] px-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-2xl border border-[#E4E1D8] bg-white p-7 shadow-sm flex flex-col gap-4"
      >
        <div className="flex flex-col items-center gap-2 mb-1">
          <div className="h-11 w-11 rounded-2xl bg-[#2D6A5B] text-[#FAF9F6] flex items-center justify-center shadow-sm">
            <BookOpen className="h-5 w-5" />
          </div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#292824]">
            The Book
          </h1>
          <p className="text-xs text-[#6B6860]">
            {mode === "login"
              ? "Đăng nhập để đồng bộ thư viện của bạn"
              : "Tạo tài khoản để lưu thư viện trên máy chủ"}
          </p>
        </div>

        {mode === "register" && (
          <Input
            placeholder="Tên hiển thị (không bắt buộc)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
          />
        )}
        <Input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
        <Input
          type="password"
          placeholder="Mật khẩu (tối thiểu 8 ký tự)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          minLength={mode === "register" ? 8 : undefined}
          required
        />

        {error && (
          <div role="alert" className="text-xs text-[#C14D3F]">
            {error}
          </div>
        )}

        <Button type="submit" size="lg" disabled={busy} className="justify-center">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === "login" ? "Đăng nhập" : "Đăng ký"}
        </Button>

        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            setError(null);
          }}
          className="text-xs text-[#2D6A5B] hover:underline cursor-pointer"
        >
          {mode === "login"
            ? "Chưa có tài khoản? Đăng ký"
            : "Đã có tài khoản? Đăng nhập"}
        </button>
      </form>
    </div>
  );
}
