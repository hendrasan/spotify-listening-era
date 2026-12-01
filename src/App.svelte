<script lang="ts">
  import { onMount } from 'svelte';
  import { analyzeLibrary, type EraGranularity } from './lib/clustering';
  import { createDemoDataset } from './lib/demoData';
  import {
    disconnectSpotify,
    getValidAccessToken,
    handleSpotifyCallbackIfPresent
  } from './lib/spotifyAuth';
  import { fetchSpotifyLibrary } from './lib/spotifyApi';
  import { clearCachedDataset, loadCachedDataset, saveCachedDataset } from './lib/storage';
  import type { LibraryDataset, SyncProgress } from './lib/types';
  import TopBar from './components/TopBar.svelte';
  import EraTimeline from './components/EraTimeline.svelte';
  import EraDetail from './components/EraDetail.svelte';
  import TasteMetrics from './components/TasteMetrics.svelte';
  import TrackTable from './components/TrackTable.svelte';
  import ConnectModal from './components/ConnectModal.svelte';
  import Icons from './components/Icons.svelte';

  function readInitialParams(): {
    mode: 'eras' | 'years';
    granularity: EraGranularity;
    periodId: string | null;
  } {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('mode') === 'years' ? 'years' : 'eras';
    const g = params.get('granularity');
    const granularity: EraGranularity = g === 'broad' || g === 'detailed' ? g : 'balanced';
    const periodId = params.get('period');
    return { mode, granularity, periodId };
  }

  const initial = readInitialParams();

  let dataset = $state<LibraryDataset>(createDemoDataset());
  let mode = $state<'eras' | 'years'>(initial.mode);
  let granularity = $state<EraGranularity>(initial.granularity);
  let requestedPeriodId = $state<string | null>(initial.periodId);

  let connectOpen = $state(false);
  let isSyncing = $state(false);
  let syncProgress = $state<SyncProgress | null>(null);
  let errorMessage = $state<string | null>(null);

  const analysis = $derived(analyzeLibrary(dataset, mode, granularity));

  const selectedPeriod = $derived.by(() => {
    if (analysis.periods.length === 0) return null;
    if (requestedPeriodId) {
      const found = analysis.periods.find((p) => p.id === requestedPeriodId);
      if (found) return found;
    }
    // Default to the most recent era/year so the user lands on their latest phase
    return analysis.periods[analysis.periods.length - 1];
  });

  const selectedIndex = $derived(
    selectedPeriod ? analysis.periods.findIndex((p) => p.id === selectedPeriod.id) : -1
  );

  // Sync UI state into URL query params
  $effect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('mode', mode);
    if (mode === 'eras') {
      url.searchParams.set('granularity', granularity);
    } else {
      url.searchParams.delete('granularity');
    }
    if (selectedPeriod) {
      url.searchParams.set('period', selectedPeriod.id);
    }
    window.history.replaceState({}, '', `${url.pathname}?${url.searchParams.toString()}`);
  });

  async function syncFromSpotify(token: string) {
    isSyncing = true;
    errorMessage = null;
    syncProgress = { phase: 'profile', loaded: 0, total: 1, message: 'Connecting to Spotify…' };

    try {
      const fresh = await fetchSpotifyLibrary(token, (p) => {
        syncProgress = p;
      });
      dataset = fresh;
      requestedPeriodId = null;
      await saveCachedDataset(fresh);
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Failed to load Spotify library.';
    } finally {
      isSyncing = false;
      syncProgress = null;
    }
  }

  async function handleResync() {
    errorMessage = null;
    const token = await getValidAccessToken();
    if (!token) {
      connectOpen = true;
      errorMessage = 'Your Spotify session expired. Authorize again to refresh.';
      return;
    }
    await syncFromSpotify(token);
  }

  function handleUseDemo() {
    dataset = createDemoDataset();
    requestedPeriodId = null;
    errorMessage = null;
  }

  async function handleDisconnect() {
    disconnectSpotify();
    await clearCachedDataset();
    dataset = createDemoDataset();
    requestedPeriodId = null;
    errorMessage = null;
  }

  async function handleImportDataset(imported: LibraryDataset) {
    dataset = imported;
    requestedPeriodId = null;
    errorMessage = null;
    await saveCachedDataset(imported);
  }

  onMount(async () => {
    // 1. Check if returning from Spotify PKCE OAuth callback
    const cb = await handleSpotifyCallbackIfPresent();
    if (cb.handled) {
      if (cb.error) {
        errorMessage = cb.error;
        connectOpen = true;
        return;
      }
      if (cb.tokens) {
        await syncFromSpotify(cb.tokens.accessToken);
        return;
      }
    }

    // 2. Otherwise restore cached Spotify/imported dataset if present
    const cached = await loadCachedDataset();
    if (cached && cached.tracks.length > 0) {
      dataset = cached;
    }
  });

  function selectPrevPeriod() {
    if (selectedIndex > 0) {
      requestedPeriodId = analysis.periods[selectedIndex - 1].id;
    }
  }

  function selectNextPeriod() {
    if (selectedIndex >= 0 && selectedIndex < analysis.periods.length - 1) {
      requestedPeriodId = analysis.periods[selectedIndex + 1].id;
    }
  }
