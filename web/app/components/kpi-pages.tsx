'use client';
import { useEffect, useState } from 'react';
import '../globals.css';
import { apiGet, apiWrite } from '../lib/api';

type KpiRow = {
  id: number; kpi_id: number; target_value: number; weight: number;
  actual_value: number | null; score: number | null; status: string;
  kpi?: { name: string; kpi_type: string; unit: string };
  employee?: { id: number; name: string; position: string };
};

function gradeOf(total: number): [string, string] {
  if (total >= 90) return ['A', 'green'];
  if (total >= 75) return ['B', 'green'];
  if (total >= 60) return ['C', 'orange'];
  return ['D', 'red'];
}

function useRows() {
  const [rows, setRows] = useState<KpiRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const load = () => {
    const token = localStorage.getItem('kpisys_token');
    if (!token) { window.location.replace('/login'); return; }
    apiGet(`${process.env.API_BASE}/assignments?per_page=200`, token)
      .then((payload) => setRows((payload as { data: KpiRow[] }).data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [refresh]); // eslint-disable-line react-hooks/exhaustive-deps
  return { rows, loading, refresh: () => setRefresh((x) => x + 1) };
}

function statusPill(status: string) {
  const color = status === 'APPROVED' ? 'green' : status === 'SUBMITTED' ? 'orange' : status === 'REVIEWED' ? 'yellow' : 'red';
  const label: Record<string, string> = { DRAFT: 'Draft', SUBMITTED: 'Disubmit', REVIEWED: 'Direview', APPROVED: 'Disetujui' };
  return <span className={'pill ' + color}>{label[status] ?? status}</span>;
}

export function KpiSayaPage() {
  const { rows, loading, refresh } = useRows();
  const [values, setValues] = useState<Record<number, string>>({});
  const [files, setFiles] = useState<Record<number, File | null>>({});
  const [msg, setMsg] = useState('');
  const total = rows.reduce((sum, row) => sum + (row.score ?? 0), 0);
  const [grade, gradeColor] = gradeOf(total);
  const [submitting, setSubmitting] = useState(false);
  const submittable = rows.filter((row) => row.status === 'DRAFT' && (values[row.id] ?? String(row.actual_value ?? '')) !== '');
  const token = () => localStorage.getItem('kpisys_token') ?? '';
  async function saveActual(row: KpiRow, status?: string) {
    const body: Record<string, unknown> = { actual_value: values[row.id] ?? row.actual_value };
    if (status) body.status = status;
    try {
      await apiWrite(`${process.env.API_BASE}/assignments/${row.id}`, 'PATCH', body, token());
      const file = files[row.id];
      if (file) {
        const form = new FormData(); form.append('file', file);
        const upload = await fetch(`${process.env.API_BASE}/assignments/${row.id}/attachments`, { method: 'POST', headers: { Authorization: `Bearer ${token()}`, Accept: 'application/json' }, body: form });
        if (!upload.ok) throw new Error('Lampiran gagal diunggah.');
        setFiles((prev) => ({ ...prev, [row.id]: null }));
      }
      setMsg(status ? 'Realisasi dikirim ke supervisor.' : 'Realisasi disimpan.');
      refresh();
    } catch (e) { setMsg(e instanceof Error ? e.message : 'Gagal menyimpan.'); }
  }
  async function submitAll() {
    setSubmitting(true); setMsg('');
    try {
      for (const row of submittable) await saveActual(row, 'SUBMITTED');
    } finally { setSubmitting(false); }
  }
  if (loading) return <div className="muted">Memuat…</div>;
  if (!rows.length) return <div className="card" style={{padding:40,textAlign:'center'}}><h1 className="title" style={{fontSize:22}}>Belum ada KPI pada periode aktif</h1><p style={{color:'var(--muted)',fontSize:13}}>Hubungi manager Anda untuk penetapan target.</p></div>;
  return <div>
    <div className="topbar"><div><div className="eyebrow">KPI saya</div><h1 className="title">Input realisasi capaian</h1></div><div className="actions"><button className="btn orange" onClick={submitAll} disabled={!submittable.length || submitting}>{submitting ? 'Mengirim…' : 'Kirim semua'}</button></div></div>
    {msg && <div className={'msg ' + (msg.includes('gagal') || msg.includes('Gagal') ? 'err' : 'ok')} style={{marginBottom:14}}>{msg}</div>}
    <div className="card stat" style={{minHeight:88,marginBottom:16}}><div className="stat-top" style={{alignItems:'center'}}><span>Skor sementara</span><span className={'pill ' + gradeColor} style={gradeColor === 'green' ? {background:'var(--green)',color:'#fff'} : {background:'var(--orange)',color:'#fff'}}>Grade {grade}</span></div><div className="stat-value">{total.toFixed(2)}</div></div>
    <div className="card table-panel">
      <table className="table"><thead><tr><th>Indikator</th><th>Tipe</th><th>Target</th><th>Bobot</th><th>Realisasi</th><th>Lampiran</th><th>Skor</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>{rows.map((row) => (
        <tr key={row.id}><td style={{fontWeight:600}}>{row.kpi?.name ?? 'Indikator custom'}</td><td>{row.kpi?.kpi_type === 'MINIMIZE' ? 'Cost' : 'Maximize'}</td><td>{row.target_value} {row.kpi?.unit}</td><td>{row.weight}%</td>
        <td><input className="input" style={{width:110,padding:'7px 10px'}} value={values[row.id] ?? String(row.actual_value ?? '')} onChange={(e) => setValues((prev) => ({ ...prev, [row.id]: e.target.value }))} disabled={row.status === 'APPROVED'} /></td>
        <td>{row.status === 'APPROVED' ? <span style={{color:'var(--muted)',fontSize:10}}>Sudah terkunci</span> : <input className="input" style={{width:170,padding:'7px 10px'}} type="file" accept="image/*,.pdf" onChange={(e) => setFiles((prev) => ({ ...prev, [row.id]: e.target.files?.[0] ?? null }))} title="Lampiran pendukung (opsional)" />}</td>
        <td><span className="score">{row.score ?? '—'}</span></td><td>{statusPill(row.status)}</td>
        <td style={{display:'flex',gap:6,justifyContent:'flex-end'}}><button className="btn sm ghost" onClick={() => saveActual(row)} disabled={row.status === 'APPROVED'}>Simpan</button><button className="btn sm" onClick={() => saveActual(row, 'SUBMITTED')} disabled={row.status !== 'DRAFT'}>Submit</button></td></tr>
      ))}</tbody></table>
    </div>
  </div>;
}

export function TimPage() {
  const { rows, loading, refresh } = useRows();
  const [openEmployee, setOpenEmployee] = useState<number | null>(null);
  const [employees, setEmployees] = useState<{ id: number; name: string; employee_code: string; position: string; department?: string }[]>([]);
  const [kpis, setKpis] = useState<{ id: number; code: string; name: string; unit: string; kpi_type: string; default_target: string; default_weight: string }[]>([]);
  const [periods, setPeriods] = useState<{ id: number; name: string; status: string }[]>([]);
  const [form, setForm] = useState({ employee_id: '', kpi_id: '', period_id: '', target_value: '', weight: '' });
  const [modalMsg, setModalMsg] = useState('');
  const token = () => localStorage.getItem('kpisys_token') ?? '';
  const grouped = new Map<number, KpiRow[]>();
  rows.forEach((row) => { const id = row.employee?.id ?? 0; grouped.set(id, [...(grouped.get(id) ?? []), row]); });

  useEffect(() => {
    const token = localStorage.getItem('kpisys_token');
    if (!token) return;
    apiGet(`${process.env.API_BASE}/employees?per_page=100`, token).then((p) => setEmployees((p as { data: typeof employees }).data)).catch(() => {});
    apiGet(`${process.env.API_BASE}/kpis?per_page=100`, token).then((p) => setKpis((p as { data: typeof kpis }).data)).catch(() => {});
    apiGet(`${process.env.API_BASE}/periods?per_page=50`, token).then((p) => setPeriods((p as { data: typeof periods }).data.filter((x) => x.status === 'ACTIVE'))).catch(() => {});
  }, []);

  async function createTarget() {
    setModalMsg('');
    try {
      await apiWrite(`${process.env.API_BASE}/assignments`, 'POST', { employee_id: Number(form.employee_id), kpi_id: Number(form.kpi_id), period_id: Number(form.period_id), target_value: Number(form.target_value), weight: Number(form.weight) }, token());
      setModalMsg('Target ditambahkan.');
      if (!form.target_value) setForm((f) => ({ ...f, employee_id: '', kpi_id: '', target_value: '', weight: '' }));
      refresh();
    } catch (e) { setModalMsg(e instanceof Error ? e.message : 'Gagal menambah target.'); }
  }
  async function review(row: KpiRow, status: string) {
    try { await apiWrite(`${process.env.API_BASE}/assignments/${row.id}`, 'PATCH', { status }, localStorage.getItem('kpisys_token') ?? ''); refresh(); } catch (e) { alert(e instanceof Error ? e.message : 'Gagal mengubah status.'); }
  }
  if (loading) return <div className="muted">Memuat tim…</div>;
  const activePeriod = periods[0];
  return <div>
    <div className="topbar"><div><div className="eyebrow">Tim saya</div><h1 className="title">Review & penetapan target</h1></div><div className="actions"><button className="btn orange" onClick={() => { setModalMsg(''); setForm((f) => ({ ...f, period_id: String(activePeriod?.id ?? ''), target_value: '', weight: '' })); document.getElementById('modal-target')?.scrollIntoView({ behavior: 'smooth' }); }}>+ Tambah target</button></div></div>
    {Array.from(grouped.entries()).map(([employeeId, list]) => {
      const total = list.reduce((sum, row) => sum + (row.score ?? 0), 0);
      const [grade, color] = gradeOf(total);
      const isOpen = openEmployee === employeeId;
      return (
        <div key={employeeId} className="card table-panel" style={{marginBottom:14}}>
          <div className="panel-title" style={{borderBottom:'1px solid var(--line)',cursor:'pointer'}} onClick={() => setOpenEmployee(isOpen ? null : employeeId)}>
            <div className="employee"><div className="mini-avatar">{(list[0].employee?.name ?? 'K').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}</div><b>{list[0].employee?.name}</b><span style={{color:'var(--muted)',fontSize:11,fontWeight:400}}>{list[0].employee?.position}</span></div>
            <div style={{display:'flex',gap:12,alignItems:'center'}}><span className="score">{total.toFixed(2)}</span><span className={'pill ' + color}>Grade {grade}</span></div>
          </div>
          {isOpen && <table className="table"><thead><tr><th>Indikator</th><th>Target</th><th>Bobot</th><th>Realisasi</th><th>Skor</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>{list.map((row) => <tr key={row.id}><td style={{fontWeight:600}}>{row.kpi?.name}</td><td>{row.target_value}</td><td>{row.weight}%</td><td>{row.actual_value ?? '—'}</td><td><span className="score">{row.score ?? '—'}</span></td><td>{statusPill(row.status)}</td>
              <td style={{display:'flex',gap:6,justifyContent:'flex-end'}}>{row.status === 'SUBMITTED' && <button className="btn sm" onClick={() => review(row, 'REVIEWED')}>Review</button>}{row.status === 'REVIEWED' && <button className="btn sm" onClick={() => review(row, 'APPROVED')}>Setujui</button>}{(row.status === 'REVIEWED' || row.status === 'APPROVED') && <button className="btn sm ghost" onClick={() => review(row, 'DRAFT')}>Kembalikan</button>}</td></tr>)}</tbody></table>}
        </div>
      );
    })}
    {modalMsg && <div id="modal-target" className={'msg ' + (modalMsg.includes('gagal') || modalMsg.includes('Gagal') ? 'err' : 'ok')} style={{marginBottom:14}}>{modalMsg}</div>}
    <div className="card" style={{padding:22}}>
      <h3 style={{fontFamily:'Space Grotesk',fontSize:17,marginTop:0}}>Tambah target KPI</h3>
      <div className="form-grid">
        <label className="field"><span>Pegawai</span><select className="select" value={form.employee_id} onChange={(e) => setForm((f) => ({ ...f, employee_id: e.target.value }))} style={{width:'100%'}}><option value="">Pilih pegawai</option>{employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
        <label className="field"><span>Indikator</span><select className="select" value={form.kpi_id} onChange={(e) => { const kpi = kpis.find((k) => k.id === Number(e.target.value)); setForm((f) => ({ ...f, kpi_id: e.target.value, target_value: kpi?.default_target ?? '', weight: kpi?.default_weight ?? '' })); }} style={{width:'100%'}}><option value="">Pilih indikator</option>{kpis.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select></label>
        <label className="field"><span>Periode</span><select className="select" value={form.period_id} onChange={(e) => setForm((f) => ({ ...f, period_id: e.target.value }))} style={{width:'100%'}}><option value="">Pilih periode</option>{periods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label className="field"><span>Target</span><input className="input" value={form.target_value} onChange={(e) => setForm((f) => ({ ...f, target_value: e.target.value }))} /></label>
        <label className="field"><span>Bobot %</span><input className="input" value={form.weight} onChange={(e) => setForm((f) => ({ ...f, weight: e.target.value }))} /></label>
      </div>
      <button className="btn" onClick={createTarget}>Simpan target</button>
    </div>
  </div>;
}
