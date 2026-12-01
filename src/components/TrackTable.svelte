<script lang="ts">
  import type { EraPeriod, SavedTrack } from '../lib/types';
  import Icons from './Icons.svelte';

  interface Props {
    period: EraPeriod;
    allTracks: SavedTrack[];
  }

  let { period, allTracks }: Props = $props();

  let scope = $state<'period' | 'all'>('period');
  let query = $state('');
  let sortKey = $state<'added' | 'release' | 'popularity' | 'name'>('added');
  let sortDir = $state<'asc' | 'desc'>('desc');
  let pageSize = $state(40);

  // Reset pagination when period or filter changes
  $effect(() => {
    void period.id;
    void scope;
    void query;
    pageSize = 40;
  });

  const filteredTracks = $derived.by(() => {
    const base = scope === 'period' ? period.tracks : allTracks;
    const q = query.trim().toLowerCase();
    const matched = q
      ? base.filter((t) => {
          if (t.name.toLowerCase().includes(q)) return true;
          if (t.albumName.toLowerCase().includes(q)) return true;
          if (t.artists.some((a) => a.name.toLowerCase().includes(q))) return true;
          if (t.genres.some((g) => g.toLowerCase().includes(q))) return true;
          return false;
        })
      : base;

    return [...matched].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'added') cmp = a.addedTimestamp - b.addedTimestamp;
      else if (sortKey === 'release') cmp = a.releaseYear - b.releaseYear;
      else if (sortKey === 'popularity') cmp = a.popularity - b.popularity;
      else cmp = a.name.localeCompare(b.name);
      return sortDir === 'asc' ? cmp : -cmp;
    });
  });

  const visibleTracks = $derived(filteredTracks.slice(0, pageSize));

  function toggleSort(key: typeof sortKey) {
    if (sortKey === key) {
      sortDir = sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      sortKey = key;
      sortDir = key === 'name' ? 'asc' : 'desc';
    }
  }

  function formatDate(ts: number): string {
    return new Date(ts).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC'
    });
  }
</script>

