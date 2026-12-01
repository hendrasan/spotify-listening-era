<script lang="ts">
  import type { EraPeriod } from '../lib/types';
  import Icons from './Icons.svelte';

  interface Props {
    period: EraPeriod;
    totalPeriods: number;
    hasPrev: boolean;
    hasNext: boolean;
    onPrev: () => void;
    onNext: () => void;
  }

  let { period, totalPeriods, hasPrev, hasNext, onPrev, onNext }: Props = $props();

  function formatDuration(ms: number): string {
    const totalSec = Math.round(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = String(totalSec % 60).padStart(2, '0');
    return `${min}:${sec}`;
  }

  function initialsFor(name: string): string {
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return '—';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }

  const maxGenreShare = $derived(
    period.topGenres.length > 0 ? Math.max(...period.topGenres.map((g) => g.share), 0.01) : 1
  );

  // Release decade breakdown (useful especially when Spotify audio features are unavailable)
  const decadeBreakdown = $derived.by(() => {
    const counts = new Map<string, number>();
    for (const t of period.tracks) {
      const dec = `${Math.floor(t.releaseYear / 10) * 10}s`;
      counts.set(dec, (counts.get(dec) ?? 0) + 1);
    }
    const total = Math.max(period.tracks.length, 1);
    return Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([decade, count]) => ({
        decade,
        count,
        pct: Math.round((count / total) * 100)
      }));
  });
</script>

