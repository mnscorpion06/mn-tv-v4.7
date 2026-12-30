import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clapperboard,
  FastForward,
  Moon,
  Pause,
  Play,
  Rewind,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Subtitles,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MediaItem } from '../types/tv';
import { isAndroidTv, launchMediaInNuvio } from '../services/androidBridge';
import { tvAudio } from '../utils/tvAudio';
import { MediaArtwork } from './MediaArtwork';

interface MediaModalProps {
  item: MediaItem | null;
  allMedia: MediaItem[];
  sleepTimerRemainingSec: number | null;
  onSetSleepTimer: (minutes: number | null) => void;
  onClose: () => void;
  onSelectMedia: (item: MediaItem) => void;
  onToggleWatchLater: (id: string) => void;
  onUpdateProgress: (id: string, progress: number) => void;
  onToggleWatched: (id: string) => void;
  onRemoveContinueWatching: (id: string) => void;
}

const SUBTITLE_OPTIONS = ['Off', 'English [CC]', 'Spanish', 'French', 'Arabic'] as const;
type SubtitleTrack = (typeof SUBTITLE_OPTIONS)[number];

const AUDIO_OPTIONS = [
  'English Original • Atmos',
  'English • 5.1 Surround',
  'Spanish Dub • 5.1',
  'English Audio Description',
] as const;

const QUALITY_OPTIONS = ['4K HDR', '1080p HD', '720p Data Saver'] as const;
const SLEEP_TIMER_OPTIONS: Array<{ label: string; minutes: number | null }> = [
  { label: 'Off', minutes: null },
  { label: '1 min', minutes: 1 },
  { label: '15 min', minutes: 15 },
  { label: '30 min', minutes: 30 },
  { label: '45 min', minutes: 45 },
  { label: '60 min', minutes: 60 },
];

function formatSleepCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins >= 2) return `${Math.ceil(totalSeconds / 60)}m`;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const MediaModal: React.FC<MediaModalProps> = ({
  item,
  allMedia,
  sleepTimerRemainingSec,
  onSetSleepTimer,
  onClose,
  onSelectMedia,
  onToggleWatchLater,
  onUpdateProgress,
  onToggleWatched,
  onRemoveContinueWatching,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackMode, setPlaybackMode] = useState<'feature' | 'trailer'>('feature');
  const [isMuted, setIsMuted] = useState(false);
  const [selectedEp, setSelectedEp] = useState<string | null>(null);
  const [localProgress, setLocalProgress] = useState(0);
  const [trailerProgress, setTrailerProgress] = useState(0);
  const [subtitleTrack, setSubtitleTrack] = useState<SubtitleTrack>('English [CC]');
  const [audioTrack, setAudioTrack] = useState<string>(AUDIO_OPTIONS[0]);
  const [qualityTrack, setQualityTrack] = useState<string>(QUALITY_OPTIONS[0]);
  const [openTrackMenu, setOpenTrackMenu] = useState<'subtitles' | 'tracks' | 'sleep' | null>(null);
  const [hudNotice, setHudNotice] = useState<string | null>(null);

  const progressRef = useRef(0);
  const trailerRef = useRef(0);
  const hudTimerRef = useRef<number | null>(null);
  const itemId = item?.id ?? null;

  const flashHud = (label: string) => {
    setHudNotice(label);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => setHudNotice(null), 950);
  };

  useEffect(() => {
    return () => {
      if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (item) {
      const initial = item.progress ?? 0;
      setIsPlaying(false);
      setPlaybackMode('feature');
      setLocalProgress(initial);
      progressRef.current = initial;
      setTrailerProgress(0);
      trailerRef.current = 0;
      setSelectedEp(item.episodes?.[0]?.code ?? null);
      setOpenTrackMenu(null);
      setQualityTrack(item.videoFormat.includes('4K') ? '4K HDR' : '1080p HD');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemId]);

  useEffect(() => {
    progressRef.current = localProgress;
  }, [localProgress]);

  useEffect(() => {
    trailerRef.current = trailerProgress;
  }, [trailerProgress]);

  // Playback tick for either Feature or Trailer mode
  useEffect(() => {
    if (!itemId || !isPlaying) return;

    if (playbackMode === 'trailer') {
      const timer = window.setInterval(() => {
        const next = Math.min(100, trailerRef.current + 3);
        trailerRef.current = next;
        setTrailerProgress(next);
        if (next >= 100) {
          setIsPlaying(false);
        }
      }, 650);
      return () => window.clearInterval(timer);
    }

    const timer = window.setInterval(() => {
      const next = Math.min(100, progressRef.current + 1);
      progressRef.current = next;
      setLocalProgress(next);
      onUpdateProgress(itemId, next);
      if (next >= 100) {
        setIsPlaying(false);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [itemId, isPlaying, playbackMode, onUpdateProgress]);

  const seekBySeconds = (deltaSeconds: number) => {
    if (!item) return;
    tvAudio.playFocusTick();
    if (playbackMode === 'trailer') {
      const step = deltaSeconds > 0 ? 10 : -10;
      const next = Math.max(0, Math.min(100, trailerRef.current + step));
      trailerRef.current = next;
      setTrailerProgress(next);
      flashHud(deltaSeconds > 0 ? '+10s' : '-10s');
      return;
    }

    const totalSec = Math.max(60, item.durationMinutes * 60);
    const pctDelta = Math.max(2, Math.round((Math.abs(deltaSeconds) / totalSec) * 100));
    const signedDelta = deltaSeconds > 0 ? pctDelta : -pctDelta;
    const next = Math.max(0, Math.min(100, progressRef.current + signedDelta));
    progressRef.current = next;
    setLocalProgress(next);
    onUpdateProgress(item.id, next);
    flashHud(deltaSeconds > 0 ? '+10s' : '-10s');
  };

  const handleSkipIntro = () => {
    if (!item) return;
    tvAudio.playSelect();
    const target = Math.max(15, Math.min(100, progressRef.current + 10));
    progressRef.current = target;
    setLocalProgress(target);
    onUpdateProgress(item.id, target);
    setIsPlaying(true);
    flashHud('Skipped Intro');
  };

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName;
      const isTextFocused = activeTag === 'INPUT' && (document.activeElement as HTMLInputElement).type !== 'range';

      if (e.key === 'Escape') {
        e.preventDefault();
        if (openTrackMenu) {
          setOpenTrackMenu(null);
        } else {
          onClose();
        }
      } else if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        if (e.key === ' ' && (activeTag === 'BUTTON' || activeTag === 'INPUT')) return;
        if (isTextFocused) return;
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if ((e.key.toLowerCase() === 'j' || (e.shiftKey && e.key === 'ArrowLeft')) && !isTextFocused) {
        e.preventDefault();
        seekBySeconds(-10);
      } else if ((e.key.toLowerCase() === 'l' || (e.shiftKey && e.key === 'ArrowRight')) && !isTextFocused) {
        e.preventDefault();
        seekBySeconds(10);
      } else if (e.key.toLowerCase() === 'm' && !isTextFocused) {
        e.preventDefault();
        setIsMuted((m) => !m);
      } else if (
        e.key.toLowerCase() === 's' &&
        !isTextFocused &&
        playbackMode === 'feature' &&
        progressRef.current >= 1 &&
        progressRef.current <= 14
      ) {
        e.preventDefault();
        handleSkipIntro();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const upNextItems = useMemo(() => {
    if (!item) return [];
    const primaryGenre = item.genre.split(',')[0].trim().toLowerCase();
    const others = allMedia.filter((m) => m.id !== item.id);
    const sameGenre = others.filter((m) => m.genre.toLowerCase().includes(primaryGenre));
    const remainder = others.filter((m) => !sameGenre.includes(m));
    return [...sameGenre, ...remainder].slice(0, 3);
  }, [item, allMedia]);

  if (!item) return null;

  const activePct = playbackMode === 'trailer' ? trailerProgress : localProgress;
  const remainingMin = Math.max(0, Math.round(item.durationMinutes * (1 - localProgress / 100)));
  const formatTime = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  const captionList = playbackMode === 'trailer' ? item.trailerCaptions : item.captions;
  const activeCaptionIndex =
    captionList.length > 0
      ? Math.min(captionList.length - 1, Math.floor((activePct / 100) * captionList.length))
      : 0;
  const activeCaption = captionList[activeCaptionIndex] ?? '';

  const nextEpisode =
    item.episodes && selectedEp
      ? item.episodes[item.episodes.findIndex((e) => e.code === selectedEp) + 1] ?? null
      : null;

  const showUpNextPrompt = playbackMode === 'feature' && localProgress >= 92;

  return (
    <div
      data-tv-modal="true"
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-md flex items-center justify-center p-4 md:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-[20px] bg-dark-surface-container border border-dark-outline-variant shadow-2xl animate-modal-enter"
      >
        {/* Close Button */}
        <button
          type="button"
          data-tv-focusable="true"
          onClick={onClose}
          aria-label="Close detail view"
          className="tv-focusable absolute top-4 right-4 z-30 w-10 h-10 rounded-full bg-dark-surface-dim/85 border border-dark-outline-variant/60 text-focus-ring flex items-center justify-center hover:border-focus-ring transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Video Backdrop & Interactive Player Stage */}
        <div className="relative min-h-[380px] sm:min-h-0 sm:aspect-video w-full overflow-hidden bg-dark-surface-dim">
          <MediaArtwork
            item={item}
            className={`w-full h-full object-cover transition-all duration-700 ${
              isPlaying
                ? playbackMode === 'trailer'
                  ? 'tv-hero-kenburns brightness-95'
                  : 'scale-105 brightness-90'
                : 'scale-100 brightness-75'
            }`}
          />

          {/* Cinematic letterbox bars when playing Official Trailer */}
          {playbackMode === 'trailer' && (
            <>
              <div className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-black/90 z-10" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-black/90 z-10" />
            </>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-dark-surface-container via-dark-surface-container/35 to-transparent" />

          {/* Active Playback Badge */}
          {isPlaying && (
            <div className="absolute top-4 left-5 z-20 flex items-center gap-2 rounded-full bg-dark-surface-dim/85 border border-dark-outline-variant/70 px-3.5 py-1.5 text-[12px] font-medium text-focus-ring backdrop-blur-sm">
              <span>
                {playbackMode === 'trailer'
                  ? `Official Trailer (${item.trailerDuration})`
                  : `Playing${selectedEp ? ` • ${selectedEp}` : ''}`}
              </span>
              <span aria-hidden="true">•</span>
              <span className="tabular-nums">{qualityTrack}</span>
              {playbackMode === 'feature' && (
                <>
                  <span aria-hidden="true">•</span>
                  <span className="tabular-nums">{formatTime(remainingMin)} left</span>
                </>
              )}
            </div>
          )}

          {/* Live Synced Subtitles Overlay */}
          {isPlaying && subtitleTrack !== 'Off' && activeCaption && (
            <div className="pointer-events-none absolute inset-x-6 bottom-44 sm:bottom-40 z-20 flex justify-center">
              <div className="max-w-xl rounded-lg bg-black/80 px-4 py-2 text-center text-[14px] sm:text-[15px] font-medium text-white shadow-lg backdrop-blur-sm">
                {subtitleTrack === 'English [CC]'
                  ? activeCaption
                  : `[${subtitleTrack}] ${activeCaption}`}
              </div>
            </div>
          )}

          {/* Transient Seek / Skip HUD Overlay */}
          {hudNotice && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              <div className="rounded-full bg-dark-surface-dim/90 border border-focus-ring/50 px-5 py-2 text-[15px] font-semibold text-focus-ring shadow-2xl backdrop-blur-md animate-modal-enter tabular-nums">
                {hudNotice}
              </div>
            </div>
          )}

          {/* Skip Intro Floating CTA during opening intro window */}
          {playbackMode === 'feature' && localProgress >= 1 && localProgress <= 14 && (
            <button
              type="button"
              data-tv-focusable="true"
              onClick={handleSkipIntro}
              className="tv-focusable absolute right-5 bottom-44 sm:bottom-40 z-20 inline-flex items-center gap-2 rounded-full bg-dark-surface-dim/90 border border-focus-ring/80 px-4 py-2 text-[13px] font-semibold text-focus-ring shadow-xl backdrop-blur-md hover:bg-pill-active hover:text-on-pill-active transition-colors animate-modal-enter"
            >
              <SkipForward className="w-4 h-4" />
              <span>Skip Intro</span>
            </button>
          )}

          {/* Auto Up-Next Prompt near end of playback */}
          {showUpNextPrompt && (nextEpisode || upNextItems[0]) && (
            <div className="absolute top-14 right-5 z-20 max-w-xs rounded-2xl bg-dark-surface-dim/92 border border-focus-ring/50 p-3.5 flex flex-col gap-2 backdrop-blur-md animate-modal-enter">
              <div className="text-[11px] font-semibold text-dark-primary uppercase tracking-wider">
                Up Next
              </div>
              <div className="text-[14px] font-semibold text-focus-ring">
                {nextEpisode
                  ? `${nextEpisode.code} • ${nextEpisode.title}`
                  : upNextItems[0].title}
              </div>
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => {
                  tvAudio.playSelect();
                  if (nextEpisode) {
                    setSelectedEp(nextEpisode.code);
                    setLocalProgress(0);
                    progressRef.current = 0;
                    setIsPlaying(true);
                  } else if (upNextItems[0]) {
                    onSelectMedia(upNextItems[0]);
                  }
                }}
                className="tv-focusable self-start rounded-full bg-pill-active text-on-pill-active px-4 py-1.5 text-[12px] font-semibold"
              >
                Play Next Now
              </button>
            </div>
          )}

          {/* Title & Primary Controls Overlay */}
          <div className="absolute inset-x-6 md:inset-x-8 bottom-5 z-20 flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-dark-on-surface-variant">
                <span className="font-semibold text-focus-ring">{item.source}</span>
                <span aria-hidden="true">•</span>
                <span className="tabular-nums">{item.years}</span>
                <span aria-hidden="true">•</span>
                <span>{item.contentRating}</span>
                <span aria-hidden="true">•</span>
                <span className="tabular-nums">IMDb {item.rating}</span>
                <span aria-hidden="true">•</span>
                <span>{item.genre}</span>
                <span aria-hidden="true">•</span>
                <span>{item.videoFormat}</span>
                <span aria-hidden="true">•</span>
                <span>{item.audioFormat}</span>
              </div>
              <h2 className="font-headline text-[28px] md:text-[36px] leading-[1.08] font-semibold text-focus-ring tracking-tight">
                {item.title}
              </h2>
            </div>

            {/* Interactive Playback Scrubber */}
            <div className="flex flex-col gap-1">
              <input
                type="range"
                min={0}
                max={100}
                value={activePct}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (playbackMode === 'trailer') {
                    setTrailerProgress(val);
                    trailerRef.current = val;
                  } else {
                    setLocalProgress(val);
                    progressRef.current = val;
                    onUpdateProgress(item.id, val);
                  }
                }}
                aria-label="Playback progress"
                className="w-full h-1.5 accent-white bg-dark-surface-variant rounded-full cursor-pointer"
              />
              <div className="flex items-center justify-between text-[12px] text-dark-on-surface-variant tabular-nums">
                <span>
                  {playbackMode === 'trailer'
                    ? `Trailer • ${trailerProgress}%`
                    : `${localProgress}% watched`}
                </span>
                <span>
                  {playbackMode === 'trailer'
                    ? `${item.trailerDuration} preview`
                    : `${formatTime(remainingMin)} remaining`}
                </span>
              </div>
            </div>

            {/* Controls Row */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => {
                  tvAudio.playSelect();
                  if (isAndroidTv()) {
                    const launched = launchMediaInNuvio(item);
                    if (launched) {
                      onClose();
                      return;
                    }
                  }
                  if (playbackMode !== 'feature') {
                    setPlaybackMode('feature');
                    setIsPlaying(true);
                  } else {
                    setIsPlaying((p) => !p);
                  }
                }}
                className="tv-focusable inline-flex items-center gap-2 rounded-full bg-pill-active text-on-pill-active px-6 py-2.5 text-[15px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                {isPlaying && playbackMode === 'feature' ? (
                  <>
                    <Pause className="w-4 h-4 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>{localProgress > 0 && localProgress < 100 ? 'Resume' : 'Play'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => seekBySeconds(-10)}
                aria-label="Rewind 10 seconds (Shortcut: J)"
                title="Rewind 10s (J)"
                className="tv-focusable inline-flex items-center gap-1 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-focus-ring px-3.5 py-2.5 text-[13px] font-medium hover:border-focus-ring transition-colors whitespace-nowrap tabular-nums"
              >
                <Rewind className="w-3.5 h-3.5" />
                <span>-10s</span>
              </button>

              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => seekBySeconds(10)}
                aria-label="Forward 10 seconds (Shortcut: L)"
                title="Forward 10s (L)"
                className="tv-focusable inline-flex items-center gap-1 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-focus-ring px-3.5 py-2.5 text-[13px] font-medium hover:border-focus-ring transition-colors whitespace-nowrap tabular-nums"
              >
                <span>+10s</span>
                <FastForward className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => {
                  tvAudio.playSelect();
                  if (playbackMode === 'trailer') {
                    setIsPlaying((p) => !p);
                  } else {
                    setPlaybackMode('trailer');
                    setTrailerProgress(0);
                    trailerRef.current = 0;
                    setIsPlaying(true);
                  }
                }}
                className={`tv-focusable inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-[14px] font-medium transition-colors whitespace-nowrap ${
                  playbackMode === 'trailer'
                    ? 'bg-dark-primary-container/25 border-dark-primary text-focus-ring'
                    : 'bg-dark-surface-container-high border-dark-outline-variant text-focus-ring hover:border-focus-ring'
                }`}
              >
                <Clapperboard className="w-4 h-4" />
                <span>
                  {playbackMode === 'trailer' && isPlaying ? 'Pause Trailer' : 'Trailer'}
                </span>
              </button>

              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => {
                  tvAudio.playSelect();
                  onToggleWatchLater(item.id);
                }}
                className="tv-focusable inline-flex items-center gap-2 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-focus-ring px-4 py-2.5 text-[14px] font-medium hover:border-focus-ring transition-colors whitespace-nowrap"
              >
                {item.inWatchLater ? (
                  <>
                    <BookmarkCheck className="w-4 h-4 text-success" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" />
                    <span>Watch Later</span>
                  </>
                )}
              </button>

              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => {
                  tvAudio.playSelect();
                  const nextVal = localProgress >= 100 ? 0 : 100;
                  setIsPlaying(false);
                  setLocalProgress(nextVal);
                  progressRef.current = nextVal;
                  onToggleWatched(item.id);
                }}
                className={`tv-focusable inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-[14px] font-medium transition-colors whitespace-nowrap ${
                  localProgress >= 100
                    ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                    : 'bg-dark-surface-container-high border-dark-outline-variant text-focus-ring hover:border-focus-ring'
                }`}
              >
                <CheckCircle2 className={`w-4 h-4 ${localProgress >= 100 ? 'text-success' : ''}`} />
                <span>{localProgress >= 100 ? 'Watched' : 'Mark Watched'}</span>
              </button>

              {localProgress > 0 && playbackMode === 'feature' && (
                <>
                  <button
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => {
                      tvAudio.playSelect();
                      setLocalProgress(0);
                      progressRef.current = 0;
                      onUpdateProgress(item.id, 0);
                    }}
                    aria-label="Restart from beginning"
                    className="tv-focusable inline-flex items-center gap-1.5 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring px-3.5 py-2.5 text-[13px] font-medium transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Restart</span>
                  </button>

                  {localProgress < 100 && (
                    <button
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => {
                        tvAudio.playSelect();
                        setIsPlaying(false);
                        setLocalProgress(0);
                        progressRef.current = 0;
                        onRemoveContinueWatching(item.id);
                      }}
                      aria-label="Remove from Continue Watching"
                      className="tv-focusable inline-flex items-center gap-1.5 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-error hover:border-dark-error px-3.5 py-2.5 text-[13px] font-medium transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Remove</span>
                    </button>
                  )}
                </>
              )}

              {/* Subtitles, Audio/Quality Tracks, Mute */}
              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    tvAudio.playFocusTick();
                    setOpenTrackMenu((m) => (m === 'subtitles' ? null : 'subtitles'));
                  }}
                  aria-label="Subtitles and Captions"
                  className={`tv-focusable inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-medium transition-colors whitespace-nowrap ${
                    subtitleTrack !== 'Off' || openTrackMenu === 'subtitles'
                      ? 'bg-dark-surface-bright border-focus-ring text-focus-ring'
                      : 'bg-dark-surface-container-high border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring'
                  }`}
                >
                  <Subtitles className="w-4 h-4" />
                  <span className="hidden sm:inline">{subtitleTrack === 'Off' ? 'CC Off' : 'CC'}</span>
                </button>

                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    tvAudio.playFocusTick();
                    setOpenTrackMenu((m) => (m === 'tracks' ? null : 'tracks'));
                  }}
                  aria-label="Audio and Quality Tracks"
                  className={`tv-focusable inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-medium transition-colors whitespace-nowrap ${
                    openTrackMenu === 'tracks'
                      ? 'bg-dark-surface-bright border-focus-ring text-focus-ring'
                      : 'bg-dark-surface-container-high border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span className="hidden sm:inline">Tracks</span>
                </button>

                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    tvAudio.playFocusTick();
                    setOpenTrackMenu((m) => (m === 'sleep' ? null : 'sleep'));
                  }}
                  aria-label="Sleep Timer"
                  className={`tv-focusable inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-medium transition-colors whitespace-nowrap tabular-nums ${
                    sleepTimerRemainingSec !== null || openTrackMenu === 'sleep'
                      ? 'bg-dark-surface-bright border-focus-ring text-focus-ring'
                      : 'bg-dark-surface-container-high border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring'
                  }`}
                >
                  <Moon className={`w-4 h-4 ${sleepTimerRemainingSec !== null ? 'text-accent' : ''}`} />
                  <span className="hidden sm:inline">
                    {sleepTimerRemainingSec !== null
                      ? formatSleepCountdown(sleepTimerRemainingSec)
                      : 'Sleep'}
                  </span>
                </button>

                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => setIsMuted((m) => !m)}
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                  className="tv-focusable w-9 h-9 rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-focus-ring flex items-center justify-center hover:border-focus-ring transition-colors"
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Inline Subtitles / Audio & Quality / Sleep Timer Drawer */}
        {openTrackMenu && (
          <div className="border-b border-dark-outline-variant/60 bg-dark-surface-container-low px-6 md:px-8 py-4 flex flex-col gap-3">
            {openTrackMenu === 'sleep' ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[13px] font-semibold text-focus-ring">
                    Sleep Timer
                  </div>
                  <span className="text-[12px] text-dark-on-surface-variant tabular-nums">
                    {sleepTimerRemainingSec !== null
                      ? `Standby in ${formatSleepCountdown(sleepTimerRemainingSec)}`
                      : 'Automatically pauses playback and enters standby'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {SLEEP_TIMER_OPTIONS.map((opt) => {
                    const isOffActive = opt.minutes === null && sleepTimerRemainingSec === null;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        data-tv-focusable="true"
                        onClick={() => {
                          tvAudio.playSelect();
                          onSetSleepTimer(opt.minutes);
                        }}
                        className={`tv-focusable rounded-full px-4 py-1.5 text-[13px] font-medium border transition-colors ${
                          isOffActive
                            ? 'bg-pill-active text-on-pill-active border-pill-active'
                            : 'bg-dark-surface-container border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring hover:border-focus-ring'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : openTrackMenu === 'subtitles' ? (
              <>
                <div className="text-[13px] font-semibold text-focus-ring">
                  Subtitles & Closed Captions
                </div>
                <div className="flex flex-wrap gap-2">
                  {SUBTITLE_OPTIONS.map((track) => (
                    <button
                      key={track}
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => {
                        tvAudio.playSelect();
                        setSubtitleTrack(track);
                      }}
                      className={`tv-focusable rounded-full px-4 py-1.5 text-[13px] font-medium border transition-colors ${
                        subtitleTrack === track
                          ? 'bg-pill-active text-on-pill-active border-pill-active'
                          : 'bg-dark-surface-container border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring'
                      }`}
                    >
                      {track}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <div className="text-[13px] font-semibold text-focus-ring">Audio Track</div>
                  <div className="flex flex-wrap gap-2">
                    {AUDIO_OPTIONS.map((track) => (
                      <button
                        key={track}
                        type="button"
                        data-tv-focusable="true"
                        onClick={() => {
                          tvAudio.playSelect();
                          setAudioTrack(track);
                        }}
                        className={`tv-focusable rounded-full px-3.5 py-1.5 text-[12px] font-medium border transition-colors ${
                          audioTrack === track
                            ? 'bg-pill-active text-on-pill-active border-pill-active'
                            : 'bg-dark-surface-container border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring'
                        }`}
                      >
                        {track}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <div className="text-[13px] font-semibold text-focus-ring">Video Quality</div>
                  <div className="flex flex-wrap gap-2">
                    {QUALITY_OPTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        data-tv-focusable="true"
                        onClick={() => {
                          tvAudio.playSelect();
                          setQualityTrack(q);
                        }}
                        className={`tv-focusable rounded-full px-3.5 py-1.5 text-[12px] font-medium border transition-colors ${
                          qualityTrack === q
                            ? 'bg-pill-active text-on-pill-active border-pill-active'
                            : 'bg-dark-surface-container border-dark-outline-variant text-dark-on-surface-variant hover:text-focus-ring'
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Synopsis, Cast & Crew, Episodes, and Up Next Queue */}
        <div className="p-6 md:p-8 flex flex-col gap-7">
          <div className="flex flex-col gap-2">
            <p className="text-[15px] leading-[1.6] text-dark-on-surface-variant max-w-3xl">
              {item.synopsis}
            </p>
            <p className="text-[13px] text-dark-outline">
              {item.type === 'series' ? 'Created by' : 'Directed by'}{' '}
              <span className="text-dark-on-surface font-medium">{item.creator}</span>
              <span aria-hidden="true"> · </span>
              <span>Audio: {audioTrack}</span>
            </p>
          </div>

          {/* Cast Roster */}
          {item.cast.length > 0 && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 text-[15px] font-semibold text-focus-ring">
                <Users className="w-4 h-4 text-dark-primary" aria-hidden="true" />
                <h3>Cast & Starring</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {item.cast.map((member) => {
                  const initials = member.name
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('');
                  return (
                    <div
                      key={member.name}
                      className="rounded-xl bg-dark-surface-container-low border border-dark-outline-variant/50 px-3.5 py-3 flex items-center gap-3"
                    >
                      <div className="w-9 h-9 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center text-[12px] font-semibold text-dark-primary shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-focus-ring truncate">
                          {member.name}
                        </div>
                        <div className="text-[12px] text-dark-outline truncate">{member.role}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Episodes List */}
          {item.episodes && item.episodes.length > 0 && (
            <div className="flex flex-col gap-3">
              <h3 className="text-[15px] font-semibold text-focus-ring">Episodes</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {item.episodes.map((ep) => {
                  const active = selectedEp === ep.code;
                  return (
                    <button
                      key={ep.code}
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => {
                        tvAudio.playSelect();
                        setSelectedEp(ep.code);
                        setPlaybackMode('feature');
                        setLocalProgress(0);
                        progressRef.current = 0;
                        setIsPlaying(true);
                      }}
                      className={`tv-focusable-subtle flex flex-col gap-1 rounded-xl border px-4 py-3 text-left transition-colors ${
                        active
                          ? 'bg-dark-surface-container-high border-focus-ring text-focus-ring'
                          : 'bg-dark-surface-container-low border-dark-outline-variant/60 text-dark-on-surface-variant hover:border-dark-outline hover:text-focus-ring'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className="text-[12px] font-semibold text-dark-primary tabular-nums">
                          {ep.code}
                        </span>
                        <span className="text-[12px] text-dark-outline tabular-nums">
                          {ep.duration}
                        </span>
                      </div>
                      <div className="text-[14px] font-semibold text-focus-ring truncate">
                        {ep.title}
                      </div>
                      {ep.synopsis && (
                        <p className="text-[12px] text-dark-on-surface-variant line-clamp-2">
                          {ep.synopsis}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Up Next Queue */}
          {upNextItems.length > 0 && (
            <div className="flex flex-col gap-3">
              <h3 className="text-[15px] font-semibold text-focus-ring">Up Next Queue</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {upNextItems.map((nextItem) => (
                  <button
                    key={nextItem.id}
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => {
                      tvAudio.playSelect();
                      onSelectMedia(nextItem);
                    }}
                    className="tv-focusable-subtle group text-left flex flex-col gap-2 rounded-xl border border-dark-outline-variant/60 bg-dark-surface-container-low p-2 hover:border-focus-ring"
                  >
                    <div className="aspect-video w-full rounded-lg overflow-hidden bg-dark-surface-container-high">
                      <MediaArtwork item={nextItem} />
                    </div>
                    <div className="px-1">
                      <div className="text-[13px] font-semibold text-focus-ring truncate">
                        {nextItem.title}
                      </div>
                      <div className="text-[12px] text-dark-outline tabular-nums truncate">
                        {nextItem.years} • IMDb {nextItem.rating} • {nextItem.genre.split(',')[0]}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
