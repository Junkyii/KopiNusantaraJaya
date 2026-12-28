'use client';
import { useEffect, useMemo, useState } from 'react';
import { useDashboard, DashboardTeamRow } from '../lib/api';
import { AddTargetModal } from './target-modal';
import { FeedbackModal } from './feedback-modal';
import { BaristaAttendanceCard, HrAttendanceTable } from './attendance-panel';
import '../globals.css';

type Role = 'hrd' | 'manager' | 'employee';
type ChartView = 'distribution' | 'scores';
type SortKey = 'score' | 'name';
type GradeFilter = 'ALL' | 'A' | 'B' | 'CD';

function statusLabel(s: string) {
  return s === 'APPROVED' ? 'Disetujui' : s === 'DRAFT' ? 'Belum submit' : s === 'MIXED' ? 'Sebagian direview' : 'Dalam review';
}
function statusColor(s: string) {
  return s === 'APPROVED' ? 'green' : s === 'DRAFT' ? 'muted' : 'orange';
}
function gradeColor(g: string) {
  return g === 'A' || g === 'B' ? 'green' : g === 'C' ? 'orange' : 'red';
}
function barColor(score: number) {
  if (score >= 90) return '#386b4c';
  if (score >= 75) return '#c96f32';
  if (score >= 60) return '#d09a36';
  return '#ad4d3b';
}

const roleCopy: Record<Role, { eyebrow: string; title: string; subtitle: string }> = {
  hrd: { eyebrow: 'Ikhtisar organisasi', title: 'Kinerja tim secara menyeluruh', subtitle: 'Pantau kesehatan kinerja seluruh outlet dari satu ruang kerja.' },
  manager: { eyebrow: 'Ringkasan tim', title: 'Kinerja tim Dago', subtitle: 'Fokus pada progres, review, dan dukungan untuk tim Anda.' },
  employee: { eyebrow: 'Ringkasan pribadi', title: 'Performa saya', subtitle: 'Lihat target, progres capaian, dan status evaluasi Anda.' },
};

