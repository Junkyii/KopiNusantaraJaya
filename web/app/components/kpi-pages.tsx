'use client';
import { useEffect, useState } from 'react';
import '../globals.css';
import { apiGet, apiWrite } from '../lib/api';
import { AddTargetModal } from './target-modal';
import { ConfirmModal } from './confirm-modal';

type KpiRow = {
  id: number;
  kpi_id: number;
  target_value: number;
  weight: number;
  actual_value: number | null;
  score: number | null;
  status: string;
  note?: string | null;
  kpi?: { name: string; kpi_type: string; unit: string };
  employee?: { id: number; name: string; position: string };
};

function gradeOf(total: number): [string, string] {
  if (total >= 90) return ['A', 'green'];
  if (total >= 75) return ['B', 'green'];
  if (total >= 60) return ['C', 'orange'];
  return ['D', 'red'];
}

function barColor(score: number) {
  if (score >= 90) return '#386b4c';
  if (score >= 75) return '#c96f32';
  if (score >= 60) return '#d09a36';
  return '#ad4d3b';
}

function capaianPresets(row: KpiRow) {
  const target = Number(row.target_value || 0);
  const unit = row.kpi?.unit ?? '';
  const fmt = (mult: number) => {
    const val = Math.round(target * mult * 10) / 10;
    return Number.isInteger(val) ? String(val) : String(val);
  };
  if (row.kpi?.kpi_type === 'MINIMIZE') {
    return [
      { label: `Sangat Efisien / Zero Waste (${fmt(0.8)} ${unit})`.trim(), value: fmt(0.8) },
      { label: `Sesuai Standar Outlet (${fmt(1)} ${unit})`.trim(), value: fmt(1) },
      { label: `Batas Toleransi Shift (${fmt(1.15)} ${unit})`.trim(), value: fmt(1.15) },
      { label: `Perlu Evaluasi (${fmt(1.35)} ${unit})`.trim(), value: fmt(1.35) },
    ];
  }
  return [
    { label: `Perlu Bimbingan Bar (${fmt(0.7)} ${unit})`.trim(), value: fmt(0.7) },
    { label: `Cukup / Standar Shift (${fmt(0.85)} ${unit})`.trim(), value: fmt(0.85) },
    { label: `Sesuai Target Outlet (${fmt(1)} ${unit})`.trim(), value: fmt(1) },
    { label: `Melampaui Target / Best Shift (${fmt(1.15)} ${unit})`.trim(), value: fmt(1.15) },
  ];
}

