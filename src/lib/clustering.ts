import type {
  AnalysisResult,
  ArtistCount,
  AudioFeatures,
  EraPeriod,
  EraShift,
  GenreShare,
  LibraryDataset,
  SavedTrack,
  TimelinePoint
} from './types';

export type EraGranularity = 'broad' | 'balanced' | 'detailed';

const MACRO_RULES: { macro: string; patterns: RegExp[] }[] = [
  {
    macro: 'Indie & Alt',
    patterns: [/\bindie\b/, /dream pop/, /shoegaze/, /bedroom pop/, /lo-fi indie/, /alternative/, /chillwave/, /slacker/]
  },
  {
    macro: 'Electronic',
    patterns: [
      /electro/,
      /\bhouse\b/,
      /techno/,
      /uk garage/,
      /\bedm\b/,
      /drum and bass/,
      /dnb/,
      /synthwave/,
      /idm/,
      /downtempo/,
      /breakbeat/,
      /dubstep/,
      /trance/,
      /club/,
      /dance/
    ]
  },
  {
    macro: 'Hip-Hop & Rap',
    patterns: [/hip hop/, /hip-hop/, /\brap\b/, /trap/, /boom bap/, /drill/, /grime/, /abstract hip/]
  },
  {
    macro: 'Jazz & Soul',
    patterns: [/jazz/, /\bsoul\b/, /funk/, /bossa/, /motown/, /afrobeat/, /city pop/]
  },
  {
    macro: 'R&B',
    patterns: [/r&b/, /rnb/, /neo soul/, /quiet storm/, /contemporary r/]
  },
  {
    macro: 'Rock & Post-Punk',
    patterns: [/rock/, /punk/, /grunge/, /britpop/, /new wave/, /psychedelic/, /garage rock/, /math rock/]
  },
  {
    macro: 'Folk & Acoustic',
    patterns: [/folk/, /acoustic/, /singer-songwriter/, /americana/, /country/, /bluegrass/, /chamber pop/]
  },
  {
    macro: 'Ambient & Instrumental',
    patterns: [/ambient/, /instrumental/, /soundtrack/, /neoclassical/, /minimalism/, /drone/, /lo-fi beats/, /piano/]
  },
  {
    macro: 'Pop',
    patterns: [/\bpop\b/, /synthpop/, /electropop/, /k-pop/, /j-pop/, /art pop/, /hyperpop/]
  },
  {
    macro: 'Metal & Heavy',
    patterns: [/metal/, /hardcore/, /screamo/, /doom/, /sludge/, /djent/]
  },
  {
    macro: 'Latin & Global',
    patterns: [/latin/, /reggaeton/, /salsa/, /cumbia/, /mpb/, /flamenco/, /afropop/, /reggae/, /dub/]
  },
  {
    macro: 'Classical',
    patterns: [/classical/, /orchestral/, /baroque/, /opera/, /chamber/]
  }
];

export function mapGenresToMacro(genres: string[]): string[] {
  if (!genres || genres.length === 0) return ['Unclassified'];
  const matched = new Set<string>();
  for (const raw of genres) {
    const g = raw.toLowerCase();
    for (const rule of MACRO_RULES) {
      if (rule.patterns.some((re) => re.test(g))) {
        matched.add(rule.macro);
      }
    }
  }
  return matched.size > 0 ? Array.from(matched) : ['Other'];
}

