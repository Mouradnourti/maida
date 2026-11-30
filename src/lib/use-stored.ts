"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

/*
 * State persisted in localStorage, read through useSyncExternalStore so the server render
 * (no storage) and the first client render agree, and every tab stays in sync.
 */

const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function useStored<T>(key: string, fallback: T): [T, (next: T | ((prev: T) => T)) => void] {
  const raw = useSyncExternalStore(subscribe, () => read(key), () => null);
  const value = useMemo<T>(() => {
    if (raw == null) return fallback;
    try { return JSON.parse(raw) as T; } catch { return fallback; }
  }, [raw, fallback]);

  const set = useCallback((next: T | ((prev: T) => T)) => {
    const current = (() => {
      const r = read(key);
      if (r == null) return fallback;
      try { return JSON.parse(r) as T; } catch { return fallback; }
    })();
    const v = typeof next === "function" ? (next as (p: T) => T)(current) : next;
    try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage unavailable */ }
    listeners.forEach((l) => l());
  }, [key, fallback]);

  return [value, set];
}