function useRows() {
  const [rows, setRows] = useState<KpiRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const load = () => {
    const token = localStorage.getItem('kpisys_token');
    if (!token) { window.location.replace('/login'); return; }
    apiGet(`${process.env.API_BASE}/assignments?per_page=200`, token)
      .then((payload) => setRows((payload as { data: KpiRow[] }).data ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [refresh]); // eslint-disable-line react-hooks/exhaustive-deps
  return { rows, loading, refresh: () => setRefresh((x) => x + 1) };
}

function statusPill(status: string) {
  const color = status === 'APPROVED' ? 'green' : status === 'SUBMITTED' ? 'orange' : status === 'REVIEWED' ? 'yellow' : 'muted';
  const label: Record<string, string> = { DRAFT: 'Draft', SUBMITTED: 'Disubmit', REVIEWED: 'Direview', APPROVED: 'Disetujui' };
  return (
    <span className={'pill ' + color}>
      <i className="pill-dot" />
      {label[status] ?? status}
    </span>
  );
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

export function KpiSayaPage() {
  const { rows, loading, refresh } = useRows();
  const [values, setValues] = useState<Record<number, string>>({});
  const [files, setFiles] = useState<Record<number, File | null>>({});
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const total = rows.reduce((sum, row) => sum + (row.score ?? 0), 0);
  const [grade, gradeColor] = gradeOf(total);
  const submittable = rows.filter((row) => row.status === 'DRAFT' && (values[row.id] ?? String(row.actual_value ?? '')).trim() !== '');
  const token = () => localStorage.getItem('kpisys_token') ?? '';

  async function saveActual(row: KpiRow, status?: string, silent = false) {
    const rawVal = values[row.id] ?? (row.actual_value !== null ? String(row.actual_value) : '');
    if (status === 'SUBMITTED' && rawVal.trim() === '') {
      setMsg({ type: 'err', text: `Isi nilai realisasi untuk "${row.kpi?.name ?? 'indikator'}" terlebih dahulu.` });
      return false;
    }
    const body: Record<string, unknown> = { actual_value: rawVal === '' ? null : rawVal };
    if (status) body.status = status;

    setBusyId(row.id);
    if (!silent) setMsg(null);
    try {
      await apiWrite(`${process.env.API_BASE}/assignments/${row.id}`, 'PATCH', body, token());
      const file = files[row.id];
      if (file) {
        const form = new FormData();
        form.append('file', file);
        const upload = await fetch(`${process.env.API_BASE}/assignments/${row.id}/attachments`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token()}`, Accept: 'application/json' },
          body: form,
        });
        if (!upload.ok) throw new Error('Realisasi tersimpan, tetapi lampiran gagal diunggah.');
        setFiles((prev) => ({ ...prev, [row.id]: null }));
      }
      if (!silent) {
        setMsg({ type: 'ok', text: status ? 'Realisasi dikirim ke supervisor.' : 'Realisasi disimpan.' });
      }
      refresh();
      return true;
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Gagal menyimpan realisasi.' });
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function submitAll() {
    if (!submittable.length) return;
    setSubmitting(true);
    setMsg(null);
    let sent = 0;
    try {
      for (const row of submittable) {
        const ok = await saveActual(row, 'SUBMITTED', true);
        if (ok) sent += 1;
      }
      if (sent > 0) setMsg({ type: 'ok', text: `${sent} capaian berhasil dikirim ke supervisor.` });
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="muted">Memuat data KPI…</div>;
  if (!rows.length) {
    return (
      <div className="card" style={{ padding: 44, textAlign: 'center' }}>
        <h1 className="title" style={{ fontSize: 22 }}>Belum ada KPI pada periode aktif</h1>
        <p style={{ color: 'var(--muted)', fontSize: 13 }}>Hubungi supervisor Anda untuk penetapan target.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="topbar">
        <div>
          <div className="eyebrow">KPI saya</div>
          <h1 className="title">Input realisasi capaian</h1>
        </div>
        <div className="actions">
          <button type="button" className="btn orange" onClick={submitAll} disabled={!submittable.length || submitting}>
            {submitting ? 'Mengirim…' : `Kirim semua (${submittable.length})`}
          </button>
        </div>
      </div>

      <MsgBanner msg={msg} onClose={() => setMsg(null)} />

      <div className="card stat" style={{ minHeight: 92, marginBottom: 16 }}>
        <div className="stat-top" style={{ alignItems: 'center' }}>
          <span>Skor sementara periode aktif</span>
          <span className={'pill ' + gradeColor}>
            <i className="pill-dot" />
            Grade {grade}
          </span>
        </div>
        <div className="score-cell" style={{ marginTop: 10 }}>
          <div className="stat-value" style={{ marginTop: 0 }}>{total.toFixed(2)}</div>
          <div className="score-bar" style={{ width: 160, height: 8 }}>
            <div className="score-bar-fill" style={{ width: `${Math.min(100, Math.max(0, total))}%`, background: barColor(total) }} />
          </div>
        </div>
      </div>

      <div className="kpi-input-list">
        {rows.map((row) => (
          <div className="kpi-input-card" key={row.id}>
            <div className="kpi-card-top">
              <div>
                <h2 className="kpi-card-title">{row.kpi?.name ?? 'Indikator custom'}</h2>
                <div className="kpi-card-meta">
                  <span>Tipe: <b>{row.kpi?.kpi_type === 'MINIMIZE' ? 'Cost' : 'Maximize'}</b></span>
                  <span>Target: <b className="tabular">{row.target_value} {row.kpi?.unit}</b></span>
                  <span>Bobot: <b className="tabular">{row.weight}%</b></span>
                </div>
              </div>
              <div className="kpi-card-score">
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 10, color: 'var(--muted)' }}>Skor</div>
                  <span className="score">{row.score ?? '—'}</span>
                </div>
                {statusPill(row.status)}
              </div>
            </div>

            {row.note && (
              <div className="kpi-feedback-box">
                <strong>Feedback dari Atasan / HR</strong>
                {row.note}
              </div>
            )}

            <div className="kpi-card-actions">
              <div className="kpi-card-field" style={{ flex: '1 1 240px' }}>
                <label htmlFor={`actual-${row.id}`}>Pilih Capaian ({row.kpi?.unit ?? ''})</label>
                {(() => {
                  const presets = capaianPresets(row);
                  const current = values[row.id] ?? (row.actual_value !== null ? String(row.actual_value) : '');
                  return (
                    <select
                      id={`actual-${row.id}`}
                      className="select"
                      style={{ width: '100%' }}
                      value={current}
                      onChange={(e) => setValues((prev) => ({ ...prev, [row.id]: e.target.value }))}
                      disabled={row.status === 'APPROVED'}
                    >
                      <option value="">-- Pilih capaian shift / periode --</option>
                      {current && !presets.some((p) => p.value === current) && (
                        <option value={current}>Nilai tercatat: {current} {row.kpi?.unit ?? ''}</option>
                      )}
                      {presets.map((p) => (
                        <option key={p.label} value={p.value}>{p.label}</option>
                      ))}
                    </select>
                  );
                })()}
              </div>

              <div className="kpi-card-field">
                <label htmlFor={`file-${row.id}`}>Lampiran (opsional)</label>
                {row.status === 'APPROVED' ? (
                  <span style={{ color: 'var(--muted)', fontSize: 11.5, padding: '8px 0' }}>Sudah terkunci</span>
                ) : (
                  <input
                    id={`file-${row.id}`}
                    className="input"
                    style={{ width: 215, padding: '6px 9px', fontSize: 11 }}
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => setFiles((prev) => ({ ...prev, [row.id]: e.target.files?.[0] ?? null }))}
                  />
                )}
              </div>

              <div className="kpi-card-btns">
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => saveActual(row)}
                  disabled={row.status === 'APPROVED' || busyId === row.id}
                >
                  {busyId === row.id ? 'Menyimpan…' : 'Simpan'}
                </button>
                <button
                  type="button"
                  className="btn orange"
                  onClick={() => saveActual(row, 'SUBMITTED')}
                  disabled={row.status !== 'DRAFT' || busyId === row.id}
                >
                  Submit
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TimPage() {
  const { rows, loading, refresh } = useRows();
  const [openIds, setOpenIds] = useState<number[]>([]);
  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [confirmRow, setConfirmRow] = useState<KpiRow | null>(null);
  const [teamValues, setTeamValues] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const token = () => localStorage.getItem('kpisys_token') ?? '';
  const grouped = new Map<number, KpiRow[]>();
  rows.forEach((row) => {
    const id = row.employee?.id ?? 0;
    grouped.set(id, [...(grouped.get(id) ?? []), row]);
  });

  function toggleEmployee(id: number) {
    setOpenIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function saveTeamActual(row: KpiRow, val: string) {
    if (!val) return;
    setBusyId(row.id);
    setMsg(null);
    try {
      await apiWrite(`${process.env.API_BASE}/assignments/${row.id}`, 'PATCH', { actual_value: Number(val) }, token());
      setMsg({ type: 'ok', text: `Capaian "${row.kpi?.name ?? 'KPI'}" untuk ${row.employee?.name ?? 'pegawai'} disimpan.` });
      refresh();
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Gagal menyimpan capaian.' });
    } finally {
      setBusyId(null);
    }
  }

  async function review(row: KpiRow, status: string) {
    setBusyId(row.id);
    setMsg(null);
    try {
      await apiWrite(`${process.env.API_BASE}/assignments/${row.id}`, 'PATCH', { status }, token());
      const label = status === 'REVIEWED' ? 'ditandai direview' : status === 'APPROVED' ? 'disetujui' : 'dikembalikan ke draft';
      setMsg({ type: 'ok', text: `Capaian "${row.kpi?.name ?? 'KPI'}" ${label}.` });
      refresh();
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Gagal mengubah status.' });
    } finally {
      setBusyId(null);
    }
  }

  async function removeTarget(row: KpiRow) {
    setBusyId(row.id);
    setMsg(null);
    try {
      await apiWrite(`${process.env.API_BASE}/assignments/${row.id}`, 'DELETE', undefined, token());
      setMsg({ type: 'ok', text: `Target "${row.kpi?.name ?? 'KPI'}" berhasil dihapus.` });
      setConfirmRow(null);
      refresh();
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Gagal menghapus target.' });
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <div className="muted">Memuat data tim…</div>;
  const allIds = Array.from(grouped.keys());
  const allOpen = allIds.length > 0 && openIds.length === allIds.length;

  return (
    <div>
      <div className="topbar">
        <div>
          <div className="eyebrow">Tim saya</div>
          <h1 className="title">Review & penetapan target</h1>
        </div>
        <div className="actions">
          {allIds.length > 0 && (
            <button type="button" className="btn ghost" onClick={() => setOpenIds(allOpen ? [] : allIds)}>
              {allOpen ? 'Tutup semua' : 'Buka semua'}
            </button>
          )}
          <button type="button" className="btn orange" onClick={() => setTargetModalOpen(true)}>
            + Tambah target
          </button>
        </div>
      </div>

      <MsgBanner msg={msg} onClose={() => setMsg(null)} />

      {allIds.length === 0 && (
        <div className="card empty" style={{ marginBottom: 14 }}>
          Belum ada penugasan KPI untuk tim Anda pada periode aktif.
        </div>
      )}

      {Array.from(grouped.entries()).map(([employeeId, list]) => {
        const total = list.reduce((sum, row) => sum + (row.score ?? 0), 0);
        const [grade, color] = gradeOf(total);
        const isOpen = openIds.includes(employeeId);
        return (
          <div key={employeeId} className="card table-panel" style={{ marginBottom: 14 }}>
            <button
              type="button"
              className="panel-title"
              style={{
                width: '100%',
                border: 0,
                background: 'transparent',
                borderBottom: isOpen ? '1px solid var(--line)' : 'none',
                textAlign: 'left',
              }}
              onClick={() => toggleEmployee(employeeId)}
              aria-expanded={isOpen}
            >
              <div className="employee">
                <div className="mini-avatar">
                  {(list[0].employee?.name ?? 'K').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{list[0].employee?.name}</div>
                  <div className="employee-position">{list[0].employee?.position} · {list.length} indikator</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <span className="score">{total.toFixed(2)}</span>
                <span className={'pill ' + color}>
                  <i className="pill-dot" />
                  Grade {grade}
                </span>
                <span style={{ color: 'var(--muted)', fontSize: 13, transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}>
                  ▾
                </span>
              </div>
            </button>

            {isOpen && (
              <div className="table-scroll">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Indikator</th>
                      <th>Target</th>
                      <th>Bobot</th>
                      <th>Realisasi</th>
                      <th>Skor</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{row.kpi?.name}</div>
                          {row.note && (
                            <div style={{ fontSize: 11, color: 'var(--coffee)', marginTop: 3 }}>
                              Feedback: {row.note}
                            </div>
                          )}
                        </td>
                        <td className="tabular">{row.target_value}</td>
                        <td className="tabular">{row.weight}%</td>
                        <td>
                          {row.status === 'APPROVED' ? (
                            <span className="tabular">{row.actual_value ?? '—'}</span>
                          ) : (
                            (() => {
                              const presets = capaianPresets(row);
                              const current = teamValues[row.id] ?? (row.actual_value !== null ? String(row.actual_value) : '');
                              return (
                                <select
                                  className="select"
                                  style={{ minWidth: 205, padding: '6px 9px', fontSize: 11.5 }}
                                  value={current}
                                  disabled={busyId === row.id}
                                  onChange={(e) => {
                                    const next = e.target.value;
                                    setTeamValues((prev) => ({ ...prev, [row.id]: next }));
                                    if (next) saveTeamActual(row, next);
                                  }}
                                >
                                  <option value="">-- Beri capaian --</option>
                                  {current && !presets.some((p) => p.value === current) && (
                                    <option value={current}>{current} {row.kpi?.unit ?? ''}</option>
                                  )}
                                  {presets.map((p) => (
                                    <option key={p.label} value={p.value}>{p.label}</option>
                                  ))}
                                </select>
                              );
                            })()
                          )}
                        </td>
                        <td><span className="score">{row.score ?? '—'}</span></td>
                        <td>{statusPill(row.status)}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            {row.status === 'SUBMITTED' && (
                              <button type="button" className="btn sm" disabled={busyId === row.id} onClick={() => review(row, 'REVIEWED')}>
                                Review
                              </button>
                            )}
                            {row.status === 'REVIEWED' && (
                              <button type="button" className="btn sm" disabled={busyId === row.id} onClick={() => review(row, 'APPROVED')}>
                                Setujui
                              </button>
                            )}
                            {(row.status === 'REVIEWED' || row.status === 'APPROVED') && (
                              <button type="button" className="btn sm ghost" disabled={busyId === row.id} onClick={() => review(row, 'DRAFT')}>
                                Kembalikan
                              </button>
                            )}
                            {row.status === 'DRAFT' && (
                              <button type="button" className="btn sm danger" disabled={busyId === row.id} onClick={() => setConfirmRow(row)}>
                                Hapus
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}

      <AddTargetModal
        open={targetModalOpen}
        onClose={() => setTargetModalOpen(false)}
        onSuccess={(text) => {
          setMsg({ type: 'ok', text });
          refresh();
        }}
      />

      <ConfirmModal
        open={Boolean(confirmRow)}
        title="Hapus target KPI?"
        message={`Target "${confirmRow?.kpi?.name ?? 'KPI'}" untuk ${confirmRow?.employee?.name ?? 'pegawai ini'} akan dihapus permanen.`}
        loading={Boolean(confirmRow && busyId === confirmRow.id)}
        onCancel={() => setConfirmRow(null)}
        onConfirm={() => { if (confirmRow) removeTarget(confirmRow); }}
      />
    </div>
  );
}