<section class="table-shell" aria-label="Saved tracks ledger">
  <div class="table-toolbar">
    <div>
      <h2 class="table-title">Saved tracks</h2>
      <p class="table-sub tabular">
        Showing {visibleTracks.length} of {filteredTracks.length}
        {scope === 'period' ? `in ${period.label}` : 'across entire archive'}
      </p>
    </div>

    <div class="toolbar-actions">
      <div class="scope-switch" role="group" aria-label="Track scope">
        <button
          type="button"
          class:active={scope === 'period'}
          aria-pressed={scope === 'period'}
          onclick={() => (scope = 'period')}
        >
          This period
        </button>
        <button
          type="button"
          class:active={scope === 'all'}
          aria-pressed={scope === 'all'}
          onclick={() => (scope = 'all')}
        >
          All tracks
        </button>
      </div>

      <label class="search-box">
        <span class="sr-only">Filter tracks by title, artist, album, or genre</span>
        <Icons name="search" size={15} />
        <input
          type="search"
          bind:value={query}
          placeholder="Filter track, artist, genre…"
          autocomplete="off"
        />
      </label>
    </div>
  </div>

  {#if filteredTracks.length === 0}
    <div class="table-empty">
      <p>No tracks match "{query}".</p>
      {#if query}
        <button type="button" class="clear-btn" onclick={() => (query = '')}>Clear filter</button>
      {/if}
    </div>
  {:else}
    <div class="table-scroll">
      <table>
        <thead>
          <tr>
            <th>
              <button type="button" class="sort-btn" onclick={() => toggleSort('name')}>
                Track & artist {sortKey === 'name' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
              </button>
            </th>
            <th>Genres</th>
            <th class="num-col">
              <button type="button" class="sort-btn" onclick={() => toggleSort('release')}>
                Released {sortKey === 'release' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
              </button>
            </th>
            <th class="num-col">
              <button type="button" class="sort-btn" onclick={() => toggleSort('popularity')}>
                Popularity {sortKey === 'popularity' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
              </button>
            </th>
            <th class="num-col">
              <button type="button" class="sort-btn" onclick={() => toggleSort('added')}>
                Saved on {sortKey === 'added' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          {#each visibleTracks as track (track.id)}
            <tr>
              <td class="track-cell">
                <div class="track-name">
                  {#if track.spotifyUrl}
                    <a href={track.spotifyUrl} target="_blank" rel="noreferrer">{track.name}</a>
                  {:else}
                    {track.name}
                  {/if}
                </div>
                <div class="track-artist">
                  {track.artists.map((a) => a.name).join(', ')}
                </div>
              </td>
              <td class="genre-cell">
                {#if track.genres.length > 0}
                  <div class="genre-tags">
                    {#each track.genres.slice(0, 2) as g}
                      <span class="genre-tag">{g}</span>
                    {/each}
                  </div>
                {:else}
                  <span class="muted">—</span>
                {/if}
              </td>
              <td class="num-col tabular">{track.releaseYear}</td>
              <td class="num-col">
                <div class="pop-cell">
                  <span class="pop-bar" aria-hidden="true">
                    <span class="pop-fill" style:width={`${track.popularity}%`}></span>
                  </span>
                  <span class="tabular">{track.popularity}</span>
                </div>
              </td>
              <td class="num-col tabular muted">{formatDate(track.addedTimestamp)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    {#if filteredTracks.length > visibleTracks.length}
      <div class="load-more-wrap">
        <button type="button" class="load-more-btn" onclick={() => (pageSize += 60)}>
          Show more tracks ({filteredTracks.length - visibleTracks.length} remaining)
        </button>
      </div>
    {/if}
  {/if}
</section>

<style>
  .table-shell {
    background-color: var(--color-elevated);
    border: 1px solid var(--color-rule);
    border-radius: var(--radius-lg);
    padding: var(--space-5);
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .table-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: var(--space-4);
    flex-wrap: wrap;
  }

  .table-title {
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: 400;
    line-height: 1.15;
    color: var(--color-ink);
  }

  .table-sub {
    font-size: var(--text-xs);
    color: var(--color-muted);
    margin-top: 2px;
  }

  .toolbar-actions {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
  }

  .scope-switch {
    display: inline-flex;
    background-color: var(--color-surface);
    border: 1px solid var(--color-rule);
    border-radius: var(--radius-md);
    padding: 2px;
  }

  .scope-switch button {
    border: 0;
    background: transparent;
    color: var(--color-ink-2);
    font-size: var(--text-xs);
    font-weight: 500;
    padding: 0.35rem 0.65rem;
    min-height: 32px;
    border-radius: calc(var(--radius-md) - 2px);
    transition: background-color var(--dur-micro) var(--ease-out), color var(--dur-micro) var(--ease-out);
  }

  .scope-switch button.active {
    background-color: var(--color-elevated);
    color: var(--color-ink);
  }

  .search-box {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    background-color: var(--color-paper);
    border: 1px solid var(--color-rule);
    border-radius: var(--radius-md);
    padding: 0 0.7rem;
    min-height: 36px;
    color: var(--color-muted);
  }

  .search-box:focus-within {
    border-color: var(--color-focus);
  }

  .search-box input {
    border: 0;
    background: transparent;
    color: var(--color-ink);
    font-size: var(--text-sm);
    width: 210px;
    outline: none;
  }

  .table-scroll {
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--text-sm);
  }

  thead tr {
    border-top: 1px solid var(--color-rule);
    border-bottom: 1px solid var(--color-rule-strong);
  }

  th {
    text-align: left;
    font-size: var(--text-xs);
    font-weight: 600;
    color: var(--color-muted);
    padding: 0.6rem 0.5rem;
    white-space: nowrap;
  }

  .sort-btn {
    border: 0;
    background: transparent;
    padding: 0;
    color: inherit;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
  }

  .sort-btn:hover {
    color: var(--color-ink);
  }

  tbody tr {
    border-bottom: 1px solid var(--color-rule);
  }

  tbody tr:hover {
    background-color: var(--color-paper);
  }

  td {
    padding: 0.6rem 0.5rem;
    vertical-align: middle;
  }

  .track-cell {
    max-width: 320px;
  }

  .track-name {
    font-weight: 600;
    color: var(--color-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .track-name a {
    color: var(--color-ink);
  }

  .track-name a:hover {
    color: var(--color-accent);
  }

  .track-artist {
    font-size: var(--text-xs);
    color: var(--color-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .genre-tags {
    display: flex;
    gap: 0.35rem;
    flex-wrap: wrap;
  }

  .genre-tag {
    font-size: var(--text-xs);
    color: var(--color-ink-2);
    background-color: var(--color-surface);
    padding: 0.12rem 0.45rem;
    border-radius: var(--radius-sm);
    white-space: nowrap;
  }

  .num-col {
    text-align: right;
    white-space: nowrap;
  }

  .pop-cell {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.45rem;
  }

  .pop-bar {
    width: 44px;
    height: 5px;
    background-color: var(--color-surface);
    border-radius: 2px;
    overflow: hidden;
    display: inline-block;
  }

  .pop-fill {
    display: block;
    height: 100%;
    background-color: var(--color-ink-2);
  }

  .muted {
    color: var(--color-muted);
  }

  .table-empty {
    padding: var(--space-6) var(--space-4);
    text-align: center;
    color: var(--color-muted);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-3);
  }

  .clear-btn,
  .load-more-btn {
    min-height: 36px;
    padding: 0.4rem 0.9rem;
    border-radius: var(--radius-md);
    border: 1px solid var(--color-rule);
    background-color: var(--color-paper);
    font-size: var(--text-sm);
    font-weight: 500;
    color: var(--color-ink);
    transition: background-color var(--dur-micro) var(--ease-out);
  }

  .clear-btn:hover,
  .load-more-btn:hover {
    background-color: var(--color-surface);
  }

  .load-more-wrap {
    display: flex;
    justify-content: center;
    padding-top: var(--space-2);
  }

  @media (max-width: 720px) {
    .table-shell {
      padding: var(--space-4);
    }

    .search-box input {
      width: 150px;
    }
  }
</style>
