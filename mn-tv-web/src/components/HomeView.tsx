import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, PinOff } from 'lucide-react';
import { AppTile, CustomHomeRow, LauncherSettings, MediaItem } from '../types/tv';
import { tvAudio } from '../utils/tvAudio';
import { AppIconSvg } from './AppIcons';
import { MediaArtwork } from './MediaArtwork';

interface HomeViewProps {
  media: MediaItem[];
  apps: AppTile[];
  customRows: CustomHomeRow[];
  settings: LauncherSettings;
  isModalOpen: boolean;
  isExiting?: boolean;
  onSelectMedia: (item: MediaItem) => void;
  onSelectApp: (app: AppTile) => void;
  onMovePinnedApp: (appId: string, direction: -1 | 1) => void;
  onTogglePinApp: (appId: string) => void;
  onOpenAppOptions: (app: AppTile) => void;
  onHeroBackdropChange?: (item: MediaItem | null) => void;
}

const TRENDING_ORDER = ['bad-boys', 'house', 'snl', 'shawshank', 'avengers-doomsday'];
const HERO_ORDER = ['house', 'bad-boys', 'snl', 'avengers-doomsday', 'the-simpsons'];

export const HomeView: React.FC<HomeViewProps> = ({
  media,
  apps,
  customRows,
  settings,
  isModalOpen,
  isExiting = false,
  onSelectMedia,
  onSelectApp,
  onMovePinnedApp,
  onTogglePinApp,
  onOpenAppOptions,
  onHeroBackdropChange,
}) => {
  const heroSlides = useMemo(() => {
    const flagged = media.filter((m) => m.heroSlide);
    const ordered =
      flagged.length >= 2
        ? flagged
        : HERO_ORDER.map((id) => media.find((m) => m.id === id)).filter(
            (m): m is MediaItem => Boolean(m)
          );
    const pool = ordered.length > 0 ? ordered : media.slice(0, 4);
    if (settings.heroSourceFilter === 'Series Only') {
      const s = pool.filter((m) => m.type === 'series');
      return s.length > 0 ? s.slice(0, 5) : pool.slice(0, 5);
    }
    if (settings.heroSourceFilter === 'Movies Only') {
      const m = pool.filter((item) => item.type === 'movie');
      return m.length > 0 ? m.slice(0, 5) : pool.slice(0, 5);
    }
    return pool.slice(0, 4);
  }, [media, settings.heroSourceFilter]);

  const trendingItems = useMemo(() => {
    const flagged = media.filter((m) => m.inTrending);
    if (flagged.length >= 5) return flagged.slice(0, 5);
    const ordered = TRENDING_ORDER.map((id) => media.find((m) => m.id === id)).filter(
      (m): m is MediaItem => Boolean(m)
    );
    return ordered.length > 0 ? ordered : media.slice(0, 5);
  }, [media]);

  const pinnedApps = useMemo(() => {
    const hiddenSet = new Set(settings.hiddenAppIds);
    const list = settings.pinnedAppIds
      .filter((id) => !hiddenSet.has(id))
      .map((id) => apps.find((a) => a.id === id))
      .filter((a): a is AppTile => Boolean(a));
    return list.length > 0 ? list : apps.filter((a) => !hiddenSet.has(a.id)).slice(0, 7);
  }, [apps, settings.pinnedAppIds, settings.hiddenAppIds]);

  const activeCustomRows = useMemo(
    () =>
      customRows
        .filter((r) => r.enabled)
        .sort((a, b) => a.order - b.order)
        .map((row) => {
          const items = media.filter((m) => {
            if (row.filterType !== 'all' && m.type !== row.filterType) return false;
            if (
              row.filterGenre !== 'All' &&
              !m.genre.toLowerCase().includes(row.filterGenre.toLowerCase())
            ) {
              return false;
            }
            return true;
          });
          return { row, items };
        })
        .filter((entry) => entry.items.length > 0),
    [customRows, media]
  );

  const [slideIndex, setSlideIndex] = useState(0);
  const [trendingHeroOverride, setTrendingHeroOverride] = useState<MediaItem | null>(null);
  const [highlightedTrendingId, setHighlightedTrendingId] = useState<string | null>(null);
  const [movingAppId, setMovingAppId] = useState<string | null>(null);
  const [holdingAppId, setHoldingAppId] = useState<string | null>(null);
  const [isUserInteracting, setIsUserInteracting] = useState(false);

  const holdTimerRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const pointerDraggingRef = useRef(false);
  const didDragSwapRef = useRef(false);
  const appTileRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const cancelHold = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldingAppId(null);
  }, []);

  const startHold = useCallback(
    (appId: string, viaPointer: boolean) => {
      cancelHold();
      setHoldingAppId(appId);
      holdTimerRef.current = window.setTimeout(() => {
        holdTimerRef.current = null;
        setHoldingAppId(null);
        suppressClickRef.current = true;
        pointerDraggingRef.current = viaPointer;
        didDragSwapRef.current = false;
        setMovingAppId(appId);
        tvAudio.playSelect();
        window.requestAnimationFrame(() => {
          appTileRefs.current[appId]?.focus({ preventScroll: true });
        });
      }, 420);
    },
    [cancelHold]
  );

  // Clean up hold timer on unmount or exit/modal open
  useEffect(() => {
    if (isExiting || isModalOpen) {
      cancelHold();
      setMovingAppId(null);
      pointerDraggingRef.current = false;
    }
    return () => cancelHold();
  }, [cancelHold, isExiting, isModalOpen]);

  // Clear moving mode if the moving app gets unpinned/removed
  useEffect(() => {
    if (movingAppId && !pinnedApps.some((a) => a.id === movingAppId)) {
      setMovingAppId(null);
      pointerDraggingRef.current = false;
    }
  }, [movingAppId, pinnedApps]);

  // Keep keyboard focus locked to the lifted tile as it shifts left/right
  useEffect(() => {
    if (!movingAppId) return;
    window.requestAnimationFrame(() => {
      appTileRefs.current[movingAppId]?.focus({ preventScroll: true });
    });
  }, [movingAppId, pinnedApps]);

  // Global keyboard left/right/Enter/Escape handling while holding/moving an app
  useEffect(() => {
    if (!movingAppId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        tvAudio.playFocusTick();
        onMovePinnedApp(movingAppId, -1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        tvAudio.playFocusTick();
        onMovePinnedApp(movingAppId, 1);
      } else if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        tvAudio.playSelect();
        setMovingAppId(null);
        pointerDraggingRef.current = false;
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [movingAppId, onMovePinnedApp]);

  // Pointer drag left/right while continuing to hold after lift
  useEffect(() => {
    if (!movingAppId) return;

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerDraggingRef.current) return;
      const currentIdx = pinnedApps.findIndex((a) => a.id === movingAppId);
      if (currentIdx === -1) return;

      if (currentIdx > 0) {
        const leftEl = appTileRefs.current[pinnedApps[currentIdx - 1].id];
        if (leftEl) {
          const rect = leftEl.getBoundingClientRect();
          if (e.clientX < rect.left + rect.width * 0.7) {
            didDragSwapRef.current = true;
            tvAudio.playFocusTick();
            onMovePinnedApp(movingAppId, -1);
            return;
          }
        }
      }

      if (currentIdx < pinnedApps.length - 1) {
        const rightEl = appTileRefs.current[pinnedApps[currentIdx + 1].id];
        if (rightEl) {
          const rect = rightEl.getBoundingClientRect();
          if (e.clientX > rect.left + rect.width * 0.3) {
            didDragSwapRef.current = true;
            tvAudio.playFocusTick();
            onMovePinnedApp(movingAppId, 1);
          }
        }
      }
    };

    const onPointerUp = () => {
      if (!pointerDraggingRef.current) return;
      pointerDraggingRef.current = false;
      if (didDragSwapRef.current) {
        didDragSwapRef.current = false;
        tvAudio.playSelect();
        setMovingAppId(null);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [movingAppId, pinnedApps, onMovePinnedApp]);

  const safeSlideIndex = slideIndex < heroSlides.length ? slideIndex : 0;
  const activeHero = trendingHeroOverride ?? heroSlides[safeSlideIndex] ?? trendingItems[0];
  const movingApp = movingAppId ? pinnedApps.find((a) => a.id === movingAppId) ?? null : null;

  useEffect(() => {
    if (isExiting) return;
    onHeroBackdropChange?.(settings.showHero ? activeHero ?? null : null);
  }, [activeHero, settings.showHero, onHeroBackdropChange, isExiting]);

  useEffect(() => {
    if (
      isExiting ||
      isModalOpen ||
      isUserInteracting ||
      Boolean(highlightedTrendingId) ||
      heroSlides.length <= 1 ||
      !settings.showHero
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setTrendingHeroOverride(null);
      setSlideIndex((prev) => (prev + 1) % heroSlides.length);
    }, 8500);
    return () => window.clearInterval(timer);
  }, [
    isExiting,
    isModalOpen,
    isUserInteracting,
    highlightedTrendingId,
    heroSlides.length,
    settings.showHero,
  ]);

  const heroMetaParts = useMemo(() => {
    if (!activeHero) return [] as Array<{ key: string; node: React.ReactNode }>;
    const parts: Array<{ key: string; node: React.ReactNode }> = [];
    const years = activeHero.years?.trim();
    if (years) {
      parts.push({ key: 'years', node: <span className="tabular-nums">{years}</span> });
    }
    const ep = activeHero.episode?.trim() || (activeHero.type === 'movie' ? 'Feature' : 'Series');
    if (ep) {
      parts.push({ key: 'episode', node: <span>{ep}</span> });
    }
    const timeLeft = activeHero.timeLeft?.trim();
    if (timeLeft) {
      parts.push({ key: 'timeLeft', node: <span className="tabular-nums">{timeLeft}</span> });
    }
    const rating = activeHero.rating?.trim();
    if (rating) {
      parts.push({
        key: 'imdb',
        node: (
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-flex items-center font-semibold leading-none"
              style={{
                fontSize: '11px',
                color: '#E1E2EC',
                backgroundColor: '#272A31',
                border: '1px solid #424754',
                borderRadius: '5px',
                padding: '2px 6px',
              }}
            >
              IMDb
            </span>
            <span className="tabular-nums">{rating}</span>
          </span>
        ),
      });
    }
    const primaryGenre = activeHero.genre?.split(',')[0]?.trim();
    if (primaryGenre) {
      parts.push({ key: 'genre', node: <span>{primaryGenre}</span> });
    }
    return parts;
  }, [activeHero]);

  const isMinimal = settings.launcherStyle === 'Minimal Grid';
  const isFocusRow = settings.launcherStyle === 'Focus Row';

  return (
    <main
      onMouseEnter={() => setIsUserInteracting(true)}
      onMouseLeave={() => setIsUserInteracting(false)}
      className={`relative z-10 flex-1 flex flex-col ${isMinimal ? 'gap-4' : 'gap-6'} px-12 pb-12`}
    >
      {/* Hero Spotlight */}
      {settings.showHero && activeHero && (
        <section
          data-tv-section="home-hero"
          className="tv-row-reveal flex flex-col sm:flex-row sm:items-end justify-between gap-6"
          style={{ marginTop: '48px', paddingTop: '103px', paddingBottom: '8px' }}
        >
          <button
            key={activeHero.id}
            type="button"
            data-tv-focusable="true"
            onClick={() => {
              tvAudio.playSelect();
              onSelectMedia(activeHero);
            }}
            className="tv-hero-text-in text-left group flex flex-col gap-2.5 max-w-[576px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-lg p-1.5 -m-1.5"
          >
            <h1 className="hero-title-clamp font-headline text-[34px] md:text-[48px] leading-[1.08] font-semibold text-[#FFFFFF] tracking-[-0.5px] uppercase">
              {activeHero.heroTitle || activeHero.title}
            </h1>

            {heroMetaParts.length > 0 && (
              <div className="font-body flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[16px] leading-[22px] text-[#C2C6D6] tabular-nums">
                {heroMetaParts.map((part, idx) => (
                  <React.Fragment key={part.key}>
                    {idx > 0 && <span aria-hidden="true">•</span>}
                    {part.node}
                  </React.Fragment>
                ))}
              </div>
            )}
          </button>

          {/* Hero Carousel Dots */}
          <div
            className="flex items-center gap-2.5 pb-2 shrink-0"
            role="tablist"
            aria-label="Featured highlights"
          >
            {heroSlides.map((slide, idx) => {
              const active = !trendingHeroOverride && idx === safeSlideIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  data-tv-focusable="true"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Show ${slide.title}`}
                  onClick={() => {
                    tvAudio.playFocusTick();
                    setTrendingHeroOverride(null);
                    setSlideIndex(idx);
                  }}
                  style={{
                    width: active ? '10px' : '8px',
                    height: active ? '10px' : '8px',
                    backgroundColor: active ? '#FFFFFF' : '#8C909F',
                    opacity: active ? 1 : 0.6,
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.78)',
                  }}
                  className="tv-dot-focus rounded-full transition-all duration-300 focus-visible:outline-none hover:opacity-100"
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Trending TV Series Row */}
      {settings.showSeriesRow && (
        <section data-tv-section="home-trending" className="tv-row-reveal tv-delay-1 flex flex-col gap-3.5 mt-1">
          <div
            className="flex items-center gap-2 pl-0"
            style={{ marginTop: '43px', paddingTop: '4px', marginBottom: '0px' }}
          >
            <h2 className="text-[15px] font-semibold text-focus-ring tracking-[-0.01em]">
              Trending TV Series
            </h2>
            <span className="text-dark-outline" aria-hidden="true">
              ·
            </span>
            <span className="text-[15px] font-semibold text-dark-on-surface-variant">
              Nuvio TV
            </span>
          </div>

          <div
            className={`grid items-stretch ${
              isFocusRow
                ? 'gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                : isMinimal
                  ? 'gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
                  : 'gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
            }`}
          >
            {trendingItems.slice(0, isFocusRow ? 4 : 5).map((item) => {
              const isFocused = highlightedTrendingId === item.id;
              const syncHero = () => {
                setHighlightedTrendingId(item.id);
                const heroIdx = heroSlides.findIndex((h) => h.id === item.id);
                if (heroIdx !== -1) {
                  setTrendingHeroOverride(null);
                  setSlideIndex(heroIdx);
                } else {
                  setTrendingHeroOverride(item);
                }
              };
              return (
                <button
                  key={item.id}
                  type="button"
                  data-tv-focusable="true"
                  onMouseEnter={syncHero}
                  onMouseLeave={() => setHighlightedTrendingId((prev) => (prev === item.id ? null : prev))}
                  onFocus={syncHero}
                  onBlur={() => setHighlightedTrendingId((prev) => (prev === item.id ? null : prev))}
                  onClick={() => {
                    tvAudio.playSelect();
                    onSelectMedia(item);
                  }}
                  className={`tv-focusable group min-w-0 text-left flex flex-col gap-2 rounded-lg p-0.5 border-2 transition-all ${
                    isFocused
                      ? 'is-focused border-focus-ring bg-dark-surface-container-low'
                      : 'border-transparent bg-transparent'
                  }`}
                >
                  <div
                    className={`tv-card-sheen aspect-video w-full overflow-hidden rounded-lg bg-dark-surface-container-high ${
                      isFocused ? '' : 'border border-dark-outline-variant/80'
                    }`}
                  >
                    <MediaArtwork item={item} />
                  </div>
                  <div className={isFocused ? 'px-2 pb-1.5' : 'px-1 pb-1'}>
                    <h3
                      className={`text-[13px] font-medium truncate transition-colors ${
                        isFocused
                          ? 'text-focus-ring'
                          : 'text-dark-on-surface-variant group-hover:text-focus-ring'
                      }`}
                    >
                      {item.title}
                    </h3>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Your Apps Row — Hold any app to pick up & reorder left/right */}
      {settings.showAppsRow && (
        <section data-tv-section="home-apps" className="tv-row-reveal tv-delay-2 flex flex-col gap-3.5 mt-1">
          <div className="flex items-center justify-between gap-4 min-h-[28px]">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-[15px] font-semibold text-focus-ring tracking-[-0.01em]">
                Your apps
              </h2>
              {movingApp && (
                <span className="text-[12px] text-dark-primary">
                  Moving {movingApp.name} · Drag or press Left / Right to reorder
                </span>
              )}
            </div>

            {movingApp && (
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => {
                  tvAudio.playSelect();
                  setMovingAppId(null);
                  pointerDraggingRef.current = false;
                }}
                className="tv-focusable inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium border bg-pill-active text-on-pill-active border-pill-active transition-colors focus-visible:outline-none whitespace-nowrap shrink-0"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Done</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-4 items-stretch select-none">
            {pinnedApps.map((app, idx) => {
              const isMoving = movingAppId === app.id;
              const isHolding = holdingAppId === app.id;
              const isDimmed = Boolean(movingAppId) && !isMoving;

              return (
                <div
                  key={app.id}
                  className={`flex flex-col gap-2 transition-opacity duration-200 ${
                    isDimmed ? 'opacity-50' : 'opacity-100'
                  }`}
                >
                  <button
                    ref={(el) => {
                      appTileRefs.current[app.id] = el;
                    }}
                    type="button"
                    data-tv-focusable="true"
                    data-tv-reorder-active={isMoving ? 'true' : undefined}
                    onPointerDown={(e) => {
                      if (e.button !== 0) return;
                      if (isMoving) {
                        pointerDraggingRef.current = true;
                        didDragSwapRef.current = false;
                        return;
                      }
                      if (movingAppId && movingAppId !== app.id) {
                        setMovingAppId(null);
                        return;
                      }
                      startHold(app.id, true);
                    }}
                    onPointerUp={() => cancelHold()}
                    onPointerLeave={() => {
                      if (!isMoving) cancelHold();
                    }}
                    onPointerCancel={() => cancelHold()}
                    onKeyDown={(e) => {
                      if (isMoving) return;
                      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                        startHold(app.id, false);
                      }
                    }}
                    onKeyUp={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        cancelHold();
                      }
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      cancelHold();
                      tvAudio.playSelect();
                      setMovingAppId((prev) => (prev === app.id ? null : app.id));
                    }}
                    onClick={() => {
                      if (suppressClickRef.current) {
                        suppressClickRef.current = false;
                        return;
                      }
                      if (isMoving) {
                        tvAudio.playSelect();
                        setMovingAppId(null);
                        return;
                      }
                      if (movingAppId) {
                        setMovingAppId(null);
                        return;
                      }
                      tvAudio.playSelect();
                      onSelectApp(app);
                    }}
                    aria-label={
                      isMoving
                        ? `Moving ${app.name}. Use Left or Right arrow to reorder, Enter to drop`
                        : `Open ${app.name}. Hold to reorder`
                    }
                    className={`tv-focusable tv-card-sheen relative rounded-lg overflow-hidden border-2 aspect-[16/10] flex items-center justify-center bg-dark-surface-container touch-none transition-all duration-200 ${
                      isMoving
                        ? 'is-focused -translate-y-1 scale-105 border-focus-ring ring-2 ring-focus-ring/80 shadow-[0_16px_36px_rgba(0,0,0,0.6),0_0_28px_rgba(255,255,255,0.28)] cursor-grabbing z-20'
                        : isHolding
                          ? 'scale-[0.96] border-focus-ring/80'
                          : 'border-transparent'
                    }`}
                  >
                    <AppIconSvg
                      appId={app.id}
                      name={app.name}
                      iconDataUri={app.iconDataUri}
                      accentColor={app.accentColor}
                      iconStyle={settings.iconStyle}
                      variant="home"
                    />

                    {isMoving && (
                      <div className="pointer-events-none absolute inset-x-1.5 top-1/2 -translate-y-1/2 flex items-center justify-between">
                        <span
                          className={`w-6 h-6 rounded-full bg-dark-surface-dim/85 border border-focus-ring/70 text-focus-ring flex items-center justify-center shadow ${
                            idx === 0 ? 'opacity-25' : 'opacity-100'
                          }`}
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </span>
                        <span
                          className={`w-6 h-6 rounded-full bg-dark-surface-dim/85 border border-focus-ring/70 text-focus-ring flex items-center justify-center shadow ${
                            idx === pinnedApps.length - 1 ? 'opacity-25' : 'opacity-100'
                          }`}
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    )}
                  </button>

                  {isMoving && (
                    <div className="flex items-center justify-between gap-1 px-0.5 animate-modal-enter">
                      <button
                        type="button"
                        data-tv-focusable="true"
                        disabled={idx === 0}
                        onClick={() => {
                          tvAudio.playFocusTick();
                          onMovePinnedApp(app.id, -1);
                        }}
                        aria-label={`Move ${app.name} left`}
                        className="tv-focusable p-1.5 rounded-md bg-dark-surface-container-high border border-dark-outline-variant/70 text-focus-ring disabled:opacity-30 hover:border-focus-ring"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        data-tv-focusable="true"
                        onClick={() => {
                          tvAudio.playSelect();
                          onOpenAppOptions(app);
                          setMovingAppId(null);
                        }}
                        aria-label={`${app.name} options`}
                        title="App options & info"
                        className="tv-focusable px-1.5 py-1 rounded-md bg-dark-surface-container-high border border-dark-outline-variant/70 text-[10px] font-semibold text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring"
                      >
                        Info
                      </button>
                      <button
                        type="button"
                        data-tv-focusable="true"
                        onClick={() => {
                          tvAudio.playSelect();
                          onTogglePinApp(app.id);
                          setMovingAppId(null);
                        }}
                        aria-label={`Unpin ${app.name}`}
                        title="Unpin from Home"
                        className="tv-focusable p-1.5 rounded-md bg-dark-surface-container-high border border-dark-outline-variant/70 text-dark-on-surface-variant hover:text-dark-error hover:border-dark-error"
                      >
                        <PinOff className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        data-tv-focusable="true"
                        disabled={idx === pinnedApps.length - 1}
                        onClick={() => {
                          tvAudio.playFocusTick();
                          onMovePinnedApp(app.id, 1);
                        }}
                        aria-label={`Move ${app.name} right`}
                        className="tv-focusable p-1.5 rounded-md bg-dark-surface-container-high border border-dark-outline-variant/70 text-focus-ring disabled:opacity-30 hover:border-focus-ring"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* User-Created Custom Home Rows */}
      {activeCustomRows.map(({ row, items }) => (
        <section key={row.id} data-tv-section={`home-custom-${row.id}`} className="tv-row-reveal tv-delay-3 flex flex-col gap-3.5 mt-1">
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] font-semibold text-focus-ring tracking-[-0.01em]">
              {row.title}
            </h2>
            <span className="text-dark-outline" aria-hidden="true">
              ·
            </span>
            <span className="text-[13px] text-dark-on-surface-variant">
              {row.filterGenre === 'All' ? 'Curated' : row.filterGenre}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 items-stretch">
            {items.slice(0, 5).map((item) => (
              <button
                key={`${row.id}-${item.id}`}
                type="button"
                data-tv-focusable="true"
                onClick={() => {
                  tvAudio.playSelect();
                  onSelectMedia(item);
                }}
                className="tv-focusable group text-left flex flex-col gap-2 rounded-lg p-0.5 border-2 border-transparent bg-transparent"
              >
                <div className="tv-card-sheen relative aspect-video w-full rounded-lg overflow-hidden bg-dark-surface-container-high border border-dark-outline-variant/80">
                  <MediaArtwork item={item} />
                  <div className="absolute inset-0 card-scrim opacity-75" />
                  <div className="absolute inset-x-2.5 bottom-2 text-[11px] font-medium text-focus-ring tabular-nums truncate">
                    {item.years} · IMDb {item.rating}
                  </div>
                </div>
                <div className="px-1 pb-1">
                  <h3 className="text-[13px] font-medium text-dark-on-surface-variant group-hover:text-focus-ring truncate">
                    {item.title}
                  </h3>
                </div>
              </button>
            ))}
          </div>
        </section>
      ))}

      {!settings.showHero &&
        !settings.showSeriesRow &&
        !settings.showAppsRow &&
        activeCustomRows.length === 0 && (
          <div className="py-24 text-center flex flex-col items-center gap-2">
            <p className="text-[18px] font-semibold text-focus-ring">All Home rows are hidden</p>
            <p className="text-[14px] text-dark-on-surface-variant">
              Open Customize → Home Content to re-enable your Hero Spotlight, Series row, Apps row,
              or Custom Rows.
            </p>
          </div>
        )}
    </main>
  );
};