function GradeBars({ distribution }: { distribution: Record<string, number> }) {
  const items: { grade: 'A' | 'B' | 'C' | 'D'; desc: string; color: string }[] = [
    { grade: 'A', desc: 'Sangat baik (≥ 90)', color: '#386b4c' },
    { grade: 'B', desc: 'Baik (75–89)', color: '#c96f32' },
    { grade: 'C', desc: 'Cukup (60–74)', color: '#d09a36' },
    { grade: 'D', desc: 'Perlu bimbingan (< 60)', color: '#b5a496' },
  ];
  const total = Object.values(distribution).reduce((sum, value) => sum + value, 0);

  return (
    <div className="grade-bars">
      {items.map(({ grade, desc, color }) => {
        const value = distribution[grade] ?? 0;
        const pct = total ? Math.round((value / total) * 100) : 0;
        const width = total ? Math.max((value / total) * 100, value ? 4 : 0) : 0;
        return (
          <div className="grade-bar-row" key={grade}>
            <div className="grade-bar-head">
              <span className="grade-bar-name">
                <i className="grade-bar-dot" style={{ background: color }} />
                Grade {grade}
                <span className="muted" style={{ fontWeight: 400, fontSize: 10.5 }}>({desc})</span>
              </span>
              <span className="grade-bar-meta">
                <strong style={{ color: 'var(--ink)' }}>{value}</strong> orang · {pct}%
              </span>
            </div>
            <div className="grade-track">
              <div className="grade-fill" style={{ width: `${width}%`, background: color }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ScoreRing({ score }: { score: number }) {
  const safeScore = Math.max(0, Math.min(100, score));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeColor = barColor(safeScore);

  return (
    <div className="score-ring-wrap">
      <svg className="score-ring" viewBox="0 0 128 128" aria-label={`Skor rata-rata ${score.toFixed(1)}`}>
        <circle className="score-ring-bg" cx="64" cy="64" r={radius} />
        <circle
          className="score-ring-value"
          cx="64"
          cy="64"
          r={radius}
          stroke={strokeColor}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - safeScore / 100)}
        />
      </svg>
      <div className="score-ring-label">
        <strong>{score.toFixed(1)}</strong>
        <span>rata-rata</span>
      </div>
    </div>
  );
}

function EmployeeScoreChart({ people }: { people: DashboardTeamRow[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const shown = people.slice(0, 8);

  if (!shown.length) {
    return <div className="empty" style={{ padding: '44px 20px' }}>Belum ada skor karyawan untuk ditampilkan.</div>;
  }

  return (
    <div className="vchart-wrap">
      <div className="vchart-canvas">
        <div className="vchart-gridline" style={{ bottom: '100%' }}><span>100</span></div>
        <div className="vchart-gridline target" style={{ bottom: '75%' }}><span>75</span></div>
        <div className="vchart-gridline" style={{ bottom: '50%' }}><span>50</span></div>
        <div className="vchart-gridline" style={{ bottom: '25%' }}><span>25</span></div>
        <div className="vchart-gridline" style={{ bottom: '0%' }}><span>0</span></div>

        {shown.map((p, idx) => {
          const val = Math.max(0, Math.min(100, p.total_score));
          const isHover = hovered === idx;
          return (
            <div
              className="vchart-col"
              key={p.employee.id}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
            >
              {isHover && (
                <div className="vchart-tooltip">
                  <div>{p.employee.name}</div>
                  <b>{p.total_score.toFixed(1)}</b> · Grade {p.grade}
                </div>
              )}
              <div
                className="vchart-bar"
                style={{
                  height: `${Math.max(val, 4)}%`,
                  background: barColor(val),
                  opacity: hovered !== null && !isHover ? 0.45 : 1,
                }}
              />
            </div>
          );
        })}
      </div>
      <div className="vchart-labels">
        {shown.map((p) => (
          <div className="vchart-label" key={p.employee.id} title={p.employee.name}>
            {p.employee.name.split(' ')[0]}
          </div>
        ))}
      </div>
      <div className="vchart-legend">
        <div className="legend-group">
          <span><i className="legend-dot" style={{ background: '#386b4c' }} />Grade A (≥90)</span>
          <span><i className="legend-dot" style={{ background: '#c96f32' }} />Grade B (75–89)</span>
          <span><i className="legend-dot" style={{ background: '#d09a36' }} />Grade C (60–74)</span>
        </div>
        <span style={{ color: 'var(--green)', fontWeight: 600 }}>--- Target minimal 75</span>
      </div>
    </div>
  );
}

export function DashboardContent() {
  const { data, reload } = useDashboard();
  const [role, setRole] = useState<Role>('manager');
  const [chartView, setChartView] = useState<ChartView>('distribution');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('score');
  const [gradeFilter, setGradeFilter] = useState<GradeFilter>('ALL');
  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [feedbackTarget, setFeedbackTarget] = useState<DashboardTeamRow | null>(null);
  const [toast, setToast] = useState('');

  const s = data.summary;
  const people = useMemo(() => data.team ?? [], [data.team]);
  const tasks = data.todos ?? [];
  const feedbacks = data.feedbacks ?? [];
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

  const filteredPeople = useMemo(() => {
    const q = search.trim().toLowerCase();
    const byGrade = gradeFilter === 'ALL'
      ? people
      : gradeFilter === 'CD'
        ? people.filter((p) => p.grade === 'C' || p.grade === 'D')
        : people.filter((p) => p.grade === gradeFilter);
    const list = q
      ? byGrade.filter((p) =>
          p.employee.name.toLowerCase().includes(q) ||
          (p.employee.position ?? '').toLowerCase().includes(q) ||
          p.grade.toLowerCase() === q
        )
      : [...byGrade];
    if (sortBy === 'score') list.sort((a, b) => b.total_score - a.total_score);
    else list.sort((a, b) => a.employee.name.localeCompare(b.employee.name, 'id'));
    return list;
  }, [people, search, sortBy, gradeFilter]);

  const metrics: { label: string; value: string | number; note: string; pos?: boolean; featured?: boolean; progress?: number }[] = role === 'hrd'
    ? [
        { label: 'Total pegawai', value: s.total, note: 'Dalam periode aktif' },
        { label: 'Rata-rata skor', value: Number(s.average_score ?? 0).toFixed(1), note: 'Skor seluruh organisasi', featured: true },
        { label: 'Perlu review', value: s.pending_review, note: 'Menunggu tindakan' },
        { label: 'Grade terbanyak', value: topGrade, note: 'Distribusi periode ini', pos: true },
      ]
    : role === 'manager'
      ? [
          { label: 'Anggota tim', value: s.total, note: 'Dalam periode aktif' },
          { label: 'Sudah submit', value: s.filled, note: `${completion}% dari total tim`, pos: true, progress: completion },
          { label: 'Menunggu review', value: s.pending_review, note: 'Perlu perhatian' },
          { label: 'Rata-rata skor', value: Number(s.average_score ?? 0).toFixed(1), note: 'Skor sementara', featured: true },
        ]
      : [
          { label: 'KPI ditetapkan', value: s.total, note: 'Target periode aktif' },
          { label: 'Sudah diisi', value: s.filled, note: `${completion}% selesai`, pos: true, progress: completion },
          { label: 'Status evaluasi', value: s.pending_review ? 'Review' : 'Aman', note: s.pending_review ? 'Ada capaian menunggu review' : 'Tidak ada tindakan', pos: !s.pending_review },
          { label: 'Skor saya', value: Number(personal?.total_score ?? s.average_score ?? 0).toFixed(1), note: 'Skor sementara', featured: true },
        ];

  return (
    <div>
      <div className="topbar dashboard-heading">
        <div>
          <div className="eyebrow">{copy.eyebrow}</div>
          <h1 className="title">{copy.title}</h1>
          <p className="dashboard-subtitle">{copy.subtitle}</p>
        </div>
        <div className="actions">
          <span className="period-badge">
            <i />
            {data.period?.name ?? 'Q1 2026'} <b>{data.period?.status === 'ACTIVE' ? 'Aktif' : 'Selesai'}</b>
          </span>
          {(role === 'hrd' || role === 'manager') && (
            <button type="button" className="btn orange" onClick={() => setTargetModalOpen(true)}>
              + Tambah target
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div className="msg ok" style={{ marginBottom: 14 }} role="status">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')} style={{ border: 0, background: 'transparent', color: 'inherit', fontWeight: 700, padding: '0 4px' }} aria-label="Tutup pesan">
            ×
          </button>
        </div>
      )}

      <div className="grid4">
        {metrics.map((m) => (
          <div className={'card stat stat-modern ' + (m.featured ? 'featured' : '')} key={m.label}>
            <div className="stat-top">
              <span>{m.label}</span>
            </div>
            <div className="stat-value">{m.value}</div>
            {m.progress !== undefined ? (
              <div className="stat-mini-bar" aria-hidden="true">
                <div style={{ width: `${m.progress}%` }} />
              </div>
            ) : null}
            <div className={'stat-note ' + (m.pos ? 'pos' : '')}>{m.note}</div>
          </div>
        ))}
      </div>

      <div className="section-grid">
        <div className="card modern-chart">
          <div className="panel-title">
            <div>
              <h2>{chartView === 'distribution' ? 'Komposisi kinerja' : 'Perbandingan skor tim'}</h2>
              <p>{chartView === 'distribution' ? 'Distribusi grade periode aktif' : 'Skor akhir per karyawan (arahkan kursor untuk detail)'}</p>
            </div>
            <div className="actions">
              {role !== 'employee' && people.length > 0 && (
                <div className="chart-tabs" role="tablist" aria-label="Pilih tampilan grafik">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={chartView === 'distribution'}
                    className={'chart-tab ' + (chartView === 'distribution' ? 'active' : '')}
                    onClick={() => setChartView('distribution')}
                  >
                    Grade
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={chartView === 'scores'}
                    className={'chart-tab ' + (chartView === 'scores' ? 'active' : '')}
                    onClick={() => setChartView('scores')}
                  >
                    Skor
                  </button>
                </div>
              )}
              <a className="panel-link" href="/laporan">Laporan</a>
            </div>
          </div>

          {chartView === 'distribution' ? (
            <div className="grade-chart-body">
              <div className="grade-total">
                <ScoreRing score={Number(s.average_score ?? 0)} />
                <div>
                  <b>{completion}%</b>
                  <span>capaian terisi</span>
                </div>
              </div>
              <GradeBars distribution={dist} />
            </div>
          ) : (
            <EmployeeScoreChart people={people} />
          )}
        </div>

        <div className="card modern-summary">
          <div className="panel-title">
            <div>
              <h2>Prioritas hari ini</h2>
              <p>Tindakan yang paling dekat</p>
            </div>
            <span className="priority-count">{tasks.length}</span>
          </div>
          <div className="todo">
            {tasks.length ? (
              tasks.slice(0, 4).map((t) => (
                <a className="todo-item" key={t.assignment_id} href={role === 'employee' ? '/kpi-saya' : '/tim'}>
                  <div className="todo-check" />
                  <div className="todo-text">
                    <b>{role === 'employee' ? 'Lengkapi capaian KPI' : t.label}</b>
                    <div className="todo-meta">{t.meta}</div>
                  </div>
                  <span className="pill orange">Buka</span>
                </a>
              ))
            ) : (
              <div className="empty">Semua tugas selesai.</div>
            )}
          </div>
        </div>
      </div>

      {role === 'employee' ? (
        <>
          <BaristaAttendanceCard />

          <div className="card" style={{ marginBottom: 14 }}>
            <div className="panel-title">
              <div>
                <h2>Feedback dari Atasan & HR</h2>
                <p>Catatan evaluasi dan arahan untuk KPI Anda pada periode aktif</p>
              </div>
              <span className="priority-count">{feedbacks.length}</span>
            </div>
            {feedbacks.length ? (
              <div className="feedback-list">
                {feedbacks.map((fb) => (
                  <div className="feedback-item" key={fb.assignment_id}>
                    <div className="feedback-item-head">
                      <span className="feedback-item-title">{fb.kpi_name}</span>
                      <span className={'pill ' + statusColor(fb.status)}>
                        <i className="pill-dot" />
                        {statusLabel(fb.status)}
                      </span>
                    </div>
                    <p className="feedback-item-body">{fb.note}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty" style={{ padding: '24px 20px' }}>
                Belum ada catatan feedback dari supervisor atau HR pada periode ini.
              </div>
            )}
          </div>

          <div className="card personal-focus">
            <div>
              <div className="eyebrow">Langkah berikutnya</div>
              <h2>Pastikan semua capaian sudah tercatat</h2>
              <p>Isi realisasi KPI sebelum periode ditutup agar supervisor bisa melakukan review.</p>
            </div>
            <a className="btn" href="/kpi-saya">Buka input capaian</a>
          </div>
        </>
      ) : (
        <div className="card table-panel">
          <div className="table-toolbar">
            <div>
              <h2 style={{ fontFamily: 'Space Grotesk', fontSize: 15, margin: 0, fontWeight: 600 }}>
                {role === 'hrd' ? 'Peringkat kinerja pegawai' : 'Skor anggota tim'}
              </h2>
              <p style={{ margin: '3px 0 0', color: 'var(--muted)', fontSize: 11 }}>
                {role === 'hrd' ? 'Ringkasan performa seluruh organisasi' : 'Status capaian tim Anda'}
              </p>
            </div>
            <div className="table-toolbar-controls">
              <div className="filter-chips" role="group" aria-label="Filter grade">
                {(['ALL', 'A', 'B', 'CD'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={'filter-chip ' + (gradeFilter === g ? 'active' : '')}
                    onClick={() => setGradeFilter(g)}
                  >
                    {g === 'ALL' ? 'Semua' : g === 'CD' ? 'C & D' : `Grade ${g}`}
                  </button>
                ))}
              </div>
              <div className="search-wrap">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                <input
                  className="input"
                  placeholder="Cari nama / jabatan…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <button
                type="button"
                className={'sort-btn ' + (sortBy === 'score' ? 'active' : '')}
                onClick={() => setSortBy('score')}
              >
                Skor
              </button>
              <button
                type="button"
                className={'sort-btn ' + (sortBy === 'name' ? 'active' : '')}
                onClick={() => setSortBy('name')}
              >
                Nama A–Z
              </button>
              <a className="panel-link" href={role === 'hrd' ? '/laporan' : '/tim'}>Lihat semua</a>
            </div>
          </div>

          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>Nama karyawan</th>
                  <th>Skor akhir</th>
                  <th>Grade</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Feedback</th>
                </tr>
              </thead>
              <tbody>
                {filteredPeople.length ? (
                  filteredPeople.map((p: DashboardTeamRow) => {
                    const hasFeedback = (p.assignments ?? []).some((a) => Boolean(a.note));
                    return (
                      <tr key={p.employee.id}>
                        <td>
                          <div className="employee">
                            <div className="mini-avatar">
                              {p.employee.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <div>{p.employee.name}</div>
                              <div className="employee-position">{p.employee.position}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="score-cell">
                            <span className="score">{p.total_score.toFixed(1)}</span>
                            <div className="score-bar" aria-hidden="true">
                              <div
                                className="score-bar-fill"
                                style={{
                                  width: `${Math.min(100, Math.max(0, p.total_score))}%`,
                                  background: barColor(p.total_score),
                                }}
                              />
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={'pill ' + gradeColor(p.grade)}>
                            <i className="pill-dot" />
                            {p.grade}
                          </span>
                        </td>
                        <td>
                          <span className={'pill ' + statusColor(p.status)}>
                            <i className="pill-dot" />
                            {statusLabel(p.status)}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            className={'btn sm ' + (hasFeedback ? 'ghost' : '')}
                            onClick={() => setFeedbackTarget(p)}
                          >
                            {hasFeedback ? 'Edit feedback' : 'Beri feedback'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="empty">
                      {search ? 'Tidak ada karyawan yang cocok dengan pencarian.' : 'Belum ada data penilaian.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {role === 'hrd' && <HrAttendanceTable />}

      <div className="footer-note">Data dari periode penilaian aktif · KPIsys Kopi Nusantara Jaya</div>

      <AddTargetModal
        open={targetModalOpen}
        onClose={() => setTargetModalOpen(false)}
        onSuccess={(message) => {
          setToast(message);
          reload();
        }}
      />

      <FeedbackModal
        target={feedbackTarget}
        onClose={() => setFeedbackTarget(null)}
        onSuccess={(message) => {
          setToast(message);
          reload();
        }}
      />
    </div>
  );
}
