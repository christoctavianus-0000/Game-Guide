'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { authClient } from '@/lib/auth-client';

export function UserMenu() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [signingOut, setSigningOut] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || isPending) {
    return (
      <Link href="/auth" className="btn-ghost" aria-label="Account sign in">
        Account
      </Link>
    );
  }

  if (!session?.user) {
    return (
      <Link href="/auth" className="btn-primary">
        Sign In
      </Link>
    );
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
      <span
        className="stat-chip"
        style={{ padding: '0.32rem 0.65rem', margin: 0, fontSize: '0.8rem' }}
        title={session.user.email}
      >
        {session.user.name}
      </span>
      <button
        type="button"
        className="btn-ghost"
        onClick={handleSignOut}
        disabled={signingOut}
        style={{ padding: '0.38rem 0.68rem', fontSize: '0.8rem' }}
      >
        {signingOut ? '...' : 'Sign Out'}
      </button>
    </div>
  );
}
