import {
  ALL_APPS,
  DEFAULT_APP_ORDER_IDS,
  DEFAULT_PINNED_APP_IDS,
  DEFAULT_SETTINGS,
  INITIAL_MEDIA,
} from '../data/catalog';
import { getAvatarById, DEFAULT_AVATAR_ID } from '../data/avatars';
import {
  AvatarTone,
  BackdropStyle,
  CustomHomeRow,
  HeroSourceFilter,
  HouseholdProfile,
  IconStyle,
  LauncherSettings,
  LauncherStyle,
  RowGenreFilter,
  RowTypeFilter,
} from '../types/tv';

const VALID_LAUNCHER_STYLES = new Set<LauncherStyle>([
  'MN TV Cinema',
  'Minimal Grid',
  'Focus Row',
]);
const VALID_ICON_STYLES = new Set<IconStyle>(['Brand Cards', 'Monochrome', 'Glass Tiles']);
const VALID_BACKDROP_STYLES = new Set<BackdropStyle>([
  'Dynamic Glow',
  'Pure Obsidian',
  'Ambient Blur',
]);
const VALID_HERO_FILTERS = new Set<HeroSourceFilter>([
  'Nuvio TV • Movies',
  'Series Only',
  'Movies Only',
]);
const VALID_ROW_GENRES = new Set<RowGenreFilter>([
  'All',
  'Drama',
  'Action',
  'Comedy',
  'Sci-Fi',
  'Animation',
  'Thriller',
]);
const VALID_ROW_TYPES = new Set<RowTypeFilter>(['all', 'movie', 'series']);
const VALID_AVATAR_TONES = new Set<AvatarTone>([
  'none',
  'cobalt',
  'emerald',
  'amber',
  'violet',
  'rose',
]);
const VALID_APP_IDS = new Set(ALL_APPS.map((a) => a.id));
const VALID_MEDIA_IDS = new Set(INITIAL_MEDIA.map((m) => m.id));

export interface ExportedLauncherBackup {
  version: 2;
  exportedAt: string;
  settings: LauncherSettings;
  customRows: CustomHomeRow[];
  profiles: HouseholdProfile[];
}

export interface ParsedBackupResult {
  settings: LauncherSettings;
  customRows: CustomHomeRow[];
  profiles?: HouseholdProfile[];
  summary: string;
}

export function createBackupPayload(
  settings: LauncherSettings,
  customRows: CustomHomeRow[],
  profiles: HouseholdProfile[]
): ExportedLauncherBackup {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    settings,
    customRows,
    profiles,
  };
}

function sanitizeStringArray(input: unknown, allowed: Set<string>, maxLen: number): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of input) {
    if (typeof item === 'string' && allowed.has(item) && !seen.has(item)) {
      seen.add(item);
      result.push(item);
      if (result.length >= maxLen) break;
    }
  }
  return result;
}

