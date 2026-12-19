'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { authClient } from '@/lib/auth-client';

interface CommentRow {
  id: string;
  body: string;
  authorId: string;
  authorName: string;
  createdAt: string;
}

export function CommentsSection({
  targetType,
  targetId,
  heading = 'Community Notes & Comments',
}: {
  targetType: 'entity' | 'build';
  targetId: string;
  heading?: string;
}) {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/comments?targetType=${encodeURIComponent(targetType)}&targetId=${encodeURIComponent(targetId)}`
        );
        if (res.ok) {
          const payload = (await res.json()) as { comments?: CommentRow[] };
          if (!cancelled) setComments(payload.comments ?? []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [targetType, targetId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetType, targetId, body: trimmed }),
      });
      const payload = (await res.json()) as { comment?: CommentRow; error?: string };
      if (!res.ok || !payload.comment) {
        setError(payload.error || 'Could not post comment.');
        return;
      }
      setComments((prev) => [payload.comment!, ...prev]);
      setBody('');
    } catch {
      setError('Network error while posting comment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="codex-card" style={{ marginTop: '1.75rem' }} aria-label={heading}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>{heading}</h2>
        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{comments.length} comments</span>
      </div>

      {session?.user ? (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={1000}
            rows={3}
            required
            placeholder="Share a strategy tip, synergy, or note..."
            className="search-input"
            style={{ paddingLeft: '0.9rem', resize: 'vertical', minHeight: '84px' }}
            aria-label="Write a comment"
          />
          {error && <p style={{ color: 'var(--red)', fontSize: '0.84rem' }}>{error}</p>}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Posting as <strong>{session.user.name}</strong>
            </span>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Posting...' : 'Post Comment'}
            </button>
          </div>
        </form>
      ) : (
        <div
          style={{
            padding: '0.85rem 1rem',
            borderRadius: '10px',
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Sign in to post comments and share tips with the community.
          </span>
          <Link
            href={pathname && pathname !== '/auth' ? `/auth?next=${encodeURIComponent(pathname)}` : '/auth'}
            className="btn-primary"
          >
            Sign In to Comment
          </Link>
        </div>
      )}

      {loading ? (
        <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>Loading comments...</p>
      ) : comments.length === 0 ? (
        <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>No comments yet. Be the first to add a tip!</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {comments.map((c) => (
            <article
              key={c.id}
              style={{
                padding: '0.8rem 0.95rem',
                borderRadius: '10px',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                <strong style={{ color: 'var(--crystal)' }}>{c.authorName}</strong>
                <span>{new Date(c.createdAt).toLocaleDateString()}</span>
              </div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>{c.body}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
