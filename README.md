# Listening Eras

A client-side Svelte 5 + TypeScript dashboard that clusters your Spotify Saved Tracks chronologically into distinct **Listening Eras** (or year-by-year buckets) so you can explore how your music taste shifted over time.

## Quick start

```bash
npm install
npm run dev
```

Open **http://127.0.0.1:5173** in your browser. A realistic 2020–2026 sample archive loads immediately so you can explore the full interface before connecting Spotify.

## Connecting your Spotify account (no backend required)

1. Go to the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) and create an app (or open an existing one).
2. Under **Redirect URIs**, add:
   ```
   http://127.0.0.1:5173/callback
   ```
   *(Spotify requires `127.0.0.1` instead of `localhost` for loopback redirects.)*
3. Copy your **Client ID** (no Client Secret is needed — the app uses OAuth 2.0 Authorization Code with PKCE).
4. In the app, click **Connect Spotify**, paste your Client ID, and authorize.
   - Optionally, copy `.env.example` to `.env` and set `VITE_SPOTIFY_CLIENT_ID` to pre-fill it.

## How clustering works

- **Contiguous temporal clustering (`Detected eras`)**: Groups your saved tracks chronologically into time windows, computes a taste vector per window (macro-genre shares, fine-grained artist genres, popularity, release-year nostalgia gap, track length, explicitness, plus audio features if your Spotify app has access), and merges adjacent windows with the smallest taste distance. Adjust **Broad / Balanced / Detailed** to zoom in or out.
- **Year-by-year (`By year`)**: Buckets your saved tracks strictly by the year you saved them.
- **API-safe fallback**: If Spotify returns `403` for `/v1/audio-features` (restricted on newer developer apps), the app automatically falls back to genre + catalog-metadata clustering and replaces the sonic profile with a release-decade breakdown.
- **Local caching & portability**: Your fetched Spotify library is cached in IndexedDB so reloads are instant, and you can export/import a JSON snapshot from the Spotify settings drawer.
