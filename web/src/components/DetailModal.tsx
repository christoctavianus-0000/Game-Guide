'use client';

import { useEffect } from 'react';

export function DetailModal({
  isOpen,
  onClose,
  title,
  subtitle,
  badges,
  headerAction,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badges?: React.ReactNode;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog">
        <header className="modal-header">
          <div style={{ minWidth: 0, flex: 1 }}>
            <h2
              id="detail-modal-title"
              style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.2rem, 2.6vw, 1.55rem)' }}
            >
              {title}
            </h2>
            {subtitle && (
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                {subtitle}
              </p>
            )}
            {badges && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.5rem' }}>
                {badges}
              </div>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
            {headerAction}
            <button
              type="button"
              className="modal-close-btn"
              onClick={onClose}
              aria-label="Close detail dialog"
            >
              ×
            </button>
          </div>
        </header>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
