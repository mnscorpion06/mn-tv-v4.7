import React, { useEffect, useState } from 'react';
import { Check, ExternalLink, Eye, EyeOff, Info, Pin, PinOff, X } from 'lucide-react';
import { AppTile, IconStyle } from '../types/tv';
import { launchApp, openAppInfo } from '../services/androidBridge';
import { tvAudio } from '../utils/tvAudio';
import { AppIconSvg } from './AppIcons';

interface AppLaunchModalProps {
  app: AppTile | null;
  isPinned: boolean;
  isHidden: boolean;
  iconStyle: IconStyle;
  onClose: () => void;
  onTogglePin: (appId: string) => void;
  onToggleHide: (appId: string) => void;
  onNotify?: (msg: string) => void;
}

export const AppLaunchModal: React.FC<AppLaunchModalProps> = ({
  app,
  isPinned,
  isHidden,
  iconStyle,
  onClose,
  onTogglePin,
  onToggleHide,
  onNotify,
}) => {
  const [launched, setLaunched] = useState(false);

  useEffect(() => {
    setLaunched(false);
  }, [app]);

  useEffect(() => {
    if (!app) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [app, onClose]);

  if (!app) return null;

  const handleLaunch = () => {
    tvAudio.playSelect();
    const ok = launchApp(app.packageId);
    if (ok) {
      setLaunched(true);
      onClose();
    } else {
      setLaunched(true);
      onNotify?.(`Opening ${app.name}`);
    }
  };

  const handleInfo = () => {
    tvAudio.playSelect();
    const ok = openAppInfo(app.packageId);
    if (!ok) {
      onNotify?.('App Info available on Android TV');
    } else {
      onClose();
    }
  };

  return (
    <div
      data-tv-modal="true"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={app.name}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-[20px] bg-dark-surface-container border border-dark-outline-variant p-6 md:p-7 flex flex-col gap-6 shadow-2xl animate-modal-enter"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-24 aspect-[16/10] rounded-lg overflow-hidden border border-dark-outline-variant shrink-0 bg-dark-surface-container-low">
              <AppIconSvg
                appId={app.id}
                name={app.name}
                iconDataUri={app.iconDataUri}
                accentColor={app.accentColor}
                iconStyle={iconStyle}
                variant="grid"
              />
            </div>
            <div className="min-w-0">
              <h2 className="font-headline text-[24px] leading-tight font-semibold text-focus-ring truncate">
                {app.name}
              </h2>
              <p className="text-[13px] text-dark-on-surface-variant tabular-nums mt-0.5">
                {app.category} · v{app.version}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={onClose}
            aria-label="Close app details"
            className="tv-focusable w-9 h-9 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[14px] leading-[1.6] text-dark-on-surface-variant">{app.description}</p>

        <div className="rounded-xl bg-dark-surface-container-low border border-dark-outline-variant/60 px-4 py-3 flex items-center justify-between text-[12px]">
          <span className="text-dark-outline">Package ID</span>
          <span className="font-mono text-dark-on-surface-variant truncate ml-4">{app.packageId}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-tv-focusable="true"
            onClick={handleLaunch}
            className="tv-focusable flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-pill-active text-on-pill-active px-6 py-2.5 text-[15px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            {launched ? (
              <>
                <Check className="w-4 h-4" />
                <span>{app.name}</span>
              </>
            ) : (
              <>
                <ExternalLink className="w-4 h-4" />
                <span>Launch {app.name}</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => {
              tvAudio.playSelect();
              onTogglePin(app.id);
            }}
            className="tv-focusable inline-flex items-center justify-center gap-2 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-focus-ring px-4 py-2.5 text-[14px] font-medium hover:border-focus-ring transition-colors whitespace-nowrap"
          >
            {isPinned ? (
              <>
                <PinOff className="w-4 h-4" />
                <span>Unpin</span>
              </>
            ) : (
              <>
                <Pin className="w-4 h-4" />
                <span>Pin</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={handleInfo}
            aria-label="App info"
            className="tv-focusable inline-flex items-center justify-center gap-1.5 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring px-4 py-2.5 text-[14px] font-medium transition-colors whitespace-nowrap"
          >
            <Info className="w-4 h-4" />
            <span>Info</span>
          </button>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => {
              tvAudio.playSelect();
              onToggleHide(app.id);
              onClose();
            }}
            className="tv-focusable inline-flex items-center justify-center gap-1.5 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring px-4 py-2.5 text-[14px] font-medium transition-colors whitespace-nowrap"
          >
            {isHidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            <span>{isHidden ? 'Unhide' : 'Hide'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
