'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import '../globals.css';
import { apiGet, apiWrite } from '../lib/api';
import { ConfirmModal } from './confirm-modal';

type PeriodRow = { id: number; name: string; type: string; start_date: string; end_date: string; deadline_input: string; deadline_review: string; status: string; capping_percent: string };
type AuditRow = { id: number; action: string; target_type?: string; target_id?: number | null; details: Record<string, unknown> | null; created_at: string; user?: { name: string } | null };
type EmployeeRow = { id: number; name: string; employee_code: string; email: string; department_id: number; position: string; role: string; manager_id: number | null; is_active?: boolean; deactivation_requested?: boolean; department?: { name: string } };
type DeptRow = { id: number; name: string };
type KpiRow = { id: number; code: string; name: string; unit: string; kpi_type: string; default_target: string; default_weight: string; category?: string; frequency?: string; is_active?: boolean };

function barColor(score: number) {
  if (score >= 90) return '#386b4c';
  if (score >= 75) return '#c96f32';
  if (score >= 60) return '#d09a36';
  return '#ad4d3b';
}

function MsgBanner({ msg, onClose }: { msg: { type: 'ok' | 'err'; text: string } | null; onClose: () => void }) {
  if (!msg) return null;
  return (
    <div className={'msg ' + msg.type} style={{ marginBottom: 14 }} role="status">
      <span>{msg.text}</span>
      <button type="button" onClick={onClose} style={{ border: 0, background: 'transparent', color: 'inherit', fontWeight: 700, padding: '0 4px' }} aria-label="Tutup pesan">
        ×
      </button>
    </div>
  );
}

