import type { AudioFeatures, LibraryDataset, SavedTrack, SyncProgress } from './types';
import { mapGenresToMacro } from './clustering';

const API_BASE = 'https://api.spotify.com/v1';

interface RawSpotifyArtist {
  id: string;
  name: string;
  genres?: string[];
}

interface RawSpotifySavedTrackItem {
  added_at: string;
  track: {
    id: string | null;
    name: string;
    popularity?: number;
    duration_ms?: number;
    explicit?: boolean;
    external_urls?: { spotify?: string };
    artists: { id: string; name: string }[];
    album: {
      name: string;
      release_date?: string;
      images?: { url: string; width: number; height: number }[];
    };
  } | null;
}

interface RawAudioFeature {
  id: string;
  energy: number;
  valence: number;
  danceability: number;
  acousticness: number;
  instrumentalness: number;
  tempo: number;
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function spotifyFetch<T>(
  url: string,
  accessToken: string,
  signal?: AbortSignal,
  attempt = 0
): Promise<{ status: number; data: T | null }> {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal
  });

  if (response.status === 429 && attempt < 4) {
    const retryAfter = Number(response.headers.get('Retry-After') || '2');
    await sleep((retryAfter + 0.5) * 1000);
    return spotifyFetch<T>(url, accessToken, signal, attempt + 1);
  }

  if (response.status === 401) {
    throw new Error('Spotify session expired. Reconnect to refresh your access token.');
  }

  if (response.status === 403) {
    return { status: 403, data: null };
  }

  if (!response.ok) {
    throw new Error(`Spotify API error (${response.status}) while loading ${url.replace(API_BASE, '')}`);
  }

  const data = (await response.json()) as T;
  return { status: response.status, data };
}

function parseReleaseYear(releaseDate: string | undefined, fallbackYear: number): number {
  if (!releaseDate) return fallbackYear;
  const match = releaseDate.match(/^(\d{4})/);
  if (!match) return fallbackYear;
  const year = Number(match[1]);
  return year >= 1900 && year <= 2100 ? year : fallbackYear;
}

function pickAlbumImage(images?: { url: string; width: number; height: number }[]): string | null {
  if (!images || images.length === 0) return null;
  // Prefer medium ~300px cover for crisp thumbnails without huge payloads
  const medium = images.find((img) => img.width >= 200 && img.width <= 400);
  return (medium ?? images[0]).url;
}