function formatMonthYear(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

function titleCaseGenre(genre: string): string {
  return genre
    .split(/(\s|-)/)
    .map((part) => {
      if (part === ' ' || part === '-') return part;
      if (part.toLowerCase() === 'r&b') return 'R&B';
      if (part.toLowerCase() === 'uk') return 'UK';
      if (part.toLowerCase() === 'edm') return 'EDM';
      if (part.toLowerCase() === 'idm') return 'IDM';
      if (part.toLowerCase() === 'k-pop') return 'K-Pop';
      if (part.toLowerCase() === 'j-pop') return 'J-Pop';
      if (part.toLowerCase() === 'lo-fi') return 'Lo-Fi';
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join('');
}

interface TasteVector {
  macro: Record<string, number>;
  fine: Record<string, number>;
  popularity: number; // 0..1
  nostalgia: number; // 0..1 (capped at 40 yrs)
  duration: number; // 0..1 (capped at 8 min)
  explicit: number; // 0..1
  energy: number | null;
  valence: number | null;
  danceability: number | null;
  acousticness: number | null;
}

function computeTasteVector(tracks: SavedTrack[]): TasteVector {
  const n = Math.max(tracks.length, 1);
  const macroCounts: Record<string, number> = {};
  const fineCounts: Record<string, number> = {};
  let totalMacro = 0;
  let totalFine = 0;

  let popSum = 0;
  let nostalgiaSum = 0;
  let durationSum = 0;
  let explicitSum = 0;

  let energySum = 0;
  let valenceSum = 0;
  let danceSum = 0;
  let acousticSum = 0;
  let audioCount = 0;

  for (const t of tracks) {
    for (const m of t.macroGenres) {
      macroCounts[m] = (macroCounts[m] ?? 0) + 1;
      totalMacro++;
    }
    for (const g of t.genres) {
      fineCounts[g] = (fineCounts[g] ?? 0) + 1;
      totalFine++;
    }
    popSum += t.popularity / 100;
    const gap = Math.max(0, t.addedYear - t.releaseYear);
    nostalgiaSum += Math.min(gap, 40) / 40;
    durationSum += Math.min(t.durationMs, 480000) / 480000;
    explicitSum += t.explicit ? 1 : 0;

    if (t.audioFeatures) {
      energySum += t.audioFeatures.energy;
      valenceSum += t.audioFeatures.valence;
      danceSum += t.audioFeatures.danceability;
      acousticSum += t.audioFeatures.acousticness;
      audioCount++;
    }
  }

  const macro: Record<string, number> = {};
  for (const [k, v] of Object.entries(macroCounts)) {
    macro[k] = v / Math.max(totalMacro, 1);
  }
  const fine: Record<string, number> = {};
  for (const [k, v] of Object.entries(fineCounts)) {
    fine[k] = v / Math.max(totalFine, 1);
  }

  return {
    macro,
    fine,
    popularity: popSum / n,
    nostalgia: nostalgiaSum / n,
    duration: durationSum / n,
    explicit: explicitSum / n,
    energy: audioCount > 0 ? energySum / audioCount : null,
    valence: audioCount > 0 ? valenceSum / audioCount : null,
    danceability: audioCount > 0 ? danceSum / audioCount : null,
    acousticness: audioCount > 0 ? acousticSum / audioCount : null
  };
}

function cosineDistance(a: Record<string, number>, b: Record<string, number>): number {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (const k of keys) {
    const va = a[k] ?? 0;
    const vb = b[k] ?? 0;
    dot += va * vb;
    magA += va * va;
    magB += vb * vb;
  }
  if (magA === 0 || magB === 0) return 0.5;
  const sim = dot / (Math.sqrt(magA) * Math.sqrt(magB));
  return Math.max(0, Math.min(1, 1 - sim));
}

function tasteDistance(a: TasteVector, b: TasteVector): number {
  const macroDist = cosineDistance(a.macro, b.macro);
  const fineDist = cosineDistance(a.fine, b.fine);
  const metaDist =
    (Math.abs(a.popularity - b.popularity) +
      Math.abs(a.nostalgia - b.nostalgia) +
      Math.abs(a.duration - b.duration) +
      Math.abs(a.explicit - b.explicit)) /
    4;

  if (
    a.energy !== null &&
    b.energy !== null &&
    a.valence !== null &&
    b.valence !== null &&
    a.danceability !== null &&
    b.danceability !== null &&
    a.acousticness !== null &&
    b.acousticness !== null
  ) {
    const audioDist =
      (Math.abs(a.energy - b.energy) +
        Math.abs(a.valence - b.valence) +
        Math.abs(a.danceability - b.danceability) +
        Math.abs(a.acousticness - b.acousticness)) /
      4;
    return macroDist * 0.48 + fineDist * 0.22 + metaDist * 0.12 + audioDist * 0.18;
  }

  return macroDist * 0.58 + fineDist * 0.26 + metaDist * 0.16;
}

interface TemporalCluster {
  tracks: SavedTrack[];
  vector: TasteVector;
}

function createInitialWindows(tracks: SavedTrack[]): TemporalCluster[] {
  if (tracks.length === 0) return [];
  // Group chronologically into quarters first, then merge very tiny quarters (< 5 tracks)
  const quarterMap = new Map<string, SavedTrack[]>();
  for (const t of tracks) {
    const d = new Date(t.addedTimestamp);
    const q = Math.floor(d.getUTCMonth() / 3) + 1;
    const key = `${d.getUTCFullYear()}-Q${q}`;
    const list = quarterMap.get(key) ?? [];
    list.push(t);
    quarterMap.set(key, list);
  }

  const rawGroups = Array.from(quarterMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([, list]) => list);

  // Merge tiny buckets into adjacent neighbor so we don't get 1-track clusters
  const merged: SavedTrack[][] = [];
  const minWindowSize = Math.max(4, Math.min(10, Math.floor(tracks.length / 22)));
  for (const group of rawGroups) {
    if (merged.length > 0 && merged[merged.length - 1].length < minWindowSize) {
      merged[merged.length - 1].push(...group);
    } else {
      merged.push([...group]);
    }
  }
  if (merged.length > 1 && merged[merged.length - 1].length < minWindowSize) {
    const last = merged.pop()!;
    merged[merged.length - 1].push(...last);
  }

  return merged.map((list) => ({
    tracks: list,
    vector: computeTasteVector(list)
  }));
}

function clusterContiguousEras(tracks: SavedTrack[], granularity: EraGranularity): SavedTrack[][] {
  const clusters = createInitialWindows(tracks);
  if (clusters.length <= 2) {
    return clusters.map((c) => c.tracks);
  }

  const targetCount =
    granularity === 'broad'
      ? Math.min(4, clusters.length)
      : granularity === 'detailed'
        ? Math.min(8, Math.max(5, Math.round(clusters.length * 0.55)))
        : Math.min(6, Math.max(3, Math.round(Math.sqrt(clusters.length * 1.4))));

  const distanceCeiling = granularity === 'broad' ? 0.52 : granularity === 'detailed' ? 0.24 : 0.36;

  while (clusters.length > targetCount) {
    let bestIdx = 0;
    let bestScore = Infinity;

    for (let i = 0; i < clusters.length - 1; i++) {
      const dist = tasteDistance(clusters[i].vector, clusters[i + 1].vector);
      // Slight Ward-like size preference so tiny clusters merge more readily than huge distinct eras
      const combinedRatio =
        (clusters[i].tracks.length + clusters[i + 1].tracks.length) / Math.max(tracks.length, 1);
      const score = dist * (0.85 + combinedRatio * 0.35);
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    // Stop early if remaining eras are strongly distinct and we're within a reasonable range
    if (clusters.length <= targetCount + 2 && bestScore > distanceCeiling) {
      break;
    }

    const combined = [...clusters[bestIdx].tracks, ...clusters[bestIdx + 1].tracks];
    clusters.splice(bestIdx, 2, {
      tracks: combined,
      vector: computeTasteVector(combined)
    });
  }

  return clusters.map((c) => c.tracks);
}

function groupByYear(tracks: SavedTrack[]): SavedTrack[][] {
  const byYear = new Map<number, SavedTrack[]>();
  for (const t of tracks) {
    const list = byYear.get(t.addedYear) ?? [];
    list.push(t);
    byYear.set(t.addedYear, list);
  }
  return Array.from(byYear.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([, list]) => list);
}

function computeTopShares(items: string[], limit: number): GenreShare[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    counts.set(item, (counts.get(item) ?? 0) + 1);
  }
  const total = Math.max(items.length, 1);
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, count]) => ({
      name,
      count,
      share: count / total
    }));
}

