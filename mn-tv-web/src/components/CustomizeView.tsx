import React, { useEffect, useRef, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  ClipboardCopy,
  CloudUpload,
  Download,
  FileJson,
  Home,
  Moon,
  Play,
  Plus,
  Power,
  RotateCcw,
  Settings,
  Trash2,
  Tv,
  Upload,
  Wifi,
  X,
} from 'lucide-react';
import {
  BackdropStyle,
  CustomHomeRow,
  HeroSourceFilter,
  HouseholdProfile,
  LauncherSettings,
  LauncherStyle,
  RowGenreFilter,
  RowTypeFilter,
} from '../types/tv';
import { getAvatarById } from '../data/avatars';
import {
  createBackupPayload,
  parseAndValidateBackupJson,
  ParsedBackupResult,
} from '../utils/configBackup';
import { tvAudio } from '../utils/tvAudio';
import {
  getSystemInfo,
  openDefaultHomeSettings,
  openDeviceSettings,
  openWifiSettings,
} from '../services/androidBridge';
import { ProfileAvatar } from './ProfileAvatar';

export type CustomizeSheetType = 'content' | 'backup' | null;

interface CustomizeViewProps {
  settings: LauncherSettings;
  activeProfile: HouseholdProfile;
  profiles: HouseholdProfile[];
  customRows: CustomHomeRow[];
  continueCount: number;
  user: FirebaseUser | null;
  isSyncingCloud: boolean;
  isExiting?: boolean;
  sleepTimerRemainingSec: number | null;
  onSetSleepTimer: (minutes: number | null) => void;
  openSheet: CustomizeSheetType;
  onOpenSheetChange: (sheet: CustomizeSheetType) => void;
  onUpdateSettings: (patch: Partial<LauncherSettings>) => void;
  onAddCustomRow: (title: string, filterGenre: RowGenreFilter, filterType: RowTypeFilter) => void;
  onToggleCustomRow: (rowId: string) => void;
  onDeleteCustomRow: (rowId: string) => void;
  onImportConfig: (data: ParsedBackupResult) => void;
  onOpenProfileCustomize: () => void;
  onOpenAccountSync: () => void;
  onForceCloudSync: () => void;
  onResetDefaults: () => void;
  onOpenPowerMenu: () => void;
  nuvioSyncStatus?: string;
  onNotify: (message: string) => void;
}

const LAUNCHER_STYLES: LauncherStyle[] = ['MN TV Cinema', 'Minimal Grid', 'Focus Row'];
const BACKDROP_STYLES: BackdropStyle[] = ['Dynamic Glow', 'Pure Obsidian', 'Ambient Blur'];
const HERO_FILTERS: HeroSourceFilter[] = ['Nuvio TV • Movies', 'Series Only', 'Movies Only'];
const GENRE_FILTERS: RowGenreFilter[] = [
  'All',
  'Drama',
  'Action',
  'Comedy',
  'Sci-Fi',
  'Animation',
  'Thriller',
];
const TYPE_FILTERS: Array<{ id: RowTypeFilter; label: string }> = [
  { id: 'all', label: 'Movies & Series' },
  { id: 'movie', label: 'Movies Only' },
  { id: 'series', label: 'Series Only' },
];

