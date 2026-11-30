'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { authClient } from '@/lib/auth-client';

const LOCAL_FAV_KEY = 'bd2_web_bookmarks';

interface BookmarksContextValue {
  ids: Set<string>;
  isBookmarked: (entityId: string) => boolean;
  isBusy: (entityId: string) => boolean;
  toggle: (entityId: string) => Promise<void>;
  countByPrefix: (prefix: string) => number;
}

const BookmarksContext = createContext<BookmarksContextValue | null>(null);

export function BookmarksProvider({ children }: { children: React.ReactNode }) {
  const { data: session } = authClient.useSession();
  const [ids, setIds] = useState<Set<string>>(() => new Set());
  const [busyIds, setBusyIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (session?.user) {
        try {
          const res = await fetch('/api/bookmarks');
          if (res.ok) {
            const payload = (await res.json()) as { ids?: string[] };
            if (!cancelled && Array.isArray(payload.ids)) {
              setIds(new Set(payload.ids));
              return;
            }
          }
        } catch {
          // Fall back to local storage
        }
      }

      try {
        const raw = localStorage.getItem(LOCAL_FAV_KEY);
        const parsed = raw ? (JSON.parse(raw) as unknown) : [];
        if (!cancelled && Array.isArray(parsed)) {
          setIds(new Set(parsed.map(String)));
        }
      } catch {
        // Ignore storage restrictions
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [session?.user]);

  const toggle = useCallback(
    async (entityId: string) => {
      if (busyIds.has(entityId)) return;

      const had = ids.has(entityId);
      setIds((prev) => {
        const next = new Set(prev);
        if (had) next.delete(entityId);
        else next.add(entityId);
        return next;
      });

      if (session?.user) {
        setBusyIds((prev) => new Set(prev).add(entityId));
        try {
          const res = await fetch('/api/bookmarks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ entityId }),
          });
          if (res.ok) {
            const payload = (await res.json()) as { bookmarked: boolean };
            setIds((prev) => {
              const next = new Set(prev);
              if (payload.bookmarked) next.add(entityId);
              else next.delete(entityId);
              return next;
            });
          } else {
            setIds((prev) => {
              const next = new Set(prev);
              if (had) next.add(entityId);
              else next.delete(entityId);
              return next;
            });
          }
        } catch {
          setIds((prev) => {
            const next = new Set(prev);
            if (had) next.add(entityId);
            else next.delete(entityId);
            return next;
          });
        } finally {
          setBusyIds((prev) => {
            const next = new Set(prev);
            next.delete(entityId);
            return next;
          });
        }
        return;
      }

      try {
        const next = new Set(ids);
        if (had) next.delete(entityId);
        else next.add(entityId);
        localStorage.setItem(LOCAL_FAV_KEY, JSON.stringify([...next]));
      } catch {
        // Ignore storage errors
      }
    },
    [busyIds, ids, session?.user]
  );

  const countByPrefix = useCallback(
    (prefix: string) => {
      let count = 0;
      ids.forEach((id) => {
        if (id.startsWith(prefix)) count += 1;
      });
      return count;
    },
    [ids]
  );

  const value = useMemo<BookmarksContextValue>(
    () => ({
      ids,
      isBookmarked: (entityId: string) => ids.has(entityId),
      isBusy: (entityId: string) => busyIds.has(entityId),
      toggle,
      countByPrefix,
    }),
    [ids, busyIds, toggle, countByPrefix]
  );

  return <BookmarksContext.Provider value={value}>{children}</BookmarksContext.Provider>;
}

export function useBookmarks(): BookmarksContextValue {
  const ctx = useContext(BookmarksContext);
  if (!ctx) {
    return {
      ids: new Set<string>(),
      isBookmarked: () => false,
      isBusy: () => false,
      toggle: async () => {},
      countByPrefix: () => 0,
    };
  }
  return ctx;
}
