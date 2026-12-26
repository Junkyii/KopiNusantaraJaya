'use client';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { apiGet, apiWrite } from '../lib/api';

type EmployeeOption = { id: number; name: string; position?: string };
type KpiOption = { id: number; name: string; unit: string; default_target: string; default_weight: string };
type PeriodOption = { id: number; name: string; status: string };

type AddTargetModalProps = {
  open: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
};

export function AddTargetModal({ open, onClose, onSuccess }: AddTargetModalProps) {
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [kpis, setKpis] = useState<KpiOption[]>([]);
  const [periods, setPeriods] = useState<PeriodOption[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [form, setForm] = useState({ employee_id: '', kpi_id: '', period_id: '', target_value: '', weight: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const empRef = useRef<HTMLSelectElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setTimeout(() => empRef.current?.focus(), 50);

    if (loaded) return;
    const token = localStorage.getItem('kpisys_token');
    if (!token) return;

    Promise.all([
      apiGet(`${process.env.API_BASE}/employees?per_page=100`, token).catch(() => ({ data: [] })),
      apiGet(`${process.env.API_BASE}/kpis?per_page=100`, token).catch(() => ({ data: [] })),
      apiGet(`${process.env.API_BASE}/periods?per_page=50`, token).catch(() => ({ data: [] })),
    ]).then(([empRes, kpiRes, perRes]) => {
      setEmployees((empRes as { data?: EmployeeOption[] }).data ?? []);
      setKpis((kpiRes as { data?: KpiOption[] }).data ?? []);
      const active = ((perRes as { data?: PeriodOption[] }).data ?? []).filter((x) => x.status === 'ACTIVE');
      setPeriods(active);
      if (active[0]) {
        setForm((f) => ({ ...f, period_id: f.period_id || String(active[0].id) }));
      }
      setLoaded(true);
    });
  }, [open, loaded]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.employee_id || !form.kpi_id || !form.period_id || !form.target_value || !form.weight) {
      setError('Lengkapi semua kolom target KPI terlebih dahulu.');
      return;
    }

    const token = localStorage.getItem('kpisys_token') ?? '';
    setSaving(true);
    setError('');
    try {
      await apiWrite(
        `${process.env.API_BASE}/assignments`,
        'POST',
        {
          employee_id: Number(form.employee_id),
          kpi_id: Number(form.kpi_id),
          period_id: Number(form.period_id),
          target_value: Number(form.target_value),
          weight: Number(form.weight),
        },
        token
      );
      setForm((f) => ({ ...f, employee_id: '', kpi_id: '', target_value: '', weight: '' }));
      onSuccess('Target KPI berhasil ditambahkan.');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah target.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-back"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-target-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="modal" onSubmit={handleSubmit}>
        <div className="modal-head">
          <div>
            <h3 id="modal-target-title">Tambah target KPI</h3>
            <p>Tetapkan indikator, target, dan bobot penilaian untuk pegawai.</p>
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

        <div className="form-grid">
          <label className="field">
            <span>Pegawai</span>
            <select
              ref={empRef}
              className="select"
              value={form.employee_id}
              onChange={(e) => setForm((f) => ({ ...f, employee_id: e.target.value }))}
              style={{ width: '100%' }}
            >
              <option value="">Pilih pegawai</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Periode</span>
            <select
              className="select"
              value={form.period_id}
              onChange={(e) => setForm((f) => ({ ...f, period_id: e.target.value }))}
              style={{ width: '100%' }}
            >
              <option value="">Pilih periode</option>
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field" style={{ gridColumn: '1 / -1' }}>
            <span>Indikator KPI</span>
            <select
              className="select"
              value={form.kpi_id}
              onChange={(e) => {
                const kpi = kpis.find((k) => k.id === Number(e.target.value));
                setForm((f) => ({
                  ...f,
                  kpi_id: e.target.value,
                  target_value: kpi?.default_target ?? '',
                  weight: kpi?.default_weight ?? '',
                }));
              }}
              style={{ width: '100%' }}
            >
              <option value="">Pilih indikator</option>
              {kpis.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name} ({k.unit})
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Target</span>
            <input
              className="input tabular"
              type="number"
              step="any"
              placeholder="Contoh: 95"
              value={form.target_value}
              onChange={(e) => setForm((f) => ({ ...f, target_value: e.target.value }))}
            />
          </label>

          <label className="field">
            <span>Bobot (%)</span>
            <input
              className="input tabular"
              type="number"
              step="any"
              placeholder="Contoh: 25"
              value={form.weight}
              onChange={(e) => setForm((f) => ({ ...f, weight: e.target.value }))}
            />
          </label>
        </div>

        <div className="modal-foot">
          <button type="button" className="btn ghost" onClick={onClose} disabled={saving}>
            Batal
          </button>
          <button type="submit" className="btn orange" disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan target'}
          </button>
        </div>
      </form>
    </div>
  );
}
