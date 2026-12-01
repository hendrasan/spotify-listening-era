export interface AudioFeatures {
  energy: number;
  valence: number;
  danceability: number;
  acousticness: number;
  instrumentalness: number;
  tempo: number;
}

export interface TrackArtist {
  id: string;
  name: string;
}

export interface SavedTrack {
  id: string;
  name: string;
  artists: TrackArtist[];
  albumName: string;
  albumImage: string | null;
  releaseDate: string;
  releaseYear: number;
  addedAt: string;
  addedTimestamp: number;
  addedYear: number;
  addedMonthKey: string; // YYYY-MM
  popularity: number; // 0 - 100
  durationMs: number;
  explicit: boolean;
  spotifyUrl: string | null;
  genres: string[];
  macroGenres: string[];
  audioFeatures: AudioFeatures | null;
}

export interface LibraryDataset {
  source: 'demo' | 'spotify' | 'import';
  fetchedAt: string;
  userDisplayName: string | null;
  hasAudioFeatures: boolean;
  tracks: SavedTrack[];
}

export interface GenreShare {
  name: string;
  count: number;
  share: number; // 0 - 1
}

export interface ArtistCount {
  name: string;
  count: number;
  share: number; // 0 - 1
}

export interface EraShift {
  distance: number; // 0 - 1 cosine distance
  risingGenres: string[];
  fadingGenres: string[];
  popularityDelta: number;
  nostalgiaDelta: number;
  summary: string;
}

export interface EraPeriod {
  id: string;
  index: number;
  label: string;
  dateRangeLabel: string;
  startDate: string;
  endDate: string;
  startTimestamp: number;
  endTimestamp: number;
  trackCount: number;
  tracks: SavedTrack[];
  topGenres: GenreShare[];
  topMacroGenres: GenreShare[];
  topArtists: ArtistCount[];
  avgPopularity: number;
  medianReleaseYear: number;
  avgNostalgiaGap: number; // years between addedYear and releaseYear
  avgDurationMs: number;
  explicitRate: number; // 0 - 1
  avgAudioFeatures: AudioFeatures | null;
  shiftFromPrevious: EraShift | null;
  signatureTracks: SavedTrack[];
  colorSlot: number; // 0..5 index in the accent ramp
}

export interface TimelinePoint {
  key: string; // YYYY-MM or YYYY-Q#
  label: string;
  timestamp: number;
  trackCount: number;
  avgPopularity: number;
  avgNostalgiaGap: number;
  avgDurationMin: number;
  avgEnergy: number | null;
  avgValence: number | null;
  macroGenreShares: Record<string, number>;
  eraId: string;
}

export interface AnalysisResult {
  mode: 'eras' | 'years';
  periods: EraPeriod[];
  timeline: TimelinePoint[];
  dominantMacroGenres: string[]; // ordered top 5 macro genres across whole library
  totalTracks: number;
  uniqueArtists: number;
  spanYears: string;
  hasAudioFeatures: boolean;
}

export interface SyncProgress {
  phase: 'profile' | 'tracks' | 'artists' | 'audio' | 'done';
  loaded: number;
  total: number;
  message: string;
}

export interface SpotifyTokenSet {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number; // epoch ms
  clientId: string;
}
