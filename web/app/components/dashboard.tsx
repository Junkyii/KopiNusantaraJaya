'use client';
import { useEffect, useMemo, useState } from 'react';
import { useDashboard, DashboardTeamRow } from '../lib/api';
import '../globals.css';

type Role = 'hrd' | 'manager' | 'employee';


function statusLabel(s: string) { return s === 'APPROVED' ? 'Disetujui' : s === 'DRAFT' ? 'Belum submit' : s === 'MIXED' ? 'Sebagian direview' : 'Dalam review'; }
function statusColor(s: string) { return s === 'APPROVED' ? 'green' : s === 'DRAFT' ? 'muted' : 'orange'; }
function gradeColor(g: string) { return g === 'A' || g === 'B' ? 'green' : g === 'C' ? 'orange' : 'red'; }

const roleCopy: Record<Role, { eyebrow: string; title: string; subtitle: string }> = {
  hrd: { eyebrow: 'Ikhtisar organisasi', title: 'Kinerja tim secara menyeluruh', subtitle: 'Pantau kesehatan kinerja seluruh outlet dari satu ruang kerja.' },
  manager: { eyebrow: 'Ringkasan tim', title: 'Kinerja tim Dago', subtitle: 'Fokus pada progres, review, dan dukungan untuk tim Anda.' },
  employee: { eyebrow: 'Ringkasan pribadi', title: 'Performa saya', subtitle: 'Lihat target, progres capaian, dan status evaluasi Anda.' },
};

function GradeBars({ distribution }: { distribution: Record<string, number> }) {
  const colors = { A: 'var(--green)', B: 'var(--orange)', C: '#d9a43b', D: '#c9b9aa' };
  const total = Object.values(distribution).reduce((sum, value) => sum + value, 0);
  return <div className="grade-bars">{(['A', 'B', 'C', 'D'] as const).map((grade) => {
    const value = distribution[grade] ?? 0;
    const width = total ? Math.max((value / total) * 100, value ? 5 : 0) : 0;
    return <div className="grade-bar-row" key={grade}><div className="grade-bar-label"><b>{grade}</b><span>{value} orang</span></div><div className="grade-track"><div className="grade-fill" style={{ width: `${width}%`, background: colors[grade] }} /></div></div>;
  })}</div>;
}

function ScoreRing({ score }: { score: number }) {
  const safeScore = Math.max(0, Math.min(100, score));
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  return <div className="score-ring-wrap"><svg className="score-ring" viewBox="0 0 120 120" aria-label={`Skor ${score}`}><defs><linearGradient id="score-gradient" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#d47a3b" /><stop offset="100%" stopColor="#427454" /></linearGradient></defs><circle className="score-ring-bg" cx="60" cy="60" r={radius} /><circle className="score-ring-value" cx="60" cy="60" r={radius} strokeDasharray={circumference} strokeDashoffset={circumference * (1 - safeScore / 100)} /></svg><div className="score-ring-label"><strong>{score.toFixed(1)}</strong><span>skor</span></div></div>;
}

