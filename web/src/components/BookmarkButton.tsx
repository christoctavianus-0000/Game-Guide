'use client';

import { useEffect, useState } from 'react';
import { authClient } from '@/lib/auth-client';

const LOCAL_FAV_KEY = 'bd2_web_bookmarks';

export function BookmarkButton({
  entityId,
  label = 'Bookmark',
}: {
  entityId: string;
  label?: string;
}) {
  const { data: session } = authClient.useSession();
  const [bookmarked, setBookmarked] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadState() {
      if (session?.user) {
        try {
          const res = await fetch('/api/bookmarks');
          if (res.ok) {
            const payload = (await res.json()) as { ids?: string[] };
            if (!cancelled && Array.isArray(payload.ids)) {
              setBookmarked(payload.ids.includes(entityId));
              return;
            }
          }
        } catch {
          // Fall back to local
        }
      }

      try {
        const raw = localStorage.getItem(LOCAL_FAV_KEY);
        const list = raw ? (JSON.parse(raw) as string[]) : [];
        if (!cancelled) {
          setBookmarked(Array.isArray(list) && list.includes(entityId));
        }
      } catch {
        // Ignore storage restrictions
      }
    }

    loadState();
    return () => {
      cancelled = true;
    };
  }, [entityId, session?.user]);

  async function toggle() {
    if (busy) return;
    setBusy(true);

    if (session?.user) {
      try {
        const res = await fetch('/api/bookmarks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ entityId }),
        });
        if (res.ok) {
          const payload = (await res.json()) as { bookmarked: boolean };
          setBookmarked(Boolean(payload.bookmarked));
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    try {
      const raw = localStorage.getItem(LOCAL_FAV_KEY);
      const list = raw ? (JSON.parse(raw) as string[]) : [];
      const next = Array.isArray(list) ? [...list] : [];
      const idx = next.indexOf(entityId);
      if (idx === -1) {
        next.push(entityId);
        setBookmarked(true);
      } else {
        next.splice(idx, 1);
        setBookmarked(false);
      }
      localStorage.setItem(LOCAL_FAV_KEY, JSON.stringify(next));
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={bookmarked}
      className={bookmarked ? 'btn-primary' : 'btn-ghost'}
      style={
        bookmarked
          ? { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
          : undefined
      }
      title={session?.user ? 'Synced to your Neon cloud account' : 'Saved locally in browser (sign in to sync)'}
    >
      <span aria-hidden="true">{bookmarked ? '★' : '☆'}</span>
      <span>{bookmarked ? 'Bookmarked' : label}</span>
    </button>
  );
}
