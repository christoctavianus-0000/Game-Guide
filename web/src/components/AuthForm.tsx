'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';

export function AuthForm({
  hasGithub,
  hasGoogle,
  nextPath = '/bd2',
}: {
  hasGithub: boolean;
  hasGoogle: boolean;
  nextPath?: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'signup') {
        const res = await authClient.signUp.email({
          email: email.trim(),
          password,
          name: name.trim() || email.split('@')[0] || 'Traveler',
        });
        if (res.error) {
          setError(res.error.message || 'Sign up failed.');
          setLoading(false);
          return;
        }
      } else {
        const res = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError(res.error.message || 'Invalid email or password.');
          setLoading(false);
          return;
        }
      }
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication request failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSocial(provider: 'github' | 'google') {
    setError(null);
    setLoading(true);
    try {
      await authClient.signIn.social({
        provider,
        callbackURL: nextPath,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Social sign-in failed.');
      setLoading(false);
    }
  }

  return (
    <div className="codex-card" style={{ maxWidth: '460px', margin: '0 auto', padding: '1.75rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }} role="tablist" aria-label="Authentication mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'signin'}
          className={`filter-pill ${mode === 'signin' ? 'active' : ''}`}
          style={{ flex: 1 }}
          onClick={() => {
            setMode('signin');
            setError(null);
          }}
        >
          Sign In
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'signup'}
          className={`filter-pill ${mode === 'signup' ? 'active' : ''}`}
          style={{ flex: 1 }}
          onClick={() => {
            setMode('signup');
            setError(null);
          }}
        >
          Create Account
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        {mode === 'signup' && (
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.88rem' }}>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Display Name</span>
            <input
              type="text"
              required
              minLength={2}
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Seth"
              className="search-input"
              style={{ paddingLeft: '0.9rem' }}
            />
          </label>
        )}

        <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.88rem' }}>
          <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="search-input"
            style={{ paddingLeft: '0.9rem' }}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.88rem' }}>
          <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Password</span>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            className="search-input"
            style={{ paddingLeft: '0.9rem' }}
          />
        </label>

        {error && (
          <p role="alert" style={{ color: 'var(--red)', fontSize: '0.86rem', fontWeight: 600 }}>
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary" disabled={loading} style={{ minHeight: '44px' }}>
          {loading ? 'Working...' : mode === 'signin' ? 'Sign In' : 'Create Account'}
        </button>
      </form>

      {(hasGithub || hasGoogle) && (
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          <span style={{ fontSize: '0.78rem', textAlign: 'center', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Or continue with
          </span>
          {hasGithub && (
            <button type="button" className="btn-ghost" onClick={() => handleSocial('github')} disabled={loading} style={{ justifyContent: 'center', minHeight: '42px' }}>
              Continue with GitHub
            </button>
          )}
          {hasGoogle && (
            <button type="button" className="btn-ghost" onClick={() => handleSocial('google')} disabled={loading} style={{ justifyContent: 'center', minHeight: '42px' }}>
              Continue with Google
            </button>
          )}
        </div>
      )}
    </div>
  );
}