export function PeriodePage() {
  const [periods, setPeriods] = useState<PeriodRow[]>([]);
  const [form, setForm] = useState({ name: '', type: 'QUARTERLY', start_date: '', end_date: '', deadline_input: '', deadline_review: '' });
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmPeriod, setConfirmPeriod] = useState<PeriodRow | null>(null);

  const token = () => localStorage.getItem('kpisys_token') ?? '';
  const load = () =>
    apiGet(`${process.env.API_BASE}/periods?per_page=100`, token())
      .then((p) => setPeriods((p as { data: PeriodRow[] }).data ?? []))
      .catch(() => {});

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function createPeriod() {
    if (!form.name || !form.start_date || !form.end_date || !form.deadline_input || !form.deadline_review) {
      setMsg({ type: 'err', text: 'Lengkapi nama dan semua tanggal periode.' });
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      await apiWrite(`${process.env.API_BASE}/periods`, 'POST', form, token());
      setMsg({ type: 'ok', text: 'Periode baru berhasil dibuat.' });
      setForm({ name: '', type: 'QUARTERLY', start_date: '', end_date: '', deadline_input: '', deadline_review: '' });
      load();
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Gagal membuat periode.' });
    } finally {
      setSaving(false);
    }
  }

  async function setStatus(period: PeriodRow, status: string) {
    setBusyId(period.id);
    setMsg(null);
    try {
      await apiWrite(`${process.env.API_BASE}/periods/${period.id}`, 'PATCH', { status }, token());
      setMsg({ type: 'ok', text: `Status "${period.name}" diubah ke ${status}.` });
      load();
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Gagal mengubah status.' });
    } finally {
      setBusyId(null);
    }
  }

  async function deletePeriod(period: PeriodRow) {
    setBusyId(period.id);
    setMsg(null);
    try {
      await apiWrite(`${process.env.API_BASE}/periods/${period.id}`, 'DELETE', undefined, token());
      setMsg({ type: 'ok', text: `Periode "${period.name}" berhasil dihapus.` });
      setConfirmPeriod(null);
      load();
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Gagal menghapus periode.' });
    } finally {
      setBusyId(null);
    }
  }

  const pill: Record<string, string> = { DRAFT: 'red', ACTIVE: 'green', REVIEW: 'orange', CLOSED: 'muted' };

  return (
    <div>
      <div className="topbar">
        <div>
          <div className="eyebrow">Periode penilaian</div>
          <h1 className="title">Siklus penilaian</h1>
        </div>
      </div>

      <MsgBanner msg={msg} onClose={() => setMsg(null)} />

      <div className="card" style={{ padding: 24, marginBottom: 14 }}>
        <h3 style={{ fontFamily: 'Space Grotesk', fontSize: 17, margin: '0 0 16px', fontWeight: 600 }}>Buat periode baru</h3>
        <div className="form-grid">
          <label className="field"><span>Nama</span><input className="input" placeholder="Contoh: Q2 2026" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></label>
          <label className="field">
            <span>Tipe</span>
            <select className="select" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} style={{ width: '100%' }}>
              <option value="MONTHLY">Bulanan</option>
              <option value="QUARTERLY">Kuartalan</option>
              <option value="ANNUAL">Tahunan</option>
            </select>
          </label>
          <label className="field"><span>Mulai</span><input className="input" type="date" value={form.start_date} onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))} /></label>
          <label className="field"><span>Selesai</span><input className="input" type="date" value={form.end_date} onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))} /></label>
          <label className="field"><span>Deadline input</span><input className="input" type="date" value={form.deadline_input} onChange={(e) => setForm((f) => ({ ...f, deadline_input: e.target.value }))} /></label>
          <label className="field"><span>Deadline review</span><input className="input" type="date" value={form.deadline_review} onChange={(e) => setForm((f) => ({ ...f, deadline_review: e.target.value }))} /></label>
        </div>
        <button type="button" className="btn" onClick={createPeriod} disabled={saving}>
          {saving ? 'Menyimpan…' : 'Simpan periode'}
        </button>
      </div>

      <div className="card table-panel">
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Periode</th>
                <th>Jenis</th>
                <th>Rentang</th>
                <th>Deadline input</th>
                <th>Deadline review</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {periods.length ? periods.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600 }}>{p.name}</td>
                  <td>{p.type}</td>
                  <td className="tabular">{p.start_date.slice(0, 10)} – {p.end_date.slice(0, 10)}</td>
                  <td className="tabular">{p.deadline_input.slice(0, 10)}</td>
                  <td className="tabular">{p.deadline_review.slice(0, 10)}</td>
                  <td>
                    <span className={'pill ' + (pill[p.status] ?? 'muted')}>
                      <i className="pill-dot" />
                      {p.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      {p.status === 'DRAFT' && (
                        <button type="button" className="btn sm" disabled={busyId === p.id} onClick={() => setStatus(p, 'ACTIVE')}>
                          Aktifkan
                        </button>
                      )}
                      {p.status === 'ACTIVE' && (
                        <button type="button" className="btn sm ghost" disabled={busyId === p.id} onClick={() => setStatus(p, 'REVIEW')}>
                          Review
                        </button>
                      )}
                      {p.status !== 'CLOSED' && (
                        <button type="button" className="btn sm ghost" disabled={busyId === p.id} onClick={() => setStatus(p, 'CLOSED')}>
                          Tutup
                        </button>
                      )}
                      {p.status === 'DRAFT' && (
                        <button type="button" className="btn sm danger" disabled={busyId === p.id} onClick={() => setConfirmPeriod(p)}>
                          Hapus
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={7} className="empty">Belum ada periode penilaian.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(confirmPeriod)}
        title="Hapus periode?"
        message={`Periode "${confirmPeriod?.name ?? ''}" akan dihapus permanen.`}
        loading={Boolean(confirmPeriod && busyId === confirmPeriod.id)}
        onCancel={() => setConfirmPeriod(null)}
        onConfirm={() => { if (confirmPeriod) deletePeriod(confirmPeriod); }}
      />
    </div>
  );
}

