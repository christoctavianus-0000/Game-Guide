'use client';

import type { KeyboardEvent } from 'react';
import { ClearIcon, SearchIcon } from '@/components/Icons';

export function SearchInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
  id,
  list,
  onKeyDown,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  ariaLabel: string;
  id?: string;
  list?: string;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
}) {
  return (
    <div className="search-box">
      <SearchIcon className="search-icon" size={16} />
      <input
        id={id}
        type="search"
        list={list}
        className="search-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && value) {
            e.preventDefault();
            onChange('');
          }
          onKeyDown?.(e);
        }}
        placeholder={placeholder}
        aria-label={ariaLabel}
      />
      {value && (
        <button
          type="button"
          className="clear-search-btn"
          onClick={() => onChange('')}
          aria-label="Clear search"
        >
          <ClearIcon size={14} />
        </button>
      )}
    </div>
  );
}
