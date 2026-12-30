import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  AppTile,
  AvatarTone,
  CustomHomeRow,
  HouseholdProfile,
  LauncherSettings,
  MediaItem,
  NavTab,
  RowGenreFilter,
  RowTypeFilter,
} from './types/tv';
import {
  ALL_APPS,
  DEFAULT_APP_ORDER_IDS,
  DEFAULT_CUSTOM_ROWS,
  DEFAULT_PROFILES,
  DEFAULT_SETTINGS,
  INITIAL_MEDIA,
} from './data/catalog';
import { auth, googleProvider } from './firebase';
import {
  deleteCloudCustomRow,
  deleteCloudProfile,
  loadCloudAccountData,
  saveCloudCustomRow,
  saveCloudProfile,
  saveUserLauncherConfig,
} from './services/cloudSync';
import {
  getCachedNuvioCatalog,
  getInstalledApps,
  getNetworkStatus,
  isAndroidTv,
  launchApp,
  NetworkStatus,
  NuvioCatalogPayload,
  openDeviceSettings,
  openWifiSettings,
  performPowerAction,
  requestNuvioSync,
} from './services/androidBridge';
import { useSpatialNavigation } from './hooks/useSpatialNavigation';
import { tvAudio } from './utils/tvAudio';
import { TopNav } from './components/TopNav';
import { HomeView } from './components/HomeView';
import { AppsView } from './components/AppsView';
import { LibraryView } from './components/LibraryView';
import { CustomizeSheetType, CustomizeView } from './components/CustomizeView';
import { SearchOverlay } from './components/SearchOverlay';
import { MediaModal } from './components/MediaModal';
import { AppLaunchModal } from './components/AppLaunchModal';
import { ProfileSwitcherModal } from './components/ProfileSwitcherModal';
import { PowerMenuModal } from './components/PowerMenuModal';
import { HeroBackdrop } from './components/HeroBackdrop';
import { ParsedBackupResult } from './utils/configBackup';

const STORAGE_KEY = 'mn_tv_state_v3';
const TAB_ORDER: NavTab[] = ['home', 'apps', 'library', 'customize'];
const PREFERRED_PIN_IDS = [
  'nuvio',
  'netflix',
  'vlc',
  'youtube',
  'media-center',
  'chrome',
  'play-store',
  'appstore',
  'dlna',
  'wifidisplay',
];

interface PersistedStateV3 {
  settings: LauncherSettings;
  profiles: HouseholdProfile[];
  customRows: CustomHomeRow[];
}

function hydrateProfileAvatars(profiles: HouseholdProfile[]): HouseholdProfile[] {
  const defaultMap = new Map(DEFAULT_PROFILES.map((p) => [p.id, p.avatarId]));
  return profiles.map((p) =>
    p.avatarId ? p : { ...p, avatarId: defaultMap.get(p.id) ?? 'hats-felix' }
  );
}

function loadPersistedState(): PersistedStateV3 | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedStateV3>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      profiles:
        Array.isArray(parsed.profiles) && parsed.profiles.length > 0
          ? hydrateProfileAvatars(parsed.profiles)
          : DEFAULT_PROFILES,
      customRows: Array.isArray(parsed.customRows) ? parsed.customRows : DEFAULT_CUSTOM_ROWS,
    };
  } catch {
    return null;
  }
}