export function DashboardContent() {
  const { data } = useDashboard();
  const [role, setRole] = useState<Role>('manager');
  const s = data.summary;
  const people = data.team ?? [];
  const tasks = data.todos ?? [];
  const dist = useMemo(() => data.distribution ?? { A: 0, B: 0, C: 0, D: 0 }, [data.distribution]);
  const copy = roleCopy[role];
  const personal = people[0];
  const completion = s.total ? Math.round((s.filled / s.total) * 100) : 0;
  const topGrade = useMemo(() => Object.entries(dist).sort(([, a], [, b]) => b - a)[0]?.[0] ?? '—', [dist]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('kpisys_user') ?? '{}');
      if (saved.role === 'hrd' || saved.role === 'manager' || saved.role === 'employee') setRole(saved.role);
    } catch { /* shell handles invalid session */ }
  }, []);

  const metrics = role === 'hrd'
    ? [['Total pegawai', s.total, 'Dalam periode aktif'], ['Rata-rata skor', s.average_score, 'Skor seluruh organisasi'], ['Perlu review', s.pending_review, 'Menunggu tindakan'], ['Grade terbanyak', topGrade, 'Distribusi periode ini']]
    : role === 'manager'
      ? [['Anggota tim', s.total, 'Dalam periode aktif'], ['Sudah submit', s.filled, `${completion}% dari total tim`], ['Menunggu review', s.pending_review, 'Perlu perhatian'], ['Rata-rata skor', s.average_score, 'Skor sementara']]
      : [['KPI ditetapkan', s.total, 'Target periode aktif'], ['Sudah diisi', s.filled, `${completion}% selesai`], ['Status evaluasi', s.pending_review ? 'Review' : 'Aman', s.pending_review ? 'Ada capaian menunggu review' : 'Tidak ada tindakan'], ['Skor saya', personal?.total_score ?? s.average_score, 'Skor sementara']];

  return <div>
    <div className="topbar dashboard-heading"><div><div className="eyebrow">{copy.eyebrow}</div><h1 className="title">{copy.title}</h1><p className="dashboard-subtitle">{copy.subtitle}</p></div><div className="actions"><span className="period-badge"><i />{data.period?.name ?? 'Q1 2026'} <b>{data.period?.status === 'ACTIVE' ? 'Aktif' : 'Selesai'}</b></span></div></div>

    <div className="grid4">{metrics.map(([label, value, note]) => <div className="card stat stat-modern" key={String(label)}><div className="stat-top"><span>{label}</span><span className="stat-spark">↗</span></div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>)}</div>

    <div className="section-grid dashboard-visuals"><div className="card chart-panel modern-chart"><div className="panel-title"><div><h2>Komposisi kinerja</h2><p>Distribusi grade periode aktif</p></div><a href="/laporan">Lihat laporan</a></div><div className="grade-chart-body"><div className="grade-total"><ScoreRing score={s.average_score} /><div><b>{completion}%</b><span>capaian terisi</span></div></div><GradeBars distribution={dist} /></div></div><div className="card modern-summary"><div className="panel-title"><div><h2>Prioritas hari ini</h2><p>Tindakan yang paling dekat</p></div><span className="priority-count">{tasks.length}</span></div><div className="todo">{tasks.length ? tasks.slice(0, 4).map(t => <a className="todo-item" key={t.assignment_id} href={role === 'employee' ? '/kpi-saya' : '/tim'}><div className="todo-check" /><div className="todo-text"><b>{role === 'employee' ? 'Lengkapi capaian KPI' : t.label}</b><div className="todo-meta">{t.meta}</div></div><span className="pill orange">Buka</span></a>) : <div className="empty">Semua tugas selesai.</div>}</div></div></div>

    {role === 'employee' ? <div className="card personal-focus"><div><div className="eyebrow">Langkah berikutnya</div><h2>Pastikan semua capaian sudah tercatat</h2><p>Isi realisasi KPI sebelum periode ditutup agar supervisor bisa melakukan review.</p></div><a className="btn" href="/kpi-saya">Buka input capaian</a></div> : <div className="card table-panel"><div className="panel-title"><div><h2>{role === 'hrd' ? 'Peringkat kinerja pegawai' : 'Skor anggota tim'}</h2><p>{role === 'hrd' ? 'Ringkasan performa seluruh organisasi' : 'Status capaian tim Anda'}</p></div><a href={role === 'hrd' ? '/laporan' : '/tim'}>Lihat semua</a></div><table className="table"><thead><tr><th>Nama karyawan</th><th>Skor akhir</th><th>Grade</th><th>Status</th></tr></thead><tbody>{people.length ? people.map((p: DashboardTeamRow) => <tr key={p.employee.id}><td><div className="employee"><div className="mini-avatar">{p.employee.name.split(' ').map(w => w[0]).join('').slice(0, 2)}</div>{p.employee.name}</div><div className="employee-position">{p.employee.position}</div></td><td><span className="score">{p.total_score.toFixed(1)}</span></td><td><span className={'pill ' + gradeColor(p.grade)}>{p.grade}</span></td><td><span className={'pill ' + statusColor(p.status)}>{statusLabel(p.status)}</span></td></tr>) : <tr><td colSpan={4} className="empty">Belum ada data penilaian.</td></tr>}</tbody></table></div>}
    <div className="footer-note">Data dari periode penilaian aktif · KPIsys</div>
  </div>;
}
