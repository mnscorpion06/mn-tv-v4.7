import { AppTile, MediaItem } from '../types/tv';

export interface NetworkStatus {
  connected: boolean;
  type: 'wifi' | 'ethernet' | 'none';
  ssid: string;
  level: number;
  ip: string;
}

export interface SystemInfo {
  model: string;
  deviceName: string;
  androidVersion: string;
  versionName: string;
  rootAvailable: boolean;
  ip: string;
}

export interface NuvioCatalogPayload {
  hero: MediaItem[];
  trendingSeries: MediaItem[];
  trendingMovies: MediaItem[];
  continueWatching: MediaItem[];
  library: MediaItem[];
  signedInEmail: string | null;
  syncedAt: string;
  cwCount: number;
  libCount: number;
}

interface RawMnTvBridge {
  getInstalledApps?: () => string;
  launchApp?: (packageId: string) => boolean;
  openAppInfo?: (packageId: string) => void;
  openDeviceSettings?: () => void;
  openWifiSettings?: () => void;
  openDefaultHomeSettings?: () => void;
  openAccessibilitySettings?: () => void;
  getNetworkStatus?: () => string;
  getSystemInfo?: () => string;
  startVoiceSearch?: () => void;
  getNuvioCatalog?: () => string;
  requestNuvioSync?: () => void;
  launchMediaInNuvio?: (deepLinkUri: string, mediaType: string, imdbId: string) => boolean;
  performPowerAction?: (action: string) => void;
  showToast?: (message: string) => void;
}

declare global {
  interface Window {
    MnTvBridge?: RawMnTvBridge;
    __mntvVoiceResult?: (text: string) => void;
    __mntvOnResume?: () => void;
    __mntvOnBack?: () => boolean;
    __mntvGoHome?: () => void;
    __mntvNuvioUpdated?: (json: string) => void;
    __mntvOpenPowerMenu?: () => void;
    __mntvOpenSettings?: () => void;
  }
}

function getBridge(): RawMnTvBridge | null {
  if (typeof window === 'undefined') return null;
  return window.MnTvBridge ?? null;
}

export function isAndroidTv(): boolean {
  return Boolean(getBridge());
}

export function getInstalledApps(): AppTile[] | null {
  const b = getBridge();
  if (!b?.getInstalledApps) return null;
  try {
    const raw = b.getInstalledApps();
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed as AppTile[];
  } catch (err) {
    console.warn('getInstalledApps failed:', err);
    return null;
  }
}

export function launchApp(packageId: string): boolean {
  const b = getBridge();
  if (!b?.launchApp) return false;
  try {
    return Boolean(b.launchApp(packageId));
  } catch (err) {
    console.warn('launchApp failed:', err);
    return false;
  }
}

export function openAppInfo(packageId: string): boolean {
  const b = getBridge();
  if (!b?.openAppInfo) return false;
  try {
    b.openAppInfo(packageId);
    return true;
  } catch (err) {
    console.warn('openAppInfo failed:', err);
    return false;
  }
}

export function openDeviceSettings(): boolean {
  const b = getBridge();
  if (!b?.openDeviceSettings) return false;
  try {
    b.openDeviceSettings();
    return true;
  } catch (err) {
    console.warn('openDeviceSettings failed:', err);
    return false;
  }
}

export function openWifiSettings(): boolean {
  const b = getBridge();
  if (!b?.openWifiSettings) return false;
  try {
    b.openWifiSettings();
    return true;
  } catch (err) {
    console.warn('openWifiSettings failed:', err);
    return false;
  }
}

export function openDefaultHomeSettings(): boolean {
  const b = getBridge();
  if (!b?.openDefaultHomeSettings) return false;
  try {
    b.openDefaultHomeSettings();
    return true;
  } catch (err) {
    console.warn('openDefaultHomeSettings failed:', err);
    return false;
  }
}

