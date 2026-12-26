'use client';
import { useCallback, useEffect, useState } from 'react';
import '../globals.css';
import { apiGet, apiWrite } from '../lib/api';

type PeriodRow = { id: number; name: string; type: string; start_date: string; end_date: string; deadline_input: string; deadline_review: string; status: string; capping_percent: string };
type AuditRow = { id: number; action: string; target_type?: string; target_id?: number | null; details: Record<string, unknown> | null; created_at: string; user?: { name: string } | null };
type EmployeeRow = { id: number; name: string; employee_code: string; email: string; department_id: number; position: string; role: string; manager_id: number | null; is_active?: boolean; department?: { name: string } };
type DeptRow = { id: number; name: string };
type KpiRow = { id: number; code: string; name: string; unit: string; kpi_type: string; default_target: string; default_weight: string; category?: string; frequency?: string; is_active?: boolean };

export function PeriodePage() {
  const [periods, setPeriods] = useState<PeriodRow[]>([]);
  const [form, setForm] = useState({ name: '', type: 'QUARTERLY', start_date: '', end_date: '', deadline_input: '', deadline_review: '' });
  const [msg, setMsg] = useState('');
  const token = () => localStorage.getItem('kpisys_token') ?? '';
  const load = () => apiGet(`${process.env.API_BASE}/periods?per_page=100`, token()).then((p) => setPeriods((p as { data: PeriodRow[] }).data)).catch(() => {});
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function createPeriod() {
    try { await apiWrite(`${process.env.API_BASE}/periods`, 'POST', form, token()); setMsg('Periode dibuat.'); setForm({ name: '', type: 'QUARTERLY', start_date: '', end_date: '', deadline_input: '', deadline_review: '' }); load(); }
    catch (e) { setMsg(e instanceof Error ? e.message : 'Gagal membuat periode.'); }
  }
  async function setStatus(period: PeriodRow, status: string) {
    try { await apiWrite(`${process.env.API_BASE}/periods/${period.id}`, 'PATCH', { status }, token()); load(); }
    catch (e) { alert(e instanceof Error ? e.message : 'Gagal mengubah status.'); }
  }
  const pill: Record<string, string> = { DRAFT: 'red', ACTIVE: 'green', REVIEW: 'orange', CLOSED: 'muted' };
  return <div>
    <div className="topbar"><div><div className="eyebrow">Periode penilaian</div><h1 className="title">Siklus penilaian</h1></div></div>
    <div className="card" style={{padding:22,marginBottom:14}}>
      <h3 style={{fontFamily:'Space Grotesk',fontSize:17,marginTop:0}}>Buat periode baru</h3>
      <div className="form-grid">
        <label className="field"><span>Nama</span><input className="input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></label>
        <label className="field"><span>Tipe</span><select className="select" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} style={{width:'100%'}}><option value="MONTHLY">Bulanan</option><option value="QUARTERLY">Kuartalan</option><option value="ANNUAL">Tahunan</option></select></label>
        <label className="field"><span>Mulai</span><input className="input" type="date" value={form.start_date} onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))} /></label>
        <label className="field"><span>Selesai</span><input className="input" type="date" value={form.end_date} onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))} /></label>
        <label className="field"><span>Deadline input</span><input className="input" type="date" value={form.deadline_input} onChange={(e) => setForm((f) => ({ ...f, deadline_input: e.target.value }))} /></label>
        <label className="field"><span>Deadline review</span><input className="input" type="date" value={form.deadline_review} onChange={(e) => setForm((f) => ({ ...f, deadline_review: e.target.value }))} /></label>
      </div>
      {msg && <div className={'msg ' + (msg.includes('gagal') || msg.includes('Gagal') ? 'err' : 'ok')} style={{margin:'0 0 12px'}}>{msg}</div>}
      <button className="btn" onClick={createPeriod}>Simpan periode</button>
    </div>
    <div className="card table-panel">
      <table className="table"><thead><tr><th>Periode</th><th>Jenis</th><th>Rentang</th><th>Deadline input</th><th>Deadline review</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>{periods.map((p) => <tr key={p.id}><td style={{fontWeight:600}}>{p.name}</td><td>{p.type}</td><td>{p.start_date.slice(0, 10)} – {p.end_date.slice(0, 10)}</td><td>{p.deadline_input.slice(0, 10)}</td><td>{p.deadline_review.slice(0, 10)}</td><td><span className={'pill ' + (pill[p.status] ?? 'muted')}>{p.status}</span></td>
        <td style={{display:'flex',gap:6,justifyContent:'flex-end'}}>{p.status === 'DRAFT' && <button className="btn sm" onClick={() => setStatus(p, 'ACTIVE')}>Aktifkan</button>}{p.status === 'ACTIVE' && <button className="btn sm ghost" onClick={() => setStatus(p, 'REVIEW')}>Review</button>}{p.status !== 'CLOSED' && <button className="btn sm ghost" onClick={() => setStatus(p, 'CLOSED')}>Tutup</button>}</td></tr>)}</tbody></table>
    </div>
  </div>;
}