export const CustomizeView: React.FC<CustomizeViewProps> = ({
  settings,
  activeProfile,
  profiles,
  customRows,
  continueCount,
  user,
  isSyncingCloud,
  isExiting = false,
  sleepTimerRemainingSec,
  onSetSleepTimer,
  openSheet,
  onOpenSheetChange,
  onUpdateSettings,
  onAddCustomRow,
  onToggleCustomRow,
  onDeleteCustomRow,
  onImportConfig,
  onOpenProfileCustomize,
  onOpenAccountSync,
  onForceCloudSync,
  onResetDefaults,
  onOpenPowerMenu,
  nuvioSyncStatus,
  onNotify,
}) => {
  const [focusIndex, setFocusIndex] = useState<number>(-1);
  const [copiedBackup, setCopiedBackup] = useState(false);
  const [showPasteImport, setShowPasteImport] = useState(false);
  const [pasteJsonDraft, setPasteJsonDraft] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // New custom row draft
  const [newRowTitle, setNewRowTitle] = useState('');
  const [newRowGenre, setNewRowGenre] = useState<RowGenreFilter>('Sci-Fi');
  const [newRowType, setNewRowType] = useState<RowTypeFilter>('all');

  useEffect(() => {
    if (isExiting) {
      setFocusIndex(-1);
    }
  }, [isExiting]);

  useEffect(() => {
    if (openSheet !== 'backup') {
      setShowPasteImport(false);
      setPasteJsonDraft('');
      setImportError(null);
    }
  }, [openSheet]);

  useEffect(() => {
    if (!openSheet) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onOpenSheetChange(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openSheet, onOpenSheetChange]);

  const cycle = <T,>(arr: T[], current: T): T => {
    const idx = arr.indexOf(current);
    return arr[(idx + 1) % arr.length];
  };

  const handleCopyConfig = async () => {
    tvAudio.playSelect();
    try {
      const payload = createBackupPayload(settings, customRows, profiles);
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopiedBackup(true);
      onNotify('Backup JSON copied to clipboard');
      setTimeout(() => setCopiedBackup(false), 2000);
    } catch {
      onNotify('Clipboard unavailable — use Download Backup instead');
    }
  };

  const handleDownloadConfig = () => {
    tvAudio.playSelect();
    try {
      const payload = createBackupPayload(settings, customRows, profiles);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const dateStamp = new Date().toISOString().slice(0, 10);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `mn-tv-backup-${dateStamp}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      onNotify('Downloaded MN TV backup JSON');
    } catch {
      onNotify('Could not create backup download');
    }
  };

  const applyImportedJson = (rawText: string) => {
    const result = parseAndValidateBackupJson(rawText, settings, customRows);
    if ('error' in result) {
      setImportError(result.error);
      return;
    }
    setImportError(null);
    onImportConfig(result.data);
    onOpenSheetChange(null);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 512 * 1024) {
      setImportError('Backup file is too large (max 512 KB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      applyImportedJson(content);
    };
    reader.onerror = () => {
      setImportError('Could not read the selected file.');
    };
    reader.readAsText(file);
  };

  const handlePasteImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pasteJsonDraft.trim()) {
      setImportError('Paste your MN TV backup JSON before applying.');
      return;
    }
    tvAudio.playSelect();
    applyImportedJson(pasteJsonDraft);
  };

  const handleCreateCustomRow = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newRowTitle.trim();
    if (!trimmed) return;
    tvAudio.playSelect();
    onAddCustomRow(trimmed, newRowGenre, newRowType);
    setNewRowTitle('');
  };

  const enabledCustomCount = customRows.filter((r) => r.enabled).length;
  const homeContentSummary = `${settings.showHero ? 'Hero On' : 'Hero Off'} · ${
    enabledCustomCount > 0
      ? `${enabledCustomCount} Custom Rows`
      : settings.showSeriesRow
        ? 'Series Rows On'
        : 'Series Rows Off'
  }`;
  const activeAvatarMeta = getAvatarById(activeProfile.avatarId);

  const renderCard = (
    idx: number,
    icon: React.ReactNode,
    title: string,
    subtitle: string,
    onClick: () => void
  ) => {
    const isFocused = focusIndex === idx;
    return (
      <button
        type="button"
        data-tv-focusable="true"
        onMouseEnter={() => setFocusIndex(idx)}
        onMouseLeave={() => setFocusIndex((prev) => (prev === idx ? -1 : prev))}
        onFocus={() => setFocusIndex(idx)}
        onBlur={() => setFocusIndex((prev) => (prev === idx ? -1 : prev))}
        onClick={onClick}
        className={`tv-focusable-subtle tv-sheen-surface text-left rounded-[16px] border-2 p-6 flex flex-col justify-between gap-8 ${
          isFocused
            ? 'is-focused bg-dark-surface-container-high border-focus-ring'
            : 'bg-dark-surface-container border-dark-outline-variant'
        }`}
      >
        <div
          className={`relative z-10 w-11 h-11 rounded-full border flex items-center justify-center overflow-hidden transition-colors duration-300 ${
            isFocused
              ? 'bg-dark-surface-bright/90 border-white/40 text-focus-ring shadow-[0_0_18px_rgba(255,255,255,0.2)]'
              : 'bg-dark-surface-container-high border-dark-outline-variant text-dark-on-surface'
          }`}
        >
          {icon}
        </div>
        <div className="relative z-10 flex flex-col gap-1 min-w-0">
          <h3 className="text-[18px] leading-[24px] font-semibold text-focus-ring truncate">
            {title}
          </h3>
          <p className="text-[14px] leading-[20px] text-dark-on-surface-variant tabular-nums truncate">
            {subtitle}
          </p>
        </div>
      </button>
    );
  };

  return (
    <div className="flex-1 flex flex-col">
      <main className="flex flex-col gap-8 px-12 pt-6 pb-12">
        {/* Appearance Section */}
        <section data-tv-section="customize-appearance" className="tv-row-reveal flex flex-col gap-4">
          <h1 className="text-[18px] font-semibold text-focus-ring">Appearance</h1>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-stretch">
            {renderCard(
              0,
              <Plus className="w-5 h-5" aria-hidden="true" />,
              'Launcher Style',
              settings.launcherStyle,
              () => {
                tvAudio.playSelect();
                const next = cycle(LAUNCHER_STYLES, settings.launcherStyle);
                onUpdateSettings({ launcherStyle: next });
                onNotify(`Launcher style set to ${next}`);
              }
            )}
            {renderCard(
              1,
              <Tv className="w-5 h-5" aria-hidden="true" />,
              'Backdrop',
              settings.backdropStyle,
              () => {
                tvAudio.playSelect();
                const next = cycle(BACKDROP_STYLES, settings.backdropStyle);
                onUpdateSettings({ backdropStyle: next });
                onNotify(`Backdrop set to ${next}`);
              }
            )}
            {renderCard(
              2,
              <ProfileAvatar
                name={activeProfile.name}
                avatarId={activeProfile.avatarId}
                avatarTone={activeProfile.avatarTone}
                isKids={activeProfile.isKids}
                sizeClass="w-11 h-11"
              />,
              'Profile & Avatar',
              `${activeProfile.name} · ${activeAvatarMeta ? activeAvatarMeta.name : 'Custom'}`,
              () => {
                tvAudio.playSelect();
                onOpenProfileCustomize();
              }
            )}
          </div>
        </section>

        {/* Home & System Section */}
        <section data-tv-section="customize-system" className="tv-row-reveal tv-delay-1 flex flex-col gap-4">
          <h2 className="text-[18px] font-semibold text-focus-ring">Home & System</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {renderCard(
              4,
              <Play className="w-5 h-5 fill-current" aria-hidden="true" />,
              'Hero Highlights',
              settings.heroSourceFilter,
              () => {
                tvAudio.playSelect();
                const next = cycle(HERO_FILTERS, settings.heroSourceFilter);
                onUpdateSettings({ heroSourceFilter: next });
                onNotify(`Hero highlights set to ${next}`);
              }
            )}
            {renderCard(
              5,
              <CloudUpload
                className={`w-5 h-5 ${isSyncingCloud ? 'animate-pulse text-accent' : ''}`}
                aria-hidden="true"
              />,
              'Nuvio Cloud Sync',
              isSyncingCloud
                ? 'Syncing cloud library...'
                : nuvioSyncStatus
                  ? nuvioSyncStatus
                  : user
                    ? `Cloud Linked · ${continueCount} active (${settings.lastSyncedAt})`
                    : `Local Mode · Sign in to sync (${settings.lastSyncedAt})`,
              () => {
                tvAudio.playSelect();
                onForceCloudSync();
              }
            )}
            {renderCard(
              6,
              <Home className="w-5 h-5" aria-hidden="true" />,
              'Home Content',
              homeContentSummary,
              () => {
                tvAudio.playSelect();
                onOpenSheetChange('content');
              }
            )}
            {renderCard(
              7,
              <Settings className="w-5 h-5" aria-hidden="true" />,
              'System Settings',
              'Clock, sounds, backup & reset',
              () => {
                tvAudio.playSelect();
                onOpenSheetChange('backup');
              }
            )}
          </div>
        </section>
      </main>

      {/* Home Content & Custom Rows Sheet */}
      {openSheet === 'content' && (
        <div
          data-tv-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 md:p-6"
          onClick={() => onOpenSheetChange(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Home Content and Custom Rows"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-[20px] bg-dark-surface-container border border-dark-outline-variant p-6 flex flex-col gap-5 shadow-2xl animate-modal-enter"
          >
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-headline text-[20px] font-semibold text-focus-ring">
                Home Content & Custom Rows
              </h3>
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => onOpenSheetChange(null)}
                aria-label="Close"
                className="tv-focusable w-9 h-9 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              {[
                { key: 'showHero' as const, label: 'Hero Spotlight', desc: 'Full-bleed featured carousel' },
                { key: 'showSeriesRow' as const, label: 'Trending TV Series', desc: '5-column Nuvio TV row' },
                { key: 'showAppsRow' as const, label: 'Your Apps Row', desc: 'Pinned quick-launch tiles' },
              ].map((row) => {
                const enabled = settings[row.key];
                return (
                  <button
                    key={row.key}
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => {
                      tvAudio.playFocusTick();
                      onUpdateSettings({ [row.key]: !enabled });
                    }}
                    className="tv-focusable-subtle flex items-center justify-between gap-4 rounded-xl bg-dark-surface-container-low border border-dark-outline-variant/60 px-4 py-3 hover:border-focus-ring/60 transition-colors text-left"
                  >
                    <div>
                      <div className="text-[14px] font-medium text-focus-ring">{row.label}</div>
                      <div className="text-[12px] text-dark-on-surface-variant">{row.desc}</div>
                    </div>
                    <span
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                        enabled ? 'bg-accent justify-end' : 'bg-dark-surface-variant justify-start'
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-white shadow" />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Custom Home Rows Section */}
            <div className="border-t border-dark-outline-variant/60 pt-4 flex flex-col gap-3">
              <h4 className="text-[15px] font-semibold text-focus-ring">Custom Home Rows</h4>

              <div className="flex flex-col gap-2">
                {customRows.map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-dark-surface-container-low border border-dark-outline-variant/60 px-4 py-2.5"
                  >
                    <button
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => {
                        tvAudio.playFocusTick();
                        onToggleCustomRow(row.id);
                      }}
                      className="flex-1 text-left flex items-center justify-between gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring p-0.5 -m-0.5"
                    >
                      <div>
                        <div className="text-[14px] font-medium text-focus-ring">{row.title}</div>
                        <div className="text-[12px] text-dark-outline">
                          {row.filterGenre} · {row.filterType === 'all' ? 'All types' : row.filterType}
                        </div>
                      </div>
                      <span
                        className={`w-10 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                          row.enabled ? 'bg-accent justify-end' : 'bg-dark-surface-variant justify-start'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow" />
                      </span>
                    </button>

                    <button
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => {
                        tvAudio.playSelect();
                        onDeleteCustomRow(row.id);
                      }}
                      aria-label={`Delete ${row.title}`}
                      className="tv-focusable p-1.5 rounded-lg border border-transparent text-dark-outline hover:text-dark-error hover:bg-dark-surface-container"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {customRows.length < 6 && (
                <form
                  onSubmit={handleCreateCustomRow}
                  className="rounded-xl bg-dark-surface-container-low/80 border border-dark-outline-variant/60 p-3.5 flex flex-col gap-3"
                >
                  <div className="text-[13px] font-medium text-dark-on-surface">
                    Create a new Home shelf
                  </div>
                  <input
                    type="text"
                    maxLength={50}
                    value={newRowTitle}
                    onChange={(e) => setNewRowTitle(e.target.value)}
                    placeholder="Row title (e.g. Weekend Thrillers)"
                    className="w-full rounded-lg bg-dark-surface-container border border-dark-outline-variant px-3.5 py-2 text-[13px] text-focus-ring placeholder:text-dark-outline focus:border-focus-ring outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <select
                      value={newRowGenre}
                      onChange={(e) => setNewRowGenre(e.target.value as RowGenreFilter)}
                      aria-label="Genre filter"
                      className="rounded-lg bg-dark-surface-container border border-dark-outline-variant px-3 py-2 text-[13px] text-focus-ring outline-none"
                    >
                      {GENRE_FILTERS.map((g) => (
                        <option key={g} value={g}>
                          Genre: {g}
                        </option>
                      ))}
                    </select>
                    <select
                      value={newRowType}
                      onChange={(e) => setNewRowType(e.target.value as RowTypeFilter)}
                      aria-label="Type filter"
                      className="rounded-lg bg-dark-surface-container border border-dark-outline-variant px-3 py-2 text-[13px] text-focus-ring outline-none"
                    >
                      {TYPE_FILTERS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    data-tv-focusable="true"
                    disabled={!newRowTitle.trim()}
                    className="tv-focusable self-end inline-flex items-center gap-1.5 rounded-full bg-pill-active text-on-pill-active px-4 py-1.5 text-[13px] font-semibold disabled:opacity-40"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Row</span>
                  </button>
                </form>
              )}
            </div>

            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => onOpenSheetChange(null)}
              className="tv-focusable w-full rounded-full bg-pill-active text-on-pill-active py-2.5 text-[15px] font-medium hover:opacity-90 transition-opacity"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* System Settings Sheet */}
      {openSheet === 'backup' && (
        <div
          data-tv-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 md:p-6"
          onClick={() => onOpenSheetChange(null)}
          role="dialog"
          aria-modal="true"
          aria-label="System Settings"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[20px] bg-dark-surface-container border border-dark-outline-variant p-6 flex flex-col gap-5 shadow-2xl animate-modal-enter"
          >
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-headline text-[20px] font-semibold text-focus-ring">
                System Settings
              </h3>
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => onOpenSheetChange(null)}
                aria-label="Close"
                className="tv-focusable w-9 h-9 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* System Preferences */}
            <div className="flex flex-col gap-2.5">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-dark-outline">
                Preferences
              </div>
              {[
                { key: 'showClockStatus' as const, label: 'Top-Bar Clock & Status', desc: 'Live clock, Wi-Fi, and sync status' },
                { key: 'uiSoundsEnabled' as const, label: 'Navigation Chimes', desc: 'Subtle glass audio cues on focus & tab switch' },
              ].map((row) => {
                const enabled = settings[row.key];
                return (
                  <button
                    key={row.key}
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => {
                      tvAudio.playFocusTick();
                      onUpdateSettings({ [row.key]: !enabled });
                    }}
                    className="tv-focusable-subtle flex items-center justify-between gap-4 rounded-xl bg-dark-surface-container-low border border-dark-outline-variant/60 px-4 py-3 hover:border-focus-ring/60 transition-colors text-left"
                  >
                    <div>
                      <div className="text-[14px] font-medium text-focus-ring">{row.label}</div>
                      <div className="text-[12px] text-dark-on-surface-variant">{row.desc}</div>
                    </div>
                    <span
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                        enabled ? 'bg-accent justify-end' : 'bg-dark-surface-variant justify-start'
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-white shadow" />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Sleep Timer Controls */}
            <div className="border-t border-dark-outline-variant/60 pt-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-dark-outline">
                  <Moon className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  <span>Sleep Timer</span>
                </div>
                <span className="text-[12px] text-dark-on-surface-variant tabular-nums">
                  {sleepTimerRemainingSec !== null
                    ? `Standby in ${
                        sleepTimerRemainingSec >= 120
                          ? `${Math.ceil(sleepTimerRemainingSec / 60)}m`
                          : `${Math.floor(sleepTimerRemainingSec / 60)}:${(
                              sleepTimerRemainingSec % 60
                            )
                              .toString()
                              .padStart(2, '0')}`
                      }`
                    : 'Off'}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'Off', minutes: null },
                  { label: '1 min', minutes: 1 },
                  { label: '15 min', minutes: 15 },
                  { label: '30 min', minutes: 30 },
                  { label: '45 min', minutes: 45 },
                  { label: '60 min', minutes: 60 },
                ].map((opt) => {
                  const isActive = opt.minutes === null && sleepTimerRemainingSec === null;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => {
                        tvAudio.playSelect();
                        onSetSleepTimer(opt.minutes);
                      }}
                      className={`tv-focusable rounded-full px-3.5 py-1.5 text-[13px] font-medium border transition-colors ${
                        isActive
                          ? 'bg-pill-active text-on-pill-active border-pill-active'
                          : 'bg-dark-surface-container-high border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hidden File Input for JSON Import */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileImport}
              className="hidden"
              aria-hidden="true"
            />

            {/* Export Controls */}
            <div className="border-t border-dark-outline-variant/60 pt-4 flex flex-col gap-2">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-dark-outline">
                Export Backup
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={handleDownloadConfig}
                  className="tv-focusable flex items-center justify-center gap-2 rounded-full bg-pill-active text-on-pill-active py-2.5 px-4 text-[14px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Download .json</span>
                </button>

                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={handleCopyConfig}
                  className="tv-focusable flex items-center justify-center gap-2 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-focus-ring py-2.5 px-4 text-[14px] font-medium hover:border-focus-ring transition-colors whitespace-nowrap"
                >
                  {copiedBackup ? (
                    <Check className="w-4 h-4 text-success shrink-0" />
                  ) : (
                    <ClipboardCopy className="w-4 h-4 shrink-0" />
                  )}
                  <span>{copiedBackup ? 'Copied JSON' : 'Copy JSON'}</span>
                </button>
              </div>
            </div>

            {/* Import Controls */}
            <div className="border-t border-dark-outline-variant/60 pt-4 flex flex-col gap-2.5">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-dark-outline">
                Import Backup
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    tvAudio.playSelect();
                    setImportError(null);
                    fileInputRef.current?.click();
                  }}
                  className="tv-focusable flex items-center justify-center gap-2 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-focus-ring py-2.5 px-4 text-[14px] font-medium hover:border-focus-ring transition-colors whitespace-nowrap"
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>Upload .json File</span>
                </button>

                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    tvAudio.playFocusTick();
                    setImportError(null);
                    setShowPasteImport((v) => !v);
                  }}
                  className={`tv-focusable flex items-center justify-center gap-2 rounded-full border py-2.5 px-4 text-[14px] font-medium transition-colors whitespace-nowrap ${
                    showPasteImport
                      ? 'bg-dark-surface-bright border-focus-ring text-focus-ring'
                      : 'bg-dark-surface-container-high border-dark-outline-variant text-focus-ring hover:border-focus-ring'
                  }`}
                >
                  <FileJson className="w-4 h-4 shrink-0" />
                  <span>Paste JSON</span>
                </button>
              </div>

              {showPasteImport && (
                <form
                  onSubmit={handlePasteImportSubmit}
                  className="rounded-xl bg-dark-surface-container-low border border-dark-outline-variant/70 p-3.5 flex flex-col gap-3 mt-1"
                >
                  <textarea
                    rows={5}
                    value={pasteJsonDraft}
                    onChange={(e) => {
                      setPasteJsonDraft(e.target.value);
                      if (importError) setImportError(null);
                    }}
                    placeholder='Paste exported MN TV JSON here (e.g. {"settings": {...}, "customRows": [...]})'
                    className="w-full rounded-lg bg-dark-surface-container border border-dark-outline-variant px-3 py-2 font-mono text-[12px] text-focus-ring placeholder:text-dark-outline focus:border-focus-ring outline-none resize-y"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => {
                        setShowPasteImport(false);
                        setPasteJsonDraft('');
                        setImportError(null);
                      }}
                      className="tv-focusable rounded-full bg-dark-surface-container-high border border-dark-outline-variant px-4 py-1.5 text-[13px] font-medium text-dark-on-surface-variant hover:text-focus-ring"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      data-tv-focusable="true"
                      disabled={!pasteJsonDraft.trim()}
                      className="tv-focusable rounded-full bg-pill-active text-on-pill-active px-4 py-1.5 text-[13px] font-semibold disabled:opacity-40"
                    >
                      Apply Backup
                    </button>
                  </div>
                </form>
              )}

              {importError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl bg-dark-error-container/60 border border-dark-error/40 px-3.5 py-2.5 text-[13px] text-dark-on-error-container"
                >
                  <AlertCircle className="w-4 h-4 text-dark-error shrink-0 mt-0.5" />
                  <span>{importError}</span>
                </div>
              )}
            </div>

            {/* Android TV Box Quick Controls */}
            <div className="border-t border-dark-outline-variant/60 pt-4 flex flex-col gap-2.5">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-dark-outline">
                Receiver Controls
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    tvAudio.playSelect();
                    if (!openDeviceSettings()) onNotify('Android Settings available on TV');
                  }}
                  className="tv-focusable flex items-center justify-center gap-2 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-focus-ring py-2.5 px-4 text-[13px] font-medium hover:border-focus-ring transition-colors whitespace-nowrap"
                >
                  <Settings className="w-4 h-4 shrink-0" />
                  <span>Android TV Settings</span>
                </button>
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    tvAudio.playSelect();
                    if (!openWifiSettings()) onNotify('Wi-Fi Settings available on TV');
                  }}
                  className="tv-focusable flex items-center justify-center gap-2 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-focus-ring py-2.5 px-4 text-[13px] font-medium hover:border-focus-ring transition-colors whitespace-nowrap"
                >
                  <Wifi className="w-4 h-4 shrink-0" />
                  <span>Wi-Fi & Network</span>
                </button>
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    tvAudio.playSelect();
                    if (!openDefaultHomeSettings()) onNotify('Home Settings available on TV');
                  }}
                  className="tv-focusable flex items-center justify-center gap-2 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-focus-ring py-2.5 px-4 text-[13px] font-medium hover:border-focus-ring transition-colors whitespace-nowrap"
                >
                  <Home className="w-4 h-4 shrink-0" />
                  <span>Default Home App</span>
                </button>
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    tvAudio.playSelect();
                    onOpenSheetChange(null);
                    onOpenPowerMenu();
                  }}
                  className="tv-focusable flex items-center justify-center gap-2 rounded-full bg-dark-error-container/70 border border-dark-error/40 text-focus-ring py-2.5 px-4 text-[13px] font-medium hover:border-dark-error transition-colors whitespace-nowrap"
                >
                  <Power className="w-4 h-4 text-dark-error shrink-0" />
                  <span>Power / Turn Off</span>
                </button>
              </div>
              {(() => {
                const info = getSystemInfo();
                return (
                  <div className="rounded-xl bg-dark-surface-container-low border border-dark-outline-variant/50 px-3.5 py-2.5 text-[12px] text-dark-on-surface-variant flex flex-wrap items-center justify-between gap-2 tabular-nums">
                    <span>
                      {info.model} · Android {info.androidVersion}
                    </span>
                    <span>
                      MN TV v{info.versionName}
                      {info.ip ? ` · ${info.ip}` : ''}
                      {info.rootAvailable ? ' · Root' : ''}
                    </span>
                  </div>
                );
              })()}
            </div>

            {/* Reset Controls */}
            <div className="border-t border-dark-outline-variant/60 pt-4">
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => {
                  tvAudio.playSelect();
                  onResetDefaults();
                  onOpenSheetChange(null);
                  onNotify('MN TV restored to default settings');
                }}
                className="tv-focusable w-full flex items-center justify-center gap-2 rounded-full bg-dark-error-container text-dark-on-error-container py-2.5 text-[14px] font-medium hover:opacity-90 transition-opacity"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset to Defaults</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