function formatSyncTime(): string {
  return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function formatTimeLeft(durationMinutes: number, progress: number): string {
  const remMins = Math.max(0, Math.round(durationMinutes * (1 - progress / 100)));
  const h = Math.floor(remMins / 60);
  const m = remMins % 60;
  return h > 0 ? `${h}h ${m}m left` : `${m}m left`;
}

function slugifyId(prefix: string, name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${slug || 'item'}-${suffix}`;
}

function buildMediaFromNuvioPayload(payload: NuvioCatalogPayload | null): MediaItem[] | null {
  if (!payload) return null;
  const byId = new Map<string, MediaItem>();

  const upsert = (item: MediaItem, flags: Partial<MediaItem>) => {
    if (!item || !item.id || !item.title) return;
    const existing = byId.get(item.id);
    if (existing) {
      byId.set(item.id, {
        ...existing,
        ...flags,
        image: existing.image || item.image,
        posterUrl: existing.posterUrl || item.posterUrl,
        logoUrl: existing.logoUrl || item.logoUrl,
        progress:
          typeof flags.progress === 'number' && flags.progress > 0
            ? flags.progress
            : existing.progress,
        timeLeft: flags.timeLeft || existing.timeLeft,
        episode: flags.episode || existing.episode,
        deepLinkUri: existing.deepLinkUri || item.deepLinkUri,
      });
    } else {
      byId.set(item.id, { ...item, ...flags });
    }
  };

  (payload.hero ?? []).forEach((item) => upsert(item, { heroSlide: true }));
  (payload.trendingSeries ?? []).forEach((item) => upsert(item, { inTrending: true }));
  (payload.trendingMovies ?? []).forEach((item) => upsert(item, { inLibraryMovies: true }));
  (payload.continueWatching ?? []).forEach((item) =>
    upsert(item, { inContinueWatching: true, progress: item.progress ?? 0, timeLeft: item.timeLeft, episode: item.episode })
  );
  (payload.library ?? []).forEach((item) =>
    upsert(item, { inWatchLater: true, inLibraryMovies: item.type === 'movie' })
  );

  const list = Array.from(byId.values());
  return list.length >= 3 ? list : null;
}

export default function App() {
  const initialPersisted = useMemo(() => loadPersistedState(), []);
  const runningOnTv = useMemo(() => isAndroidTv(), []);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [exitingTab, setExitingTab] = useState<NavTab | null>(null);
  const exitTimerRef = useRef<number | null>(null);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isPowerMenuOpen, setIsPowerMenuOpen] = useState(false);
  const [profileModalInitialEditId, setProfileModalInitialEditId] = useState<string | null>(null);
  const [customizeSheet, setCustomizeSheet] = useState<CustomizeSheetType>(null);
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
  const [selectedApp, setSelectedApp] = useState<AppTile | null>(null);

  // Real installed apps (populated dynamically on Android TV)
  const [apps, setApps] = useState<AppTile[]>(() => {
    const tvApps = getInstalledApps();
    return tvApps && tvApps.length > 0 ? tvApps : ALL_APPS;
  });

  // Live network state
  const [networkStatus, setNetworkStatus] = useState<NetworkStatus>(() => getNetworkStatus());

  // Live Nuvio Cloud / catalog media
  const [baseMedia, setBaseMedia] = useState<MediaItem[]>(() => {
    const cached = getCachedNuvioCatalog();
    return buildMediaFromNuvioPayload(cached) ?? INITIAL_MEDIA;
  });
  const [nuvioSyncStatus, setNuvioSyncStatus] = useState<string | undefined>(() => {
    const cached = getCachedNuvioCatalog();
    if (!cached) return undefined;
    return cached.cwCount || cached.libCount
      ? `Synced · ${cached.cwCount} watching · ${cached.libCount} saved`
      : 'Local Nuvio catalog ready';
  });
  const [nuvioSynced, setNuvioSynced] = useState<boolean>(() => {
    const cached = getCachedNuvioCatalog();
    return Boolean(cached && (cached.cwCount > 0 || cached.libCount > 0));
  });

  // Sleep Timer & Standby mode
  const [sleepTimerEndMs, setSleepTimerEndMs] = useState<number | null>(null);
  const [sleepTimerRemainingSec, setSleepTimerRemainingSec] = useState<number | null>(null);
  const [isStandby, setIsStandby] = useState(false);
  const [standbyClock, setStandbyClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  );

  // Optional Firebase Auth & Cloud Sync state
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const cloudHydratedRef = useRef(false);
  const parentEnsuredUidRef = useRef<string | null>(null);
  const settingsSyncTimerRef = useRef<number | null>(null);
  const profileSyncTimerRef = useRef<number | null>(null);

  // Core launcher state
  const [settings, setSettings] = useState<LauncherSettings>(() => {
    if (initialPersisted) return initialPersisted.settings;
    if (runningOnTv) {
      const tvApps = getInstalledApps() ?? [];
      const availableIds = tvApps.map((a) => a.id);
      const preferredPins = PREFERRED_PIN_IDS.filter((id) => availableIds.includes(id));
      const fallbackPins = availableIds.slice(0, 7);
      return {
        ...DEFAULT_SETTINGS,
        pinnedAppIds: preferredPins.length > 0 ? preferredPins.slice(0, 7) : fallbackPins,
        appOrderIds: availableIds.length > 0 ? availableIds : DEFAULT_APP_ORDER_IDS,
      };
    }
    return DEFAULT_SETTINGS;
  });
  const [profiles, setProfiles] = useState<HouseholdProfile[]>(() =>
    initialPersisted ? initialPersisted.profiles : DEFAULT_PROFILES
  );
  const [customRows, setCustomRows] = useState<CustomHomeRow[]>(() =>
    initialPersisted ? initialPersisted.customRows : DEFAULT_CUSTOM_ROWS
  );

  const settingsRef = useRef(settings);
  const profilesRef = useRef(profiles);
  const customRowsRef = useRef(customRows);
  settingsRef.current = settings;
  profilesRef.current = profiles;
  customRowsRef.current = customRows;

  // Dual-layer Hero Backdrop state
  const [heroBackdropItem, setHeroBackdropItem] = useState<MediaItem | null>(
    () => baseMedia[0] ?? INITIAL_MEDIA[0]
  );
  const heroBackdropRef = useRef<MediaItem | null>(baseMedia[0] ?? INITIAL_MEDIA[0]);
  const [prevBackdropItem, setPrevBackdropItem] = useState<MediaItem | null>(null);
  const backdropTimerRef = useRef<number | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Refresh apps + network status on foreground resume & subscribe to Nuvio updates
  useEffect(() => {
    const refreshSystem = () => {
      const tvApps = getInstalledApps();
      if (tvApps && tvApps.length > 0) {
        setApps(tvApps);
      }
      setNetworkStatus(getNetworkStatus());
    };

    window.__mntvOnResume = () => {
      refreshSystem();
    };
    window.__mntvNuvioUpdated = (rawJson: string) => {
      try {
        const parsed = JSON.parse(rawJson) as NuvioCatalogPayload;
        const hydrated = buildMediaFromNuvioPayload(parsed);
        if (hydrated) {
          setBaseMedia(hydrated);
        }
        if (parsed.cwCount || parsed.libCount) {
          setNuvioSynced(true);
          setNuvioSyncStatus(`Synced · ${parsed.cwCount} watching · ${parsed.libCount} saved`);
        }
        setSettings((prev) => ({ ...prev, lastSyncedAt: formatSyncTime() }));
      } catch (err) {
        console.warn('__mntvNuvioUpdated parse error:', err);
      } finally {
        setIsSyncingCloud(false);
      }
    };
    window.__mntvOpenPowerMenu = () => setIsPowerMenuOpen(true);
    window.__mntvOpenSettings = () => {
      if (!openDeviceSettings()) {
        setActiveTab('customize');
        setCustomizeSheet('backup');
      }
    };

    if (runningOnTv) {
      requestNuvioSync();
    }

    const netTimer = window.setInterval(() => {
      if (document.hidden) return;
      setNetworkStatus(getNetworkStatus());
    }, 30000);

    return () => {
      window.clearInterval(netTimer);
      window.__mntvOnResume = undefined;
      window.__mntvNuvioUpdated = undefined;
      window.__mntvOpenPowerMenu = undefined;
      window.__mntvOpenSettings = undefined;
    };
  }, [runningOnTv]);

  // Set or cancel Sleep Timer
  const handleSetSleepTimer = useCallback(
    (minutes: number | null) => {
      if (minutes === null) {
        setSleepTimerEndMs(null);
        setSleepTimerRemainingSec(null);
        showToast('Sleep timer turned off');
        return;
      }
      const endMs = Date.now() + minutes * 60 * 1000;
      setSleepTimerEndMs(endMs);
      setSleepTimerRemainingSec(minutes * 60);
      showToast(`Sleep timer set for ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`);
    },
    [showToast]
  );

  // Live 1-second Sleep Timer countdown -> powers off cleanly on TV or OLED standby on web
  useEffect(() => {
    if (sleepTimerEndMs === null) {
      setSleepTimerRemainingSec(null);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((sleepTimerEndMs - Date.now()) / 1000));
      setSleepTimerRemainingSec(rem);
      if (rem <= 0) {
        setSleepTimerEndMs(null);
        setSleepTimerRemainingSec(null);
        setSelectedMediaId(null);
        setSelectedApp(null);
        setIsSearchOpen(false);
        setCustomizeSheet(null);
        setIsProfileModalOpen(false);
        setIsPowerMenuOpen(false);
        if (runningOnTv) {
          performPowerAction('poweroff');
        } else {
          setIsStandby(true);
        }
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [runningOnTv, sleepTimerEndMs]);

  // Standby clock update & wake-on-any-key handler
  useEffect(() => {
    if (!isStandby) return;
    const updateClock = () =>
      setStandbyClock(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
    updateClock();
    const clockTimer = window.setInterval(updateClock, 15000);
    const wake = (e: KeyboardEvent) => {
      e.preventDefault();
      tvAudio.playSelect();
      setIsStandby(false);
    };
    window.addEventListener('keydown', wake);
    return () => {
      window.clearInterval(clockTimer);
      window.removeEventListener('keydown', wake);
    };
  }, [isStandby]);

  const activeProfile = useMemo(() => {
    return profiles.find((p) => p.id === settings.activeProfileId) ?? profiles[0] ?? DEFAULT_PROFILES[0];
  }, [profiles, settings.activeProfileId]);

  const effectiveMedia = useMemo<MediaItem[]>(() => {
    const base = activeProfile.isKids
      ? baseMedia.filter((item) => item.isKidsFriendly)
      : baseMedia;
    const pool = base.length > 0 ? base : baseMedia;

    return pool.map((item) => {
      const savedProgress = activeProfile.progressMap[item.id];
      const hasSavedProgress = typeof savedProgress === 'number';
      const progress = hasSavedProgress ? savedProgress : item.progress ?? 0;
      const inWatchLater = Boolean(item.inWatchLater || activeProfile.watchLaterIds.includes(item.id));
      const inContinueWatching = Boolean(
        item.inContinueWatching || (hasSavedProgress && progress > 0 && progress < 100)
      );
      return {
        ...item,
        inWatchLater,
        progress,
        timeLeft:
          item.timeLeft || (hasSavedProgress ? formatTimeLeft(item.durationMinutes, progress) : undefined),
        inContinueWatching,
      };
    });
  }, [activeProfile, baseMedia]);

  const visibleApps = useMemo(() => {
    return apps.filter((a) => !settings.hiddenAppIds.includes(a.id));
  }, [apps, settings.hiddenAppIds]);

  useEffect(() => {
    tvAudio.setEnabled(settings.uiSoundsEnabled);
  }, [settings.uiSoundsEnabled]);

  useEffect(() => {
    try {
      const payload: PersistedStateV3 = { settings, profiles, customRows };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings, profiles, customRows]);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
      if (backdropTimerRef.current) window.clearTimeout(backdropTimerRef.current);
      if (settingsSyncTimerRef.current) window.clearTimeout(settingsSyncTimerRef.current);
      if (profileSyncTimerRef.current) window.clearTimeout(profileSyncTimerRef.current);
    };
  }, []);

  const ensureCloudParent = useCallback(async (uid: string, currentSettings: LauncherSettings) => {
    if (parentEnsuredUidRef.current === uid || !auth) return;
    await saveUserLauncherConfig(uid, currentSettings);
    parentEnsuredUidRef.current = uid;
  }, []);

  const pushAllToCloud = useCallback(
    async (
      uid: string,
      currentSettings: LauncherSettings,
      currentProfiles: HouseholdProfile[],
      currentRows: CustomHomeRow[]
    ) => {
      if (!auth) return;
      await saveUserLauncherConfig(uid, currentSettings);
      parentEnsuredUidRef.current = uid;
      await Promise.all([
        ...currentProfiles.map((p) => saveCloudProfile(uid, p)),
        ...currentRows.map((r) => saveCloudCustomRow(uid, r)),
      ]);
      const syncLabel = formatSyncTime();
      setSettings((prev) => ({ ...prev, lastSyncedAt: syncLabel }));
    },
    []
  );

  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        cloudHydratedRef.current = false;
        parentEnsuredUidRef.current = null;
        return;
      }
      setIsSyncingCloud(true);
      try {
        const cloud = await loadCloudAccountData(nextUser.uid);
        if (cloud) {
          parentEnsuredUidRef.current = nextUser.uid;
          setSettings((prev) => ({
            ...DEFAULT_SETTINGS,
            ...prev,
            ...cloud.settings,
            pinnedAppIds:
              cloud.settings.pinnedAppIds && cloud.settings.pinnedAppIds.length > 0
                ? cloud.settings.pinnedAppIds
                : prev.pinnedAppIds,
            appOrderIds:
              cloud.settings.appOrderIds && cloud.settings.appOrderIds.length > 0
                ? cloud.settings.appOrderIds
                : prev.appOrderIds,
            lastSyncedAt: formatSyncTime(),
          }));
          if (cloud.profiles.length > 0) setProfiles(hydrateProfileAvatars(cloud.profiles));
          if (cloud.customRows.length > 0) setCustomRows(cloud.customRows);
        } else {
          await pushAllToCloud(
            nextUser.uid,
            settingsRef.current,
            profilesRef.current,
            customRowsRef.current
          );
        }
        cloudHydratedRef.current = true;
      } catch (err) {
        console.warn('Cloud hydration skipped:', err);
      } finally {
        setIsSyncingCloud(false);
      }
    });
    return () => unsub();
  }, [pushAllToCloud]);

  const scheduleSettingsCloudSync = useCallback(
    (nextSettings: LauncherSettings) => {
      if (!user || !cloudHydratedRef.current) return;
      if (settingsSyncTimerRef.current) window.clearTimeout(settingsSyncTimerRef.current);
      const uid = user.uid;
      settingsSyncTimerRef.current = window.setTimeout(async () => {
        setIsSyncingCloud(true);
        try {
          await saveUserLauncherConfig(uid, nextSettings);
          parentEnsuredUidRef.current = uid;
          setSettings((prev) => ({ ...prev, lastSyncedAt: formatSyncTime() }));
        } catch (err) {
          console.error('Settings sync failed:', err);
        } finally {
          setIsSyncingCloud(false);
        }
      }, 1200);
    },
    [user]
  );

  const scheduleProfileCloudSync = useCallback(
    (profile: HouseholdProfile) => {
      if (!user || !cloudHydratedRef.current) return;
      if (profileSyncTimerRef.current) window.clearTimeout(profileSyncTimerRef.current);
      const uid = user.uid;
      profileSyncTimerRef.current = window.setTimeout(async () => {
        setIsSyncingCloud(true);
        try {
          await ensureCloudParent(uid, settingsRef.current);
          await saveCloudProfile(uid, profile);
          setSettings((prev) => ({ ...prev, lastSyncedAt: formatSyncTime() }));
        } catch (err) {
          console.error('Profile sync failed:', err);
        } finally {
          setIsSyncingCloud(false);
        }
      }, 1300);
    },
    [ensureCloudParent, user]
  );

  const handleSelectTab = useCallback(
    (nextTab: NavTab) => {
      if (nextTab === activeTab) return;
      tvAudio.playTabSwitch();
      setCustomizeSheet(null);
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
      setExitingTab(activeTab);
      setActiveTab(nextTab);
      window.scrollTo(0, 0);
      window.requestAnimationFrame(() => {
        const active = document.activeElement as HTMLElement | null;
        if (!active || !active.closest('[data-tv-section="header"]')) {
          const tabEl = document.querySelector<HTMLElement>(
            `[data-tv-section="header"] [aria-current="page"]`
          );
          tabEl?.focus({ preventScroll: true });
        }
      });
      exitTimerRef.current = window.setTimeout(() => {
        setExitingTab(null);
      }, 280);
    },
    [activeTab]
  );

  const handleHeroBackdropChange = useCallback((nextItem: MediaItem | null) => {
    const current = heroBackdropRef.current;
    if (current?.id === nextItem?.id) return;
    heroBackdropRef.current = nextItem;
    if (current) {
      setPrevBackdropItem(current);
      if (backdropTimerRef.current) window.clearTimeout(backdropTimerRef.current);
      backdropTimerRef.current = window.setTimeout(() => {
        setPrevBackdropItem(null);
      }, 480);
    }
    setHeroBackdropItem(nextItem);
  }, []);

  const handleUpdateSettings = useCallback(
    (patch: Partial<LauncherSettings>) => {
      const next = { ...settingsRef.current, ...patch };
      setSettings(next);
      scheduleSettingsCloudSync(next);
    },
    [scheduleSettingsCloudSync]
  );

  const handleLaunchOrOpenApp = useCallback(
    (app: AppTile) => {
      if (runningOnTv) {
        const ok = launchApp(app.packageId);
        if (!ok) {
          setSelectedApp(app);
          showToast(`Could not launch ${app.name}`);
        }
      } else {
        setSelectedApp(app);
      }
    },
    [runningOnTv, showToast]
  );

  const handleResetDefaults = useCallback(() => {
    const tvApps = getInstalledApps();
    const availableIds = tvApps && tvApps.length > 0 ? tvApps.map((a) => a.id) : DEFAULT_APP_ORDER_IDS;
    const preferredPins = PREFERRED_PIN_IDS.filter((id) => availableIds.includes(id));
    const resetSettings: LauncherSettings = {
      ...DEFAULT_SETTINGS,
      pinnedAppIds:
        runningOnTv && preferredPins.length > 0
          ? preferredPins.slice(0, 7)
          : DEFAULT_SETTINGS.pinnedAppIds,
      appOrderIds: runningOnTv ? availableIds : DEFAULT_APP_ORDER_IDS,
    };
    setSettings(resetSettings);
    setProfiles(DEFAULT_PROFILES);
    setCustomRows(DEFAULT_CUSTOM_ROWS);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    if (user && cloudHydratedRef.current) {
      void pushAllToCloud(user.uid, resetSettings, DEFAULT_PROFILES, DEFAULT_CUSTOM_ROWS).catch(
        (err) => console.error('Reset cloud push failed:', err)
      );
    }
  }, [pushAllToCloud, runningOnTv, user]);

  const handleToggleWatchLater = useCallback(
    (mediaId: string) => {
      const target = baseMedia.find((item) => item.id === mediaId);
      if (!target) return;
      const currentProf =
        profilesRef.current.find((p) => p.id === settingsRef.current.activeProfileId) ??
        profilesRef.current[0];
      if (!currentProf) return;
      const exists = currentProf.watchLaterIds.includes(mediaId);
      const updatedProfile: HouseholdProfile = {
        ...currentProf,
        watchLaterIds: exists
          ? currentProf.watchLaterIds.filter((id) => id !== mediaId)
          : [...currentProf.watchLaterIds, mediaId],
      };
      setProfiles((prev) => prev.map((p) => (p.id === updatedProfile.id ? updatedProfile : p)));
      scheduleProfileCloudSync(updatedProfile);
      showToast(
        exists
          ? `Removed "${target.title}" from ${currentProf.name}'s Watch Later`
          : `Saved "${target.title}" to ${currentProf.name}'s Watch Later`
      );
    },
    [baseMedia, scheduleProfileCloudSync, showToast]
  );

  const handleUpdateProgress = useCallback(
    (mediaId: string, progress: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(progress)));
      const currentProf =
        profilesRef.current.find((p) => p.id === settingsRef.current.activeProfileId) ??
        profilesRef.current[0];
      if (!currentProf || currentProf.progressMap[mediaId] === clamped) return;
      const updatedProfile: HouseholdProfile = {
        ...currentProf,
        progressMap: { ...currentProf.progressMap, [mediaId]: clamped },
      };
      setProfiles((prev) => prev.map((p) => (p.id === updatedProfile.id ? updatedProfile : p)));
      scheduleProfileCloudSync(updatedProfile);
    },
    [scheduleProfileCloudSync]
  );

  const handleToggleWatched = useCallback(
    (mediaId: string) => {
      const target = baseMedia.find((item) => item.id === mediaId);
      const currentProf =
        profilesRef.current.find((p) => p.id === settingsRef.current.activeProfileId) ??
        profilesRef.current[0];
      if (!currentProf) return;
      const isAlreadyWatched = (currentProf.progressMap[mediaId] ?? 0) >= 100;
      const nextProgressMap = { ...currentProf.progressMap };
      if (isAlreadyWatched) delete nextProgressMap[mediaId];
      else nextProgressMap[mediaId] = 100;
      const updatedProfile: HouseholdProfile = { ...currentProf, progressMap: nextProgressMap };
      setProfiles((prev) => prev.map((p) => (p.id === updatedProfile.id ? updatedProfile : p)));
      scheduleProfileCloudSync(updatedProfile);
      if (target) {
        showToast(
          isAlreadyWatched
            ? `Marked "${target.title}" as unwatched`
            : `Marked "${target.title}" as watched`
        );
      }
    },
    [baseMedia, scheduleProfileCloudSync, showToast]
  );

  const handleRemoveContinueWatching = useCallback(
    (mediaId: string) => {
      const target = baseMedia.find((item) => item.id === mediaId);
      const currentProf =
        profilesRef.current.find((p) => p.id === settingsRef.current.activeProfileId) ??
        profilesRef.current[0];
      if (!currentProf) return;
      const nextProgressMap = { ...currentProf.progressMap };
      delete nextProgressMap[mediaId];
      const updatedProfile: HouseholdProfile = { ...currentProf, progressMap: nextProgressMap };
      setProfiles((prev) => prev.map((p) => (p.id === updatedProfile.id ? updatedProfile : p)));
      setBaseMedia((prev) =>
        prev.map((m) => (m.id === mediaId ? { ...m, inContinueWatching: false, progress: 0 } : m))
      );
      scheduleProfileCloudSync(updatedProfile);
      if (target) showToast(`Removed "${target.title}" from Continue Watching`);
    },
    [baseMedia, scheduleProfileCloudSync, showToast]
  );

  const handleImportConfig = useCallback(
    (imported: ParsedBackupResult) => {
      const nextProfiles = imported.profiles ?? profilesRef.current;
      const nextSettings: LauncherSettings = {
        ...imported.settings,
        activeProfileId: nextProfiles.some((p) => p.id === imported.settings.activeProfileId)
          ? imported.settings.activeProfileId
          : nextProfiles[0]?.id ?? DEFAULT_PROFILES[0].id,
      };
      setSettings(nextSettings);
      setCustomRows(imported.customRows);
      if (imported.profiles) setProfiles(imported.profiles);
      showToast(imported.summary);
      if (user && cloudHydratedRef.current) {
        setIsSyncingCloud(true);
        void pushAllToCloud(user.uid, nextSettings, nextProfiles, imported.customRows)
          .catch((err) => console.error('Import cloud sync failed:', err))
          .finally(() => setIsSyncingCloud(false));
      }
    },
    [pushAllToCloud, showToast, user]
  );

  const handleTogglePinApp = useCallback(
    (appId: string) => {
      const app = apps.find((a) => a.id === appId);
      const curr = settingsRef.current;
      const isPinned = curr.pinnedAppIds.includes(appId);
      const nextPinned = isPinned
        ? curr.pinnedAppIds.filter((id) => id !== appId)
        : [...curr.pinnedAppIds, appId];
      const nextSettings: LauncherSettings = {
        ...curr,
        pinnedAppIds: nextPinned,
        hiddenAppIds: isPinned ? curr.hiddenAppIds : curr.hiddenAppIds.filter((id) => id !== appId),
      };
      setSettings(nextSettings);
      scheduleSettingsCloudSync(nextSettings);
      if (app) showToast(isPinned ? `Unpinned ${app.name} from Home` : `Pinned ${app.name} to Home`);
    },
    [apps, scheduleSettingsCloudSync, showToast]
  );

  const handleMovePinnedApp = useCallback(
    (appId: string, direction: -1 | 1) => {
      const curr = settingsRef.current;
      const visiblePinned = curr.pinnedAppIds.filter((id) => !curr.hiddenAppIds.includes(id));
      const idx = visiblePinned.indexOf(appId);
      if (idx === -1) return;
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= visiblePinned.length) return;
      const nextVisible = [...visiblePinned];
      const [moved] = nextVisible.splice(idx, 1);
      nextVisible.splice(targetIdx, 0, moved);
      const hiddenPinned = curr.pinnedAppIds.filter((id) => curr.hiddenAppIds.includes(id));
      const nextSettings: LauncherSettings = {
        ...curr,
        pinnedAppIds: [...nextVisible, ...hiddenPinned],
      };
      setSettings(nextSettings);
      scheduleSettingsCloudSync(nextSettings);
    },
    [scheduleSettingsCloudSync]
  );

  const handleMoveApp = useCallback(
    (appId: string, direction: -1 | 1) => {
      const curr = settingsRef.current;
      const baseOrder =
        curr.appOrderIds.length > 0 ? [...curr.appOrderIds] : apps.map((a) => a.id);
      apps.forEach((a) => {
        if (!baseOrder.includes(a.id)) baseOrder.push(a.id);
      });
      const visibleOrder = baseOrder.filter((id) => !curr.hiddenAppIds.includes(id));
      const idx = visibleOrder.indexOf(appId);
      if (idx === -1) return;
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= visibleOrder.length) return;
      const nextVisible = [...visibleOrder];
      const [moved] = nextVisible.splice(idx, 1);
      nextVisible.splice(targetIdx, 0, moved);
      const hiddenIds = baseOrder.filter((id) => curr.hiddenAppIds.includes(id));
      const nextSettings: LauncherSettings = {
        ...curr,
        appOrderIds: [...nextVisible, ...hiddenIds],
      };
      setSettings(nextSettings);
      scheduleSettingsCloudSync(nextSettings);
    },
    [apps, scheduleSettingsCloudSync]
  );

  const handleToggleHideApp = useCallback(
    (appId: string) => {
      const app = apps.find((a) => a.id === appId);
      const curr = settingsRef.current;
      const isHidden = curr.hiddenAppIds.includes(appId);
      const nextHidden = isHidden
        ? curr.hiddenAppIds.filter((id) => id !== appId)
        : [...curr.hiddenAppIds, appId];
      const nextSettings: LauncherSettings = { ...curr, hiddenAppIds: nextHidden };
      setSettings(nextSettings);
      scheduleSettingsCloudSync(nextSettings);
      if (app) showToast(isHidden ? `Restored ${app.name} to launcher` : `Hid ${app.name} from launcher`);
    },
    [apps, scheduleSettingsCloudSync, showToast]
  );

  const handleSelectProfile = useCallback(
    (profileId: string) => {
      const target = profilesRef.current.find((p) => p.id === profileId);
      if (!target) return;
      const nextSettings: LauncherSettings = { ...settingsRef.current, activeProfileId: profileId };
      setSettings(nextSettings);
      scheduleSettingsCloudSync(nextSettings);
      setIsProfileModalOpen(false);
      showToast(target.isKids ? `Switched to ${target.name} (Kids mode)` : `Switched to ${target.name}`);
    },
    [scheduleSettingsCloudSync, showToast]
  );

  const handleCreateProfile = useCallback(
    (name: string, avatarId: string, avatarTone: AvatarTone, isKids: boolean) => {
      if (profilesRef.current.length >= 6) {
        showToast('Maximum of 6 household profiles reached');
        return;
      }
      const newProfile: HouseholdProfile = {
        id: slugifyId('profile', name),
        name,
        avatarId,
        avatarTone,
        isKids,
        watchLaterIds: [],
        progressMap: {},
      };
      setProfiles((prev) => [...prev, newProfile]);
      setSettings((prev) => ({ ...prev, activeProfileId: newProfile.id }));
      showToast(`Created profile "${name}"`);
    },
    [showToast]
  );

  const handleUpdateProfile = useCallback(
    (
      profileId: string,
      updates: { name: string; avatarId: string; avatarTone: AvatarTone; isKids: boolean }
    ) => {
      setProfiles((prev) =>
        prev.map((p) => (p.id === profileId ? { ...p, ...updates } : p))
      );
      showToast(`Updated profile "${updates.name}"`);
    },
    [showToast]
  );

  const handleDeleteProfile = useCallback(
    (profileId: string) => {
      if (profilesRef.current.length <= 1) return;
      const target = profilesRef.current.find((p) => p.id === profileId);
      const remaining = profilesRef.current.filter((p) => p.id !== profileId);
      setProfiles(remaining);
      if (settingsRef.current.activeProfileId === profileId) {
        setSettings((prev) => ({ ...prev, activeProfileId: remaining[0].id }));
      }
      if (target) showToast(`Removed profile "${target.name}"`);
    },
    [showToast]
  );

  const handleAddCustomRow = useCallback(
    (title: string, filterGenre: RowGenreFilter, filterType: RowTypeFilter) => {
      if (customRowsRef.current.length >= 6) {
        showToast('Maximum of 6 custom Home rows reached');
        return;
      }
      const nextOrder =
        customRowsRef.current.reduce((max, r) => Math.max(max, r.order), -1) + 1;
      const newRow: CustomHomeRow = {
        id: slugifyId('row', title),
        title,
        filterGenre,
        filterType,
        enabled: true,
        order: nextOrder,
      };
      setCustomRows((prev) => [...prev, newRow]);
      showToast(`Added Home row "${title}"`);
    },
    [showToast]
  );

  const handleToggleCustomRow = useCallback((rowId: string) => {
    setCustomRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, enabled: !r.enabled } : r))
    );
  }, []);

  const handleDeleteCustomRow = useCallback(
    (rowId: string) => {
      const target = customRowsRef.current.find((r) => r.id === rowId);
      setCustomRows((prev) => prev.filter((r) => r.id !== rowId));
      if (target) showToast(`Removed Home row "${target.title}"`);
      if (user && cloudHydratedRef.current) {
        void deleteCloudCustomRow(user.uid, rowId).catch(() => {});
      }
    },
    [showToast, user]
  );

  const handleSignInGoogle = useCallback(async () => {
    if (!auth) {
      showToast('Use Nuvio Cloud Sync for TV login');
      return;
    }
    try {
      setIsSyncingCloud(true);
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in — syncing household library');
    } catch {
      showToast('Sign-in unavailable in TV WebView');
      setIsSyncingCloud(false);
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      showToast('Signed out — local profiles remain available');
    } catch {
      // ignore
    }
  }, [showToast]);

  const handleForceCloudSync = useCallback(async () => {
    if (runningOnTv) {
      setIsSyncingCloud(true);
      requestNuvioSync();
      showToast('Syncing Nuvio TV catalog & library...');
      window.setTimeout(() => setIsSyncingCloud(false), 6000);
      return;
    }
    if (!user) {
      setIsProfileModalOpen(true);
      return;
    }
    setIsSyncingCloud(true);
    try {
      await pushAllToCloud(
        user.uid,
        settingsRef.current,
        profilesRef.current,
        customRowsRef.current
      );
      showToast('Synced profiles, rows, and watch history');
    } finally {
      setIsSyncingCloud(false);
    }
  }, [pushAllToCloud, runningOnTv, showToast, user]);

  const selectedMedia = selectedMediaId
    ? effectiveMedia.find((m) => m.id === selectedMediaId) ?? null
    : null;

  const isModalOpen = Boolean(
    isStandby ||
      isPowerMenuOpen ||
      isSearchOpen ||
      isProfileModalOpen ||
      customizeSheet ||
      selectedMedia ||
      selectedApp
  );
  const continueCount = effectiveMedia.filter((m) => m.inContinueWatching).length;

  const handleRemoteBack = useCallback((): boolean => {
    if (isStandby) {
      tvAudio.playSelect();
      setIsStandby(false);
      return true;
    }
    if (isPowerMenuOpen) {
      tvAudio.playSelect();
      setIsPowerMenuOpen(false);
      return true;
    }
    if (customizeSheet) {
      tvAudio.playSelect();
      setCustomizeSheet(null);
      return true;
    }
    if (isProfileModalOpen) {
      tvAudio.playSelect();
      setIsProfileModalOpen(false);
      return true;
    }
    if (isSearchOpen) {
      tvAudio.playSelect();
      setIsSearchOpen(false);
      return true;
    }
    if (selectedMediaId) {
      tvAudio.playSelect();
      setSelectedMediaId(null);
      return true;
    }
    if (selectedApp) {
      tvAudio.playSelect();
      setSelectedApp(null);
      return true;
    }
    if (activeTab !== 'home') {
      handleSelectTab('home');
      return true;
    }
    return false;
  }, [
    activeTab,
    customizeSheet,
    handleSelectTab,
    isPowerMenuOpen,
    isProfileModalOpen,
    isSearchOpen,
    isStandby,
    selectedApp,
    selectedMediaId,
  ]);

  // Expose Back & Home hooks to Android MainActivity
  useEffect(() => {
    window.__mntvOnBack = handleRemoteBack;
    window.__mntvGoHome = () => {
      setIsPowerMenuOpen(false);
      setIsSearchOpen(false);
      setIsProfileModalOpen(false);
      setCustomizeSheet(null);
      setSelectedMediaId(null);
      setSelectedApp(null);
      setIsStandby(false);
      setActiveTab('home');
      setExitingTab(null);
      window.scrollTo(0, 0);
      window.requestAnimationFrame(() => {
        const homeTab = document.querySelector<HTMLElement>(
          `[data-tv-section="header"] [aria-current="page"]`
        );
        homeTab?.focus({ preventScroll: true });
      });
    };
    return () => {
      window.__mntvOnBack = undefined;
      window.__mntvGoHome = undefined;
    };
  }, [handleRemoteBack]);

  useSpatialNavigation({ enabled: !isStandby, onBack: handleRemoteBack });

  useEffect(() => {
    if (isModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '/') {
        e.preventDefault();
        tvAudio.playSelect();
        setIsSearchOpen(true);
      } else if (e.key === ']' || e.key === 'PageDown') {
        e.preventDefault();
        handleSelectTab(TAB_ORDER[(TAB_ORDER.indexOf(activeTab) + 1) % TAB_ORDER.length]);
      } else if (e.key === '[' || e.key === 'PageUp') {
        e.preventDefault();
        handleSelectTab(
          TAB_ORDER[(TAB_ORDER.indexOf(activeTab) - 1 + TAB_ORDER.length) % TAB_ORDER.length]
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab, handleSelectTab, isModalOpen]);

  const showHomeBackdrop = activeTab === 'home' && settings.showHero && Boolean(heroBackdropItem);

  const renderTabContent = (tab: NavTab, isExiting: boolean) => {
    switch (tab) {
      case 'home':
        return (
          <HomeView
            media={effectiveMedia}
            apps={apps}
            customRows={customRows}
            settings={settings}
            isModalOpen={isModalOpen}
            isExiting={isExiting}
            onSelectMedia={(item) => setSelectedMediaId(item.id)}
            onSelectApp={handleLaunchOrOpenApp}
            onMovePinnedApp={handleMovePinnedApp}
            onTogglePinApp={handleTogglePinApp}
            onOpenAppOptions={(app) => setSelectedApp(app)}
            onHeroBackdropChange={handleHeroBackdropChange}
          />
        );
      case 'apps':
        return (
          <AppsView
            apps={apps}
            appOrderIds={settings.appOrderIds}
            pinnedAppIds={settings.pinnedAppIds}
            hiddenAppIds={settings.hiddenAppIds}
            iconStyle={settings.iconStyle}
            isModalOpen={isModalOpen}
            onSelectApp={handleLaunchOrOpenApp}
            onMoveApp={handleMoveApp}
            onTogglePinApp={handleTogglePinApp}
            onToggleHideApp={handleToggleHideApp}
            onOpenAppOptions={(app) => setSelectedApp(app)}
          />
        );
      case 'library':
        return (
          <LibraryView
            media={effectiveMedia}
            activeProfile={activeProfile}
            onSelectMedia={(item) => setSelectedMediaId(item.id)}
            onToggleWatched={handleToggleWatched}
            onRemoveContinueWatching={handleRemoveContinueWatching}
          />
        );
      case 'customize':
        return (
          <CustomizeView
            settings={settings}
            activeProfile={activeProfile}
            profiles={profiles}
            customRows={customRows}
            continueCount={continueCount}
            user={user}
            isSyncingCloud={isSyncingCloud}
            isExiting={isExiting}
            sleepTimerRemainingSec={sleepTimerRemainingSec}
            onSetSleepTimer={handleSetSleepTimer}
            openSheet={isExiting ? null : customizeSheet}
            onOpenSheetChange={setCustomizeSheet}
            onUpdateSettings={handleUpdateSettings}
            onAddCustomRow={handleAddCustomRow}
            onToggleCustomRow={handleToggleCustomRow}
            onDeleteCustomRow={handleDeleteCustomRow}
            onImportConfig={handleImportConfig}
            onOpenProfileCustomize={() => {
              setProfileModalInitialEditId(activeProfile.id);
              setIsProfileModalOpen(true);
            }}
            onOpenAccountSync={() => {
              setProfileModalInitialEditId(null);
              setIsProfileModalOpen(true);
            }}
            onForceCloudSync={handleForceCloudSync}
            onResetDefaults={handleResetDefaults}
            onOpenPowerMenu={() => setIsPowerMenuOpen(true)}
            nuvioSyncStatus={nuvioSyncStatus}
            onNotify={showToast}
          />
        );
    }
  };

  return (
    <div className="min-h-screen w-full bg-dark-surface relative overflow-x-hidden flex flex-col">
      <HeroBackdrop
        currentItem={heroBackdropItem}
        prevItem={prevBackdropItem}
        visible={showHomeBackdrop}
        backdropStyle={settings.backdropStyle}
      />

      <TopNav
        activeTab={activeTab}
        activeProfile={activeProfile}
        showClockStatus={settings.showClockStatus}
        isCloudSynced={Boolean(user || nuvioSynced)}
        networkStatus={networkStatus}
        sleepTimerRemainingSec={sleepTimerRemainingSec}
        onSelectTab={handleSelectTab}
        onOpenSearch={() => {
          tvAudio.playSelect();
          setIsSearchOpen(true);
        }}
        onOpenProfiles={() => {
          tvAudio.playSelect();
          setProfileModalInitialEditId(null);
          setIsProfileModalOpen(true);
        }}
        onOpenSleepTimer={() => {
          tvAudio.playSelect();
          handleSelectTab('customize');
          setCustomizeSheet('backup');
        }}
        onOpenWifiSettings={() => {
          tvAudio.playSelect();
          if (!openWifiSettings()) {
            showToast(
              networkStatus.connected
                ? `Connected: ${networkStatus.ssid || networkStatus.type}`
                : 'Offline'
            );
          }
        }}
        onOpenDeviceSettings={() => {
          tvAudio.playSelect();
          if (!openDeviceSettings()) {
            handleSelectTab('customize');
            setCustomizeSheet('backup');
          }
        }}
        onOpenPowerMenu={() => {
          tvAudio.playSelect();
          setIsPowerMenuOpen(true);
        }}
      />

      <div className="relative flex-1 flex flex-col">
        {exitingTab && (
          <div
            key={`exit-${exitingTab}`}
            aria-hidden="true"
            className="tv-screen-exit absolute top-0 right-0 bottom-0 left-0 flex flex-col z-0"
          >
            {renderTabContent(exitingTab, true)}
          </div>
        )}

        <div
          key={`enter-${activeTab}`}
          className="tv-screen-enter relative flex-1 flex flex-col z-10"
        >
          {renderTabContent(activeTab, false)}
        </div>
      </div>

      <SearchOverlay
        isOpen={isSearchOpen}
        media={effectiveMedia}
        apps={visibleApps}
        activeProfile={activeProfile}
        customRows={customRows}
        iconStyle={settings.iconStyle}
        onClose={() => setIsSearchOpen(false)}
        onSelectMedia={(item) => setSelectedMediaId(item.id)}
        onSelectApp={handleLaunchOrOpenApp}
      />

      <ProfileSwitcherModal
        isOpen={isProfileModalOpen}
        initialEditProfileId={profileModalInitialEditId}
        profiles={profiles}
        activeProfileId={activeProfile.id}
        user={user}
        authReady={authReady}
        isSyncing={isSyncingCloud}
        lastSyncedAt={settings.lastSyncedAt}
        onClose={() => {
          setIsProfileModalOpen(false);
          setProfileModalInitialEditId(null);
        }}
        onSelectProfile={handleSelectProfile}
        onCreateProfile={handleCreateProfile}
        onUpdateProfile={handleUpdateProfile}
        onDeleteProfile={handleDeleteProfile}
        onSignInGoogle={handleSignInGoogle}
        onSignOut={handleSignOut}
        onForceSync={handleForceCloudSync}
      />

      <MediaModal
        item={selectedMedia}
        allMedia={effectiveMedia}
        sleepTimerRemainingSec={sleepTimerRemainingSec}
        onSetSleepTimer={handleSetSleepTimer}
        onClose={() => setSelectedMediaId(null)}
        onSelectMedia={(item) => setSelectedMediaId(item.id)}
        onToggleWatchLater={handleToggleWatchLater}
        onUpdateProgress={handleUpdateProgress}
        onToggleWatched={handleToggleWatched}
        onRemoveContinueWatching={handleRemoveContinueWatching}
      />

      <AppLaunchModal
        app={selectedApp}
        isPinned={selectedApp ? settings.pinnedAppIds.includes(selectedApp.id) : false}
        isHidden={selectedApp ? settings.hiddenAppIds.includes(selectedApp.id) : false}
        iconStyle={settings.iconStyle}
        onClose={() => setSelectedApp(null)}
        onTogglePin={handleTogglePinApp}
        onToggleHide={handleToggleHideApp}
        onNotify={showToast}
      />

      <PowerMenuModal
        isOpen={isPowerMenuOpen}
        onClose={() => setIsPowerMenuOpen(false)}
        onPowerOff={() => {
          setIsPowerMenuOpen(false);
          if (runningOnTv) {
            showToast('Shutting down receiver...');
            performPowerAction('poweroff');
          } else {
            setIsStandby(true);
          }
        }}
        onRestart={() => {
          setIsPowerMenuOpen(false);
          if (runningOnTv) {
            showToast('Restarting receiver...');
            performPowerAction('reboot');
          } else {
            showToast('Restart available on Android TV');
          }
        }}
        onSleep={() => {
          setIsPowerMenuOpen(false);
          if (runningOnTv) {
            performPowerAction('sleep');
          } else {
            setIsStandby(true);
          }
        }}
      />

      {isStandby && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="MN TV Standby"
          onClick={() => {
            tvAudio.playSelect();
            setIsStandby(false);
          }}
          className="fixed top-0 right-0 bottom-0 left-0 z-[70] bg-[#07090E] flex flex-col items-center justify-center gap-4 px-6 cursor-pointer select-none animate-modal-enter"
        >
          <div className="font-headline text-[64px] md:text-[84px] font-semibold text-focus-ring/90 tracking-tight tabular-nums leading-none">
            {standbyClock}
          </div>
          <div className="text-[15px] font-medium text-dark-on-surface-variant">
            MN TV Standby · Sleep Timer Complete
          </div>
          <div className="text-[13px] text-dark-outline mt-2">
            Press any key or click anywhere to wake
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] rounded-full bg-pill-active text-on-pill-active px-5 py-2.5 text-[14px] font-medium shadow-2xl animate-modal-enter whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
