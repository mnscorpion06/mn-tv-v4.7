import { CustomHomeRow, HouseholdProfile, MediaItem } from '../types/tv';

export interface RandomMovieRecommendation {
  movie: MediaItem;
  matchPercent: number;
  reason: string;
  matchedGenres: string[];
}

function parseGenres(genreStr: string): string[] {
  return genreStr
    .split(',')
    .map((g) => g.trim())
    .filter(Boolean);
}

/**
 * Builds a genre affinity map from the active profile's watch history,
 * Watch Later list, and enabled custom Home rows.
 */
function buildUserGenreProfile(
  allMedia: MediaItem[],
  profile: HouseholdProfile,
  customRows: CustomHomeRow[]
): Map<string, number> {
  const affinity = new Map<string, number>();

  const addWeight = (genre: string, weight: number) => {
    const key = genre.toLowerCase();
    affinity.set(key, (affinity.get(key) ?? 0) + weight);
  };

  for (const item of allMedia) {
    const genres = parseGenres(item.genre);
    const progress = profile.progressMap[item.id] ?? 0;
    const isSaved = profile.watchLaterIds.includes(item.id);

    if (progress > 0) {
      // Stronger signal the further into a title the user has watched
      const watchWeight = 1.2 + (progress / 100) * 1.8;
      genres.forEach((g) => addWeight(g, watchWeight));
    }

    if (isSaved) {
      genres.forEach((g) => addWeight(g, 1.8));
    }
  }

  for (const row of customRows) {
    if (row.enabled && row.filterGenre !== 'All') {
      addWeight(row.filterGenre, 1.5);
    }
  }

  return affinity;
}

/**
 * Picks a weighted-random movie tailored to the active user's viewing algorithm.
 * Avoids immediate repeats while keeping results genuinely varied on each roll.
 */
export function pickAlgorithmicRandomMovie(
  allMedia: MediaItem[],
  profile: HouseholdProfile,
  customRows: CustomHomeRow[],
  options?: {
    excludeIds?: string[];
    queryHint?: string;
  }
): RandomMovieRecommendation | null {
  const movies = allMedia.filter((item) => item.type === 'movie');
  if (movies.length === 0) return null;

  const excludeSet = new Set(options?.excludeIds ?? []);
  let candidates = movies.filter((m) => !excludeSet.has(m.id));
  if (candidates.length === 0) {
    // Allow cycling back through movies once all have been shown, avoiding only the last pick if possible
    const lastId = options?.excludeIds?.[options.excludeIds.length - 1];
    candidates = movies.length > 1 && lastId ? movies.filter((m) => m.id !== lastId) : movies;
  }

  const genreAffinity = buildUserGenreProfile(allMedia, profile, customRows);
  const maxAffinity = Math.max(1, ...Array.from(genreAffinity.values()));
  const normalizedHint = (options?.queryHint ?? '').trim().toLowerCase();

  const scored = candidates.map((movie) => {
    const genres = parseGenres(movie.genre);
    const matchedGenres: string[] = [];
    let genreScore = 0;

    for (const g of genres) {
      const weight = genreAffinity.get(g.toLowerCase()) ?? 0;
      if (weight > 0) {
        matchedGenres.push(g);
        genreScore += weight / maxAffinity;
      }
    }

    const normalizedGenreScore = genres.length > 0 ? Math.min(1, genreScore / genres.length) : 0;
    const imdbRating = Number.parseFloat(movie.rating) || 7.0;
    const ratingScore = Math.max(0, Math.min(1, (imdbRating - 5) / 5));

    const progress = profile.progressMap[movie.id] ?? 0;
    const isSaved = profile.watchLaterIds.includes(movie.id);

    // Prefer fresh discoveries and Watch Later picks over already-finished movies
    const discoveryScore = isSaved ? 1.0 : progress === 0 ? 0.85 : progress < 90 ? 0.55 : 0.15;

    // Bonus if the user currently typed a keyword/mood in search
    const hintMatch =
      normalizedHint.length > 0 &&
      (movie.title.toLowerCase().includes(normalizedHint) ||
        movie.genre.toLowerCase().includes(normalizedHint) ||
        movie.synopsis.toLowerCase().includes(normalizedHint));

    const composite =
      normalizedGenreScore * 0.5 +
      discoveryScore * 0.25 +
      ratingScore * 0.25 +
      (hintMatch ? 0.35 : 0);

    // Exponential temperature weighting so top-affinity movies are much more likely
    // while still giving lower-ranked discoveries a fair random chance
    const samplingWeight = Math.exp(composite * 2.4);

    return {
      movie,
      composite,
      samplingWeight,
      matchedGenres,
      isSaved,
      progress,
      hintMatch,
    };
  });

  const totalWeight = scored.reduce((sum, entry) => sum + entry.samplingWeight, 0);
  let cursor = Math.random() * totalWeight;
  let chosen = scored[scored.length - 1];

  for (const entry of scored) {
    cursor -= entry.samplingWeight;
    if (cursor <= 0) {
      chosen = entry;
      break;
    }
  }

  const matchPercent = Math.max(
    74,
    Math.min(99, Math.round(72 + chosen.composite * 26))
  );

  let reason: string;
  if (chosen.hintMatch && normalizedHint) {
    reason = `Matched your "${options?.queryHint?.trim()}" search & taste profile`;
  } else if (chosen.isSaved) {
    reason = `Picked from ${profile.name}'s Watch Later queue`;
  } else if (chosen.matchedGenres.length > 0 && chosen.progress === 0) {
    reason = `Unwatched ${chosen.matchedGenres.slice(0, 2).join(' & ')} pick for ${profile.name}`;
  } else if (chosen.matchedGenres.length > 0) {
    reason = `Based on your ${chosen.matchedGenres.slice(0, 2).join(' & ')} watch history`;
  } else if (profile.isKids) {
    reason = `Top family-friendly movie for ${profile.name}`;
  } else {
    reason = `Top-rated IMDb ${chosen.movie.rating} cinema discovery`;
  }

  return {
    movie: chosen.movie,
    matchPercent,
    reason,
    matchedGenres: chosen.matchedGenres,
  };
}
