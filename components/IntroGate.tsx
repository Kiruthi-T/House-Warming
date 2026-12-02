"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import CinematicIntro from "./CinematicIntro";

export type IntroPhase = "playing" | "crossfading" | "complete";
export type CrossfadeSpeed = "normal" | "fast";

const IntroPhaseContext = createContext<IntroPhase>("complete");

export function useIntroPhase() {
  return useContext(IntroPhaseContext);
}

// Module-level session flag so navigating between Next.js pages never replays the intro
let hasCompletedIntroInSession = false;

function subscribeReducedMotion(callback: () => void) {
  const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

function resetScrollTopInstant() {
  const html = document.documentElement;
  const body = document.body;
  const prevBehavior = html.style.scrollBehavior;
  html.style.scrollBehavior = "auto";
  html.scrollTop = 0;
  body.scrollTop = 0;
  window.scrollTo(0, 0);
  html.style.scrollBehavior = prevBehavior;
}

export default function IntroGate({ children }: { children: ReactNode }) {
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );

  const [phase, setPhase] = useState<IntroPhase>(() =>
    hasCompletedIntroInSession ? "complete" : "playing",
  );
  const [crossfadeSpeed, setCrossfadeSpeed] = useState<CrossfadeSpeed>("normal");

  const effectivePhase: IntroPhase = prefersReducedMotion ? "complete" : phase;
  const isLocked = effectivePhase !== "complete";

  // Ensure a browser refresh starts cleanly at the hero (0, 0) instead of restoring a prior bottom scroll
  useLayoutEffect(() => {
    if (!isLocked) return;

    const prevRestoration =
      "scrollRestoration" in window.history
        ? window.history.scrollRestoration
        : null;

    if (prevRestoration !== null) {
      window.history.scrollRestoration = "manual";
    }

    resetScrollTopInstant();

    const keepAtTop = () => {
      if (window.scrollY !== 0 || document.documentElement.scrollTop !== 0) {
        resetScrollTopInstant();
      }
    };

    window.addEventListener("pageshow", keepAtTop);
    window.addEventListener("scroll", keepAtTop, { passive: true });

    return () => {
      window.removeEventListener("pageshow", keepAtTop);
      window.removeEventListener("scroll", keepAtTop);
      if (prevRestoration !== null) {
        window.history.scrollRestoration = prevRestoration;
      }
    };
  }, [isLocked]);

  // Lock page scroll continuously across playing & crossfading without horizontal layout shift
  useEffect(() => {
    if (!isLocked) return;

    const html = document.documentElement;
    const body = document.body;
    const scrollbarWidth = window.innerWidth - html.clientWidth;

    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyPaddingRight = body.style.paddingRight;
    const prevScrollBehavior = html.style.scrollBehavior;

    html.style.scrollBehavior = "auto";
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      body.style.paddingRight = prevBodyPaddingRight;
      html.scrollTop = 0;
      body.scrollTop = 0;
      window.scrollTo(0, 0);
      html.style.scrollBehavior = prevScrollBehavior;
    };
  }, [isLocked]);

  const handleStartCrossfade = useCallback((speed: CrossfadeSpeed = "normal") => {
    setCrossfadeSpeed(speed);
    setPhase((current) => (current === "playing" ? "crossfading" : current));
  }, []);

  const handleIntroComplete = useCallback(() => {
    hasCompletedIntroInSession = true;
    setPhase("complete");
  }, []);

  return (
    <IntroPhaseContext.Provider value={effectivePhase}>
      {effectivePhase !== "complete" && (
        <CinematicIntro
          phase={effectivePhase}
          onStartCrossfade={handleStartCrossfade}
          onComplete={handleIntroComplete}
        />
      )}
      <div
        className="site-shell"
        data-intro-phase={effectivePhase}
        data-crossfade-speed={crossfadeSpeed}
        aria-hidden={effectivePhase === "playing" ? true : undefined}
      >
        {children}
      </div>
    </IntroPhaseContext.Provider>
  );
}
