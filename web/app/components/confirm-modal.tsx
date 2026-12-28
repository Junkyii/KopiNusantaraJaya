'use client';
import { useEffect } from 'react';

type ConfirmModalProps = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Ya, hapus',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !loading) onCancel();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div
      className="modal-back"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel();
      }}
    >
      <div className="modal" style={{ width: 'min(100%, 420px)' }}>
        <div className="modal-head" style={{ marginBottom: 12 }}>
          <div>
            <h3 id="confirm-modal-title">{title}</h3>
            <p style={{ marginTop: 6, lineHeight: 1.55 }}>{message}</p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onCancel}
            disabled={loading}
            aria-label="Tutup popup"
          >
            ×
          </button>
        </div>

        <div className="modal-foot" style={{ marginTop: 18 }}>
          <button type="button" className="btn ghost" onClick={onCancel} disabled={loading}>
            Batal
          </button>
          <button type="button" className="btn danger" onClick={onConfirm} disabled={loading}>
            {loading ? 'Menghapus…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