function buildEraLabel(
  topMacro: GenreShare[],
  topFine: GenreShare[],
  avgNostalgiaGap: number,
  mode: 'eras' | 'years',
  tracks: SavedTrack[],
  usedLabels: Set<string>
): string {
  if (mode === 'years') {
    return String(tracks[0]?.addedYear ?? 'Unknown');
  }

  const primaryMacro = topMacro.find((g) => g.name !== 'Unclassified' && g.name !== 'Other')?.name;
  const secondaryMacro = topMacro.find(
    (g) => g.name !== primaryMacro && g.name !== 'Unclassified' && g.name !== 'Other' && g.share >= 0.16
  )?.name;

  let candidate: string;
  if (topFine.length >= 2 && topFine[0].share >= 0.12) {
    const g1 = titleCaseGenre(topFine[0].name);
    const g2 = titleCaseGenre(topFine[1].name);
    candidate = g1.toLowerCase() === g2.toLowerCase() ? g1 : `${g1} & ${g2}`;
  } else if (primaryMacro && secondaryMacro) {
    candidate = `${primaryMacro.split(' & ')[0]} & ${secondaryMacro.split(' & ')[0]}`;
  } else if (primaryMacro) {
    candidate = avgNostalgiaGap >= 12 ? `Throwback ${primaryMacro}` : primaryMacro;
  } else {
    candidate = `${tracks[0]?.addedYear ?? ''} Listening Phase`.trim();
  }

  if (usedLabels.has(candidate)) {
    const yearTag = tracks[0]?.addedYear;
    candidate = yearTag ? `${candidate} (${yearTag})` : `${candidate} II`;
  }
  usedLabels.add(candidate);
  return candidate;
}

