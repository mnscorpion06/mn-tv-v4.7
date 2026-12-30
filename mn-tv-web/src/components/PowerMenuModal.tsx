import React, { useEffect, useRef } from 'react';
import { Moon, Power, RotateCw, X } from 'lucide-react';
import { tvAudio } from '../utils/tvAudio';

interface PowerMenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPowerOff: () => void;
  onRestart: () => void;
  onSleep: () => void;
}

export const PowerMenuModal: React.FC<PowerMenuModalProps> = ({
  isOpen,
  onClose,
  onPowerOff,
  onRestart,
  onSleep,
}) => {
  const primaryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = window.setTimeout(() => {
      primaryRef.current?.focus({ preventScroll: true });
    }, 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      data-tv-modal="true"
      role="dialog"
      aria-modal="true"
      aria-label="Power Options"
      onClick={onClose}
      className="fixed inset-0 z-[65] bg-black/80 backdrop-blur-md flex items-center justify-center p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-[22px] bg-dark-surface-container border border-dark-outline-variant p-7 flex flex-col gap-6 shadow-2xl animate-modal-enter"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-dark-error-container/70 border border-dark-error/40 flex items-center justify-center text-dark-error">
              <Power className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-headline text-[22px] font-semibold text-focus-ring leading-tight">
                Power Options
              </h2>
              <p className="text-[13px] text-dark-on-surface-variant">
                Device stays off until you press Power on your IR or Bluetooth remote.
              </p>
            </div>
          </div>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => {
              tvAudio.playSelect();
              onClose();
            }}
            aria-label="Close power menu"
            className="tv-focusable w-9 h-9 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            ref={primaryRef}
            type="button"
            data-tv-focusable="true"
            onClick={() => {
              tvAudio.playSelect();
              onPowerOff();
            }}
            className="tv-focusable-subtle rounded-[16px] bg-dark-error-container/60 border-2 border-dark-error/50 p-5 flex flex-col items-center justify-center gap-3 text-center hover:bg-dark-error-container"
          >
            <span className="w-12 h-12 rounded-full bg-dark-error/20 text-dark-error flex items-center justify-center">
              <Power className="w-6 h-6" aria-hidden="true" />
            </span>
            <div>
              <div className="text-[16px] font-semibold text-focus-ring">Turn Off</div>
              <div className="text-[12px] text-dark-on-error-container/80 mt-0.5">
                Full shutdown
              </div>
            </div>
          </button>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => {
              tvAudio.playSelect();
              onRestart();
            }}
            className="tv-focusable-subtle rounded-[16px] bg-dark-surface-container-high border-2 border-dark-outline-variant p-5 flex flex-col items-center justify-center gap-3 text-center"
          >
            <span className="w-12 h-12 rounded-full bg-dark-surface-bright text-dark-primary flex items-center justify-center">
              <RotateCw className="w-6 h-6" aria-hidden="true" />
            </span>
            <div>
              <div className="text-[16px] font-semibold text-focus-ring">Restart</div>
              <div className="text-[12px] text-dark-on-surface-variant mt-0.5">
                Reboot receiver
              </div>
            </div>
          </button>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => {
              tvAudio.playSelect();
              onSleep();
            }}
            className="tv-focusable-subtle rounded-[16px] bg-dark-surface-container-high border-2 border-dark-outline-variant p-5 flex flex-col items-center justify-center gap-3 text-center"
          >
            <span className="w-12 h-12 rounded-full bg-dark-surface-bright text-accent flex items-center justify-center">
              <Moon className="w-6 h-6" aria-hidden="true" />
            </span>
            <div>
              <div className="text-[16px] font-semibold text-focus-ring">Sleep</div>
              <div className="text-[12px] text-dark-on-surface-variant mt-0.5">
                Low-power standby
              </div>
            </div>
          </button>
        </div>

        <button
          type="button"
          data-tv-focusable="true"
          onClick={() => {
            tvAudio.playSelect();
            onClose();
          }}
          className="tv-focusable self-center rounded-full bg-dark-surface-container-high border border-dark-outline-variant px-8 py-2.5 text-[14px] font-medium text-dark-on-surface hover:text-focus-ring hover:border-focus-ring"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};
