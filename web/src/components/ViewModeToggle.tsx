'use client';

import { useCallback, useEffect, useState } from 'react';
import { GridIcon, TableIcon } from '@/components/Icons';

export type ViewMode = 'table' | 'grid';

export function useViewMode(
  storageKey: string,
  defaultMode: ViewMode = 'table'
): [ViewMode, (mode: ViewMode) => void] {
  const [mode, setMode] = useState<ViewMode>(defaultMode);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === 'table' || saved === 'grid') {
        setMode(saved);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, [storageKey]);

  const updateMode = useCallback(
    (next: ViewMode) => {
      setMode(next);
      try {
        localStorage.setItem(storageKey, next);
      } catch {
        // Ignore storage restrictions
      }
    },
    [storageKey]
  );

  return [mode, updateMode];
}

export function ViewModeToggle({
  mode,
  onChange,
}: {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
}) {
  return (
    <div className="view-toggle-group" role="group" aria-label="View layout">
      <button
        type="button"
        className={`view-toggle-btn ${mode === 'table' ? 'active' : ''}`}
        aria-pressed={mode === 'table'}
        onClick={() => onChange('table')}
      >
        <TableIcon size={15} />
        <span>Table</span>
      </button>
      <button
        type="button"
        className={`view-toggle-btn ${mode === 'grid' ? 'active' : ''}`}
        aria-pressed={mode === 'grid'}
        onClick={() => onChange('grid')}
      >
        <GridIcon size={15} />
        <span>Grid</span>
      </button>
    </div>
  );
}
