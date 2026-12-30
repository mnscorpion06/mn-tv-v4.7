import React, { useMemo, useState } from 'react';
import { Check, CheckCircle2, SlidersHorizontal, Trash2 } from 'lucide-react';
import { HouseholdProfile, MediaItem } from '../types/tv';
import { tvAudio } from '../utils/tvAudio';
import { MediaArtwork } from './MediaArtwork';
import { ProfileAvatar } from './ProfileAvatar';

interface LibraryViewProps {
  media: MediaItem[];
  activeProfile: HouseholdProfile;
  onSelectMedia: (item: MediaItem) => void;
  onToggleWatched: (mediaId: string) => void;
  onRemoveContinueWatching: (mediaId: string) => void;
}

const CONTINUE_ORDER = ['bad-boys', 'house-s1e3', 'snl-best-of', 'snl', 'shawshank'];
const MOVIES_ORDER = ['avengers-doomsday', 'exit-8', 'bad-boys-ride', 'one-battle', 'after-hours'];

export const LibraryView: React.FC<LibraryViewProps> = ({
  media,
  activeProfile,
  onSelectMedia,
  onToggleWatched,
  onRemoveContinueWatching,
}) => {
  const [manageContinue, setManageContinue] = useState(false);

  const watchLaterItems = useMemo(() => media.filter((m) => m.inWatchLater), [media]);

  const continueItems = useMemo(() => {
    const pinned = CONTINUE_ORDER.map((id) => media.find((m) => m.id === id)).filter(
      (m): m is MediaItem => Boolean(m && m.inContinueWatching)
    );
    const extras = media.filter(
      (m) => m.inContinueWatching && !CONTINUE_ORDER.includes(m.id)
    );
    return [...pinned, ...extras];
  }, [media]);

  const libraryMovies = useMemo(() => {
    const ordered = MOVIES_ORDER.map((id) => media.find((m) => m.id === id)).filter(
      (m): m is MediaItem => Boolean(m)
    );
    const remainingMovies = media.filter(
      (m) => m.type === 'movie' && !MOVIES_ORDER.includes(m.id)
    );
    return [...ordered, ...remainingMovies];
  }, [media]);

  const watchedCount = useMemo(
    () => media.filter((m) => (m.progress ?? 0) >= 100).length,
    [media]
  );

  return (
    <main className="flex-1 flex flex-col gap-7 px-12 pt-2 pb-12">
      {/* Section 1: Watch Later */}
      <section data-tv-section="library-watch-later" className="tv-row-reveal flex flex-col gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-[15px] font-semibold text-focus-ring tracking-[-0.01em]">
            Watch Later
          </h2>
          <span className="text-dark-outline" aria-hidden="true">
            ·
          </span>
          <span className="text-[15px] font-semibold text-dark-on-surface-variant tabular-nums">
            {watchLaterItems.length}
          </span>
          <span className="text-dark-outline" aria-hidden="true">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5 text-[13px] text-dark-on-surface-variant">
            <ProfileAvatar
              name={activeProfile.name}
              avatarId={activeProfile.avatarId}
              avatarTone={activeProfile.avatarTone}
              isKids={activeProfile.isKids}
              sizeClass="w-5 h-5"
              textClass="text-[10px]"
            />
            <span>{activeProfile.name}</span>
          </span>
          {watchedCount > 0 && (
            <>
              <span className="text-dark-outline" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1 text-[13px] text-success tabular-nums">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{watchedCount} watched</span>
              </span>
            </>
          )}
        </div>

        {watchLaterItems.length === 0 ? (
          <div className="rounded-lg border border-dashed border-dark-outline-variant bg-dark-surface-container-low px-5 py-6 text-[14px] text-dark-on-surface-variant">
            No saved titles for {activeProfile.name} yet. Select any movie or series and choose Watch Later.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 items-stretch">
            {watchLaterItems.map((item) => {
              const isWatched = (item.progress ?? 0) >= 100;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    tvAudio.playSelect();
                    onSelectMedia(item);
                  }}
                  className="group min-w-0 text-left flex flex-col gap-2 focus-visible:outline-none rounded-lg"
                >
                  <div className="tv-focusable tv-card-sheen relative aspect-video w-full rounded-lg overflow-hidden border-2 border-transparent group-focus-visible:border-focus-ring bg-dark-surface-container-high">
                    <MediaArtwork item={item} />
                    <div className="absolute inset-0 card-scrim" />
                    <span className="absolute top-2.5 left-2.5 rounded-md bg-dark-surface-dim/80 backdrop-blur-sm px-2 py-0.5 text-[11px] font-medium text-focus-ring">
                      {isWatched ? 'Watched' : 'Watch Later'}
                    </span>
                    <div className="absolute inset-x-3 bottom-2.5">
                      <span className="text-[12px] font-medium text-focus-ring tabular-nums line-clamp-1">
                        {item.years} · IMDb {item.rating} · {item.genre}
                      </span>
                    </div>
                  </div>
                  <h3 className="text-[13px] font-medium truncate text-dark-on-surface-variant group-hover:text-focus-ring group-focus-visible:text-focus-ring px-0.5">
                    {item.title}
                  </h3>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Continue watching */}
      <section data-tv-section="library-continue" className="tv-row-reveal tv-delay-1 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-[15px] font-semibold text-focus-ring tracking-[-0.01em]">
              Continue watching
            </h2>
            <div className="flex items-center gap-1.5 text-[13px] text-dark-outline">
              <span>Nuvio</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {continueItems.length} {continueItems.length === 1 ? 'video' : 'videos'}
              </span>
            </div>
          </div>

          {continueItems.length > 0 && (
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => {
                tvAudio.playSelect();
                setManageContinue((v) => !v);
              }}
              className={`tv-focusable inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium border transition-colors focus-visible:outline-none whitespace-nowrap shrink-0 ${
                manageContinue
                  ? 'bg-pill-active text-on-pill-active border-pill-active'
                  : 'bg-dark-surface-container/80 text-dark-on-surface-variant border-dark-outline-variant/60 hover:text-focus-ring hover:border-focus-ring'
              }`}
            >
              {manageContinue ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Done</span>
                </>
              ) : (
                <>
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Manage</span>
                </>
              )}
            </button>
          )}
        </div>

        {continueItems.length === 0 ? (
          <div className="rounded-lg border border-dashed border-dark-outline-variant bg-dark-surface-container-low px-5 py-6 text-[14px] text-dark-on-surface-variant">
            Start watching any title under {activeProfile.name} and your resume progress will appear here.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 items-stretch">
            {continueItems.map((item) => {
              const pct = Math.max(0, Math.min(100, item.progress ?? 0));
              const labelPrefix =
                item.episode && item.episode !== 'Feature' && item.episode !== 'Special'
                  ? `${item.episode} · `
                  : '';
              const timeLabel =
                item.timeLeft || `${Math.round(item.durationMinutes * (1 - pct / 100))}m left`;
              return (
                <div key={item.id} className="flex flex-col gap-2">
                  <button
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => {
                      tvAudio.playSelect();
                      onSelectMedia(item);
                    }}
                    className="group min-w-0 text-left flex flex-col gap-2 focus-visible:outline-none rounded-lg"
                  >
                    <div
                      className={`tv-focusable tv-card-sheen relative aspect-video w-full rounded-lg overflow-hidden border-2 group-focus-visible:border-focus-ring bg-dark-surface-container-high ${
                        manageContinue ? 'border-dark-primary/70' : 'border-transparent'
                      }`}
                    >
                      <MediaArtwork item={item} />
                      <div className="absolute inset-0 card-scrim" />
                      <span className="absolute top-2.5 left-2.5 rounded-md bg-dark-surface-dim/80 backdrop-blur-sm px-2 py-0.5 text-[11px] font-medium text-focus-ring">
                        Nuvio
                      </span>
                      <div className="absolute inset-x-3 bottom-2.5 flex flex-col gap-1.5">
                        <span className="text-[12px] font-medium text-focus-ring tabular-nums truncate">
                          {labelPrefix}
                          {timeLabel} · {pct}%
                        </span>
                        <div className="w-full h-1 rounded-full bg-dark-surface-variant overflow-hidden">
                          <div
                            className="h-full bg-focus-ring rounded-full transition-all duration-300"
                            style={{ width: `${Math.max(pct, 2)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    <h3 className="text-[13px] font-medium truncate text-dark-on-surface-variant group-hover:text-focus-ring group-focus-visible:text-focus-ring px-0.5">
                      {item.id === 'house-s1e3' ? 'House' : item.title}
                    </h3>
                  </button>

                  {manageContinue && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        data-tv-focusable="true"
                        onClick={() => {
                          tvAudio.playSelect();
                          onToggleWatched(item.id);
                        }}
                        className="tv-focusable flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-dark-surface-container-high border border-dark-outline-variant/70 px-2.5 py-1.5 text-[12px] font-medium text-focus-ring hover:border-success hover:text-success transition-colors whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Watched</span>
                      </button>

                      <button
                        type="button"
                        data-tv-focusable="true"
                        onClick={() => {
                          tvAudio.playSelect();
                          onRemoveContinueWatching(item.id);
                        }}
                        aria-label={`Remove ${item.title} from Continue Watching`}
                        title="Remove from Continue Watching"
                        className="tv-focusable p-1.5 rounded-lg bg-dark-surface-container-high border border-dark-outline-variant/70 text-dark-on-surface-variant hover:text-dark-error hover:border-dark-error transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Nuvio Library Movies */}
      <section data-tv-section="library-movies" className="tv-row-reveal tv-delay-2 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-[15px] font-semibold text-focus-ring tracking-[-0.01em]">
            Nuvio Library
          </h2>
          <span className="text-dark-outline" aria-hidden="true">
            ·
          </span>
          <span className="text-[15px] font-semibold text-dark-on-surface-variant">Movies</span>
          <span className="text-dark-outline" aria-hidden="true">
            ·
          </span>
          <span className="text-[15px] font-semibold text-dark-on-surface-variant tabular-nums">
            {libraryMovies.length}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 items-stretch">
          {libraryMovies.map((item) => {
            const isWatched = (item.progress ?? 0) >= 100;
            return (
              <button
                key={item.id}
                type="button"
                data-tv-focusable="true"
                onClick={() => {
                  tvAudio.playSelect();
                  onSelectMedia(item);
                }}
                className="group text-left flex flex-col gap-2 focus-visible:outline-none rounded-lg"
              >
                <div className="tv-focusable tv-card-sheen relative aspect-video w-full rounded-lg overflow-hidden border-2 border-transparent group-focus-visible:border-focus-ring bg-dark-surface-container-high">
                  <MediaArtwork item={item} />
                  <div className="absolute inset-0 card-scrim" />
                  <span className="absolute top-2.5 left-2.5 rounded-md bg-dark-surface-dim/80 backdrop-blur-sm px-2 py-0.5 text-[11px] font-medium text-focus-ring">
                    Nuvio
                  </span>
                  {isWatched && (
                    <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-emerald-500/85 backdrop-blur-sm px-2 py-0.5 text-[11px] font-semibold text-dark-surface-dim">
                      <Check className="w-3 h-3 stroke-[3]" />
                      <span>Watched</span>
                    </span>
                  )}
                  <div className="absolute inset-x-3 bottom-2.5">
                    <span className="text-[12px] font-medium text-focus-ring tabular-nums line-clamp-1">
                      {item.years} · IMDb {item.rating} · {item.genre}
                    </span>
                  </div>
                </div>
                <h3 className="text-[13px] font-medium truncate text-dark-on-surface-variant group-hover:text-focus-ring group-focus-visible:text-focus-ring px-0.5">
                  {item.title}
                </h3>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
};
