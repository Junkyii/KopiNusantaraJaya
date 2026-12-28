'use client';
import { FormEvent, useEffect, useState } from 'react';
import { apiWrite, DashboardTeamRow } from '../lib/api';

type FeedbackModalProps = {
  target: DashboardTeamRow | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
};

export function FeedbackModal({ target, onClose, onSuccess }: FeedbackModalProps) {
  const assignments = target?.assignments ?? [];
  const [assignmentId, setAssignmentId] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!target) return;
    setError('');
    setConfirmDelete(false);
    const list = target.assignments ?? [];
    const first = list[0];
    setAssignmentId(first ? String(first.id) : '');
    setNote(first?.note ?? '');
  }, [target]);

  useEffect(() => {
    if (!target) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  if (!target) return null;

  const selectedAssignment = assignments.find((a) => String(a.id) === assignmentId);
  const hasExistingNote = Boolean(selectedAssignment?.note);

  function handleKpiChange(nextId: string) {
    setAssignmentId(nextId);
    const found = assignments.find((a) => String(a.id) === nextId);
    setNote(found?.note ?? '');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!assignmentId) {
      setError('Pegawai ini belum memiliki indikator KPI.');
      return;
    }
    if (!note.trim()) {
      setError('Tuliskan catatan feedback terlebih dahulu.');
      return;
    }

    const token = localStorage.getItem('kpisys_token') ?? '';
    setSaving(true);
    setError('');
    try {
      await apiWrite(`${process.env.API_BASE}/assignments/${assignmentId}`, 'PATCH', { note: note.trim() }, token);
      onSuccess(`Feedback untuk ${target?.employee.name ?? 'pegawai'} berhasil disimpan.`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan feedback.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteFeedback() {
    if (!assignmentId) return;

    const token = localStorage.getItem('kpisys_token') ?? '';
    setSaving(true);
    setError('');
    try {
      await apiWrite(`${process.env.API_BASE}/assignments/${assignmentId}`, 'PATCH', { note: null }, token);
      onSuccess(`Feedback untuk ${target?.employee.name ?? 'pegawai'} berhasil dihapus.`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus feedback.');
    } finally {
      setSaving(false);
      setConfirmDelete(false);
    }
  }

  return (
    <div
      className="modal-back"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-feedback-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="modal" onSubmit={handleSubmit}>
        <div className="modal-head">
          <div>
            <h3 id="modal-feedback-title">Feedback kinerja</h3>
            <p>
              Untuk <b>{target.employee.name}</b> · {target.employee.position}
            </p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Tutup popup">
            ×
          </button>
        </div>

        {error && (
          <div className="msg err" style={{ marginBottom: 14 }} role="alert">
            <span>{error}</span>
          </div>
        )}

        {assignments.length === 0 ? (
          <div className="empty" style={{ padding: '18px 0' }}>
            Pegawai ini belum memiliki KPI pada periode aktif.
          </div>
        ) : (
          <>
            <label className="field">
              <span>Indikator KPI</span>
              <select
                className="select"
                value={assignmentId}
                onChange={(e) => handleKpiChange(e.target.value)}
                style={{ width: '100%' }}
              >
                {assignments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.kpi_name} {a.note ? '• (sudah ada feedback)' : ''}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Catatan / Feedback untuk karyawan</span>
              <textarea
                className="input"
                rows={4}
                style={{ resize: 'vertical', minHeight: 96 }}
                placeholder="Contoh: Kecepatan penyajian sudah sangat baik, pertahankan konsistensi latte art di jam ramai."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                autoFocus
              />
            </label>
          </>
        )}

        <div className="modal-foot" style={{ justifyContent: hasExistingNote ? 'space-between' : 'flex-end' }}>
          {hasExistingNote && !confirmDelete && (
            <button type="button" className="btn danger" onClick={() => setConfirmDelete(true)} disabled={saving}>
              Hapus feedback
            </button>
          )}
          {hasExistingNote && confirmDelete && (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, color: 'var(--red)', fontWeight: 600 }}>Yakin hapus?</span>
              <button type="button" className="btn sm danger" onClick={handleDeleteFeedback} disabled={saving}>
                {saving ? 'Menghapus…' : 'Ya, hapus'}
              </button>
              <button type="button" className="btn sm ghost" onClick={() => setConfirmDelete(false)} disabled={saving}>
                Batal
              </button>
            </div>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn ghost" onClick={onClose} disabled={saving}>
              Batal
            </button>
            <button type="submit" className="btn orange" disabled={saving || assignments.length === 0}>
              {saving ? 'Menyimpan…' : 'Simpan feedback'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
