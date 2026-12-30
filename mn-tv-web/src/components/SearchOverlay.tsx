import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Mic, Play, Search, Shuffle, X } from 'lucide-react';
import {
  AppTile,
  CustomHomeRow,
  HouseholdProfile,
  IconStyle,
  MediaItem,
} from '../types/tv';
import {
  pickAlgorithmicRandomMovie,
  RandomMovieRecommendation,
} from '../utils/movieAlgorithm';
import { startVoiceSearch } from '../services/androidBridge';
import { tvAudio } from '../utils/tvAudio';
import { AppIconSvg } from './AppIcons';
import { MediaArtwork } from './MediaArtwork';

interface SearchOverlayProps {
  isOpen: boolean;
  media: MediaItem[];
  apps: AppTile[];
  activeProfile: HouseholdProfile;
  customRows: CustomHomeRow[];
  iconStyle: IconStyle;
  onClose: () => void;
  onSelectMedia: (item: MediaItem) => void;
  onSelectApp: (app: AppTile) => void;
}

const FILTER_TABS = ['All', 'Movies', 'Series', 'Apps'] as const;
type FilterTab = (typeof FILTER_TABS)[number];

type QuickFilterId = '4k' | 'unwatched' | 'topRated' | 'under2h';

const QUICK_FILTERS: Array<{ id: QuickFilterId; label: string }> = [
  { id: '4k', label: '4K HDR' },
  { id: 'unwatched', label: 'Unwatched' },
  { id: 'topRated', label: 'IMDb 8+' },
  { id: 'under2h', label: 'Under 2h' },
];

const RECENT_SEARCHES_KEY = 'mn_tv_recent_searches';

function loadRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 6);
  } catch {
    return [];
  }
}