export function AuditPage() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  useEffect(() => { const token = localStorage.getItem('kpisys_token'); if (!token) { window.location.replace('/login'); return; }
    apiGet(`${process.env.API_BASE}/audits`, token).then((payload) => setRows(payload as unknown as AuditRow[])).catch(() => {});
  }, []);
  return <div>
    <div className="topbar"><div><div className="eyebrow">Audit trail</div><h1 className="title">Jejak perubahan data</h1></div></div>
    <div className="card table-panel">
      <table className="table"><thead><tr><th>Waktu</th><th>Aksi</th><th>Aktor</th><th>Detail</th></tr></thead>
      <tbody>{rows.length ? rows.map((row) => <tr key={row.id}><td style={{whiteSpace:'nowrap'}}>{new Date(row.created_at).toLocaleString('id-ID')}</td><td>{row.action}</td><td>{row.user?.name ?? '—'}</td><td style={{color:'var(--muted)'}}>{row.details ? JSON.stringify(row.details).slice(0, 90) : '—'}</td></tr>) : <tr><td colSpan={4} className="empty">Belum ada entri audit.</td></tr>}</tbody></table>
    </div>
  </div>;
}

export function LaporanPage() {
  const [rows, setRows] = useState<{ employee: { name: string; position: string; department: string }; total_score: number; grade: string; kpi_count: number }[]>([]);
  const [periods, setPeriods] = useState<PeriodRow[]>([]);
  const [periodId, setPeriodId] = useState('');
  const [distribution, setDistribution] = useState<Record<string, number>>({});
  const [outlets, setOutlets] = useState<{ name: string; average: number; status: string }[]>([]);
  const token = () => localStorage.getItem('kpisys_token') ?? '';
  const load = async (id?: string) => {
    try { const p = await apiGet(`${process.env.API_BASE}/reports/rekap${id ? `?period=${id}` : ''}`, token()); const data = p as { period: PeriodRow; rows: typeof rows; distribution?: Record<string, number>; outlets?: typeof outlets }; setRows(data.rows); setPeriodId(String(data.period.id)); setDistribution(data.distribution ?? {}); setOutlets(data.outlets ?? []); } catch {}
  };
  useEffect(() => {
    const t = localStorage.getItem('kpisys_token'); if (!t) { window.location.replace('/login'); return; }
    load(); apiGet(`${process.env.API_BASE}/periods?per_page=50`, t).then((p) => setPeriods((p as { data: PeriodRow[] }).data)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function exportCsv() {
    const csv = ['Rank,Karyawan,Jabatan,Divisi,Skor,Grade,KPI\n' + rows.map((r, i) => `${i + 1},${r.employee.name},${r.employee.position},${r.employee.department},${r.total_score},${r.grade},${r.kpi_count}`).join('\n')];
    const blob = new Blob([csv[0]], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `rekap-skor-${periodId || 'periode'}.csv`; a.click();
  }
  return <div>
    <div className="topbar"><div><div className="eyebrow">Laporan</div><h1 className="title">Rekap skor & peringkat</h1></div><div className="actions"><select className="select" value={periodId} onChange={(e) => { setPeriodId(e.target.value); load(e.target.value); }}>{periods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select><button className="btn ghost" onClick={exportCsv} disabled={!rows.length}>Unduh CSV</button></div></div>
    {Object.keys(distribution).length > 0 && <div className="grid4">{(['A', 'B', 'C', 'D'] as const).map((g) => <div className="card stat" key={g} style={{minHeight:80}}><div className="stat-top">Grade {g}</div><div className="stat-value" style={{fontSize:22}}>{distribution[g] ?? 0}</div></div>)}</div>}
    <div className="card table-panel">
      <table className="table"><thead><tr><th>Peringkat</th><th>Karyawan</th><th>Skor akhir</th><th>Grade</th><th>Jumlah KPI</th></tr></thead>
      <tbody>{rows.map((row, index) => (
        <tr key={row.employee.name + index}><td style={{fontWeight:700}}>{index + 1}</td><td style={{fontWeight:600}}>{row.employee.name}<div style={{fontSize:10,color:'var(--muted)',fontWeight:400}}>{row.employee.position} · {row.employee.department}</div></td><td><span className="score">{row.total_score}</span></td><td><span className={'pill ' + (row.grade === 'D' ? 'red' : row.grade === 'C' ? 'orange' : 'green')}>{row.grade}</span></td><td>{row.kpi_count}</td></tr>
      ))}</tbody></table>
    </div>
    {outlets.length > 0 && <div className="card" style={{padding:20,marginTop:14}}><h3 style={{fontFamily:'Space Grotesk',fontSize:15,marginTop:0}}>Kinerja outlet</h3><div style={{display:'flex',gap:22,flexWrap:'wrap'}}>{outlets.map((o) => <div key={o.name} style={{minWidth:130}}><div style={{fontSize:10,color:'var(--muted)'}}>{o.name}</div><div style={{fontFamily:'Space Grotesk',fontSize:20}}>{o.average}</div><span className={'pill ' + (o.status === 'Stabil' ? 'green' : 'orange')}>{o.status}</span></div>)}</div></div>}
  </div>;
}

export function LibraryPage() {
  const [rows, setRows] = useState<KpiRow[]>([]);
  const [showInactive, setShowInactive] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ code: '', name: '', unit: '', kpi_type: 'MAXIMIZE', default_target: '', default_weight: '', category: '', frequency: '' });
  const [msg, setMsg] = useState('');
  const token = () => localStorage.getItem('kpisys_token') ?? '';
  const load = () => apiGet(`${process.env.API_BASE}/kpis?per_page=100&all=${showInactive ? 1 : 0}&search=${encodeURIComponent(search)}`, token()).then((p) => setRows((p as { data: KpiRow[] }).data)).catch(() => {});
  useEffect(() => { load(); }, [showInactive, search]); // eslint-disable-line react-hooks/exhaustive-deps
  async function create() {
    try { await apiWrite(`${process.env.API_BASE}/kpis`, 'POST', form, token()); setMsg('Indikator ditambahkan.'); setForm({ code: '', name: '', unit: '', kpi_type: 'MAXIMIZE', default_target: '', default_weight: '', category: '', frequency: '' }); load(); }
    catch (e) { setMsg(e instanceof Error ? e.message : 'Gagal menambah indikator.'); }
  }
  async function deactivate(kpi: KpiRow) {
    try { await apiWrite(`${process.env.API_BASE}/kpis/${kpi.id}`, 'PATCH', { is_active: false }, token()); load(); }
    catch (e) { alert(e instanceof Error ? e.message : 'Gagal menonaktifkan.'); }
  }
  return <div>
    <div className="topbar"><div><div className="eyebrow">Master KPI</div><h1 className="title">Daftar indikator kinerja</h1></div><div className="actions"><input className="input" style={{width:180}} placeholder="Cari indikator…" value={search} onChange={(e) => setSearch(e.target.value)} /><label style={{display:'flex',gap:6,alignItems:'center',fontSize:11,color:'var(--muted)'}}><input type="checkbox" checked={showInactive} onChange={() => setShowInactive((x) => !x)} />Nonaktif</label></div></div>
    {msg && <div className={'msg ' + (msg.includes('gagal') || msg.includes('Gagal') ? 'err' : 'ok')} style={{marginBottom:14}}>{msg}</div>}
    <div className="card" style={{padding:22,marginBottom:14}}>
      <h3 style={{fontFamily:'Space Grotesk',fontSize:17,marginTop:0}}>Tambah indikator</h3>
      <div className="form-grid">
        <label className="field"><span>Kode</span><input className="input" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} /></label>
        <label className="field"><span>Nama</span><input className="input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></label>
        <label className="field"><span>Satuan</span><input className="input" value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))} /></label>
        <label className="field"><span>Tipe</span><select className="select" value={form.kpi_type} onChange={(e) => setForm((f) => ({ ...f, kpi_type: e.target.value }))} style={{width:'100%'}}><option value="MAXIMIZE">Maksimalisasi</option><option value="MINIMIZE">Minimalisasi</option></select></label>
        <label className="field"><span>Target default</span><input className="input" value={form.default_target} onChange={(e) => setForm((f) => ({ ...f, default_target: e.target.value }))} /></label>
        <label className="field"><span>Bobot default %</span><input className="input" value={form.default_weight} onChange={(e) => setForm((f) => ({ ...f, default_weight: e.target.value }))} /></label>
        <label className="field"><span>Kategori</span><input className="input" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} placeholder="Umum / Kualitas / Efisiensi" /></label>
        <label className="field"><span>Frekuensi</span><input className="input" value={form.frequency} onChange={(e) => setForm((f) => ({ ...f, frequency: e.target.value }))} placeholder="Harian / Mingguan / Bulanan" /></label>
      </div>
      <button className="btn" onClick={create}>Simpan indikator</button>
    </div>
    <div className="card table-panel">
      <table className="table"><thead><tr><th>Kode</th><th>Indikator</th><th>Kategori</th><th>Frekuensi</th><th>Tipe</th><th>Satuan</th><th>Target</th><th>Bobot</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>{rows.map((row) => <tr key={row.id} style={{opacity: row.is_active === false ? 0.5 : 1}}><td style={{fontFamily:'monospace',fontSize:10}}>{row.code}</td><td style={{fontWeight:600}}>{row.name}</td><td>{row.category ?? '—'}</td><td>{row.frequency ?? '—'}</td><td>{row.kpi_type === 'MINIMIZE' ? 'Cost' : 'Maximize'}</td><td>{row.unit}</td><td>{row.default_target}</td><td>{row.default_weight}%</td><td><span className={'pill ' + (row.is_active ? 'green' : 'muted')}>{row.is_active ? 'Aktif' : 'Nonaktif'}</span></td><td>{row.is_active && <button className="btn sm ghost" onClick={() => deactivate(row)}>Nonaktifkan</button>}</td></tr>)}</tbody></table>
    </div>
  </div>;
}