function selectSignatureTracks(tracks: SavedTrack[], eraVector: TasteVector, count = 6): SavedTrack[] {
  const scored = tracks.map((track) => {
    const tv = computeTasteVector([track]);
    const dist = tasteDistance(tv, eraVector);
    // Favor tracks closely matching the era's core taste
    return { track, score: 1 - dist };
  });

  scored.sort((a, b) => b.score - a.score);

  const selected: SavedTrack[] = [];
  const seenArtists = new Set<string>();

  for (const item of scored) {
    const leadArtist = item.track.artists[0]?.name ?? item.track.id;
    if (seenArtists.has(leadArtist) && selected.length < count - 1) continue;
    selected.push(item.track);
    seenArtists.add(leadArtist);
    if (selected.length >= count) break;
  }

  return selected;
}

function computeEraShift(prev: EraPeriod, curr: EraPeriod, prevVec: TasteVector, currVec: TasteVector): EraShift {
  const distance = tasteDistance(prevVec, currVec);
  const allMacros = new Set([...Object.keys(prevVec.macro), ...Object.keys(currVec.macro)]);
  const deltas: { genre: string; delta: number }[] = [];

  for (const g of allMacros) {
    if (g === 'Unclassified') continue;
    const d = (currVec.macro[g] ?? 0) - (prevVec.macro[g] ?? 0);
    deltas.push({ genre: g, delta: d });
  }

  const risingGenres = deltas
    .filter((d) => d.delta >= 0.08)
    .sort((a, b) => b.delta - a.delta)
    .slice(0, 2)
    .map((d) => d.genre);

  const fadingGenres = deltas
    .filter((d) => d.delta <= -0.08)
    .sort((a, b) => a.delta - b.delta)
    .slice(0, 2)
    .map((d) => d.genre);

  const popularityDelta = Math.round(curr.avgPopularity - prev.avgPopularity);
  const nostalgiaDelta = Number((curr.avgNostalgiaGap - prev.avgNostalgiaGap).toFixed(1));

  const parts: string[] = [];
  if (risingGenres.length > 0 && fadingGenres.length > 0) {
    parts.push(`Shifted toward ${risingGenres.join(' and ')}, moving away from ${fadingGenres.join(' and ')}.`);
  } else if (risingGenres.length > 0) {
    parts.push(`Leaned more heavily into ${risingGenres.join(' and ')}.`);
  } else if (fadingGenres.length > 0) {
    parts.push(`Dialed back ${fadingGenres.join(' and ')}.`);
  } else {
    parts.push('Taste stayed in a similar genre neighborhood with a fresh rotation of artists.');
  }

  if (Math.abs(popularityDelta) >= 6) {
    parts.push(
      popularityDelta > 0
        ? `More mainstream picks (+${popularityDelta} avg popularity).`
        : `Deeper cuts (${popularityDelta} avg popularity).`
    );
  } else if (Math.abs(nostalgiaDelta) >= 2.5) {
    parts.push(
      nostalgiaDelta > 0
        ? `Catalog leaned older (+${nostalgiaDelta} yrs nostalgia gap).`
        : `Catalog leaned newer (${nostalgiaDelta} yrs nostalgia gap).`
    );
  }

  return {
    distance,
    risingGenres,
    fadingGenres,
    popularityDelta,
    nostalgiaDelta,
    summary: parts.join(' ')
  };
}