</script>

<div class="app-frame">
  <TopBar
    source={dataset.source}
    userDisplayName={dataset.userDisplayName}
    {mode}
    {granularity}
    {isSyncing}
    onModeChange={(next) => {
      mode = next;
      requestedPeriodId = null;
    }}
    onGranularityChange={(next) => {
      granularity = next;
      requestedPeriodId = null;
    }}
    onOpenConnect={() => (connectOpen = true)}
    onResync={handleResync}
  />

  <main class="main-container">
    <!-- Sample banner (honest, dismissible via Connect) -->
    {#if dataset.source === 'demo' && !isSyncing}
      <div class="sample-bar">
        <p>
          Viewing a <strong>sample 2020–2026 archive</strong> ({analysis.totalTracks} tracks across {analysis.periods.length} detected eras). Connect your Spotify Client ID whenever you're ready to analyze your own saved tracks.
        </p>
        <button type="button" class="sample-cta" onclick={() => (connectOpen = true)}>
          Connect Spotify
        </button>
      </div>
    {/if}

    <!-- Error state -->
    {#if errorMessage}
      <div class="error-banner" role="alert">
        <div class="error-content">
          <Icons name="alert" size={18} />
          <span>{errorMessage}</span>
        </div>
        <button type="button" class="error-dismiss" onclick={() => (errorMessage = null)}>
          Dismiss
        </button>
      </div>
    {/if}

    <!-- Loading / Syncing state -->
    {#if isSyncing && syncProgress}
      {@const pct = syncProgress.total > 0 ? Math.min(100, Math.round((syncProgress.loaded / syncProgress.total) * 100)) : 15}
      <section class="sync-panel" aria-live="polite">
        <div class="sync-row">
          <strong>{syncProgress.message}</strong>
          <span class="tabular">{pct}%</span>
        </div>
        <div class="sync-bar" aria-hidden="true">
          <div class="sync-fill" style:width={`${pct}%`}></div>
        </div>
        <div class="skeleton-grid" aria-hidden="true">
          <div class="skel skel-lg"></div>
          <div class="skel skel-md"></div>
        </div>
      </section>
    {:else if analysis.periods.length === 0 || !selectedPeriod}
      <!-- Empty state -->
      <section class="empty-state">
        <h1 class="empty-title">No saved tracks in this archive</h1>
        <p class="empty-sub">
          Connect a Spotify account with Liked Songs, or load the sample archive to explore how Listening Eras works.
        </p>
        <div class="empty-actions">
          <button type="button" class="btn-primary" onclick={() => (connectOpen = true)}>
            Connect Spotify
          </button>
          <button type="button" class="btn-secondary" onclick={handleUseDemo}>
            Load sample archive
          </button>
        </div>
      </section>
    {:else}
      <!-- Archive Overview Strip -->
      <section class="overview-bar" aria-label="Archive summary">
        <div class="overview-item">
          <span class="overview-label">Archive span</span>
          <span class="overview-value tabular">{analysis.spanYears}</span>
        </div>
        <div class="overview-item">
          <span class="overview-label">Saved tracks analyzed</span>
          <span class="overview-value tabular">{analysis.totalTracks.toLocaleString()}</span>
        </div>
        <div class="overview-item">
          <span class="overview-label">Unique artists</span>
          <span class="overview-value tabular">{analysis.uniqueArtists.toLocaleString()}</span>
        </div>
        <div class="overview-item">
          <span class="overview-label">{mode === 'eras' ? 'Detected eras' : 'Years covered'}</span>
          <span class="overview-value tabular">{analysis.periods.length}</span>
        </div>
      </section>

      <!-- Signature: Era Strip + Stacked Genre River -->
      <EraTimeline
        periods={analysis.periods}
        timeline={analysis.timeline}
        dominantMacroGenres={analysis.dominantMacroGenres}
        selectedPeriodId={selectedPeriod.id}
        {mode}
        onSelectPeriod={(id) => (requestedPeriodId = id)}
      />

      <!-- Deep Dive on Selected Era / Year -->
      <EraDetail
        period={selectedPeriod}
        totalPeriods={analysis.periods.length}
        hasPrev={selectedIndex > 0}
        hasNext={selectedIndex < analysis.periods.length - 1}
        onPrev={selectPrevPeriod}
        onNext={selectNextPeriod}
      />

      <!-- Taste Evolution Small Multiples -->
      <TasteMetrics
        timeline={analysis.timeline}
        selectedPeriodId={selectedPeriod.id}
        hasAudioFeatures={analysis.hasAudioFeatures}
      />

      <!-- Filterable Saved Tracks Ledger -->
      <TrackTable period={selectedPeriod} allTracks={dataset.tracks} />
    {/if}
  </main>

  <ConnectModal
    open={connectOpen}
    {dataset}
    onClose={() => (connectOpen = false)}
    onUseDemo={handleUseDemo}
    onDisconnect={handleDisconnect}
    onImportDataset={handleImportDataset}
  />
</div>

<style>
  .app-frame {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }

  .main-container {
    width: 100%;
    max-width: var(--container-max);
    margin: 0 auto;
    padding: var(--space-5) var(--space-5) var(--space-7);
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .sample-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    padding: var(--space-3) var(--space-4);
    background-color: var(--color-surface);
    border: 1px solid var(--color-rule);
    border-radius: var(--radius-md);
    font-size: var(--text-sm);
    color: var(--color-ink-2);
    flex-wrap: wrap;
  }

  .sample-cta {
    border: 1px solid var(--color-rule-strong);
    background-color: var(--color-elevated);
    color: var(--color-ink);
    font-size: var(--text-xs);
    font-weight: 600;
    padding: 0.35rem 0.75rem;
    min-height: 32px;
    border-radius: var(--radius-md);
    white-space: nowrap;
  }

  .sample-cta:hover {
    border-color: var(--color-ink);
  }

  .error-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    background-color: var(--color-danger-soft);
    border: 1px solid var(--color-danger);
    border-radius: var(--radius-md);
    color: var(--color-danger);
    font-size: var(--text-sm);
  }

  .error-content {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .error-dismiss {
    border: 0;
    background: transparent;
    color: var(--color-danger);
    font-size: var(--text-xs);
    font-weight: 600;
    text-decoration: underline;
  }

  .sync-panel {
    background-color: var(--color-elevated);
    border: 1px solid var(--color-rule);
    border-radius: var(--radius-lg);
    padding: var(--space-5);
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .sync-row {
    display: flex;
    justify-content: space-between;
    font-size: var(--text-sm);
  }

  .sync-bar {
    width: 100%;
    height: 8px;
    background-color: var(--color-surface);
    border-radius: 4px;
    overflow: hidden;
  }

  .sync-fill {
    height: 100%;
    background-color: var(--color-accent);
    transition: width var(--dur-short) var(--ease-out);
  }

  .skeleton-grid {
    display: grid;
    gap: var(--space-3);
    margin-top: var(--space-3);
  }

  .skel {
    background-color: var(--color-surface);
    border-radius: var(--radius-md);
  }

  .skel-lg {
    height: 180px;
  }

  .skel-md {
    height: 120px;
  }

  .overview-bar {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-3);
    padding-bottom: var(--space-4);
    border-bottom: 1px solid var(--color-rule);
  }

  .overview-item {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .overview-label {
    font-size: var(--text-xs);
    color: var(--color-muted);
  }

  .overview-value {
    font-size: var(--text-lg);
    font-weight: 600;
    color: var(--color-ink);
  }

  .empty-state {
    background-color: var(--color-elevated);
    border: 1px solid var(--color-rule);
    border-radius: var(--radius-lg);
    padding: var(--space-7) var(--space-5);
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-3);
  }

  .empty-title {
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: 400;
  }

  .empty-sub {
    max-width: 46ch;
    font-size: var(--text-sm);
    color: var(--color-muted);
  }

  .empty-actions {
    display: flex;
    gap: var(--space-2);
    margin-top: var(--space-2);
  }

  .btn-primary,
  .btn-secondary {
    min-height: 38px;
    padding: 0.45rem 0.9rem;
    border-radius: var(--radius-md);
    font-size: var(--text-sm);
    font-weight: 600;
  }

  .btn-primary {
    background-color: var(--color-accent);
    color: var(--color-accent-ink);
    border: 1px solid var(--color-accent);
  }

  .btn-secondary {
    background-color: var(--color-paper);
    color: var(--color-ink);
    border: 1px solid var(--color-rule);
  }

  @media (max-width: 720px) {
    .main-container {
      padding: var(--space-4) var(--space-4) var(--space-6);
    }

    .overview-bar {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
