'use client';
import { useEffect, useState } from 'react';
import { Shell } from '../components/shell';
import { BaristaAttendanceCard, HrAttendanceTable } from '../components/attendance-panel';

export default function AbsensiPage() {
  const [role, setRole] = useState<string>('');

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('kpisys_user') ?? '{}');
      setRole(saved.role ?? '');
    } catch {
      setRole('');
    }
  }, []);

  return (
    <Shell active="Absensi">
      <div className="topbar">
        <div>
          <div className="eyebrow">Kehadiran</div>
          <h1 className="title">Absensi outlet</h1>
        </div>
      </div>

      {role === 'employee' && <BaristaAttendanceCard />}
      {role === 'hrd' && <HrAttendanceTable />}
      {role === 'manager' && (
        <div className="card empty">
          Data absensi hanya tersedia untuk Barista dan HR.
        </div>
      )}
    </Shell>
  );
}
