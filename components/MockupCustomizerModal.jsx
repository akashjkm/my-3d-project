'use client';

import { useEffect } from 'react';

export default function MockupCustomizerModal({ file, onClose }) {
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };

    if (file) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [file, onClose]);

  if (!file) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        background: 'rgba(0,0,0,0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#0f172a',
          padding: 24,
          borderRadius: 12,
          minWidth: 320,
          maxWidth: 720,
          boxShadow: '0 12px 24px rgba(0,0,0,0.45)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ margin: 0, marginBottom: 12 }}>Customize Mockup</h2>
        <p style={{ margin: 0, marginBottom: 16, color: '#cbd5e1' }}>
          This is a placeholder modal. Replace this with your mockup editor UI.
        </p>
        <div style={{ textAlign: 'right' }}>
          <button
            style={{
              padding: '10px 16px',
              borderRadius: 8,
              border: 'none',
              cursor: 'pointer',
              background: '#0ea5e9',
              color: '#0f172a',
              fontWeight: 600,
            }}
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
