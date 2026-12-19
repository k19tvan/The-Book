"use client";

import React, { useEffect, useRef } from "react";
import type { AppTheme } from "@/types";

interface Flake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmp: number;
  driftSpeed: number;
  phase: number;
  opacity: number;
  rotation: number;
  rotSpeed: number;
  isCrystal: boolean;
}

const FLAKE_PALETTES: Record<
  AppTheme,
  { primary: string; core: string; glow: string; gold: string }
> = {
  light: {
    primary: "255, 255, 255",
    core: "255, 255, 255",
    glow: "145, 186, 226",
    gold: "224, 198, 140",
  },
  warm: {
    primary: "255, 253, 249",
    core: "255, 255, 255",
    glow: "168, 190, 218",
    gold: "220, 190, 130",
  },
  dark: {
    primary: "228, 243, 255",
    core: "255, 255, 255",
    glow: "148, 202, 255",
    gold: "235, 208, 148",
  },
};

function drawCrystal(
  ctx: CanvasRenderingContext2D,
  r: number,
  color: string,
  alpha: number
) {
  ctx.strokeStyle = `rgba(${color}, ${alpha})`;
  ctx.lineWidth = Math.max(0.9, r * 0.16);
  ctx.lineCap = "round";

  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    // Tiny side crystal branches
    const branchStart = -r * 0.56;
    const branchLen = r * 0.34;
    ctx.moveTo(0, branchStart);
    ctx.lineTo(-branchLen * 0.72, branchStart - branchLen * 0.72);
    ctx.moveTo(0, branchStart);
    ctx.lineTo(branchLen * 0.72, branchStart - branchLen * 0.72);
    ctx.stroke();
  }
}

export function SnowfallOverlay({ theme }: { theme: AppTheme }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<AppTheme>(theme);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const flakeCount = Math.max(46, Math.min(92, Math.round(width / 19)));
    const createFlake = (randomY: boolean): Flake => {
      const isCrystal = Math.random() < 0.42;
      const radius = isCrystal
        ? 4.6 + Math.random() * 5.8
        : 1.5 + Math.random() * 2.8;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -14 - Math.random() * 40,
        radius,
        speedY: (isCrystal ? 0.3 : 0.22) + Math.random() * 0.56,
        driftAmp: 0.25 + Math.random() * 0.65,
        driftSpeed: 0.008 + Math.random() * 0.014,
        phase: Math.random() * Math.PI * 2,
        opacity: isCrystal
          ? 0.45 + Math.random() * 0.42
          : 0.38 + Math.random() * 0.48,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.013,
        isCrystal,
      };
    };

    const flakes: Flake[] = Array.from({ length: flakeCount }, () =>
      createFlake(true)
    );

    let rafId = 0;
    let paused = document.hidden;
    let tick = 0;

    const frame = () => {
      if (paused) return;
      tick += 1;
      ctx.clearRect(0, 0, width, height);

      const palette = FLAKE_PALETTES[themeRef.current] ?? FLAKE_PALETTES.light;
      const isDark = themeRef.current === "dark";

      for (let idx = 0; idx < flakes.length; idx++) {
        const f = flakes[idx];
        f.y += f.speedY;
        f.x += Math.sin(tick * f.driftSpeed + f.phase) * f.driftAmp;
        f.rotation += f.rotSpeed;

        if (f.y > height + 18) {
          f.y = -14;
          f.x = Math.random() * width;
        }
        if (f.x < -18) f.x = width + 18;
        if (f.x > width + 18) f.x = -18;

        ctx.save();
        ctx.translate(f.x, f.y);

        if (f.isCrystal) {
          ctx.rotate(f.rotation);
          // Subtle royal-ice halo behind crystal so white flakes shimmer crisply
          ctx.shadowColor = `rgba(${palette.glow}, ${isDark ? 0.5 : 0.65})`;
          ctx.shadowBlur = isDark ? 6 : 4;
          drawCrystal(ctx, f.radius, palette.primary, f.opacity);
          ctx.shadowBlur = 0;
          ctx.fillStyle = `rgba(${idx % 5 === 0 ? palette.gold : palette.core}, ${Math.min(1, f.opacity + 0.12)})`;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(0.9, f.radius * 0.18), 0, Math.PI * 2);
          ctx.fill();
        } else {
          const isGoldDust = idx % 7 === 0;
          const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, f.radius * 1.55);
          grad.addColorStop(
            0,
            `rgba(${isGoldDust ? palette.gold : palette.core}, ${f.opacity})`
          );
          grad.addColorStop(
            0.55,
            `rgba(${palette.primary}, ${f.opacity * 0.72})`
          );
          grad.addColorStop(1, `rgba(${palette.glow}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, f.radius * 1.55, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(frame);
    };

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        window.cancelAnimationFrame(rafId);
      }
    };

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    if (!paused) {
      rafId = window.requestAnimationFrame(frame);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
