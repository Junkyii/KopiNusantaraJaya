'use client';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { apiGet, apiWrite } from '../lib/api';
import { ConfirmModal } from './confirm-modal';

export type AttendanceRow = {
  id: number;
  employee_id: number;
  attendance_date: string;
  attendance_time: string;
  outlet: string;
  note?: string | null;
  employee?: {
    id: number;
    name: string;
    position?: string;
    department?: { name?: string };
  };
};

const OUTLETS = [
  'Outlet Dago · Bandung',
  'Outlet Braga · Bandung',
  'Outlet Riau · Bandung',
  'Outlet Buah Batu · Bandung',
  'Roastery Pusat · Bandung',
];

function todayDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function currentTime() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function BaristaAttendanceCard() {
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [date, setDate] = useState(todayDate);
  const [time, setTime] = useState(currentTime);
  const [outlet, setOutlet] = useState(OUTLETS[0]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(() => {
    const token = localStorage.getItem('kpisys_token');
    if (!token) return;
    apiGet(`${process.env.API_BASE}/attendances`, token)
      .then((data) => setRows(Array.isArray(data) ? (data as AttendanceRow[]) : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!date || !time || !outlet) {
      setMsg({ type: 'err', text: 'Lengkapi tanggal, jam, dan tempat outlet.' });
      return;
    }

    const token = localStorage.getItem('kpisys_token') ?? '';
    setSaving(true);
    setMsg(null);
    try {
      await apiWrite(
        `${process.env.API_BASE}/attendances`,
        'POST',
        { attendance_date: date, attendance_time: time, outlet },
        token
      );
      setMsg({ type: 'ok', text: `Absensi di ${outlet} (${date} ${time}) berhasil dicatat.` });
      load();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Gagal mencatat absensi.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card" style={{ padding: '20px 22px', marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ fontFamily: 'Space Grotesk', fontSize: 16, margin: 0, fontWeight: 600, color: 'var(--espresso)' }}>
            Absensi harian
          </h2>
          <p style={{ margin: '3px 0 0', fontSize: 11.5, color: 'var(--muted)' }}>
            Catat tanggal, jam, dan lokasi outlet tempat Anda bertugas.
          </p>
        </div>
        <span className="pill green">
          <i className="pill-dot" />
          {rows.length} tercatat
        </span>
      </div>

      {msg && (
        <div className={'msg ' + msg.type} style={{ marginBottom: 14 }} role="status">
          <span>{msg.text}</span>
          <button type="button" onClick={() => setMsg(null)} style={{ border: 0, background: 'transparent', color: 'inherit', fontWeight: 700 }} aria-label="Tutup pesan">
            ×
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
          <label className="field">
            <span>Tanggal</span>
            <input className="input tabular" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label className="field">
            <span>Jam</span>
            <input className="input tabular" type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
          </label>
          <label className="field">
            <span>Tempat Outlet</span>
            <select className="select" value={outlet} onChange={(e) => setOutlet(e.target.value)} style={{ width: '100%' }}>
              {OUTLETS.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </label>
        </div>
        <button type="submit" className="btn orange" disabled={saving}>
          {saving ? 'Menyimpan…' : 'Catat absensi'}
        </button>
      </form>

      {rows.length > 0 && (
        <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--line)' }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--muted)', marginBottom: 8 }}>Riwayat absensi terakhir</div>
          <div style={{ display: 'grid', gap: 8 }}>
            {rows.slice(0, 5).map((r) => (
              <div
                key={r.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 12px',
                  borderRadius: 9,
                  background: 'var(--paper-soft)',
                  border: '1px solid var(--line)',
                  fontSize: 12,
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontWeight: 600, color: 'var(--espresso)' }}>{r.outlet}</span>
                <span className="tabular" style={{ color: 'var(--muted)' }}>
                  {r.attendance_date.slice(0, 10)} · <b>{r.attendance_time}</b>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function HrAttendanceTable() {
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [search, setSearch] = useState('');
  const [confirmRow, setConfirmRow] = useState<AttendanceRow | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(() => {
    const token = localStorage.getItem('kpisys_token');
    if (!token) return;
    apiGet(`${process.env.API_BASE}/attendances`, token)
      .then((data) => setRows(Array.isArray(data) ? (data as AttendanceRow[]) : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      (r.employee?.name ?? '').toLowerCase().includes(q) ||
      r.outlet.toLowerCase().includes(q) ||
      r.attendance_date.includes(q)
    );
  }, [rows, search]);

  async function deleteAttendance(row: AttendanceRow) {
    const token = localStorage.getItem('kpisys_token') ?? '';
    setBusyId(row.id);
    setMsg(null);
    try {
      await apiWrite(`${process.env.API_BASE}/attendances/${row.id}`, 'DELETE', undefined, token);
      setMsg({ type: 'ok', text: `Data absensi ${row.employee?.name ?? 'pegawai'} dihapus.` });
      setConfirmRow(null);
      load();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Gagal menghapus absensi.' });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="card table-panel" style={{ marginTop: 14 }}>
      <div className="table-toolbar">
        <div>
          <h2 style={{ fontFamily: 'Space Grotesk', fontSize: 15.5, margin: 0, fontWeight: 600 }}>
            Rekap absensi karyawan
          </h2>
          <p style={{ margin: '3px 0 0', color: 'var(--muted)', fontSize: 11.5 }}>
            Catatan kehadiran barista & karyawan (khusus HR)
          </p>
        </div>
        <div className="search-wrap">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            className="input"
            placeholder="Cari nama / outlet…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {msg && (
        <div className={'msg ' + msg.type} style={{ margin: '0 20px 14px' }} role="status">
          <span>{msg.text}</span>
          <button type="button" onClick={() => setMsg(null)} style={{ border: 0, background: 'transparent', color: 'inherit', fontWeight: 700 }} aria-label="Tutup pesan">
            ×
          </button>
        </div>
      )}

      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th>Nama karyawan</th>
              <th>Tanggal</th>
              <th>Jam</th>
              <th>Tempat outlet</th>
              <th style={{ textAlign: 'right' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length ? (
              filtered.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div className="employee">
                      <div className="mini-avatar">
                        {(r.employee?.name ?? 'K').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div>{r.employee?.name ?? 'Pegawai'}</div>
                        <div className="employee-position">{r.employee?.position ?? '—'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="tabular">{r.attendance_date.slice(0, 10)}</td>
                  <td className="tabular" style={{ fontWeight: 600 }}>{r.attendance_time}</td>
                  <td>{r.outlet}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="btn sm danger"
                      disabled={busyId === r.id}
                      onClick={() => setConfirmRow(r)}
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="empty">
                  {search ? 'Tidak ada data absensi yang cocok.' : 'Belum ada data absensi yang dicatat.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={Boolean(confirmRow)}
        title="Hapus data absensi?"
        message={`Catatan absensi ${confirmRow?.employee?.name ?? 'pegawai'} pada ${confirmRow?.attendance_date.slice(0, 10) ?? ''} (${confirmRow?.attendance_time ?? ''}) akan dihapus.`}
        loading={Boolean(confirmRow && busyId === confirmRow.id)}
        onCancel={() => setConfirmRow(null)}
        onConfirm={() => { if (confirmRow) deleteAttendance(confirmRow); }}
      />
    </div>
  );
}
