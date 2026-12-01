import type { LibraryDataset, SpotifyTokenSet } from './types';

const CLIENT_ID_KEY = 'listening_era_spotify_client_id';
const TOKENS_KEY = 'listening_era_spotify_tokens';
const DB_NAME = 'listening_era_archive_v1';
const STORE_NAME = 'datasets';
const DATASET_KEY = 'current_spotify_library';

export function getStoredClientId(): string {
  try {
    return localStorage.getItem(CLIENT_ID_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveStoredClientId(clientId: string): void {
  try {
    localStorage.setItem(CLIENT_ID_KEY, clientId);
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function getStoredTokens(): SpotifyTokenSet | null {
  try {
    const raw = localStorage.getItem(TOKENS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SpotifyTokenSet;
  } catch {
    return null;
  }
}

export function saveStoredTokens(tokens: SpotifyTokenSet): void {
  try {
    localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
  } catch {
    // Ignore
  }
}

export function clearStoredTokens(): void {
  try {
    localStorage.removeItem(TOKENS_KEY);
  } catch {
    // Ignore
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveCachedDataset(dataset: LibraryDataset): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(dataset, DATASET_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Non-fatal: app still works in memory
  }
}

export async function loadCachedDataset(): Promise<LibraryDataset | null> {
  try {
    const db = await openDb();
    const result = await new Promise<LibraryDataset | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(DATASET_KEY);
      req.onsuccess = () => resolve((req.result as LibraryDataset | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function clearCachedDataset(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(DATASET_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Non-fatal
  }
}
