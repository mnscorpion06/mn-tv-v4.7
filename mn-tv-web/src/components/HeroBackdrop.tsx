import React, { useEffect, useRef, useState } from 'react';
import { BackdropStyle, MediaItem } from '../types/tv';
import { Exit8ArtworkSvg } from './AppIcons';

interface HeroBackdropProps {
  currentItem: MediaItem | null;
  prevItem: MediaItem | null;
  visible: boolean;
  backdropStyle: BackdropStyle;
}

interface ImageAnalysis {
  tintAlpha: number;
  accentRgb: string | null;
}

const DEFAULT_ANALYSIS: ImageAnalysis = {
  tintAlpha: 0.18,
  accentRgb: null,
};

const analysisCache = new Map<string, ImageAnalysis>();

function analyzeImageUrl(url: string, onDone: (res: ImageAnalysis) => void): () => void {
  const cached = analysisCache.get(url);
  if (cached) {
    onDone(cached);
    return () => {};
  }

  let cancelled = false;
  const probe = new Image();
  probe.crossOrigin = 'anonymous';
  probe.referrerPolicy = 'no-referrer';

  probe.onload = () => {
    if (cancelled) return;
    try {
      const w = 24;
      const h = 14;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        onDone(DEFAULT_ANALYSIS);
        return;
      }
      ctx.drawImage(probe, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;

      let lumSum = 0;
      let topLeftLumSum = 0;
      let topLeftCount = 0;
      let accentR = 0;
      let accentG = 0;
      let accentB = 0;
      let accentWeight = 0;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          lumSum += lum;
          if (y < 6 || x < 12) {
            topLeftLumSum += lum;
            topLeftCount++;
          }
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
          if (sat > 0.22 && lum > 0.16 && lum < 0.85) {
            const weight = sat * (1 - Math.abs(lum - 0.5));
            accentR += r * weight;
            accentG += g * weight;
            accentB += b * weight;
            accentWeight += weight;
          }
        }
      }

      const avgLum = lumSum / (w * h);
      const keyLum = topLeftCount > 0 ? topLeftLumSum / topLeftCount : avgLum;
      const effectiveLum = Math.max(avgLum, keyLum);

      // Adaptive dark tint: 0.14 for dark scenes, 0.18 normal, up to 0.42 for bright skies/white/neon art
      let tintAlpha = 0.18;
      if (effectiveLum > 0.40) {
        tintAlpha = Math.min(0.42, 0.18 + (effectiveLum - 0.40) * 0.65);
      } else if (effectiveLum < 0.2) {
        tintAlpha = 0.14;
      }

      let accentRgb: string | null = null;
      if (accentWeight > 0.4) {
        // Muted cinema blend toward dark neutral so accent glow stays refined
        const mr = Math.round((accentR / accentWeight) * 0.78 + 38 * 0.22);
        const mg = Math.round((accentG / accentWeight) * 0.78 + 46 * 0.22);
        const mb = Math.round((accentB / accentWeight) * 0.78 + 66 * 0.22);
        accentRgb = `${mr}, ${mg}, ${mb}`;
      }

      const result: ImageAnalysis = { tintAlpha, accentRgb };
      analysisCache.set(url, result);
      onDone(result);
    } catch {
      // Cross-origin canvas taint fallback: safe default cinema normalization
      analysisCache.set(url, DEFAULT_ANALYSIS);
      onDone(DEFAULT_ANALYSIS);
    }
  };

  probe.onerror = () => {
    if (!cancelled) onDone(DEFAULT_ANALYSIS);
  };

  probe.src = url;
  return () => {
    cancelled = true;
  };
}

interface SlideLayerProps {
  item: MediaItem;
  isAmbientBlur: boolean;
  isEntering: boolean;
  animateMotion: boolean;
  onAnalysis?: (analysis: ImageAnalysis) => void;
}

