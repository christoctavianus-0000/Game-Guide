'use client';

import { useEffect, useState } from 'react';
import { MoonIcon, SunIcon } from '@/components/Icons';

const SHARED_KEY = 'game_guide_theme';

export function ThemeToggle() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    try {
      const saved =
        localStorage.getItem(SHARED_KEY) ||
        localStorage.getItem('bd2_theme') ||
        'dark';
      const resolved = saved === 'light' ? 'light' : 'dark';
      setTheme(resolved);
      document.documentElement.setAttribute('data-theme', resolved);
    } catch {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }, []);

  function handleToggle() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(SHARED_KEY, next);
      localStorage.setItem('bd2_theme', next);
    } catch {
      // Ignore storage failures in restricted browser modes
    }
  }

  const isLight = theme === 'light';
  return (
    <button
      type="button"
      className="theme-toggle-btn"
      onClick={handleToggle}
      aria-pressed={isLight}
      aria-label={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
      title={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
    >
      {isLight ? <MoonIcon size={15} /> : <SunIcon size={15} />}
      <span>{isLight ? 'Dark' : 'Light'}</span>
    </button>
  );
}
