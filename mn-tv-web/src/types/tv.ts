export type NavTab = 'home' | 'apps' | 'library' | 'customize';

export type LauncherStyle = 'MN TV Cinema' | 'Minimal Grid' | 'Focus Row';
export type IconStyle = 'Brand Cards' | 'Monochrome' | 'Glass Tiles';
export type BackdropStyle = 'Dynamic Glow' | 'Pure Obsidian' | 'Ambient Blur';
export type HeroSourceFilter = 'Nuvio TV • Movies' | 'Series Only' | 'Movies Only';
export type AvatarTone = 'none' | 'cobalt' | 'emerald' | 'amber' | 'violet' | 'rose';
export type RowGenreFilter =
  | 'All'
  | 'Drama'
  | 'Action'
  | 'Comedy'
  | 'Sci-Fi'
  | 'Animation'
  | 'Thriller';
export type RowTypeFilter = 'all' | 'movie' | 'series';

export interface CastMember {
  name: string;
  role: string;
}

export interface MediaEpisode {
  code: string;
  title: string;
  duration: string;
  synopsis?: string;
}

export interface MediaItem {
  id: string;
  imdbId?: string;
  deepLinkUri?: string;
  title: string;
  heroTitle?: string;
  type: 'series' | 'movie';
  source: 'Nuvio' | 'Nuvio TV';
  years: string;
  episode?: string;
  timeLeft?: string;
  durationMinutes: number;
  rating: string;
  contentRating: string;
  videoFormat: string;
  audioFormat: string;
  genre: string;
  creator: string;
  cast: CastMember[];
  trailerDuration: string;
  trailerCaptions: string[];
  captions: string[];
  isKidsFriendly?: boolean;
  synopsis: string;
  image?: string;
  posterUrl?: string;
  logoUrl?: string;
  artworkKind?: 'exit8';
  imagePosition?: 'top' | 'center';
  progress?: number; // 0 to 100
  inWatchLater?: boolean;
  inTrending?: boolean;
  inLibraryMovies?: boolean;
  inContinueWatching?: boolean;
  heroSlide?: boolean;
  episodes?: MediaEpisode[];
}

export interface AppTile {
  id: string;
  name: string;
  category: string;
  version: string;
  packageId: string;
  size: string;
  description: string;
  accentColor: string;
  iconDataUri?: string;
}

export interface HouseholdProfile {
  id: string;
  name: string;
  avatarId?: string;
  avatarTone: AvatarTone;
  isKids: boolean;
  watchLaterIds: string[];
  progressMap: Record<string, number>;
}

export interface CustomHomeRow {
  id: string;
  title: string;
  filterGenre: RowGenreFilter;
  filterType: RowTypeFilter;
  enabled: boolean;
  order: number;
}

export interface LauncherSettings {
  launcherStyle: LauncherStyle;
  iconStyle: IconStyle;
  backdropStyle: BackdropStyle;
  heroSourceFilter: HeroSourceFilter;
  showHero: boolean;
  showSeriesRow: boolean;
  showAppsRow: boolean;
  showClockStatus: boolean;
  uiSoundsEnabled: boolean;
  activeProfileId: string;
  pinnedAppIds: string[];
  hiddenAppIds: string[];
  appOrderIds: string[];
  lastSyncedAt: string;
}