export function parseAndValidateBackupJson(
  rawJson: string,
  currentSettings: LauncherSettings,
  currentRows: CustomHomeRow[]
): { ok: true; data: ParsedBackupResult } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Please check the backup file or pasted text.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Backup must be a valid MN TV JSON configuration object.' };
  }

  const root = parsed as Record<string, unknown>;
  if (!root.settings && !root.customRows && !root.profiles) {
    return {
      ok: false,
      error: 'No recognized MN TV fields found (expected settings, customRows, or profiles).',
    };
  }

  // 1. Validate & merge settings
  const nextSettings: LauncherSettings = { ...currentSettings };
  if (root.settings && typeof root.settings === 'object' && !Array.isArray(root.settings)) {
    const s = root.settings as Record<string, unknown>;
    if (typeof s.launcherStyle === 'string' && VALID_LAUNCHER_STYLES.has(s.launcherStyle as LauncherStyle)) {
      nextSettings.launcherStyle = s.launcherStyle as LauncherStyle;
    }
    if (typeof s.iconStyle === 'string' && VALID_ICON_STYLES.has(s.iconStyle as IconStyle)) {
      nextSettings.iconStyle = s.iconStyle as IconStyle;
    }
    if (typeof s.backdropStyle === 'string' && VALID_BACKDROP_STYLES.has(s.backdropStyle as BackdropStyle)) {
      nextSettings.backdropStyle = s.backdropStyle as BackdropStyle;
    }
    if (typeof s.heroSourceFilter === 'string' && VALID_HERO_FILTERS.has(s.heroSourceFilter as HeroSourceFilter)) {
      nextSettings.heroSourceFilter = s.heroSourceFilter as HeroSourceFilter;
    }
    if (typeof s.showHero === 'boolean') nextSettings.showHero = s.showHero;
    if (typeof s.showSeriesRow === 'boolean') nextSettings.showSeriesRow = s.showSeriesRow;
    if (typeof s.showAppsRow === 'boolean') nextSettings.showAppsRow = s.showAppsRow;
    if (typeof s.showClockStatus === 'boolean') nextSettings.showClockStatus = s.showClockStatus;
    if (typeof s.uiSoundsEnabled === 'boolean') nextSettings.uiSoundsEnabled = s.uiSoundsEnabled;

    if (Array.isArray(s.pinnedAppIds)) {
      const pinned = sanitizeStringArray(s.pinnedAppIds, VALID_APP_IDS, 20);
      nextSettings.pinnedAppIds = pinned.length > 0 ? pinned : DEFAULT_PINNED_APP_IDS;
    }
    if (Array.isArray(s.appOrderIds)) {
      const order = sanitizeStringArray(s.appOrderIds, VALID_APP_IDS, 20);
      nextSettings.appOrderIds = order.length > 0 ? order : DEFAULT_APP_ORDER_IDS;
    }
    if (Array.isArray(s.hiddenAppIds)) {
      nextSettings.hiddenAppIds = sanitizeStringArray(s.hiddenAppIds, VALID_APP_IDS, 20);
    }
    if (typeof s.activeProfileId === 'string' && s.activeProfileId.trim().length > 0) {
      nextSettings.activeProfileId = s.activeProfileId.trim().slice(0, 64);
    }
  }

  // 2. Validate customRows
  let nextRows: CustomHomeRow[] = currentRows;
  if (Array.isArray(root.customRows)) {
    const validatedRows: CustomHomeRow[] = [];
    const seenRowIds = new Set<string>();
    for (let i = 0; i < root.customRows.length && validatedRows.length < 6; i++) {
      const raw = root.customRows[i];
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
      const r = raw as Record<string, unknown>;
      const title = typeof r.title === 'string' ? r.title.trim().slice(0, 50) : '';
      if (!title) continue;
      const idRaw = typeof r.id === 'string' && r.id.trim() ? r.id.trim().slice(0, 64) : `row-import-${i}`;
      if (seenRowIds.has(idRaw)) continue;
      seenRowIds.add(idRaw);

      const filterGenre: RowGenreFilter =
        typeof r.filterGenre === 'string' && VALID_ROW_GENRES.has(r.filterGenre as RowGenreFilter)
          ? (r.filterGenre as RowGenreFilter)
          : 'All';
      const filterType: RowTypeFilter =
        typeof r.filterType === 'string' && VALID_ROW_TYPES.has(r.filterType as RowTypeFilter)
          ? (r.filterType as RowTypeFilter)
          : 'all';

      validatedRows.push({
        id: idRaw,
        title,
        filterGenre,
        filterType,
        enabled: typeof r.enabled === 'boolean' ? r.enabled : true,
        order: typeof r.order === 'number' && Number.isFinite(r.order) ? r.order : i,
      });
    }
    nextRows = validatedRows;
  }

  // 3. Optionally validate profiles if included in backup
  let nextProfiles: HouseholdProfile[] | undefined;
  if (Array.isArray(root.profiles)) {
    const validatedProfiles: HouseholdProfile[] = [];
    const seenIds = new Set<string>();
    for (let i = 0; i < root.profiles.length && validatedProfiles.length < 6; i++) {
      const raw = root.profiles[i];
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
      const p = raw as Record<string, unknown>;
      const name = typeof p.name === 'string' ? p.name.trim().slice(0, 40) : '';
      if (!name) continue;
      const id = typeof p.id === 'string' && p.id.trim() ? p.id.trim().slice(0, 64) : `profile-import-${i}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      const avatarTone: AvatarTone =
        typeof p.avatarTone === 'string' && VALID_AVATAR_TONES.has(p.avatarTone as AvatarTone)
          ? (p.avatarTone as AvatarTone)
          : 'cobalt';

      const avatarId =
        typeof p.avatarId === 'string' && getAvatarById(p.avatarId)
          ? p.avatarId
          : DEFAULT_AVATAR_ID;

      const watchLaterIds = sanitizeStringArray(p.watchLaterIds, VALID_MEDIA_IDS, 40);

      const progressMap: Record<string, number> = {};
      if (p.progressMap && typeof p.progressMap === 'object' && !Array.isArray(p.progressMap)) {
        for (const [mediaId, val] of Object.entries(p.progressMap as Record<string, unknown>)) {
          if (VALID_MEDIA_IDS.has(mediaId) && typeof val === 'number' && Number.isFinite(val)) {
            progressMap[mediaId] = Math.max(0, Math.min(100, Math.round(val)));
          }
        }
      }

      validatedProfiles.push({
        id,
        name,
        avatarId,
        avatarTone,
        isKids: typeof p.isKids === 'boolean' ? p.isKids : false,
        watchLaterIds,
        progressMap,
      });
    }

    if (validatedProfiles.length > 0) {
      nextProfiles = validatedProfiles;
      if (!validatedProfiles.some((p) => p.id === nextSettings.activeProfileId)) {
        nextSettings.activeProfileId = validatedProfiles[0].id;
      }
    }
  }

  // Ensure settings always has safe defaults for any missing properties
  const mergedSettings: LauncherSettings = {
    ...DEFAULT_SETTINGS,
    ...nextSettings,
  };

  const parts: string[] = ['settings'];
  if (Array.isArray(root.customRows)) parts.push(`${nextRows.length} custom rows`);
  if (nextProfiles) parts.push(`${nextProfiles.length} profiles`);

  return {
    ok: true,
    data: {
      settings: mergedSettings,
      customRows: nextRows,
      profiles: nextProfiles,
      summary: `Imported ${parts.join(', ')}`,
    },
  };
}