export async function fetchSpotifyLibrary(
  accessToken: string,
  onProgress?: (progress: SyncProgress) => void,
  signal?: AbortSignal
): Promise<LibraryDataset> {
  onProgress?.({ phase: 'profile', loaded: 0, total: 1, message: 'Reading Spotify profile...' });

  const profileRes = await spotifyFetch<{ display_name?: string; id?: string }>(
    `${API_BASE}/me`,
    accessToken,
    signal
  );
  const userDisplayName = profileRes.data?.display_name || profileRes.data?.id || null;

interface RawTracksPage {
  items: RawSpotifySavedTrackItem[];
  total: number;
  next: string | null;
}

  // 1. Fetch all saved tracks
  const rawItems: RawSpotifySavedTrackItem[] = [];
  let nextUrl: string | null = `${API_BASE}/me/tracks?limit=50`;
  let totalTracks = 0;

  while (nextUrl) {
    const res: { status: number; data: RawTracksPage | null } = await spotifyFetch<RawTracksPage>(
      nextUrl,
      accessToken,
      signal
    );

    if (!res.data) {
      throw new Error('Unable to read Saved Tracks. Ensure user-library-read permission was granted.');
    }

    totalTracks = res.data.total;
    rawItems.push(...res.data.items);
    nextUrl = res.data.next;

    onProgress?.({
      phase: 'tracks',
      loaded: rawItems.length,
      total: Math.max(totalTracks, rawItems.length),
      message: `Loaded ${rawItems.length} of ${totalTracks} saved tracks...`
    });
  }

  // Filter out local/null tracks
  const validItems = rawItems.filter((item) => item.track && item.track.id);

  // 2. Fetch artist genres in batches of 50
  const artistIds = Array.from(
    new Set(
      validItems.flatMap((item) => (item.track?.artists ?? []).map((a) => a.id).filter(Boolean))
    )
  );

  const artistGenreMap = new Map<string, string[]>();
  const batchSize = 50;

  for (let i = 0; i < artistIds.length; i += batchSize) {
    const batch = artistIds.slice(i, i + batchSize);
    const res = await spotifyFetch<{ artists: (RawSpotifyArtist | null)[] }>(
      `${API_BASE}/artists?ids=${batch.join(',')}`,
      accessToken,
      signal
    );

    if (res.data?.artists) {
      for (const artist of res.data.artists) {
        if (artist && artist.id) {
          artistGenreMap.set(artist.id, artist.genres ?? []);
        }
      }
    }

    onProgress?.({
      phase: 'artists',
      loaded: Math.min(i + batch.length, artistIds.length),
      total: Math.max(artistIds.length, 1),
      message: `Fetching artist genres (${Math.min(i + batch.length, artistIds.length)} / ${artistIds.length})...`
    });
  }

  // 3. Probe audio features (gracefully skip if 403 for newer Spotify apps)
  const audioFeatureMap = new Map<string, AudioFeatures>();
  let hasAudioFeatures = false;
  const trackIds = validItems.map((item) => item.track!.id!);

  for (let i = 0; i < trackIds.length; i += 100) {
    const batch = trackIds.slice(i, i + 100);
    const res = await spotifyFetch<{ audio_features: (RawAudioFeature | null)[] }>(
      `${API_BASE}/audio-features?ids=${batch.join(',')}`,
      accessToken,
      signal
    );

    if (res.status === 403) {
      // Expected for newer Spotify Developer apps; fall back cleanly to metadata + genre clustering
      hasAudioFeatures = false;
      break;
    }

    if (res.data?.audio_features) {
      hasAudioFeatures = true;
      for (const feat of res.data.audio_features) {
        if (feat && feat.id) {
          audioFeatureMap.set(feat.id, {
            energy: feat.energy,
            valence: feat.valence,
            danceability: feat.danceability,
            acousticness: feat.acousticness,
            instrumentalness: feat.instrumentalness,
            tempo: feat.tempo
          });
        }
      }
    }

    onProgress?.({
      phase: 'audio',
      loaded: Math.min(i + batch.length, trackIds.length),
      total: Math.max(trackIds.length, 1),
      message: `Reading audio features (${Math.min(i + batch.length, trackIds.length)} / ${trackIds.length})...`
    });
  }

  const tracks: SavedTrack[] = validItems
    .map((item) => {
      const t = item.track!;
      const addedDate = new Date(item.added_at);
      const addedTimestamp = addedDate.getTime();
      const addedYear = addedDate.getUTCFullYear();
      const addedMonth = String(addedDate.getUTCMonth() + 1).padStart(2, '0');
      const addedMonthKey = `${addedYear}-${addedMonth}`;

      const genresSet = new Set<string>();
      for (const artist of t.artists) {
        for (const g of artistGenreMap.get(artist.id) ?? []) {
          genresSet.add(g.toLowerCase());
        }
      }
      const genres = Array.from(genresSet);
      const macroGenres = mapGenresToMacro(genres);

      return {
        id: t.id!,
        name: t.name,
        artists: t.artists.map((a) => ({ id: a.id, name: a.name })),
        albumName: t.album?.name ?? 'Unknown Album',
        albumImage: pickAlbumImage(t.album?.images),
        releaseDate: t.album?.release_date ?? `${addedYear}`,
        releaseYear: parseReleaseYear(t.album?.release_date, addedYear),
        addedAt: item.added_at,
        addedTimestamp,
        addedYear,
        addedMonthKey,
        popularity: t.popularity ?? 50,
        durationMs: t.duration_ms ?? 210000,
        explicit: Boolean(t.explicit),
        spotifyUrl: t.external_urls?.spotify ?? null,
        genres,
        macroGenres,
        audioFeatures: audioFeatureMap.get(t.id!) ?? null
      };
    })
    .sort((a, b) => a.addedTimestamp - b.addedTimestamp);

  onProgress?.({
    phase: 'done',
    loaded: tracks.length,
    total: tracks.length,
    message: `Analyzed ${tracks.length} saved tracks.`
  });

  return {
    source: 'spotify',
    fetchedAt: new Date().toISOString(),
    userDisplayName,
    hasAudioFeatures,
    tracks
  };
}