const HeroSlideLayer: React.FC<SlideLayerProps> = ({
  item,
  isAmbientBlur,
  isEntering,
  animateMotion,
  onAnalysis,
}) => {
  // Always prefer 16:9 fanart/backdrop (`item.image`) over vertical poster (`item.posterUrl`)
  const primarySrc = item.image || item.posterUrl || '';
  const fallbackSrc = item.posterUrl && item.posterUrl !== primarySrc ? item.posterUrl : '';

  const imgRef = useRef<HTMLImageElement | null>(null);
  const [activeSrc, setActiveSrc] = useState(primarySrc);
  const [loaded, setLoaded] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [failed, setFailed] = useState(false);

  // Handle already-cached images cleanly without sticking at opacity 0
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      if (img.naturalHeight > img.naturalWidth * 1.05) {
        setIsPortrait(true);
      }
      setLoaded(true);
    }
  }, [activeSrc]);

  useEffect(() => {
    if (!onAnalysis || !activeSrc || item.artworkKind === 'exit8') return;
    return analyzeImageUrl(activeSrc, onAnalysis);
  }, [activeSrc, item.artworkKind, onAnalysis]);

  if (item.artworkKind === 'exit8') {
    return (
      <div
        className={`absolute top-0 right-0 bottom-0 left-0 bg-[#0B0E15] ${
          isEntering ? 'hero-crossfade-in' : ''
        }`}
      >
        <Exit8ArtworkSvg className="w-full h-full" />
      </div>
    );
  }

  return (
    <div
      className={`absolute top-0 right-0 bottom-0 left-0 bg-[#0B0E15] overflow-hidden ${
        isEntering ? 'hero-crossfade-in' : ''
      }`}
    >
      {activeSrc && !failed && (
        <>
          {isPortrait ? (
            /* Portrait-only poster fallback: dark blurred ambient fill + right focal poster */
            <div
              className="absolute top-0 right-0 bottom-0 left-0 transition-opacity duration-[480ms] ease-out"
              style={{ opacity: loaded ? 1 : 0 }}
            >
              <img
                src={activeSrc}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                style={{
                  objectPosition: 'center 22%',
                  transform: 'scale(1.18)',
                  filter: 'blur(26px) brightness(0.46) contrast(1.06)',
                }}
              />
              <div
                className="absolute top-0 right-0 bottom-0 left-0"
                style={{ backgroundColor: 'rgba(11, 14, 21, 0.34)' }}
              />
              <img
                src={activeSrc}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="absolute top-4 bottom-8 right-16 h-[calc(100%-48px)] w-auto rounded-xl object-cover opacity-80"
                style={{
                  boxShadow: '0 24px 60px rgba(0, 0, 0, 0.72)',
                }}
              />
            </div>
          ) : (
            /* Primary 16:9 widescreen fanart/backdrop: top-biased framing (center 20%) + Ken Burns
             * Uses adaptive dark overlay tint instead of per-frame CSS filter to stay fast on Mali-G52 */
            <div
              className={`absolute top-0 right-0 bottom-0 left-0 transition-opacity duration-[480ms] ease-out ${
                isAmbientBlur ? 'scale-105' : ''
              }`}
              style={{
                opacity: loaded ? (isAmbientBlur ? 0.72 : 1) : 0,
                filter: isAmbientBlur ? 'blur(14px)' : undefined,
              }}
            >
              <img
                ref={imgRef}
                src={activeSrc}
                alt={item.title}
                referrerPolicy="no-referrer"
                onLoad={(e) => {
                  const img = e.currentTarget;
                  if (img.naturalHeight > img.naturalWidth * 1.05) {
                    setIsPortrait(true);
                  }
                  setLoaded(true);
                }}
                onError={() => {
                  if (fallbackSrc && activeSrc !== fallbackSrc) {
                    setActiveSrc(fallbackSrc);
                  } else {
                    setFailed(true);
                  }
                }}
                className={`w-full h-full object-cover ${
                  animateMotion ? 'tv-hero-kenburns' : ''
                }`}
                style={{ objectPosition: 'center 20%' }}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
};

export const HeroBackdrop: React.FC<HeroBackdropProps> = ({
  currentItem,
  prevItem,
  visible,
  backdropStyle,
}) => {
  const [analysis, setAnalysis] = useState<ImageAnalysis>(DEFAULT_ANALYSIS);
  const currentIdRef = useRef<string | null>(currentItem?.id ?? null);
  currentIdRef.current = currentItem?.id ?? null;

  useEffect(() => {
    setAnalysis(DEFAULT_ANALYSIS);
  }, [currentItem?.id]);

  const isAmbientBlur = backdropStyle === 'Ambient Blur';
  const isPureObsidian = backdropStyle === 'Pure Obsidian';

  const ambientGlowStyle: React.CSSProperties = analysis.accentRgb
    ? {
        background: `radial-gradient(74% 58% at 50% 0%, rgba(${analysis.accentRgb}, 0.14) 0%, rgba(${analysis.accentRgb}, 0.05) 45%, rgba(16, 19, 26, 0) 76%)`,
      }
    : {
        background:
          'radial-gradient(70% 55% at 50% 0%, rgba(77, 142, 255, 0.11) 0%, rgba(29, 36, 56, 0.04) 45%, rgba(16, 19, 26, 0) 75%)',
      };

  return (
    <>
      {/* Subtle Dominant Muted Accent Ambient Top Glow (10-15% opacity) */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-[520px] pointer-events-none z-0 transition-opacity duration-500 ease-out"
        style={{
          ...ambientGlowStyle,
          opacity: isPureObsidian ? 0.35 : 1,
        }}
      />

      {/* Full-Bleed Top-Aligned 560px Widescreen Hero Backdrop */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-[560px] bg-[#0B0E15] overflow-hidden pointer-events-none z-0 transition-opacity duration-[480ms] ease-out"
        style={{
          opacity: visible ? (isPureObsidian ? 0.22 : 1) : 0,
        }}
      >
        {prevItem && (
          <HeroSlideLayer
            key={`prev-${prevItem.id}`}
            item={prevItem}
            isAmbientBlur={isAmbientBlur}
            isEntering={false}
            animateMotion={false}
          />
        )}

        {currentItem && (
          <HeroSlideLayer
            key={`curr-${currentItem.id}`}
            item={currentItem}
            isAmbientBlur={isAmbientBlur}
            isEntering={Boolean(prevItem)}
            animateMotion={!isAmbientBlur && !isPureObsidian}
            onAnalysis={(res) => {
              if (currentIdRef.current === currentItem.id) {
                setAnalysis(res);
              }
            }}
          />
        )}

        {/* Adaptive Luminance Dark Overlay Tint */}
        <div
          className="absolute top-0 right-0 bottom-0 left-0 transition-opacity duration-[480ms] ease-out"
          style={{
            backgroundColor: `rgba(11, 14, 21, ${analysis.tintAlpha.toFixed(2)})`,
          }}
        />

        {/* Scrim 1: Top Nav Protection Scrim (120px tall) */}
        <div className="hero-scrim-top absolute top-0 left-0 right-0 h-[120px]" />

        {/* Scrim 2: Left Text Scrim + Soft Radial Dark Glow Behind Title Block */}
        <div className="hero-scrim-left absolute top-0 right-0 bottom-0 left-0" />
        <div className="hero-scrim-radial absolute top-0 right-0 bottom-0 left-0" />

        {/* Scrim 3: Bottom Melt Scrim (224px tall) seamlessly into #10131A */}
        <div className="hero-scrim-bottom absolute left-0 right-0 bottom-0 h-[224px]" />
      </div>
    </>
  );
};