export function AuditPage() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('kpisys_token');
    if (!token) { window.location.replace('/login'); return; }
    apiGet(`${process.env.API_BASE}/audits`, token)
      .then((payload) => setRows((payload as unknown as AuditRow[]) ?? []))
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      r.action.toLowerCase().includes(q) ||
      (r.user?.name ?? '').toLowerCase().includes(q) ||
      JSON.stringify(r.details ?? {}).toLowerCase().includes(q)
    );
  }, [rows, search]);

  return (
    <div>
      <div className="topbar">
        <div>
          <div className="eyebrow">Audit trail</div>
          <h1 className="title">Jejak perubahan data</h1>
        </div>
        <div className="actions">
          <div className="search-wrap">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input className="input" placeholder="Cari aksi / aktor…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="card table-panel">
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Aksi</th>
                <th>Aktor</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length ? filtered.map((row) => (
                <tr key={row.id}>
                  <td style={{ whiteSpace: 'nowrap' }} className="tabular">{new Date(row.created_at).toLocaleString('id-ID')}</td>
                  <td><span className="pill muted">{row.action}</span></td>
                  <td style={{ fontWeight: 600 }}>{row.user?.name ?? '—'}</td>
                  <td style={{ color: 'var(--muted)', fontSize: 11.5 }}>{row.details ? JSON.stringify(row.details).slice(0, 110) : '—'}</td>
                </tr>
              )) : (
                <tr><td colSpan={4} className="empty">Belum ada entri audit yang sesuai.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function LaporanPage() {
  const [rows, setRows] = useState<{ employee: { name: string; position: string; department: string }; total_score: number; grade: string; kpi_count: number }[]>([]);
  const [periods, setPeriods] = useState<PeriodRow[]>([]);
  const [periodId, setPeriodId] = useState('');
  const [distribution, setDistribution] = useState<Record<string, number>>({});
  const [outlets, setOutlets] = useState<{ name: string; average: number; status: string }[]>([]);
  const [search, setSearch] = useState('');

  const token = () => localStorage.getItem('kpisys_token') ?? '';
  const load = async (id?: string) => {
    try {
      const p = await apiGet(`${process.env.API_BASE}/reports/rekap${id ? `?period=${id}` : ''}`, token());
      const data = p as { period: PeriodRow; rows: typeof rows; distribution?: Record<string, number>; outlets?: typeof outlets };
      setRows(data.rows ?? []);
      setPeriodId(String(data.period.id));
      setDistribution(data.distribution ?? {});
      setOutlets(data.outlets ?? []);
    } catch {}
  };

  useEffect(() => {
    const t = localStorage.getItem('kpisys_token');
    if (!t) { window.location.replace('/login'); return; }
    load();
    apiGet(`${process.env.API_BASE}/periods?per_page=50`, t)
      .then((p) => setPeriods((p as { data: PeriodRow[] }).data ?? []))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      r.employee.name.toLowerCase().includes(q) ||
      r.employee.position.toLowerCase().includes(q) ||
      r.employee.department.toLowerCase().includes(q)
    );
  }, [rows, search]);

  function escapeCsv(val: string | number) {
    const s = String(val);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function exportCsv() {
    const header = 'Rank,Karyawan,Jabatan,Divisi,Skor,Grade,KPI';
    const body = rows.map((r, i) => [i + 1, r.employee.name, r.employee.position, r.employee.department, r.total_score, r.grade, r.kpi_count].map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([`${header}\n${body}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-skor-${periodId || 'periode'}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div>
      <div className="topbar">
        <div>
          <div className="eyebrow">Laporan</div>
          <h1 className="title">Rekap skor & peringkat</h1>
        </div>
        <div className="actions">
          <select className="select" value={periodId} onChange={(e) => { setPeriodId(e.target.value); load(e.target.value); }}>
            {periods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button type="button" className="btn ghost" onClick={exportCsv} disabled={!rows.length}>
            Unduh CSV
          </button>
        </div>
      </div>

      {Object.keys(distribution).length > 0 && (
        <div className="grid4">
          {(['A', 'B', 'C', 'D'] as const).map((g) => (
            <div className="card stat" key={g} style={{ minHeight: 88 }}>
              <div className="stat-top">
                <span>Grade {g}</span>
                <span className={'pill ' + (g === 'D' ? 'red' : g === 'C' ? 'orange' : 'green')}>
                  <i className="pill-dot" />
                  {g}
                </span>
              </div>
              <div className="stat-value" style={{ fontSize: 26 }}>{distribution[g] ?? 0}</div>
            </div>
          ))}
        </div>
      )}

      <div className="card table-panel">
        <div className="table-toolbar">
          <div>
            <h2 style={{ fontFamily: 'Space Grotesk', fontSize: 15, margin: 0, fontWeight: 600 }}>Tabel peringkat karyawan</h2>
            <p style={{ margin: '3px 0 0', color: 'var(--muted)', fontSize: 11 }}>{filtered.length} karyawan tercatat</p>
          </div>
          <div className="search-wrap">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input className="input" placeholder="Cari karyawan…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Peringkat</th>
                <th>Karyawan</th>
                <th>Skor akhir</th>
                <th>Grade</th>
                <th>Jumlah KPI</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length ? filtered.map((row, index) => (
                <tr key={row.employee.name + index}>
                  <td className="tabular" style={{ fontWeight: 700, width: 88 }}>#{index + 1}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{row.employee.name}</div>
                    <div className="employee-position">{row.employee.position} · {row.employee.department}</div>
                  </td>
                  <td>
                    <div className="score-cell">
                      <span className="score">{Number(row.total_score).toFixed(1)}</span>
                      <div className="score-bar" aria-hidden="true">
                        <div className="score-bar-fill" style={{ width: `${Math.min(100, Math.max(0, Number(row.total_score)))}%`, background: barColor(Number(row.total_score)) }} />
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={'pill ' + (row.grade === 'D' ? 'red' : row.grade === 'C' ? 'orange' : 'green')}>
                      <i className="pill-dot" />
                      {row.grade}
                    </span>
                  </td>
                  <td className="tabular">{row.kpi_count}</td>
                </tr>
              )) : (
                <tr><td colSpan={5} className="empty">Belum ada data rekap untuk periode ini.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {outlets.length > 0 && (
        <div className="card" style={{ padding: 22, marginTop: 14 }}>
          <h3 style={{ fontFamily: 'Space Grotesk', fontSize: 15, margin: '0 0 12px', fontWeight: 600 }}>Perbandingan kinerja outlet</h3>
          <div>
            {outlets.map((o) => (
              <div className="outlet-row" key={o.name}>
                <div style={{ fontWeight: 600, fontSize: 12.5 }}>{o.name}</div>
                <div className="grade-track">
                  <div className="grade-fill" style={{ width: `${Math.min(100, Math.max(0, o.average))}%`, background: barColor(o.average) }} />
                </div>
                <div className="score" style={{ textAlign: 'right' }}>{o.average}</div>
                <div style={{ textAlign: 'right' }}>
                  <span className={'pill ' + (o.status === 'Stabil' ? 'green' : 'orange')}>
                    <i className="pill-dot" />
                    {o.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function LibraryPage() {
  const [rows, setRows] = useState<KpiRow[]>([]);
  const [showInactive, setShowInactive] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ code: '', name: '', unit: '', kpi_type: 'MAXIMIZE', default_target: '', default_weight: '', category: '', frequency: '' });
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmKpi, setConfirmKpi] = useState<KpiRow | null>(null);

  const token = () => localStorage.getItem('kpisys_token') ?? '';
  const load = () =>
    apiGet(`${process.env.API_BASE}/kpis?per_page=100&all=${showInactive ? 1 : 0}&search=${encodeURIComponent(search)}`, token())
      .then((p) => setRows((p as { data: KpiRow[] }).data ?? []))
      .catch(() => {});

  useEffect(() => { load(); }, [showInactive, search]); // eslint-disable-line react-hooks/exhaustive-deps

  async function create() {
    if (!form.code || !form.name || !form.unit || !form.default_target || !form.default_weight) {
      setMsg({ type: 'err', text: 'Lengkapi kode, nama, satuan, target default, dan bobot default.' });
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      await apiWrite(`${process.env.API_BASE}/kpis`, 'POST', form, token());
      setMsg({ type: 'ok', text: 'Indikator KPI berhasil ditambahkan.' });
      setForm({ code: '', name: '', unit: '', kpi_type: 'MAXIMIZE', default_target: '', default_weight: '', category: '', frequency: '' });
      load();
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Gagal menambah indikator.' });
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(kpi: KpiRow) {
    setBusyId(kpi.id);
    setMsg(null);
    try {
      const next = !kpi.is_active;
      await apiWrite(`${process.env.API_BASE}/kpis/${kpi.id}`, 'PATCH', { is_active: next }, token());
      setMsg({ type: 'ok', text: `Indikator "${kpi.name}" ${next ? 'diaktifkan' : 'dinonaktifkan'}.` });
      load();
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Gagal mengubah status indikator.' });
    } finally {
      setBusyId(null);
    }
  }

  async function deleteKpi(kpi: KpiRow) {
    setBusyId(kpi.id);
    setMsg(null);
    try {
      await apiWrite(`${process.env.API_BASE}/kpis/${kpi.id}`, 'DELETE', undefined, token());
      setMsg({ type: 'ok', text: `Indikator "${kpi.name}" berhasil dihapus.` });
      setConfirmKpi(null);
      load();
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Gagal menghapus indikator.' });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="topbar">
        <div>
          <div className="eyebrow">Master KPI</div>
          <h1 className="title">Daftar indikator kinerja</h1>
        </div>
        <div className="actions">
          <div className="search-wrap">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input className="input" placeholder="Cari indikator…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12, color: 'var(--muted)', cursor: 'pointer' }}>
            <input type="checkbox" checked={showInactive} onChange={() => setShowInactive((x) => !x)} />
            Tampilkan nonaktif
          </label>
        </div>
      </div>

      <MsgBanner msg={msg} onClose={() => setMsg(null)} />

      <div className="card" style={{ padding: 24, marginBottom: 14 }}>
        <h3 style={{ fontFamily: 'Space Grotesk', fontSize: 17, margin: '0 0 16px', fontWeight: 600 }}>Tambah indikator</h3>
        <div className="form-grid">
          <label className="field"><span>Kode</span><input className="input" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} /></label>
          <label className="field"><span>Nama</span><input className="input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></label>
          <label className="field"><span>Satuan</span><input className="input" value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))} /></label>
          <label className="field">
            <span>Tipe</span>
            <select className="select" value={form.kpi_type} onChange={(e) => setForm((f) => ({ ...f, kpi_type: e.target.value }))} style={{ width: '100%' }}>
              <option value="MAXIMIZE">Maksimalisasi</option>
              <option value="MINIMIZE">Minimalisasi</option>
            </select>
          </label>
          <label className="field"><span>Target default</span><input className="input tabular" value={form.default_target} onChange={(e) => setForm((f) => ({ ...f, default_target: e.target.value }))} /></label>
          <label className="field"><span>Bobot default %</span><input className="input tabular" value={form.default_weight} onChange={(e) => setForm((f) => ({ ...f, default_weight: e.target.value }))} /></label>
          <label className="field"><span>Kategori</span><input className="input" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} placeholder="Umum / Kualitas / Efisiensi" /></label>
          <label className="field"><span>Frekuensi</span><input className="input" value={form.frequency} onChange={(e) => setForm((f) => ({ ...f, frequency: e.target.value }))} placeholder="Harian / Mingguan / Bulanan" /></label>
        </div>
        <button type="button" className="btn" onClick={create} disabled={saving}>
          {saving ? 'Menyimpan…' : 'Simpan indikator'}
        </button>
      </div>

      <div className="card table-panel">
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Indikator</th>
                <th>Kategori</th>
                <th>Frekuensi</th>
                <th>Tipe</th>
                <th>Satuan</th>
                <th>Target</th>
                <th>Bobot</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? rows.map((row) => (
                <tr key={row.id} style={{ opacity: row.is_active === false ? 0.6 : 1 }}>
                  <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{row.code}</td>
                  <td style={{ fontWeight: 600 }}>{row.name}</td>
                  <td>{row.category ?? '—'}</td>
                  <td>{row.frequency ?? '—'}</td>
                  <td>{row.kpi_type === 'MINIMIZE' ? 'Cost' : 'Maximize'}</td>
                  <td>{row.unit}</td>
                  <td className="tabular">{row.default_target}</td>
                  <td className="tabular">{row.default_weight}%</td>
                  <td>
                    <span className={'pill ' + (row.is_active ? 'green' : 'muted')}>
                      <i className="pill-dot" />
                      {row.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      <button type="button" className="btn sm ghost" disabled={busyId === row.id} onClick={() => toggleActive(row)}>
                        {row.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                      <button type="button" className="btn sm danger" disabled={busyId === row.id} onClick={() => setConfirmKpi(row)}>
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={10} className="empty">Tidak ada indikator yang ditemukan.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(confirmKpi)}
        title="Hapus indikator KPI?"
        message={`Indikator "${confirmKpi?.name ?? ''}" akan dihapus permanen.`}
        loading={Boolean(confirmKpi && busyId === confirmKpi.id)}
        onCancel={() => setConfirmKpi(null)}
        onConfirm={() => { if (confirmKpi) deleteKpi(confirmKpi); }}
      />
    </div>
  );
}

export function PengaturanPage() {
  const [user, setUser] = useState<{ name?: string; role?: string; email?: string; username?: string } | null>(null);
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [departments, setDepartments] = useState<DeptRow[]>([]);
  const [form, setForm] = useState({ name: '', employee_code: '', email: '', department_id: '', position: '', role: 'employee' });
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmEmp, setConfirmEmp] = useState<EmployeeRow | null>(null);

  const token = () => localStorage.getItem('kpisys_token') ?? '';
  const loadEmployees = useCallback(
    () =>
      apiGet(`${process.env.API_BASE}/employees?per_page=100`, token())
        .then((p) => setEmployees(Array.isArray(p) ? (p as EmployeeRow[]) : (p as { data?: EmployeeRow[] }).data ?? []))
        .catch(() => setEmployees([])),
    []
  );

  useEffect(() => {
    const raw = localStorage.getItem('kpisys_user');
    if (raw) {
      try { setUser(JSON.parse(raw)); } catch { localStorage.removeItem('kpisys_user'); }
    }
    loadEmployees();
    apiGet(`${process.env.API_BASE}/departments`, token())
      .then((p) => setDepartments(Array.isArray(p) ? (p as DeptRow[]) : (p as { data?: DeptRow[] }).data ?? []))
      .catch(() => setDepartments([]));
  }, [loadEmployees]);

  async function createEmployee() {
    if (!form.name || !form.employee_code || !form.email || !form.department_id || !form.position) {
      setMsg({ type: 'err', text: 'Lengkapi semua data pegawai terlebih dahulu.' });
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      await apiWrite(`${process.env.API_BASE}/employees`, 'POST', form, token());
      setMsg({ type: 'ok', text: 'Pegawai baru berhasil ditambahkan.' });
      setForm({ name: '', employee_code: '', email: '', department_id: '', position: '', role: 'employee' });
      loadEmployees();
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Gagal menambah pegawai.' });
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(emp: EmployeeRow) {
    setBusyId(emp.id);
    setMsg(null);
    try {
      const next = !emp.is_active;
      await apiWrite(`${process.env.API_BASE}/employees/${emp.id}`, 'PATCH', { is_active: next }, token());
      if (!next && user?.role === 'manager') {
        setMsg({ type: 'ok', text: `Pengajuan penonaktifan "${emp.name}" dikirim, menunggu persetujuan HR.` });
      } else {
        setMsg({ type: 'ok', text: `Akun "${emp.name}" ${next ? 'diaktifkan' : 'dinonaktifkan'}.` });
      }
      loadEmployees();
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Gagal mengubah status.' });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeactivationApproval(emp: EmployeeRow, approve: boolean) {
    setBusyId(emp.id);
    setMsg(null);
    try {
      const body = approve
        ? { is_active: false, deactivation_requested: false }
        : { deactivation_requested: false };
      await apiWrite(`${process.env.API_BASE}/employees/${emp.id}`, 'PATCH', body, token());
      setMsg({
        type: 'ok',
        text: approve
          ? `Penonaktifan "${emp.name}" disetujui oleh HR.`
          : `Pengajuan penonaktifan "${emp.name}" ditolak.`,
      });
      loadEmployees();
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Gagal memproses persetujuan.' });
    } finally {
      setBusyId(null);
    }
  }

  async function deleteEmployee(emp: EmployeeRow) {
    setBusyId(emp.id);
    setMsg(null);
    try {
      await apiWrite(`${process.env.API_BASE}/employees/${emp.id}`, 'DELETE', undefined, token());
      setMsg({ type: 'ok', text: `Pegawai "${emp.name}" berhasil dihapus.` });
      setConfirmEmp(null);
      loadEmployees();
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Gagal menghapus pegawai.' });
    } finally {
      setBusyId(null);
    }
  }

  const roleLabel: Record<string, string> = { hrd: 'HR', manager: 'Supervisor', employee: 'Pegawai' };

  return (
    <div>
      <div className="topbar">
        <div>
          <div className="eyebrow">Pengaturan</div>
          <h1 className="title">Data pengguna & pegawai</h1>
        </div>
        <div className="actions">
          <button
            type="button"
            className="btn ghost"
            onClick={() => { localStorage.removeItem('kpisys_token'); localStorage.removeItem('kpisys_user'); window.location.href = '/login'; }}
          >
            Keluar
          </button>
        </div>
      </div>

      <MsgBanner msg={msg} onClose={() => setMsg(null)} />

      <div className="card" style={{ padding: 24, marginBottom: 14 }}>
        <h3 style={{ fontFamily: 'Space Grotesk', fontSize: 17, margin: '0 0 14px', fontWeight: 600 }}>Profil aktif</h3>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <div className="avatar" style={{ width: 46, height: 46, fontSize: 15 }}>
            {(user?.name ?? 'U').split(' ').map((x) => x[0]).slice(0, 2).join('').toUpperCase()}
          </div>
          <div>
            <b style={{ fontSize: 14 }}>{user?.name ?? '…'}</b>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{user?.email ?? user?.username}</div>
            <div style={{ fontSize: 11, color: 'var(--orange)', fontWeight: 600, marginTop: 2 }}>
              {roleLabel[user?.role ?? 'employee']} · {user?.username}
            </div>
          </div>
        </div>
      </div>

      {user?.role === 'hrd' && (
        <div className="card" style={{ padding: 24, marginBottom: 14 }}>
          <h3 style={{ fontFamily: 'Space Grotesk', fontSize: 17, margin: '0 0 16px', fontWeight: 600 }}>Tambah pegawai</h3>
          <div className="form-grid">
            <label className="field"><span>Nama</span><input className="input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></label>
            <label className="field"><span>Kode</span><input className="input" value={form.employee_code} onChange={(e) => setForm((f) => ({ ...f, employee_code: e.target.value }))} /></label>
            <label className="field"><span>Email</span><input className="input" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} /></label>
            <label className="field">
              <span>Divisi</span>
              <select className="select" value={form.department_id} onChange={(e) => setForm((f) => ({ ...f, department_id: e.target.value }))} style={{ width: '100%' }}>
                <option value="">Pilih divisi</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </label>
            <label className="field"><span>Jabatan</span><input className="input" value={form.position} onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))} /></label>
            <label className="field">
              <span>Role</span>
              <select className="select" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} style={{ width: '100%' }}>
                <option value="employee">Pegawai</option>
                <option value="manager">Supervisor</option>
                <option value="hrd">HR</option>
              </select>
            </label>
          </div>
          <button type="button" className="btn" onClick={createEmployee} disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan pegawai'}
          </button>
        </div>
      )}

      <div className="card table-panel">
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Kode</th>
                <th>Divisi</th>
                <th>Role</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {employees.length ? employees.map((emp) => (
                <tr key={emp.id}>
                  <td style={{ fontWeight: 600 }}>{emp.name}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{emp.employee_code}</td>
                  <td>{emp.department?.name ?? '—'}</td>
                  <td>{roleLabel[emp.role] ?? emp.role}</td>
                  <td>
                    <span className={'pill ' + (!emp.is_active ? 'muted' : emp.deactivation_requested ? 'orange' : 'green')}>
                      <i className="pill-dot" />
                      {!emp.is_active ? 'Nonaktif' : emp.deactivation_requested ? 'Menunggu HR' : 'Aktif'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      {user?.role === 'hrd' && emp.deactivation_requested ? (
                        <>
                          <button type="button" className="btn sm danger" disabled={busyId === emp.id} onClick={() => handleDeactivationApproval(emp, true)}>
                            Setujui Nonaktif
                          </button>
                          <button type="button" className="btn sm ghost" disabled={busyId === emp.id} onClick={() => handleDeactivationApproval(emp, false)}>
                            Tolak
                          </button>
                        </>
                      ) : user?.role === 'manager' && emp.is_active && emp.deactivation_requested ? (
                        <span style={{ fontSize: 11, color: 'var(--orange)', fontWeight: 600, alignSelf: 'center', paddingRight: 4 }}>
                          Menunggu persetujuan HR
                        </span>
                      ) : (
                        <button type="button" className="btn sm ghost" disabled={busyId === emp.id} onClick={() => toggleActive(emp)}>
                          {emp.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                      )}
                      <button type="button" className="btn sm danger" disabled={busyId === emp.id} onClick={() => setConfirmEmp(emp)}>
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={6} className="empty">Belum ada data pegawai.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(confirmEmp)}
        title="Hapus pegawai?"
        message={`Pegawai "${confirmEmp?.name ?? ''}" beserta akun login-nya akan dihapus permanen.`}
        loading={Boolean(confirmEmp && busyId === confirmEmp.id)}
        onCancel={() => setConfirmEmp(null)}
        onConfirm={() => { if (confirmEmp) deleteEmployee(confirmEmp); }}
      />
    </div>
  );
}