function buildTimeline(tracks: SavedTrack[], periods: EraPeriod[], dominantMacroGenres: string[]): TimelinePoint[] {
  if (tracks.length === 0) return [];

  const spanMs = tracks[tracks.length - 1].addedTimestamp - tracks[0].addedTimestamp;
  const spanYears = spanMs / (1000 * 60 * 60 * 24 * 365.25);
  // Use monthly buckets for <= 2.5 years, quarterly buckets for longer spans so charts stay legible
  const useQuarterly = spanYears > 2.5;

  const bucketMap = new Map<string, SavedTrack[]>();
  for (const t of tracks) {
    const d = new Date(t.addedTimestamp);
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth();
    const key = useQuarterly ? `${y}-Q${Math.floor(m / 3) + 1}` : `${y}-${String(m + 1).padStart(2, '0')}`;
    const list = bucketMap.get(key) ?? [];
    list.push(t);
    bucketMap.set(key, list);
  }

  const keys = Array.from(bucketMap.keys()).sort();

  return keys.map((key) => {
    const list = bucketMap.get(key)!;
    const n = list.length;
    const midTimestamp = list[Math.floor(n / 2)].addedTimestamp;

    const macroCounts: Record<string, number> = {};
    let totalMacro = 0;
    let popSum = 0;
    let nostalgiaSum = 0;
    let durSum = 0;
    let energySum = 0;
    let valenceSum = 0;
    let audioCount = 0;

    for (const t of list) {
      popSum += t.popularity;
      nostalgiaSum += Math.max(0, t.addedYear - t.releaseYear);
      durSum += t.durationMs / 60000;
      if (t.audioFeatures) {
        energySum += t.audioFeatures.energy;
        valenceSum += t.audioFeatures.valence;
        audioCount++;
      }
      for (const m of t.macroGenres) {
        const bucketName = dominantMacroGenres.includes(m) ? m : 'Other';
        macroCounts[bucketName] = (macroCounts[bucketName] ?? 0) + 1;
        totalMacro++;
      }
    }

    const macroGenreShares: Record<string, number> = {};
    for (const g of [...dominantMacroGenres, 'Other']) {
      macroGenreShares[g] = (macroCounts[g] ?? 0) / Math.max(totalMacro, 1);
    }

    const matchedPeriod =
      periods.find((p) => midTimestamp >= p.startTimestamp && midTimestamp <= p.endTimestamp) ?? periods[0];

    const label = useQuarterly
      ? key.replace('-', ' ')
      : new Date(midTimestamp).toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });

    return {
      key,
      label,
      timestamp: midTimestamp,
      trackCount: n,
      avgPopularity: popSum / n,
      avgNostalgiaGap: nostalgiaSum / n,
      avgDurationMin: durSum / n,
      avgEnergy: audioCount > 0 ? energySum / audioCount : null,
      avgValence: audioCount > 0 ? valenceSum / audioCount : null,
      macroGenreShares,
      eraId: matchedPeriod?.id ?? 'era-0'
    };
  });
}

