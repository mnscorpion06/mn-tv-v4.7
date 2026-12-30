import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Cloud, Moon, Power, Search, Settings, Wifi, WifiOff, Cable } from 'lucide-react';
import { HouseholdProfile, NavTab } from '../types/tv';
import { NetworkStatus } from '../services/androidBridge';
import { getProfileGradient, hasProfileAccent, ProfileAvatar } from './ProfileAvatar';

interface TopNavProps {
  activeTab: NavTab;
  activeProfile: HouseholdProfile;
  showClockStatus: boolean;
  isCloudSynced: boolean;
  networkStatus: NetworkStatus;
  sleepTimerRemainingSec: number | null;
  onSelectTab: (tab: NavTab) => void;
  onOpenSearch: () => void;
  onOpenProfiles: () => void;
  onOpenSleepTimer: () => void;
  onOpenWifiSettings: () => void;
  onOpenDeviceSettings: () => void;
  onOpenPowerMenu: () => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'apps', label: 'Apps' },
  { id: 'library', label: 'Library' },
  { id: 'customize', label: 'Customize' },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  activeProfile,
  showClockStatus,
  isCloudSynced,
  networkStatus,
  sleepTimerRemainingSec,
  onSelectTab,
  onOpenSearch,
  onOpenProfiles,
  onOpenSleepTimer,
  onOpenWifiSettings,
  onOpenDeviceSettings,
  onOpenPowerMenu,
}) => {
  const navRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<Record<NavTab, HTMLButtonElement | null>>({
    home: null,
    apps: null,
    library: null,
    customize: null,
  });

  const [pillRect, setPillRect] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  );

  useEffect(() => {
    const updateClock = () => {
      setClockText(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
    };
    updateClock();
    const timer = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(timer);
  }, []);

  const measureActivePill = useCallback(() => {
    const activeEl = tabRefs.current[activeTab];
    const container = navRef.current;
    if (!activeEl || !container) return;
    setPillRect({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      ready: true,
    });
  }, [activeTab]);

  useLayoutEffect(() => {
    measureActivePill();
  }, [measureActivePill]);

  useEffect(() => {
    const container = navRef.current;
    if (!container) return;

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measureActivePill());
      ro.observe(container);
    }
    window.addEventListener('resize', measureActivePill);
    if (document.fonts?.ready) {
      void document.fonts.ready.then(measureActivePill);
    }
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measureActivePill);
    };
  }, [measureActivePill]);

  const netTitle = !networkStatus.connected
    ? 'Offline — open network settings'
    : networkStatus.type === 'ethernet'
      ? `Ethernet connected (${networkStatus.ip || 'LAN'})`
      : `Wi-Fi: ${networkStatus.ssid || 'Connected'}`;

  return (
    <header
      data-tv-section="header"
      className="relative z-20 flex items-center justify-between gap-4"
      style={{ paddingLeft: '48px', paddingRight: '48px', paddingTop: '18px', paddingBottom: '16px' }}
    >
      <div className="flex items-center gap-5 md:gap-8 min-w-0">
        <button
          type="button"
          data-tv-focusable="true"
          onClick={() => onSelectTab('home')}
          className="tv-nav-btn font-headline text-[22px] leading-[28px] font-semibold text-focus-ring tracking-tight whitespace-nowrap shrink-0 rounded-md px-1.5 py-1 -ml-1.5"
        >
          MN TV
        </button>

        <nav
          ref={navRef}
          aria-label="Primary Navigation"
          className="relative flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-0.5 px-0.5"
        >
          {/* Floating sliding active pill */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0.5 bottom-0.5 left-0 rounded-full bg-pill-active shadow-[0_0_20px_rgba(241,243,244,0.28)]"
            style={{
              width: pillRect.width,
              transform: `translate3d(${pillRect.left}px, 0, 0)`,
              opacity: pillRect.ready ? 1 : 0,
              transition: pillRect.ready
                ? 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1), width 300ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out'
                : 'none',
            }}
          />

          <button
            type="button"
            data-tv-focusable="true"
            onClick={onOpenSearch}
            className="tv-nav-btn relative z-10 inline-flex items-center gap-2 rounded-full px-3.5 sm:px-4 py-2 text-[15px] font-medium text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container-high/80 transition-colors duration-200 whitespace-nowrap shrink-0"
          >
            <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Search</span>
          </button>

          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  tabRefs.current[item.id] = el;
                }}
                type="button"
                data-tv-focusable="true"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative z-10 inline-flex items-center rounded-full px-4 sm:px-5 py-2 text-[15px] font-medium transition-colors duration-200 whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'tv-nav-active text-on-pill-active'
                    : 'tv-nav-btn text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container-high/60'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Live TV Status Bar, Settings, Power & Profile */}
      <div className="flex items-center gap-2 shrink-0 rounded-full bg-dark-surface-container-low/80 border border-dark-outline-variant/60 px-2.5 py-1.5 backdrop-blur-md">
        {sleepTimerRemainingSec !== null && (
          <button
            type="button"
            data-tv-focusable="true"
            onClick={onOpenSleepTimer}
            aria-label="Manage active sleep timer"
            className="tv-nav-btn inline-flex items-center gap-1.5 rounded-full bg-dark-surface-container/90 border border-dark-outline-variant/70 px-2.5 py-1 text-[12px] font-medium text-focus-ring tabular-nums whitespace-nowrap"
          >
            <Moon className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>
              {sleepTimerRemainingSec >= 120
                ? `${Math.ceil(sleepTimerRemainingSec / 60)}m`
                : `${Math.floor(sleepTimerRemainingSec / 60)}:${(sleepTimerRemainingSec % 60)
                    .toString()
                    .padStart(2, '0')}`}
            </span>
          </button>
        )}

        <button
          type="button"
          data-tv-focusable="true"
          onClick={onOpenDeviceSettings}
          aria-label="Android TV Settings"
          title="Device Settings"
          className="tv-nav-btn w-8 h-8 rounded-full flex items-center justify-center text-dark-on-surface-variant hover:text-focus-ring hover:bg-dark-surface-container-high transition-colors shrink-0"
        >
          <Settings className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          data-tv-focusable="true"
          onClick={onOpenWifiSettings}
          aria-label={netTitle}
          title={netTitle}
          className="tv-nav-btn w-8 h-8 rounded-full flex items-center justify-center text-dark-on-surface-variant hover:text-focus-ring hover:bg-dark-surface-container-high transition-colors shrink-0"
        >
          {!networkStatus.connected ? (
            <WifiOff className="w-4 h-4 text-dark-error" aria-hidden="true" />
          ) : networkStatus.type === 'ethernet' ? (
            <Cable className="w-4 h-4 text-success" aria-hidden="true" />
          ) : (
            <Wifi className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        {isCloudSynced && (
          <Cloud
            className="w-3.5 h-3.5 text-accent shrink-0 mx-0.5"
            aria-label="Nuvio Cloud connected"
          />
        )}

        {showClockStatus && (
          <span className="hidden sm:inline text-[13px] font-medium text-focus-ring/95 tabular-nums whitespace-nowrap px-1 select-none">
            {clockText}
          </span>
        )}

        <button
          type="button"
          data-tv-focusable="true"
          onClick={onOpenPowerMenu}
          aria-label="Power options"
          title="Power (Turn Off / Restart / Sleep)"
          className="tv-nav-btn w-8 h-8 rounded-full flex items-center justify-center text-dark-error hover:bg-dark-error-container/70 hover:text-focus-ring transition-colors shrink-0"
        >
          <Power className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          data-tv-focusable="true"
          onClick={onOpenProfiles}
          aria-label={`Active profile: ${activeProfile.name}. Switch profile or customize avatar`}
          title={`${activeProfile.name}${activeProfile.isKids ? ' (Kids)' : ''}`}
          className={`tv-focusable rounded-full border-2 border-dark-outline-variant/60 hover:border-focus-ring shrink-0 ${
            hasProfileAccent(activeProfile.avatarTone)
              ? `p-[2px] bg-gradient-to-br ${getProfileGradient(activeProfile.avatarTone)}`
              : 'p-0 bg-transparent'
          }`}
        >
          <ProfileAvatar
            name={activeProfile.name}
            avatarId={activeProfile.avatarId}
            avatarTone={activeProfile.avatarTone}
            isKids={activeProfile.isKids}
            sizeClass={hasProfileAccent(activeProfile.avatarTone) ? 'w-7 h-7' : 'w-8 h-8'}
            textClass="text-[12px]"
          />
        </button>
      </div>
    </header>
  );
};