export const SearchOverlay: React.FC<SearchOverlayProps> = ({
  isOpen,
  media,
  apps,
  activeProfile,
  customRows,
  iconStyle,
  onClose,
  onSelectMedia,
  onSelectApp,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterTab>('All');
  const [activeQuickFilters, setActiveQuickFilters] = useState<QuickFilterId[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());
  const [randomPick, setRandomPick] = useState<RandomMovieRecommendation | null>(null);
  const [recentRandomIds, setRecentRandomIds] = useState<string[]>([]);
  const [rollCount, setRollCount] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      window.__mntvVoiceResult = (spoken: string) => {
        if (spoken && spoken.trim()) {
          setQuery(spoken.trim());
          recordSearch(spoken.trim());
        }
      };
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      window.__mntvVoiceResult = undefined;
      setQuery('');
      setFilter('All');
      setActiveQuickFilters([]);
      setRandomPick(null);
      setRecentRandomIds([]);
      setRollCount(0);
    }
    return () => {
      window.__mntvVoiceResult = undefined;
    };
  }, [isOpen]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(recentSearches));
    } catch {
      // ignore storage errors
    }
  }, [recentSearches]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const recordSearch = (term: string) => {
    const trimmed = term.trim();
    if (trimmed.length < 2) return;
    setRecentSearches((prev) => [
      trimmed,
      ...prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase()),
    ].slice(0, 6));
  };

  const toggleQuickFilter = (id: QuickFilterId) => {
    tvAudio.playFocusTick();
    setActiveQuickFilters((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const normalizedQuery = query.trim().toLowerCase();

  const matchesQuickFilters = (item: MediaItem) => {
    if (activeQuickFilters.includes('4k') && !item.videoFormat.toUpperCase().includes('4K')) {
      return false;
    }
    if (activeQuickFilters.includes('unwatched') && (item.progress ?? 0) > 0) {
      return false;
    }
    if (
      activeQuickFilters.includes('topRated') &&
      (Number.parseFloat(item.rating) || 0) < 8.0
    ) {
      return false;
    }
    if (activeQuickFilters.includes('under2h') && item.durationMinutes > 120) {
      return false;
    }
    return true;
  };

  const matchedMedia = useMemo(() => {
    if (filter === 'Apps') return [];
    return media.filter((item) => {
      if (filter === 'Movies' && item.type !== 'movie') return false;
      if (filter === 'Series' && item.type !== 'series') return false;
      if (!matchesQuickFilters(item)) return false;
      if (!normalizedQuery) return true;
      return (
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.genre.toLowerCase().includes(normalizedQuery) ||
        item.years.toLowerCase().includes(normalizedQuery) ||
        item.synopsis.toLowerCase().includes(normalizedQuery)
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [media, filter, normalizedQuery, activeQuickFilters]);

  const matchedApps = useMemo(() => {
    if (filter === 'Movies' || filter === 'Series' || activeQuickFilters.length > 0) return [];
    return apps.filter((app) => {
      if (!normalizedQuery) return true;
      return (
        app.name.toLowerCase().includes(normalizedQuery) ||
        app.category.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [apps, filter, normalizedQuery, activeQuickFilters]);

  const handleGenerateRandomMovie = () => {
    tvAudio.playSelect();
    const filteredPool = media.filter((m) => m.type === 'movie' && matchesQuickFilters(m));
    const effectivePool = filteredPool.length > 0 ? media.filter((m) => m.type !== 'movie' || matchesQuickFilters(m)) : media;
    const moviePoolCount = effectivePool.filter((m) => m.type === 'movie').length;

    const result = pickAlgorithmicRandomMovie(effectivePool, activeProfile, customRows, {
      excludeIds: recentRandomIds,
      queryHint: query,
    });
    if (!result) return;

    setRandomPick(result);
    setRollCount((c) => c + 1);
    setRecentRandomIds((prev) => {
      const next = [...prev.filter((id) => id !== result.movie.id), result.movie.id];
      return next.length >= moviePoolCount ? [result.movie.id] : next;
    });
  };

  if (!isOpen) return null;

  return (
    <div
      data-tv-modal="true"
      className="fixed inset-0 z-50 bg-dark-surface-dim/95 backdrop-blur-xl flex flex-col overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Search MN TV"
    >
      <div className="max-w-[1280px] w-full mx-auto px-12 py-8 flex flex-col gap-5 animate-modal-enter">
        {/* Search Bar */}
        <div className="flex items-center gap-4">
          <div className="relative flex-1">
            <Search
              className="w-5 h-5 text-dark-outline absolute left-5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && query.trim()) {
                  recordSearch(query);
                }
              }}
              placeholder="Search movies, series, genres, or apps..."
              className="w-full h-14 pl-14 pr-12 rounded-full bg-dark-surface-container-high border-2 border-dark-outline-variant focus:border-focus-ring text-focus-ring placeholder:text-dark-outline text-[16px] outline-none transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-dark-on-surface-variant hover:text-focus-ring hover:bg-dark-surface-bright transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => {
              tvAudio.playSelect();
              startVoiceSearch();
            }}
            aria-label="Voice Search"
            title="Voice Search"
            className="tv-focusable h-14 w-14 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-accent hover:border-focus-ring hover:text-focus-ring transition-colors flex items-center justify-center shrink-0"
          >
            <Mic className="w-5 h-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={onClose}
            className="tv-focusable h-14 px-6 rounded-full bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface hover:border-focus-ring hover:text-focus-ring transition-colors text-[15px] font-medium whitespace-nowrap shrink-0"
          >
            Close
          </button>
        </div>

        {/* Filter Segmented Bar */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            {FILTER_TABS.map((tab) => {
              const active = filter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    tvAudio.playFocusTick();
                    setFilter(tab);
                  }}
                  className={`tv-focusable rounded-full px-5 py-2 text-[14px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-pill-active text-on-pill-active'
                      : 'bg-dark-surface-container text-dark-on-surface-variant hover:text-focus-ring hover:bg-dark-surface-container-high'
                  }`}
                >
                  {tab}
                </button>
              );
            })}

            <button
              type="button"
              data-tv-focusable="true"
              onClick={handleGenerateRandomMovie}
              className={`tv-focusable inline-flex items-center gap-2 rounded-full px-5 py-2 text-[14px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                randomPick
                  ? 'bg-pill-active text-on-pill-active border-pill-active'
                  : 'bg-dark-surface-container border-dark-outline-variant text-focus-ring hover:border-focus-ring hover:bg-dark-surface-container-high'
              }`}
            >
              <Shuffle className="w-4 h-4" aria-hidden="true" />
              <span>Random</span>
            </button>
          </div>
          <p className="text-[13px] text-dark-outline tabular-nums">
            {matchedMedia.length + matchedApps.length} results
          </p>
        </div>

        {/* Quick Filter Chips & Recent Searches */}
        <div className="flex flex-col gap-2.5">
          {filter !== 'Apps' && (
            <div className="flex items-center gap-2 flex-wrap">
              {QUICK_FILTERS.map((qf) => {
                const isActive = activeQuickFilters.includes(qf.id);
                return (
                  <button
                    key={qf.id}
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => toggleQuickFilter(qf.id)}
                    className={`tv-focusable rounded-full px-3.5 py-1.5 text-[12px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-dark-surface-bright border-focus-ring text-focus-ring'
                        : 'bg-dark-surface-container-low border-dark-outline-variant/60 text-dark-on-surface-variant hover:text-focus-ring hover:border-dark-outline'
                    }`}
                  >
                    {qf.label}
                  </button>
                );
              })}

              {activeQuickFilters.length > 0 && (
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    tvAudio.playFocusTick();
                    setActiveQuickFilters([]);
                  }}
                  className="tv-focusable rounded-full px-3 py-1.5 text-[12px] font-medium text-dark-outline hover:text-focus-ring transition-colors whitespace-nowrap"
                >
                  Clear filters
                </button>
              )}
            </div>
          )}

          {!normalizedQuery && recentSearches.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[12px] text-dark-outline mr-1">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Recent</span>
              </span>
              {recentSearches.map((term) => (
                <button
                  key={term}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    tvAudio.playFocusTick();
                    setQuery(term);
                  }}
                  className="tv-focusable rounded-full bg-dark-surface-container-low border border-dark-outline-variant/50 px-3 py-1 text-[12px] text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring transition-colors whitespace-nowrap"
                >
                  {term}
                </button>
              ))}
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => {
                  tvAudio.playFocusTick();
                  setRecentSearches([]);
                }}
                className="tv-focusable rounded-full px-2.5 py-1 text-[12px] text-dark-outline hover:text-focus-ring transition-colors"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {/* Algorithmic Random Movie Spotlight */}
        {randomPick && (
          <section
            key={`${randomPick.movie.id}-${rollCount}`}
            aria-label="Personalized random movie recommendation"
            className="animate-modal-enter relative rounded-[16px] bg-dark-surface-container border border-dark-outline-variant/80 p-4 md:p-5 flex flex-col md:flex-row gap-5 items-stretch"
          >
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => {
                tvAudio.playSelect();
                if (query.trim()) recordSearch(query);
                onClose();
                onSelectMedia(randomPick.movie);
              }}
              className="tv-focusable tv-card-sheen group relative aspect-video w-full md:w-[320px] shrink-0 rounded-xl overflow-hidden bg-dark-surface-container-high border-2 border-dark-outline-variant/60 hover:border-focus-ring focus-visible:outline-none"
            >
              <MediaArtwork item={randomPick.movie} className="w-full h-full object-cover" />
              <div className="absolute inset-0 card-scrim opacity-75" />
              <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-focus-ring tabular-nums">
                  {randomPick.movie.videoFormat}
                </span>
                <span className="w-8 h-8 rounded-full bg-pill-active text-on-pill-active flex items-center justify-center shrink-0">
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </span>
              </div>
            </button>

            <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px]">
                    <span className="font-semibold text-accent tabular-nums">
                      {randomPick.matchPercent}% Match
                    </span>
                    <span className="text-dark-outline" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-dark-on-surface-variant">{randomPick.reason}</span>
                  </div>

                  <button
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => {
                      tvAudio.playFocusTick();
                      setRandomPick(null);
                    }}
                    aria-label="Dismiss random movie pick"
                    className="tv-focusable w-8 h-8 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring flex items-center justify-center shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <h2 className="font-headline text-[22px] md:text-[26px] font-semibold text-focus-ring leading-tight">
                  {randomPick.movie.title}
                </h2>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-dark-on-surface-variant tabular-nums">
                  <span>{randomPick.movie.years}</span>
                  <span aria-hidden="true">•</span>
                  <span>{randomPick.movie.contentRating}</span>
                  <span aria-hidden="true">•</span>
                  <span>IMDb {randomPick.movie.rating}</span>
                  <span aria-hidden="true">•</span>
                  <span>{randomPick.movie.genre}</span>
                  <span aria-hidden="true">•</span>
                  <span>{randomPick.movie.durationMinutes}m</span>
                </div>

                <p className="text-[14px] leading-[1.55] text-dark-on-surface-variant line-clamp-2 mt-0.5">
                  {randomPick.movie.synopsis}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    tvAudio.playSelect();
                    if (query.trim()) recordSearch(query);
                    onClose();
                    onSelectMedia(randomPick.movie);
                  }}
                  className="tv-focusable inline-flex items-center gap-2 rounded-full bg-pill-active text-on-pill-active px-5 py-2 text-[14px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Watch Now</span>
                </button>

                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={handleGenerateRandomMovie}
                  className="tv-focusable inline-flex items-center gap-2 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-focus-ring px-4 py-2 text-[14px] font-medium hover:border-focus-ring transition-colors whitespace-nowrap shrink-0"
                >
                  <Shuffle className="w-4 h-4" />
                  <span>Roll Again</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Media Results */}
        {matchedMedia.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-[15px] font-semibold text-focus-ring tracking-[-0.01em]">
              Movies & Series
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {matchedMedia.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    tvAudio.playSelect();
                    if (query.trim()) recordSearch(query);
                    onClose();
                    onSelectMedia(item);
                  }}
                  className="group min-w-0 text-left flex flex-col gap-2 focus-visible:outline-none"
                >
                  <div className="tv-focusable tv-card-sheen relative aspect-video w-full rounded-lg overflow-hidden border-2 border-dark-outline-variant/60 group-focus-visible:border-focus-ring bg-dark-surface-container-high">
                    <MediaArtwork item={item} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 card-scrim opacity-85" />
                    <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2">
                      <span className="text-[12px] text-dark-on-surface-variant tabular-nums truncate">
                        {item.years} · IMDb {item.rating}
                      </span>
                      <span className="w-7 h-7 rounded-full bg-pill-active text-on-pill-active flex items-center justify-center shrink-0 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      </span>
                    </div>
                  </div>
                  <div className="px-0.5 w-full min-w-0">
                    <div className="text-[14px] font-medium text-dark-on-surface group-hover:text-focus-ring group-focus-visible:text-focus-ring truncate">
                      {item.title}
                    </div>
                    <div className="text-[12px] text-dark-outline truncate">{item.genre}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* App Results */}
        {matchedApps.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-[15px] font-semibold text-focus-ring tracking-[-0.01em]">
              Installed Apps
            </h2>
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-4">
              {matchedApps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    tvAudio.playSelect();
                    if (query.trim()) recordSearch(query);
                    onClose();
                    onSelectApp(app);
                  }}
                  className="group flex flex-col items-center gap-2 focus-visible:outline-none"
                >
                  <div className="tv-focusable tv-card-sheen w-full aspect-[16/10] rounded-lg overflow-hidden border-2 border-transparent group-focus-visible:border-focus-ring bg-dark-surface-container">
                    <AppIconSvg
                      appId={app.id}
                      name={app.name}
                      iconDataUri={app.iconDataUri}
                      accentColor={app.accentColor}
                      iconStyle={iconStyle}
                      variant="grid"
                    />
                  </div>
                  <span className="text-[13px] font-medium text-dark-on-surface-variant group-hover:text-focus-ring group-focus-visible:text-focus-ring">
                    {app.name}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {matchedMedia.length === 0 && matchedApps.length === 0 && (
          <div className="py-20 text-center flex flex-col items-center gap-3">
            <Search className="w-10 h-10 text-dark-outline" aria-hidden="true" />
            <h3 className="text-[18px] font-semibold text-focus-ring">No matches found</h3>
            <p className="text-[14px] text-dark-on-surface-variant">
              Try searching for a different title, genre like Drama or Sci-Fi, or clearing active filters.
            </p>
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => {
                setQuery('');
                setFilter('All');
                setActiveQuickFilters([]);
              }}
              className="tv-focusable mt-2 rounded-full bg-pill-active text-on-pill-active px-5 py-2 text-[14px] font-medium hover:opacity-90 transition-opacity"
            >
              Reset search
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