export function analyzeLibrary(
  dataset: LibraryDataset,
  mode: 'eras' | 'years',
  granularity: EraGranularity = 'balanced'
): AnalysisResult {
  const sorted = [...dataset.tracks].sort((a, b) => a.addedTimestamp - b.addedTimestamp);

  if (sorted.length === 0) {
    return {
      mode,
      periods: [],
      timeline: [],
      dominantMacroGenres: [],
      totalTracks: 0,
      uniqueArtists: 0,
      spanYears: '—',
      hasAudioFeatures: dataset.hasAudioFeatures
    };
  }

  const rawGroups = mode === 'years' ? groupByYear(sorted) : clusterContiguousEras(sorted, granularity);
  const usedLabels = new Set<string>();
  const vectors: TasteVector[] = [];

  const periods: EraPeriod[] = rawGroups.map((group, idx) => {
    const vector = computeTasteVector(group);
    vectors.push(vector);

    const allFineGenres = group.flatMap((t) => t.genres);
    const allMacroGenres = group.flatMap((t) => t.macroGenres);
    const topGenres = computeTopShares(allFineGenres, 6);
    const topMacroGenres = computeTopShares(allMacroGenres, 5);

    const artistCounts = new Map<string, number>();
    for (const t of group) {
      for (const a of t.artists) {
        artistCounts.set(a.name, (artistCounts.get(a.name) ?? 0) + 1);
      }
    }
    const topArtists: ArtistCount[] = Array.from(artistCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({ name, count, share: count / group.length }));

    const avgPopularity = group.reduce((sum, t) => sum + t.popularity, 0) / group.length;
    const releaseYears = group.map((t) => t.releaseYear).sort((a, b) => a - b);
    const medianReleaseYear = releaseYears[Math.floor(releaseYears.length / 2)];
    const avgNostalgiaGap =
      group.reduce((sum, t) => sum + Math.max(0, t.addedYear - t.releaseYear), 0) / group.length;
    const avgDurationMs = group.reduce((sum, t) => sum + t.durationMs, 0) / group.length;
    const explicitRate = group.filter((t) => t.explicit).length / group.length;

    const withAudio = group.filter((t) => t.audioFeatures !== null);
    let avgAudioFeatures: AudioFeatures | null = null;
    if (withAudio.length > 0) {
      avgAudioFeatures = {
        energy: withAudio.reduce((s, t) => s + t.audioFeatures!.energy, 0) / withAudio.length,
        valence: withAudio.reduce((s, t) => s + t.audioFeatures!.valence, 0) / withAudio.length,
        danceability: withAudio.reduce((s, t) => s + t.audioFeatures!.danceability, 0) / withAudio.length,
        acousticness: withAudio.reduce((s, t) => s + t.audioFeatures!.acousticness, 0) / withAudio.length,
        instrumentalness: withAudio.reduce((s, t) => s + t.audioFeatures!.instrumentalness, 0) / withAudio.length,
        tempo: withAudio.reduce((s, t) => s + t.audioFeatures!.tempo, 0) / withAudio.length
      };
    }

    const startTimestamp = group[0].addedTimestamp;
    const endTimestamp = group[group.length - 1].addedTimestamp;
    const startLabel = formatMonthYear(startTimestamp);
    const endLabel = formatMonthYear(endTimestamp);
    const dateRangeLabel = startLabel === endLabel ? startLabel : `${startLabel} – ${endLabel}`;

    const label = buildEraLabel(topMacroGenres, topGenres, avgNostalgiaGap, mode, group, usedLabels);

    return {
      id: mode === 'years' ? `year-${group[0].addedYear}` : `era-${idx + 1}`,
      index: idx,
      label,
      dateRangeLabel,
      startDate: group[0].addedAt,
      endDate: group[group.length - 1].addedAt,
      startTimestamp,
      endTimestamp,
      trackCount: group.length,
      tracks: group,
      topGenres,
      topMacroGenres,
      topArtists,
      avgPopularity,
      medianReleaseYear,
      avgNostalgiaGap,
      avgDurationMs,
      explicitRate,
      avgAudioFeatures,
      shiftFromPrevious: null,
      signatureTracks: selectSignatureTracks(group, vector, 6),
      colorSlot: idx % 6
    };
  });

  // Compute shift summaries between consecutive periods
  for (let i = 1; i < periods.length; i++) {
    periods[i].shiftFromPrevious = computeEraShift(periods[i - 1], periods[i], vectors[i - 1], vectors[i]);
  }

  // Global top 5 macro genres for the river chart
  const globalMacroShares = computeTopShares(
    sorted.flatMap((t) => t.macroGenres).filter((g) => g !== 'Unclassified' && g !== 'Other'),
    5
  );
  const dominantMacroGenres = globalMacroShares.map((g) => g.name);

  const uniqueArtists = new Set(sorted.flatMap((t) => t.artists.map((a) => a.name))).size;
  const firstYear = sorted[0].addedYear;
  const lastYear = sorted[sorted.length - 1].addedYear;
  const spanYears = firstYear === lastYear ? String(firstYear) : `${firstYear} – ${lastYear}`;

  const timeline = buildTimeline(sorted, periods, dominantMacroGenres);

  return {
    mode,
    periods,
    timeline,
    dominantMacroGenres,
    totalTracks: sorted.length,
    uniqueArtists,
    spanYears,
    hasAudioFeatures: dataset.hasAudioFeatures
  };
}
