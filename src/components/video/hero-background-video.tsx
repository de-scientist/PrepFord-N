"use client";

import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils/cn";
import type { HeroVideoConfig } from "@/lib/hero-videos";

export interface HeroBackgroundVideoProps {
  video: HeroVideoConfig;
  testId?: string;
  overlayClassName?: string;
  videoPositionClassName?: string;
  className?: string;
}

function subscribeReducedMotion(callback: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) {
    return () => {};
  }
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener?.("change", callback);
  return () => mq.removeEventListener?.("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Full-section, continuous, muted, looping background video for PrepFord hero sections.
 *
 * Layering architecture:
 * 1. Hero section provides relative positioning context.
 * 2. Poster image + full-bleed <video> occupy the entire hero background (inset-0).
 * 3. Smooth responsive directional gradient protects left-side copy while revealing
 *    the video prominently across the right-hand region with zero hard column boundary.
 * 4. Subtle top/bottom brand vignette anchors the header edge and bottom Lead II ECG strip.
 */
export function HeroBackgroundVideo({
  video,
  testId = "hero-background-video",
  overlayClassName,
  videoPositionClassName = "object-[68%_24%] sm:object-[62%_24%] lg:object-[center_22%]",
  className,
}: HeroBackgroundVideoProps) {
  const videoRef = React.useRef<HTMLVideoElement | null>(null);

  const [isPlaying, setIsPlaying] = React.useState(false);
  const [hasError, setHasError] = React.useState(false);
  const [posterError, setPosterError] = React.useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = React.useState(false);

  const prefersReducedMotion = React.useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );

  const sourceKey = `${video.mp4Src}|${video.webmSrc}|${video.posterSrc}`;

  React.useEffect(() => {
    setHasError(false);
    setPosterError(false);
    setAutoplayBlocked(false);
    setIsPlaying(false);
  }, [sourceKey]);

  React.useEffect(() => {
    const el = videoRef.current;
    if (!el) {
      return;
    }

    if (prefersReducedMotion || hasError) {
      el.pause?.();
      setIsPlaying(false);
      return;
    }

    let cancelled = false;
    let playInFlight = false;

    el.muted = true;
    el.defaultMuted = true;
    el.playsInline = true;

    const attemptPlay = () => {
      if (cancelled || playInFlight || !el.paused) {
        return;
      }
      playInFlight = true;

      try {
        const playPromise = el.play?.();
        if (playPromise && typeof playPromise.then === "function") {
          playPromise
            .then(() => {
              playInFlight = false;
              if (!cancelled) {
                setIsPlaying(true);
                setAutoplayBlocked(false);
              }
            })
            .catch(() => {
              playInFlight = false;
              if (!cancelled) {
                setAutoplayBlocked(true);
                setIsPlaying(false);
              }
            });
        } else {
          playInFlight = false;
          setIsPlaying(true);
        }
      } catch {
        playInFlight = false;
        if (!cancelled) {
          setAutoplayBlocked(true);
          setIsPlaying(false);
        }
      }
    };

    const handleReady = () => {
      attemptPlay();
    };

    const handlePlaying = () => {
      if (!cancelled) {
        setIsPlaying(true);
        setAutoplayBlocked(false);
      }
    };

    const handleError = () => {
      if (!cancelled) {
        setHasError(true);
        setIsPlaying(false);
      }
    };

    el.addEventListener("loadeddata", handleReady);
    el.addEventListener("canplay", handleReady);
    el.addEventListener("playing", handlePlaying);
    el.addEventListener("error", handleError);

    if (el.readyState >= 2) {
      attemptPlay();
    } else {
      attemptPlay();
    }

    return () => {
      cancelled = true;
      el.removeEventListener("loadeddata", handleReady);
      el.removeEventListener("canplay", handleReady);
      el.removeEventListener("playing", handlePlaying);
      el.removeEventListener("error", handleError);
    };
  }, [sourceKey, prefersReducedMotion, hasError]);

  const shouldRenderVideoElement = !prefersReducedMotion && !hasError;
  const fallbackPosterSrc = "/images/videos/prepford-platform-tour-poster.png";
  const resolvedPosterSrc =
    (!posterError && video.posterSrc?.trim()) || fallbackPosterSrc;

  return (
    <div
      data-testid={testId}
      aria-hidden="true"
      className={cn(
        "absolute inset-0 z-0 overflow-hidden pointer-events-none select-none bg-[#0E1E36]",
        className
      )}
    >
      {/* Layer 1: Static poster background (prevents CLS & powers reduced-motion / fallback) */}
      <Image
        src={resolvedPosterSrc}
        alt={video.posterAlt}
        fill
        sizes="100vw"
        priority
        data-testid={`${testId}-poster`}
        onError={() => {
          if (resolvedPosterSrc !== fallbackPosterSrc) {
            setPosterError(true);
          }
        }}
        className={cn(
          "object-cover transition-opacity duration-700 motion-reduce:transition-none",
          videoPositionClassName,
          isPlaying && !prefersReducedMotion ? "opacity-0" : "opacity-100"
        )}
      />

      {/* Layer 2: Continuous full-section autoplay background video */}
      {shouldRenderVideoElement && (
        <video
          ref={videoRef}
          data-testid={`${testId}-element`}
          muted
          loop
          playsInline
          autoPlay
          preload="auto"
          poster={resolvedPosterSrc}
          tabIndex={-1}
          aria-label={video.accessibleLabel}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-700 motion-reduce:hidden",
            videoPositionClassName,
            hasError ? "opacity-0" : "opacity-100"
          )}
        >
          <source src={video.mp4Src} type="video/mp4" />
          <source src={video.webmSrc} type="video/webm" />
          {video.captionsSrc && (
            <track
              kind="captions"
              src={video.captionsSrc}
              srcLang="en"
              label="English captions"
            />
          )}
          {video.posterAlt}
        </video>
      )}

      {/* Layer 3a: Mobile & Tablet smooth directional protective-to-transparent gradient */}
      <div
        data-testid={`${testId}-gradient-mobile`}
        className={cn(
          "absolute inset-0 lg:hidden bg-[linear-gradient(108deg,rgba(14,30,54,0.95)_0%,rgba(18,39,68,0.88)_44%,rgba(20,43,74,0.56)_78%,rgba(20,43,74,0.28)_100%)]",
          overlayClassName
        )}
      />

      {/* Layer 3b: Desktop smooth left-to-right gradient — opaque behind left copy, progressive reveal on right */}
      <div
        data-testid={`${testId}-gradient-desktop`}
        className={cn(
          "hidden lg:block absolute inset-0 bg-[linear-gradient(90deg,rgba(14,30,54,0.96)_0%,rgba(18,39,68,0.94)_34%,rgba(20,43,74,0.78)_47%,rgba(20,43,74,0.42)_63%,rgba(20,43,74,0.18)_80%,rgba(20,43,74,0.10)_100%)]",
          overlayClassName
        )}
      />

      {/* Layer 4: Subtle brand top/bottom vignette anchoring Lead II ECG strip without hiding right-side video */}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(14,30,54,0.32)_0%,rgba(14,30,54,0)_22%,rgba(14,30,54,0)_76%,rgba(14,30,54,0.80)_100%)]" />

      {autoplayBlocked && (
        <span className="sr-only">
          Background video autoplay paused by browser settings. Static visual preview displayed.
        </span>
      )}
    </div>
  );
}
