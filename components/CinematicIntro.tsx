"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CrossfadeSpeed, IntroPhase } from "./IntroGate";
import styles from "./CinematicIntro.module.css";

type CinematicIntroProps = {
  phase: IntroPhase;
  onStartCrossfade: (speed?: CrossfadeSpeed) => void;
  onComplete: () => void;
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
};

const VIDEO_DURATION_SECONDS = 10.03;
const CROSSFADE_LEAD_SECONDS = 1.15;
const ENTER_DISSOLVE_MS = 1150;
const SKIP_DISSOLVE_MS = 400;
const VIDEO_BUFFER_TIMEOUT_MS = 3500;

export default function CinematicIntro({
  phase,
  onStartCrossfade,
  onComplete,
}: CinematicIntroProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [useFallback, setUseFallback] = useState(false);
  const [exitMode, setExitMode] = useState<"none" | "enter" | "skip">("none");

  const hasStartedPlayingRef = useRef(false);
  const crossfadeTriggeredRef = useRef(false);
  const completedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);

  const beginCrossfade = useCallback(
    (mode: "enter" | "skip") => {
      if (crossfadeTriggeredRef.current) return;
      crossfadeTriggeredRef.current = true;

      setExitMode(mode);
      onStartCrossfade(mode === "skip" ? "fast" : "normal");

      const delayMs = mode === "enter" ? ENTER_DISSOLVE_MS : SKIP_DISSOLVE_MS;
      exitTimerRef.current = window.setTimeout(() => {
        if (completedRef.current) return;
        completedRef.current = true;
        onComplete();
      }, delayMs);
    },
    [onComplete, onStartCrossfade],
  );

  // Clean up exit timer on unmount
  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  // Allow Escape key to skip the intro smoothly
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        beginCrossfade("skip");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [beginCrossfade]);

  // Play the single 16:9 intro video at native 1.0x speed and synchronize crossfade with its golden finale
  useEffect(() => {
    if (useFallback) return;

    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        if (!hasStartedPlayingRef.current && !crossfadeTriggeredRef.current) {
          setUseFallback(true);
        }
      });
    }

    const bufferWatchdog = window.setTimeout(() => {
      if (!hasStartedPlayingRef.current && !crossfadeTriggeredRef.current) {
        setUseFallback(true);
      }
    }, VIDEO_BUFFER_TIMEOUT_MS);

    let rafId = 0;
    const monitorPlayback = () => {
      if (crossfadeTriggeredRef.current) return;

      const v = videoRef.current;
      if (v) {
        if (!v.paused && v.currentTime > 0.05) {
          hasStartedPlayingRef.current = true;
        }
        const duration =
          Number.isFinite(v.duration) && v.duration > 0
            ? v.duration
            : VIDEO_DURATION_SECONDS;
        const transitionAt = Math.max(0.5, duration - CROSSFADE_LEAD_SECONDS);

        if (v.currentTime >= transitionAt || v.ended) {
          beginCrossfade("enter");
          return;
        }
      }

      rafId = window.requestAnimationFrame(monitorPlayback);
    };

    rafId = window.requestAnimationFrame(monitorPlayback);

    return () => {
      window.clearTimeout(bufferWatchdog);
      window.cancelAnimationFrame(rafId);
    };
  }, [beginCrossfade, useFallback]);

  // Graceful fallback if autoplay is blocked or video cannot load
  useEffect(() => {
    if (!useFallback) return;

    const timer = window.setTimeout(() => {
      beginCrossfade("enter");
    }, 3200);

    return () => window.clearTimeout(timer);
  }, [beginCrossfade, useFallback]);

  // Subtle ambient golden dust motes matching the site's warm gold atmosphere
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const count = width < 640 ? 18 : 28;
    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.2,
      vy: -(0.14 + Math.random() * 0.28),
      radius: 1.0 + Math.random() * 1.5,
      alpha: 0.14 + Math.random() * 0.3,
      phase: Math.random() * Math.PI * 2,
    }));

    let frameId = 0;
    let frameCount = 0;

    const render = () => {
      frameCount += 1;
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx + Math.sin(frameCount * 0.015 + p.phase) * 0.1;
        p.y += p.vy;

        if (p.y < -12) p.y = height + 12;
        if (p.y > height + 12) p.y = -12;
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;

        const pulse = 0.6 + 0.4 * Math.sin(frameCount * 0.04 + p.phase);
        const alpha = p.alpha * pulse;

        const grad = ctx.createRadialGradient(
          p.x,
          p.y,
          0,
          p.x,
          p.y,
          p.radius * 2.5,
        );
        grad.addColorStop(0, `rgba(243, 229, 200, ${alpha})`);
        grad.addColorStop(0.5, `rgba(223, 183, 108, ${alpha * 0.42})`);
        grad.addColorStop(1, "rgba(223, 183, 108, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      frameId = window.requestAnimationFrame(render);
    };

    frameId = window.requestAnimationFrame(render);
    return () => {
      window.removeEventListener("resize", resize);
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  const isCrossfading = phase === "crossfading" || exitMode !== "none";

  const rootClassName = [
    styles.introRoot,
    exitMode === "enter" ? styles.exitingEnter : "",
    exitMode === "skip" ? styles.exitingSkip : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={rootClassName}
      aria-label="Housewarming Cinematic Intro"
      aria-hidden={isCrossfading ? true : undefined}
    >
      {/* Full-Viewport Landscape Stage (Center-Cropped on Mobile Portrait) */}
      <div className={styles.mediaStage}>
        {!useFallback ? (
          <video
            ref={videoRef}
            className={styles.introVideo}
            autoPlay
            muted
            playsInline
            preload="auto"
            poster="/intro-poster.jpg"
            onPlaying={() => {
              hasStartedPlayingRef.current = true;
            }}
            onEnded={() => beginCrossfade("enter")}
            onError={() => {
              if (!hasStartedPlayingRef.current) {
                setUseFallback(true);
              }
            }}
          >
            <source src="/gemini_generated_video_1cf92032.mp4" type="video/mp4" />
          </video>
        ) : (
          <div className={styles.fallbackScene}>
            <Image
              src="/intro-poster.jpg"
              alt="Housewarming home exterior with kolam and diya"
              fill
              priority
              sizes="100vw"
              className={styles.fallbackImage}
            />
            <Image
              src="/intro-end-frame.jpg"
              alt="Golden lit housewarming doorway"
              fill
              sizes="100vw"
              className={styles.fallbackOpenImage}
            />
          </div>
        )}
      </div>

      {/* Subtle Floating Golden Dust Motes */}
      <canvas
        ref={canvasRef}
        className={styles.particleCanvas}
        aria-hidden="true"
      />

      {/* Emerald Vignette Matching .hero Atmosphere */}
      <div className={styles.emeraldGoldScrim} aria-hidden="true" />

      {/* Warm Golden Bridge Blending Video Finale Into Hero Diya Glow */}
      <div className={styles.goldenBridge} aria-hidden="true" />

      {/* Site-Matched Ornamental Gold Double Border */}
      <div className={styles.luxuryFrame} aria-hidden="true" />

      {/* Skip Intro Control */}
      <div className={styles.topBar}>
        <button
          type="button"
          className={styles.skipButton}
          onClick={() => beginCrossfade("skip")}
          aria-label="Skip intro"
          disabled={isCrossfading}
        >
          <span>Skip Intro</span>
          <span className={styles.skipArrow} aria-hidden="true">
            →
          </span>
        </button>
      </div>
    </div>
  );
}
