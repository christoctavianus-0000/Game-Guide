'use client';

import { useBookmarks } from '@/components/BookmarksProvider';
import { StarIcon } from '@/components/Icons';
import { authClient } from '@/lib/auth-client';

export function BookmarkButton({
  entityId,
  label = 'Bookmark',
  compact = false,
}: {
  entityId: string;
  label?: string;
  compact?: boolean;
}) {
  const { data: session } = authClient.useSession();
  const { isBookmarked, isBusy, toggle } = useBookmarks();
  const bookmarked = isBookmarked(entityId);
  const busy = isBusy(entityId);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        void toggle(entityId);
      }}
      disabled={busy}
      aria-pressed={bookmarked}
      aria-label={bookmarked ? `Remove bookmark for ${entityId}` : `Bookmark ${entityId}`}
      className={bookmarked ? 'btn-primary' : 'btn-ghost'}
      style={{
        ...(compact ? { padding: '0.26rem 0.55rem', fontSize: '0.78rem' } : {}),
        ...(bookmarked
          ? { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
          : {}),
      }}
      title={session?.user ? 'Synced to your Neon cloud account' : 'Saved locally in browser (sign in to sync)'}
    >
      <StarIcon size={14} filled={bookmarked} />
      {!compact && <span>{bookmarked ? 'Bookmarked' : label}</span>}
    </button>
  );
}
