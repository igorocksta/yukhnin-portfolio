import React, { lazy } from 'react';

const CHUNK_RELOAD_KEY = 'chunk_reload_attempted';

function isChunkLoadError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('Loading chunk') ||
    msg.includes('ChunkLoadError')
  );
}

// Automatically recovers once if a stale tab requests an old chunk hash after a new deploy
export function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      const mod = await factory();
      try {
        sessionStorage.removeItem(CHUNK_RELOAD_KEY);
      } catch {
        // Ignore storage access errors
      }
      return mod;
    } catch (error) {
      if (typeof window !== 'undefined' && isChunkLoadError(error)) {
        try {
          const lastReloadPath = sessionStorage.getItem(CHUNK_RELOAD_KEY);
          if (lastReloadPath !== window.location.pathname) {
            sessionStorage.setItem(CHUNK_RELOAD_KEY, window.location.pathname);
            window.location.reload();
            return new Promise<{ default: T }>(() => {});
          }
        } catch {
          // If sessionStorage is blocked, avoid reload loops and let RouteErrorBoundary handle it
        }
      }
      throw error;
    }
  });
}