export function PengaturanPage() {
  const [user, setUser] = useState<{ name?: string; role?: string; email?: string; username?: string } | null>(null);
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [departments, setDepartments] = useState<DeptRow[]>([]);
  const [form, setForm] = useState({ name: '', employee_code: '', email: '', department_id: '', position: '', role: 'employee' });
  const [msg, setMsg] = useState('');
  const token = () => localStorage.getItem('kpisys_token') ?? '';
  const loadEmployees = useCallback(() => apiGet(`${process.env.API_BASE}/employees?per_page=100`, token())
    .then((p) => setEmployees(Array.isArray(p) ? p as EmployeeRow[] : (p as { data?: EmployeeRow[] }).data ?? []))
    .catch(() => setEmployees([])), []);
  useEffect(() => {
    const raw = localStorage.getItem('kpisys_user');
    if (raw) {
      try { setUser(JSON.parse(raw)); } catch { localStorage.removeItem('kpisys_user'); }
    }
    loadEmployees();
    apiGet(`${process.env.API_BASE}/departments`, token())
      .then((p) => setDepartments(Array.isArray(p) ? p as DeptRow[] : (p as { data?: DeptRow[] }).data ?? []))
      .catch(() => setDepartments([]));
  }, [loadEmployees]);
  async function createEmployee() {
    try { await apiWrite(`${process.env.API_BASE}/employees`, 'POST', form, token()); setMsg('Pegawai ditambahkan.'); setForm({ name: '', employee_code: '', email: '', department_id: '', position: '', role: 'employee' }); loadEmployees(); }
    catch (e) { setMsg(e instanceof Error ? e.message : 'Gagal menambah pegawai.'); }
  }
  async function toggleActive(emp: EmployeeRow) {
    try { await apiWrite(`${process.env.API_BASE}/employees/${emp.id}`, 'PATCH', { is_active: !emp.is_active }, token()); loadEmployees(); }
    catch (e) { alert(e instanceof Error ? e.message : 'Gagal mengubah status.'); }
  }
  const roleLabel: Record<string, string> = { hrd: 'HR', manager: 'Supervisor', employee: 'Pegawai' };
  return <div>
    <div className="topbar"><div><div className="eyebrow">Pengaturan</div><h1 className="title">Data pengguna & pegawai</h1></div><div className="actions"><button className="btn ghost" onClick={() => { localStorage.clear(); window.location.href = '/login'; }}>Keluar</button></div></div>
    {msg && <div className={'msg ' + (msg.includes('gagal') || msg.includes('Gagal') ? 'err' : 'ok')} style={{marginBottom:14}}>{msg}</div>}
    <div className="card" style={{padding:22,marginBottom:14}}>
      <h3 style={{fontFamily:'Space Grotesk',fontSize:17,marginTop:0}}>Profil</h3>
      <div style={{display:'flex',gap:14,alignItems:'center'}}><div className="avatar" style={{width:44,height:44,fontSize:14}}>{(user?.name ?? 'U').split(' ').map((x) => x[0]).slice(0, 2).join('').toUpperCase()}</div><div><b>{user?.name ?? '…'}</b><div style={{fontSize:11,color:'var(--muted)',marginTop:3}}>{user?.email ?? user?.username}</div><div style={{fontSize:10,color:'var(--orange)',marginTop:2}}>{roleLabel[user?.role ?? 'employee']} · {user?.username}</div></div></div>
    </div>
    <div className="card" style={{padding:22,marginBottom:14}}>
      <h3 style={{fontFamily:'Space Grotesk',fontSize:17,marginTop:0}}>Tambah pegawai</h3>
      <div className="form-grid">
        <label className="field"><span>Nama</span><input className="input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></label>
        <label className="field"><span>Kode</span><input className="input" value={form.employee_code} onChange={(e) => setForm((f) => ({ ...f, employee_code: e.target.value }))} /></label>
        <label className="field"><span>Email</span><input className="input" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} /></label>
        <label className="field"><span>Divisi</span><select className="select" value={form.department_id} onChange={(e) => setForm((f) => ({ ...f, department_id: e.target.value }))} style={{width:'100%'}}><option value="">Pilih divisi</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
        <label className="field"><span>Jabatan</span><input className="input" value={form.position} onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))} /></label>
        <label className="field"><span>Role</span><select className="select" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} style={{width:'100%'}}><option value="employee">Pegawai</option><option value="manager">Supervisor</option><option value="hrd">HR</option></select></label>
      </div>
      <button className="btn" onClick={createEmployee}>Simpan pegawai</button>
    </div>
    <div className="card table-panel">
      <table className="table"><thead><tr><th>Nama</th><th>Kode</th><th>Divisi</th><th>Role</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>{employees.map((emp) => <tr key={emp.id}><td style={{fontWeight:600}}>{emp.name}</td><td style={{fontFamily:'monospace',fontSize:10}}>{emp.employee_code}</td><td>{emp.department?.name ?? '—'}</td><td>{roleLabel[emp.role] ?? emp.role}</td><td><span className={'pill ' + (emp.is_active ? 'green' : 'muted')}>{emp.is_active ? 'Aktif' : 'Nonaktif'}</span></td><td><button className="btn sm ghost" onClick={() => toggleActive(emp)}>{emp.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button></td></tr>)}</tbody></table>
    </div>
  </div>;
}
