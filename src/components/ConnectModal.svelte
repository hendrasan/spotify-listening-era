<script lang="ts">
  import { beginSpotifyLogin, getDefaultClientId, getRedirectUri, isLoopbackLocalhostWarning } from '../lib/spotifyAuth';
  import type { LibraryDataset } from '../lib/types';
  import Icons from './Icons.svelte';

  interface Props {
    open: boolean;
    dataset: LibraryDataset;
    onClose: () => void;
    onUseDemo: () => void;
    onDisconnect: () => void;
    onImportDataset: (dataset: LibraryDataset) => void;
  }

  let { open, dataset, onClose, onUseDemo, onDisconnect, onImportDataset }: Props = $props();

  let clientId = $state(getDefaultClientId());
  let copied = $state(false);
  let formError = $state<string | null>(null);
  let importMessage = $state<string | null>(null);

  const redirectUri = getRedirectUri();
  const showLocalhostWarning = isLoopbackLocalhostWarning();

  async function copyRedirectUri() {
    try {
      await navigator.clipboard.writeText(redirectUri);
      copied = true;
      setTimeout(() => (copied = false), 1800);
    } catch {
      formError = 'Could not copy automatically. Select and copy the Redirect URI manually.';
    }
  }

  async function handleConnect(e: SubmitEvent) {
    e.preventDefault();
    formError = null;
    try {
      await beginSpotifyLogin(clientId);
    } catch (err) {
      formError = err instanceof Error ? err.message : 'Unable to start Spotify authorization.';
    }
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(dataset, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `listening-eras-${dataset.source}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    formError = null;
    importMessage = null;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<LibraryDataset>;
      if (!Array.isArray(parsed.tracks) || parsed.tracks.length === 0) {
        throw new Error('JSON file must contain a non-empty "tracks" array exported from this app.');
      }
      onImportDataset({
        source: 'import',
        fetchedAt: parsed.fetchedAt ?? new Date().toISOString(),
        userDisplayName: parsed.userDisplayName ?? file.name.replace(/\.json$/i, ''),
        hasAudioFeatures: Boolean(parsed.hasAudioFeatures),
        tracks: parsed.tracks
      });
      importMessage = `Loaded ${parsed.tracks.length} tracks from ${file.name}.`;
      onClose();
    } catch (err) {
      formError = err instanceof Error ? err.message : 'Could not parse JSON file.';
    } finally {
      input.value = '';
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (open && e.key === 'Escape') {
      onClose();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
  <div class="backdrop">
    <button type="button" class="backdrop-hit" aria-label="Close Spotify connection panel" onclick={onClose}></button>
    <div
      class="drawer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-title"
      tabindex="-1"
    >
      <div class="drawer-head">
        <div>
          <h2 id="connect-title" class="drawer-title">Connect your Spotify library</h2>
          <p class="drawer-sub">Client-side PKCE authorization — no backend or client secret needed.</p>
        </div>
        <button type="button" class="close-btn" onclick={onClose} aria-label="Close panel">
          <Icons name="close" size={18} />
        </button>
      </div>

      {#if showLocalhostWarning}
        <div class="notice warn">
          <Icons name="alert" size={16} />
          <div>
            <strong>Use 127.0.0.1 instead of localhost.</strong> Spotify requires loopback redirect URIs to use
            <code>http://127.0.0.1:5173/callback</code>. Open this app at
            <a href={`http://127.0.0.1:${window.location.port || '5173'}/`}>127.0.0.1:{window.location.port || '5173'}</a>.
          </div>
        </div>
      {/if}

      <form class="connect-form" onsubmit={handleConnect}>
        <div class="field">
          <label for="spotify-client-id">Spotify Client ID</label>
          <input
            id="spotify-client-id"
            type="text"
            bind:value={clientId}
            placeholder="e.g. 8c2f4d1a9e..."
            spellcheck="false"
            autocomplete="off"
          />
          <p class="field-help">
            Create an app in the
            <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noreferrer">
              Spotify Developer Dashboard
            </a>, copy its Client ID, and add the Redirect URI below.
          </p>
        </div>

        <div class="field">
          <span class="field-label">Redirect URI to add in Spotify Dashboard</span>
          <div class="copy-row">
            <code class="uri-code">{redirectUri}</code>
            <button type="button" class="btn-outline" onclick={copyRedirectUri}>
              <Icons name={copied ? 'check' : 'copy'} size={14} />
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {#if formError}
          <div class="notice danger" role="alert">
            <Icons name="alert" size={16} />
            <span>{formError}</span>
          </div>
        {/if}

        {#if importMessage}
          <div class="notice ok">{importMessage}</div>
        {/if}

        <div class="form-actions">
          <button type="submit" class="btn-primary">
            <Icons name="plug" size={15} />
            <span>Authorize & load saved tracks</span>
          </button>

          {#if dataset.source !== 'demo'}
            <button
              type="button"
              class="btn-outline"
              onclick={() => {
                onUseDemo();
                onClose();
              }}
            >
              Switch to sample archive
            </button>
          {/if}

          {#if dataset.source === 'spotify'}
            <button
              type="button"
              class="btn-danger-outline"
              onclick={() => {
                onDisconnect();
                onClose();
              }}
            >
              Disconnect & clear cache
            </button>
          {/if}
        </div>
      </form>

      <div class="archive-io">
        <h3 class="io-title">Portable archive snapshot</h3>
        <p class="io-sub">
          Your Spotify library is cached locally in IndexedDB. Export a JSON snapshot anytime, or import one to explore offline.
        </p>
        <div class="io-actions">
          <button type="button" class="btn-outline" onclick={handleExportJson}>
            <Icons name="download" size={14} />
            <span>Export JSON ({dataset.tracks.length} tracks)</span>
          </button>

          <label class="btn-outline file-btn">
            <Icons name="upload" size={14} />
            <span>Import JSON</span>
            <input type="file" accept="application/json" onchange={handleImportFile} />
          </label>
        </div>
      </div>

      <p class="api-note">
        Reads <code>user-library-read</code> and <code>user-read-private</code> directly from your browser. If your Spotify app does not have access to <code>/v1/audio-features</code>, clustering automatically uses artist genres, release era, popularity, and track length.
      </p>
    </div>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 40;
    background-color: rgba(27, 25, 22, 0.42);
    display: flex;
    justify-content: flex-end;
  }

  .backdrop-hit {
    position: absolute;
    inset: 0;
    border: 0;
    background: transparent;
    padding: 0;
    cursor: default;
  }

  .drawer {
    position: relative;
    z-index: 1;
    width: min(480px, 100%);
    height: 100%;
    overflow-y: auto;
    background-color: var(--color-elevated);
    border-left: 1px solid var(--color-rule);
    padding: var(--space-5);
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .drawer-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--space-3);
  }

  .drawer-title {
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: 400;
    line-height: 1.15;
  }

  .drawer-sub {
    font-size: var(--text-sm);
    color: var(--color-muted);
    margin-top: 2px;
  }

  .close-btn {
    width: 36px;
    height: 36px;
    border-radius: var(--radius-md);
    border: 1px solid var(--color-rule);
    background-color: var(--color-paper);
    color: var(--color-ink);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .close-btn:hover {
    background-color: var(--color-surface);
  }

  .connect-form {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }

  .field label,
  .field-label {
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--color-ink);
  }

  .field input[type='text'] {
    min-height: 40px;
    padding: 0.5rem 0.75rem;
    border-radius: var(--radius-md);
    border: 1px solid var(--color-rule-strong);
    background-color: var(--color-paper);
    font-size: var(--text-sm);
  }

  .field-help {
    font-size: var(--text-xs);
    color: var(--color-muted);
  }

  .copy-row {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .uri-code {
    flex: 1;
    min-width: 0;
    overflow-x: auto;
    padding: 0.5rem 0.65rem;
    background-color: var(--color-surface);
    border: 1px solid var(--color-rule);
    border-radius: var(--radius-md);
    font-size: var(--text-xs);
    color: var(--color-ink);
    white-space: nowrap;
  }

  .notice {
    display: flex;
    align-items: flex-start;
    gap: var(--space-2);
    padding: var(--space-3);
    border-radius: var(--radius-md);
    font-size: var(--text-xs);
    line-height: 1.45;
  }

  .notice.warn {
    background-color: var(--color-warn-soft);
    color: var(--color-warn);
  }

  .notice.danger {
    background-color: var(--color-danger-soft);
    color: var(--color-danger);
  }

  .notice.ok {
    background-color: var(--color-ok-soft);
    color: var(--color-ok);
  }

  .form-actions {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .btn-primary,
  .btn-outline,
  .btn-danger-outline {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-height: 38px;
    padding: 0.45rem 0.85rem;
    border-radius: var(--radius-md);
    font-size: var(--text-sm);
    font-weight: 600;
    transition: background-color var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out);
  }

  .btn-primary {
    background-color: var(--color-accent);
    color: var(--color-accent-ink);
    border: 1px solid var(--color-accent);
  }

  .btn-primary:hover {
    background-color: var(--color-accent-hover);
  }

  .btn-outline {
    background-color: var(--color-paper);
    color: var(--color-ink);
    border: 1px solid var(--color-rule);
  }

  .btn-outline:hover {
    background-color: var(--color-surface);
    border-color: var(--color-rule-strong);
  }

  .btn-danger-outline {
    background-color: transparent;
    color: var(--color-danger);
    border: 1px solid var(--color-rule);
  }

  .btn-danger-outline:hover {
    background-color: var(--color-danger-soft);
    border-color: var(--color-danger);
  }

  .archive-io {
    border-top: 1px solid var(--color-rule);
    padding-top: var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .io-title {
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--color-ink);
  }

  .io-sub {
    font-size: var(--text-xs);
    color: var(--color-muted);
  }

  .io-actions {
    display: flex;
    gap: var(--space-2);
    flex-wrap: wrap;
    margin-top: var(--space-1);
  }

  .file-btn {
    cursor: pointer;
    position: relative;
  }

  .file-btn input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }

  .api-note {
    margin-top: auto;
    font-size: var(--text-xs);
    color: var(--color-muted);
    border-top: 1px solid var(--color-rule);
    padding-top: var(--space-3);
  }

  code {
    font-size: 0.92em;
  }
</style>