<section class="detail-shell" aria-label="Selected period detail">
  <div class="detail-header">
    <div class="detail-title-group">
      <div class="period-meta tabular">
        <span>Period {period.index + 1} of {totalPeriods}</span>
        <span>{period.dateRangeLabel}</span>
      </div>
      <h1 class="era-title">{period.label}</h1>
    </div>

    <div class="pager" role="group" aria-label="Switch adjacent period">
      <button type="button" class="pager-btn" disabled={!hasPrev} onclick={onPrev} aria-label="Previous period">
        <Icons name="chevron-left" size={16} />
        <span>Previous</span>
      </button>
      <button type="button" class="pager-btn" disabled={!hasNext} onclick={onNext} aria-label="Next period">
        <span>Next</span>
        <Icons name="chevron-right" size={16} />
      </button>
    </div>
  </div>

  {#if period.shiftFromPrevious}
    <div class="shift-banner">
      <span class="shift-score tabular">
        {Math.round(period.shiftFromPrevious.distance * 100)}% taste shift
      </span>
      <p class="shift-text">{period.shiftFromPrevious.summary}</p>
    </div>
  {/if}

  <!-- Tabular Stat Row -->
  <dl class="stat-row">
    <div class="stat-item">
      <dt>Saved tracks</dt>
      <dd class="tabular">{period.trackCount}</dd>
    </div>
    <div class="stat-item">
      <dt>Median release year</dt>
      <dd class="tabular">{period.medianReleaseYear}</dd>
    </div>
    <div class="stat-item">
      <dt>Avg nostalgia gap</dt>
      <dd class="tabular">{period.avgNostalgiaGap.toFixed(1)} yrs</dd>
    </div>
    <div class="stat-item">
      <dt>Mainstream index</dt>
      <dd class="tabular">{Math.round(period.avgPopularity)} / 100</dd>
    </div>
    <div class="stat-item">
      <dt>Avg track length</dt>
      <dd class="tabular">{formatDuration(period.avgDurationMs)}</dd>
    </div>
  </dl>

  <div class="detail-grid">
    <!-- Left column: Genres + Artists -->
    <div class="detail-col">
      <div class="panel-block">
        <h3 class="block-title">Dominant genres</h3>
        {#if period.topGenres.length > 0}
          <ul class="bar-list">
            {#each period.topGenres as genre}
              {@const pct = Math.round(genre.share * 100)}
              {@const barWidth = Math.max(4, Math.round((genre.share / maxGenreShare) * 100))}
              <li class="bar-row">
                <div class="bar-label-row">
                  <span class="bar-name">{genre.name}</span>
                  <span class="bar-val tabular">{pct}%</span>
                </div>
                <div class="bar-track" aria-hidden="true">
                  <div class="bar-fill" style:width={`${barWidth}%`}></div>
                </div>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="empty-note">Spotify did not list fine-grained genres for these artists.</p>
        {/if}
      </div>

      <div class="panel-block">
        <h3 class="block-title">Top artists in this period</h3>
        <ol class="artist-list">
          {#each period.topArtists as artist, idx}
            <li class="artist-row">
              <span class="artist-rank tabular">{idx + 1}</span>
              <span class="artist-name">{artist.name}</span>
              <span class="artist-count tabular">
                {artist.count} {artist.count === 1 ? 'track' : 'tracks'}
              </span>
            </li>
          {/each}
        </ol>
      </div>
    </div>

    <!-- Right column: Audio / Release Profile + Signature Tracks -->
    <div class="detail-col">
      {#if period.avgAudioFeatures}
        {@const af = period.avgAudioFeatures}
        <div class="panel-block">
          <div class="block-head">
            <h3 class="block-title">Sonic profile</h3>
            <span class="block-meta tabular">{Math.round(af.tempo)} BPM avg</span>
          </div>
          <div class="profile-grid">
            {#each [
              { label: 'Energy', value: af.energy },
              { label: 'Danceability', value: af.danceability },
              { label: 'Mood (valence)', value: af.valence },
              { label: 'Acousticness', value: af.acousticness },
              { label: 'Instrumentalness', value: af.instrumentalness }
            ] as metric}
              <div class="profile-row">
                <span class="profile-label">{metric.label}</span>
                <div class="bar-track" aria-hidden="true">
                  <div class="bar-fill muted" style:width={`${Math.round(metric.value * 100)}%`}></div>
                </div>
                <span class="profile-val tabular">{Math.round(metric.value * 100)}%</span>
              </div>
            {/each}
          </div>
        </div>
      {:else}
        <div class="panel-block">
          <div class="block-head">
            <h3 class="block-title">Release decades</h3>
            <span class="block-meta">Audio features unavailable from API</span>
          </div>
          <div class="profile-grid">
            {#each decadeBreakdown as item}
              <div class="profile-row">
                <span class="profile-label tabular">{item.decade}</span>
                <div class="bar-track" aria-hidden="true">
                  <div class="bar-fill muted" style:width={`${Math.max(4, item.pct)}%`}></div>
                </div>
                <span class="profile-val tabular">{item.pct}%</span>
              </div>
            {/each}
          </div>
        </div>
      {/if}

      <div class="panel-block">
        <div class="block-head">
          <h3 class="block-title">Signature tracks</h3>
          <span class="block-meta">Closest to this era's center</span>
        </div>
        <ul class="signature-list">
          {#each period.signatureTracks as track (track.id)}
            <li class="sig-row">
              {#if track.albumImage}
                <img class="sleeve" src={track.albumImage} alt={`${track.albumName} cover`} loading="lazy" />
              {:else}
                <span class="sleeve sleeve-mono" aria-hidden="true">
                  {initialsFor(track.artists[0]?.name ?? track.name)}
                </span>
              {/if}
              <div class="sig-info">
                <div class="sig-name">
                  {#if track.spotifyUrl}
                    <a href={track.spotifyUrl} target="_blank" rel="noreferrer">{track.name}</a>
                  {:else}
                    {track.name}
                  {/if}
                </div>
                <div class="sig-sub">
                  {track.artists.map((a) => a.name).join(', ')}
                </div>
              </div>
              <span class="sig-year tabular">{track.releaseYear}</span>
            </li>
          {/each}
        </ul>
      </div>
    </div>
  </div>
</section>

<style>
  .detail-shell {
    background-color: var(--color-elevated);
    border: 1px solid var(--color-rule);
    border-radius: var(--radius-lg);
    padding: var(--space-5);
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .detail-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--space-4);
    flex-wrap: wrap;
  }

  .detail-title-group {
    min-width: 0;
  }

  .period-meta {
    display: flex;
    gap: var(--space-3);
    font-size: var(--text-xs);
    color: var(--color-muted);
    margin-bottom: var(--space-1);
  }

  .era-title {
    font-family: var(--font-display);
    font-size: var(--text-2xl);
    font-weight: 400;
    line-height: 1.1;
    color: var(--color-ink);
  }

  .pager {
    display: inline-flex;
    gap: var(--space-2);
  }

  .pager-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    min-height: 36px;
    padding: 0.35rem 0.7rem;
    background-color: var(--color-paper);
    border: 1px solid var(--color-rule);
    border-radius: var(--radius-md);
    font-size: var(--text-sm);
    font-weight: 500;
    color: var(--color-ink);
    transition: background-color var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out);
  }

  .pager-btn:hover:not(:disabled) {
    background-color: var(--color-surface);
    border-color: var(--color-rule-strong);
  }

  .pager-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .shift-banner {
    display: flex;
    align-items: baseline;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    background-color: var(--color-paper);
    border-left: 3px solid var(--color-accent);
    border-radius: 0 var(--radius-md) var(--radius-md) 0;
    flex-wrap: wrap;
  }

  .shift-score {
    font-size: var(--text-xs);
    font-weight: 700;
    color: var(--color-accent);
    white-space: nowrap;
  }

  .shift-text {
    font-size: var(--text-sm);
    color: var(--color-ink-2);
  }

  .stat-row {
    margin: 0;
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: var(--space-3);
    padding: var(--space-4) 0;
    border-top: 1px solid var(--color-rule);
    border-bottom: 1px solid var(--color-rule);
  }

  .stat-item dt {
    font-size: var(--text-xs);
    color: var(--color-muted);
    margin-bottom: 0.2rem;
  }

  .stat-item dd {
    margin: 0;
    font-size: var(--text-lg);
    font-weight: 600;
    color: var(--color-ink);
  }

  .detail-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
    gap: var(--space-6);
  }

  .detail-col {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
    min-width: 0;
  }

  .panel-block {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .block-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--space-2);
    flex-wrap: wrap;
  }

  .block-title {
    font-size: var(--text-base);
    font-weight: 600;
    color: var(--color-ink);
  }

  .block-meta {
    font-size: var(--text-xs);
    color: var(--color-muted);
  }

  .bar-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .bar-row {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .bar-label-row {
    display: flex;
    justify-content: space-between;
    font-size: var(--text-sm);
  }

  .bar-name {
    color: var(--color-ink);
    text-transform: capitalize;
  }

  .bar-val {
    color: var(--color-muted);
    font-size: var(--text-xs);
  }

  .bar-track {
    width: 100%;
    height: 7px;
    background-color: var(--color-surface);
    border-radius: 2px;
    overflow: hidden;
  }

  .bar-fill {
    height: 100%;
    background-color: var(--color-accent);
    border-radius: 0 2px 2px 0;
  }

  .bar-fill.muted {
    background-color: var(--color-ink-2);
  }

  .artist-list {
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--color-rule);
  }

  .artist-row {
    display: grid;
    grid-template-columns: 24px minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-2);
    padding: 0.5rem 0;
    border-bottom: 1px solid var(--color-rule);
    font-size: var(--text-sm);
  }

  .artist-rank {
    font-size: var(--text-xs);
    color: var(--color-muted);
  }

  .artist-name {
    font-weight: 500;
    color: var(--color-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .artist-count {
    font-size: var(--text-xs);
    color: var(--color-muted);
  }

  .profile-grid {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
  }

  .profile-row {
    display: grid;
    grid-template-columns: 124px minmax(0, 1fr) 40px;
    align-items: center;
    gap: var(--space-3);
    font-size: var(--text-sm);
  }

  .profile-label {
    color: var(--color-ink-2);
    font-size: var(--text-xs);
  }

  .profile-val {
    text-align: right;
    font-size: var(--text-xs);
    color: var(--color-muted);
  }

  .signature-list {
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--color-rule);
  }

  .sig-row {
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-3);
    padding: 0.55rem 0;
    border-bottom: 1px solid var(--color-rule);
  }

  .sleeve {
    width: 40px;
    height: 40px;
    border-radius: var(--radius-sm);
    object-fit: cover;
    border: 1px solid var(--color-rule);
  }

  .sleeve-mono {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background-color: var(--color-surface);
    color: var(--color-ink-2);
    font-size: var(--text-xs);
    font-weight: 600;
  }

  .sig-info {
    min-width: 0;
  }

  .sig-name {
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--color-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sig-name a {
    color: var(--color-ink);
  }

  .sig-name a:hover {
    color: var(--color-accent);
  }

  .sig-sub {
    font-size: var(--text-xs);
    color: var(--color-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sig-year {
    font-size: var(--text-xs);
    color: var(--color-muted);
  }

  .empty-note {
    font-size: var(--text-sm);
    color: var(--color-muted);
  }

  @media (max-width: 900px) {
    .stat-row {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .detail-grid {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-5);
    }
  }

  @media (max-width: 560px) {
    .detail-shell {
      padding: var(--space-4);
    }

    .stat-row {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