export function openAccessibilitySettings(): boolean {
  const b = getBridge();
  if (!b?.openAccessibilitySettings) return false;
  try {
    b.openAccessibilitySettings();
    return true;
  } catch (err) {
    console.warn('openAccessibilitySettings failed:', err);
    return false;
  }
}

export function getNetworkStatus(): NetworkStatus {
  const b = getBridge();
  if (!b?.getNetworkStatus) {
    return {
      connected: typeof navigator !== 'undefined' ? navigator.onLine : true,
      type: 'wifi',
      ssid: 'Preview Wi-Fi',
      level: 4,
      ip: '',
    };
  }
  try {
    const parsed = JSON.parse(b.getNetworkStatus()) as Partial<NetworkStatus>;
    return {
      connected: Boolean(parsed.connected),
      type: parsed.type === 'ethernet' || parsed.type === 'wifi' ? parsed.type : 'none',
      ssid: typeof parsed.ssid === 'string' ? parsed.ssid : '',
      level: typeof parsed.level === 'number' ? parsed.level : 0,
      ip: typeof parsed.ip === 'string' ? parsed.ip : '',
    };
  } catch {
    return { connected: false, type: 'none', ssid: '', level: 0, ip: '' };
  }
}

export function getSystemInfo(): SystemInfo {
  const b = getBridge();
  if (!b?.getSystemInfo) {
    return {
      model: 'Web Preview',
      deviceName: 'MN TV',
      androidVersion: 'Browser',
      versionName: '4.7',
      rootAvailable: false,
      ip: '',
    };
  }
  try {
    const parsed = JSON.parse(b.getSystemInfo()) as Partial<SystemInfo>;
    return {
      model: parsed.model ?? 'MASTERPRO',
      deviceName: parsed.deviceName ?? 'Edition_9_Max',
      androidVersion: parsed.androidVersion ?? '11',
      versionName: parsed.versionName ?? '4.7',
      rootAvailable: Boolean(parsed.rootAvailable),
      ip: parsed.ip ?? '',
    };
  } catch {
    return {
      model: 'MASTERPRO',
      deviceName: 'Edition_9_Max',
      androidVersion: '11',
      versionName: '4.7',
      rootAvailable: false,
      ip: '',
    };
  }
}

export function startVoiceSearch(): boolean {
  const b = getBridge();
  if (!b?.startVoiceSearch) return false;
  try {
    b.startVoiceSearch();
    return true;
  } catch (err) {
    console.warn('startVoiceSearch failed:', err);
    return false;
  }
}

export function getCachedNuvioCatalog(): NuvioCatalogPayload | null {
  const b = getBridge();
  if (!b?.getNuvioCatalog) return null;
  try {
    const raw = b.getNuvioCatalog();
    if (!raw) return null;
    return JSON.parse(raw) as NuvioCatalogPayload;
  } catch (err) {
    console.warn('getCachedNuvioCatalog failed:', err);
    return null;
  }
}

export function requestNuvioSync(): boolean {
  const b = getBridge();
  if (!b?.requestNuvioSync) return false;
  try {
    b.requestNuvioSync();
    return true;
  } catch (err) {
    console.warn('requestNuvioSync failed:', err);
    return false;
  }
}

export function launchMediaInNuvio(item: MediaItem): boolean {
  const b = getBridge();
  if (!b?.launchMediaInNuvio) return false;
  try {
    const deepLink = item.deepLinkUri ?? '';
    const imdbId = item.imdbId ?? (item.id.startsWith('tt') ? item.id : '');
    return Boolean(b.launchMediaInNuvio(deepLink, item.type, imdbId));
  } catch (err) {
    console.warn('launchMediaInNuvio failed:', err);
    return false;
  }
}

export function performPowerAction(action: 'poweroff' | 'reboot' | 'sleep'): boolean {
  const b = getBridge();
  if (!b?.performPowerAction) return false;
  try {
    b.performPowerAction(action);
    return true;
  } catch (err) {
    console.warn('performPowerAction failed:', err);
    return false;
  }
}
