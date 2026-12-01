<script lang="ts">
  import type { EraGranularity } from '../lib/clustering';
  import Icons from './Icons.svelte';

  interface Props {
    source: 'demo' | 'spotify' | 'import';
    userDisplayName: string | null;
    mode: 'eras' | 'years';
    granularity: EraGranularity;
    isSyncing: boolean;
    onModeChange: (mode: 'eras' | 'years') => void;
    onGranularityChange: (granularity: EraGranularity) => void;
    onOpenConnect: () => void;
    onResync: () => void;
  }

  let {
    source,
    userDisplayName,
    mode,
    granularity,
    isSyncing,
    onModeChange,
    onGranularityChange,
    onOpenConnect,
    onResync
  }: Props = $props();
</script>

<header class="topbar">
  <div class="topbar-inner">
    <div class="brand">
      <span class="brand-mark" aria-hidden="true">
        <Icons name="disc" size={20} />
      </span>
      <div class="brand-text">
        <span class="brand-name">Listening Eras</span>
        <span class="source-tag">
          {#if source === 'demo'}
            Sample archive
          {:else if source === 'import'}
            Imported archive
          {:else}
            {userDisplayName ?? 'Spotify library'}
          {/if}
        </span>
      </div>
    </div>

    <div class="controls">
      <div class="segmented" role="group" aria-label="Grouping view">
        <button
          type="button"
          class:active={mode === 'eras'}
          aria-pressed={mode === 'eras'}
          onclick={() => onModeChange('eras')}
        >
          Detected eras
        </button>
        <button
          type="button"
          class:active={mode === 'years'}
          aria-pressed={mode === 'years'}
          onclick={() => onModeChange('years')}
        >
          By year
        </button>
      </div>

      {#if mode === 'eras'}
        <label class="granularity-wrap">
          <span class="sr-only">Era clustering granularity</span>
          <select
            class="granularity-select"
            value={granularity}
            onchange={(e) => onGranularityChange((e.currentTarget as HTMLSelectElement).value as EraGranularity)}
          >
            <option value="broad">Broad eras</option>
            <option value="balanced">Balanced eras</option>
            <option value="detailed">Detailed eras</option>
          </select>
        </label>
      {/if}

      {#if source === 'spotify'}
        <button
          type="button"
          class="btn-secondary"
          disabled={isSyncing}
          onclick={onResync}
          title="Re-fetch saved tracks from Spotify"
        >
          <Icons name="refresh" size={15} />
          <span>{isSyncing ? 'Syncing…' : 'Sync'}</span>
        </button>
      {/if}

      <button type="button" class="btn-primary" onclick={onOpenConnect}>
        <Icons name="plug" size={15} />
        <span>{source === 'spotify' ? 'Spotify settings' : 'Connect Spotify'}</span>
      </button>
    </div>
  </div>
</header>

<style>
  .topbar {
    position: sticky;
    top: 0;
    z-index: 20;
    background-color: var(--color-paper);
    border-bottom: 1px solid var(--color-rule);
  }

  .topbar-inner {
    max-width: var(--container-max);
    margin: 0 auto;
    padding: var(--space-3) var(--space-5);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    flex-wrap: wrap;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  .brand-mark {
    width: 34px;
    height: 34px;
    border-radius: var(--radius-md);
    background-color: var(--color-surface);
    border: 1px solid var(--color-rule);
    color: var(--color-accent);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .brand-text {
    display: flex;
    align-items: baseline;
    gap: var(--space-3);
    flex-wrap: wrap;
  }

  .brand-name {
    font-family: var(--font-display);
    font-size: var(--text-lg);
    line-height: 1.1;
    color: var(--color-ink);
  }

  .source-tag {
    font-size: var(--text-xs);
    color: var(--color-muted);
    background-color: var(--color-surface);
    border: 1px solid var(--color-rule);
    padding: 0.15rem 0.55rem;
    border-radius: var(--radius-pill);
  }

  .controls {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
  }

  .segmented {
    display: inline-flex;
    background-color: var(--color-surface);
    border: 1px solid var(--color-rule);
    border-radius: var(--radius-md);
    padding: 2px;
  }

  .segmented button {
    border: 0;
    background: transparent;
    color: var(--color-ink-2);
    font-size: var(--text-sm);
    font-weight: 500;
    padding: 0.38rem 0.75rem;
    border-radius: calc(var(--radius-md) - 2px);
    min-height: 34px;
    transition: background-color var(--dur-micro) var(--ease-out), color var(--dur-micro) var(--ease-out);
  }

  .segmented button:hover {
    color: var(--color-ink);
  }

  .segmented button.active {
    background-color: var(--color-elevated);
    color: var(--color-ink);
    box-shadow: 0 1px 2px rgba(27, 25, 22, 0.08);
  }

  .granularity-select {
    appearance: none;
    background-color: var(--color-elevated);
    border: 1px solid var(--color-rule);
    border-radius: var(--radius-md);
    padding: 0.42rem 0.75rem;
    min-height: 38px;
    font-size: var(--text-sm);
    color: var(--color-ink);
    cursor: pointer;
    transition: border-color var(--dur-micro) var(--ease-out);
  }

  .granularity-select:hover {
    border-color: var(--color-rule-strong);
  }

  .btn-primary,
  .btn-secondary {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 38px;
    padding: 0.42rem 0.85rem;
    border-radius: var(--radius-md);
    font-size: var(--text-sm);
    font-weight: 600;
    transition: background-color var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out),
      transform var(--dur-micro) var(--ease-out);
  }

  .btn-primary {
    background-color: var(--color-accent);
    color: var(--color-accent-ink);
    border: 1px solid var(--color-accent);
  }

  .btn-primary:hover {
    background-color: var(--color-accent-hover);
    border-color: var(--color-accent-hover);
  }

  .btn-primary:active,
  .btn-secondary:active {
    transform: translateY(1px);
  }

  .btn-secondary {
    background-color: var(--color-elevated);
    color: var(--color-ink);
    border: 1px solid var(--color-rule);
  }

  .btn-secondary:hover:not(:disabled) {
    border-color: var(--color-rule-strong);
    background-color: var(--color-surface);
  }

  .btn-secondary:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }

  @media (max-width: 720px) {
    .topbar-inner {
      padding: var(--space-3) var(--space-4);
    }
  }
</style>
