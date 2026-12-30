import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Pin,
  PinOff,
} from 'lucide-react';
import { AppTile, IconStyle } from '../types/tv';
import { tvAudio } from '../utils/tvAudio';
import { AppIconSvg } from './AppIcons';

interface AppsViewProps {
  apps: AppTile[];
  appOrderIds: string[];
  pinnedAppIds: string[];
  hiddenAppIds: string[];
  iconStyle: IconStyle;
  isModalOpen?: boolean;
  onSelectApp: (app: AppTile) => void;
  onMoveApp: (appId: string, direction: -1 | 1) => void;
  onTogglePinApp: (appId: string) => void;
  onToggleHideApp: (appId: string) => void;
  onOpenAppOptions: (app: AppTile) => void;
}

export const AppsView: React.FC<AppsViewProps> = ({
  apps,
  appOrderIds,
  pinnedAppIds,
  hiddenAppIds,
  iconStyle,
  isModalOpen = false,
  onSelectApp,
  onMoveApp,
  onTogglePinApp,
  onToggleHideApp,
  onOpenAppOptions,
}) => {
  const [movingAppId, setMovingAppId] = useState<string | null>(null);
  const [holdingAppId, setHoldingAppId] = useState<string | null>(null);

  const holdTimerRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const pointerDraggingRef = useRef(false);
  const didDragSwapRef = useRef(false);
  const tileRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const orderedApps = useMemo(() => {
    const map = new Map(apps.map((a) => [a.id, a]));
    const inOrder = appOrderIds
      .map((id) => map.get(id))
      .filter((a): a is AppTile => Boolean(a));
    const missing = apps.filter((a) => !appOrderIds.includes(a.id));
    return [...inOrder, ...missing];
  }, [apps, appOrderIds]);

  const hiddenSet = useMemo(() => new Set(hiddenAppIds), [hiddenAppIds]);
  const pinnedSet = useMemo(() => new Set(pinnedAppIds), [pinnedAppIds]);

  const visibleApps = useMemo(
    () => orderedApps.filter((a) => !hiddenSet.has(a.id)),
    [orderedApps, hiddenSet]
  );

  const hiddenApps = useMemo(
    () => orderedApps.filter((a) => hiddenSet.has(a.id)),
    [orderedApps, hiddenSet]
  );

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
          tileRefs.current[appId]?.focus({ preventScroll: true });
        });
      }, 420);
    },
    [cancelHold]
  );

  useEffect(() => {
    if (isModalOpen) {
      cancelHold();
      setMovingAppId(null);
      pointerDraggingRef.current = false;
    }
    return () => cancelHold();
  }, [cancelHold, isModalOpen]);

  useEffect(() => {
    if (movingAppId && !visibleApps.some((a) => a.id === movingAppId)) {
      setMovingAppId(null);
      pointerDraggingRef.current = false;
    }
  }, [movingAppId, visibleApps]);

  useEffect(() => {
    if (!movingAppId) return;
    window.requestAnimationFrame(() => {
      tileRefs.current[movingAppId]?.focus({ preventScroll: true });
    });
  }, [movingAppId, visibleApps]);

  // Keyboard arrow reordering while an app is lifted
  useEffect(() => {
    if (!movingAppId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        tvAudio.playFocusTick();
        onMoveApp(movingAppId, -1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        tvAudio.playFocusTick();
        onMoveApp(movingAppId, 1);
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
  }, [movingAppId, onMoveApp]);

  // Pointer drag left/right while holding
  useEffect(() => {
    if (!movingAppId) return;

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerDraggingRef.current) return;
      const currentIdx = visibleApps.findIndex((a) => a.id === movingAppId);
      if (currentIdx === -1) return;

      if (currentIdx > 0) {
        const leftEl = tileRefs.current[visibleApps[currentIdx - 1].id];
        if (leftEl) {
          const rect = leftEl.getBoundingClientRect();
          if (e.clientX < rect.left + rect.width * 0.7 && Math.abs(e.clientY - (rect.top + rect.height / 2)) < rect.height) {
            didDragSwapRef.current = true;
            tvAudio.playFocusTick();
            onMoveApp(movingAppId, -1);
            return;
          }
        }
      }

      if (currentIdx < visibleApps.length - 1) {
        const rightEl = tileRefs.current[visibleApps[currentIdx + 1].id];
        if (rightEl) {
          const rect = rightEl.getBoundingClientRect();
          if (e.clientX > rect.left + rect.width * 0.3 && Math.abs(e.clientY - (rect.top + rect.height / 2)) < rect.height) {
            didDragSwapRef.current = true;
            tvAudio.playFocusTick();
            onMoveApp(movingAppId, 1);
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
  }, [movingAppId, visibleApps, onMoveApp]);

  const movingApp = movingAppId ? visibleApps.find((a) => a.id === movingAppId) ?? null : null;

  return (
    <main className="flex-1 flex flex-col gap-6 px-12 pt-8 pb-12">
      <div className="tv-row-reveal flex items-center justify-between gap-4 flex-wrap min-h-[38px]">
        <div className="flex items-baseline gap-3 flex-wrap">
          <h1 className="font-headline text-[28px] leading-[34px] font-semibold text-focus-ring tracking-[-0.25px]">
            Apps
          </h1>
          {movingApp && (
            <span className="text-[13px] text-dark-primary">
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
            className="tv-focusable inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium border bg-pill-active text-on-pill-active border-pill-active transition-colors focus-visible:outline-none whitespace-nowrap shrink-0"
          >
            <Check className="w-4 h-4" />
            <span>Done</span>
          </button>
        )}
      </div>

      {/* 6-column App Grid — Hold any app to reorder, pin, or hide */}
      <div data-tv-section="apps-grid" className="tv-row-reveal tv-delay-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-6 gap-y-8 items-stretch select-none">
        {visibleApps.map((app, idx) => {
          const isPinned = pinnedSet.has(app.id);
          const isMoving = movingAppId === app.id;
          const isHolding = holdingAppId === app.id;
          const isDimmed = Boolean(movingAppId) && !isMoving;

          return (
            <div
              key={app.id}
              className={`flex flex-col items-center gap-2.5 text-center transition-opacity duration-200 ${
                isDimmed ? 'opacity-50' : 'opacity-100'
              }`}
            >
              <button
                ref={(el) => {
                  tileRefs.current[app.id] = el;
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
                    : `Open ${app.name}. Hold to reorder, pin, or hide`
                }
                className="group w-full flex flex-col items-center gap-2.5 focus-visible:outline-none rounded-lg touch-none"
              >
                <div
                  className={`tv-focusable tv-card-sheen relative w-full aspect-[16/10] rounded-lg overflow-hidden border-2 bg-dark-surface-container transition-all duration-200 ${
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
                    iconStyle={iconStyle}
                    variant="grid"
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
                          idx === visibleApps.length - 1 ? 'opacity-25' : 'opacity-100'
                        }`}
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  )}
                </div>

                <span className="text-[13px] font-medium text-dark-on-surface-variant group-hover:text-focus-ring group-focus-visible:text-focus-ring transition-colors">
                  {app.name}
                </span>
              </button>

              {isMoving && (
                <div className="flex items-center justify-center gap-1.5 w-full animate-modal-enter">
                  <button
                    type="button"
                    data-tv-focusable="true"
                    disabled={idx === 0}
                    onClick={() => {
                      tvAudio.playFocusTick();
                      onMoveApp(app.id, -1);
                    }}
                    aria-label={`Move ${app.name} left`}
                    className="tv-focusable p-1.5 rounded-lg bg-dark-surface-container-high border border-dark-outline-variant/60 text-focus-ring disabled:opacity-30 hover:border-focus-ring"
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
                    aria-label={`${app.name} info`}
                    title="App Info & Options"
                    className="tv-focusable px-2 py-1.5 rounded-lg bg-dark-surface-container-high border border-dark-outline-variant/60 text-[11px] font-semibold text-dark-on-surface-variant hover:text-focus-ring"
                  >
                    Info
                  </button>

                  <button
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => {
                      tvAudio.playSelect();
                      onTogglePinApp(app.id);
                    }}
                    aria-label={isPinned ? `Unpin ${app.name} from Home` : `Pin ${app.name} to Home`}
                    title={isPinned ? 'Pinned to Home' : 'Pin to Home'}
                    className={`tv-focusable p-1.5 rounded-lg border transition-colors ${
                      isPinned
                        ? 'bg-accent/20 border-accent text-accent'
                        : 'bg-dark-surface-container-high border-dark-outline-variant/60 text-dark-on-surface-variant hover:text-focus-ring'
                    }`}
                  >
                    {isPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => {
                      tvAudio.playSelect();
                      onToggleHideApp(app.id);
                      setMovingAppId(null);
                    }}
                    aria-label={`Hide ${app.name}`}
                    title="Hide from Apps"
                    className="tv-focusable p-1.5 rounded-lg bg-dark-surface-container-high border border-dark-outline-variant/60 text-dark-on-surface-variant hover:text-dark-error hover:border-dark-error"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    data-tv-focusable="true"
                    disabled={idx === visibleApps.length - 1}
                    onClick={() => {
                      tvAudio.playFocusTick();
                      onMoveApp(app.id, 1);
                    }}
                    aria-label={`Move ${app.name} right`}
                    className="tv-focusable p-1.5 rounded-lg bg-dark-surface-container-high border border-dark-outline-variant/60 text-focus-ring disabled:opacity-30 hover:border-focus-ring"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Hidden Apps Recovery Tray */}
      {hiddenApps.length > 0 && (
        <section data-tv-section="apps-hidden" className="mt-4 pt-6 border-t border-dark-outline-variant/50 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-dark-on-surface-variant">
            <EyeOff className="w-4 h-4 text-dark-outline" aria-hidden="true" />
            <span>Hidden apps ({hiddenApps.length})</span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {hiddenApps.map((app) => (
              <button
                key={app.id}
                type="button"
                data-tv-focusable="true"
                onClick={() => {
                  tvAudio.playSelect();
                  onToggleHideApp(app.id);
                }}
                className="tv-focusable inline-flex items-center gap-2 rounded-full bg-dark-surface-container border border-dark-outline-variant px-4 py-2 text-[13px] font-medium text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring"
              >
                <Eye className="w-3.5 h-3.5 text-dark-primary" />
                <span>Restore {app.name}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
