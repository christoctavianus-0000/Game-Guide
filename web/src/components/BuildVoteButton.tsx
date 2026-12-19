'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';

export function BuildVoteButton({
  buildId,
  initialCount,
  initialVoted,
  nextPath,
}: {
  buildId: string;
  initialCount: number;
  initialVoted: boolean;
  nextPath?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const [count, setCount] = useState(initialCount);
  const [voted, setVoted] = useState(initialVoted);
  const [busy, setBusy] = useState(false);

  async function handleVote() {
    if (!session?.user) {
      const target = nextPath || pathname || '/';
      router.push(`/auth?next=${encodeURIComponent(target)}`);
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/builds/${encodeURIComponent(buildId)}/vote`, {
        method: 'POST',
      });
      if (res.ok) {
        const data = (await res.json()) as { voted: boolean; upvotesCount: number };
        setVoted(Boolean(data.voted));
        setCount(Number(data.upvotesCount ?? 0));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleVote}
      disabled={busy}
      aria-pressed={voted}
      className={voted ? 'btn-primary' : 'btn-ghost'}
      style={
        voted
          ? { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
          : undefined
      }
      title={session?.user ? 'Toggle upvote' : 'Sign in to upvote'}
    >
      <span aria-hidden="true">▲</span>
      <span>{count}</span>
    </button>
  );
}
