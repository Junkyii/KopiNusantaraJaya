'use client';
import { useEffect, useState } from 'react';
import { CoffeeLogo, NavIcon } from './logo';
import '../globals.css';

type User = { name?: string; role?: string; employee_id?: number | null };
const NAV = [
  ['Dashboard', '/'],
  ['Input Capaian', '/kpi-saya'],
  ['Tim & Penilaian', '/tim'],
  ['Laporan', '/laporan'],
  ['Master KPI', '/library'],
  ['Periode', '/periode'],
  ['Pengaturan', '/pengaturan'],
  ['Audit', '/audit'],
] as const;

export function Shell({ children, active }: { children: React.ReactNode; active: string }) {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => {
    if (!localStorage.getItem('kpisys_token')) { window.location.replace('/login'); return; }
    const raw = localStorage.getItem('kpisys_user');
    if (!raw) { window.location.replace('/login'); return; }
    try { setUser(JSON.parse(raw)); }
    catch { localStorage.clear(); window.location.replace('/login'); }
  }, []);

  const roleLabel = user?.role === 'employee' ? 'Barista' : user?.role === 'manager' ? 'Supervisor' : user ? 'Admin HR' : '…';
  const initials = (user?.name ?? 'KN').split(' ').map((x) => x[0]).slice(0, 2).join('').toUpperCase();
  const visible = user?.role === 'employee'
    ? NAV.filter(([, href]) => !['/tim', '/library', '/pengaturan', '/audit'].includes(href))
    : user?.role === 'manager'
      ? NAV.filter(([, href]) => href !== '/audit')
      : user ? NAV : [];

  function handleLogout() {
    localStorage.removeItem('kpisys_token');
    localStorage.removeItem('kpisys_user');
    location.href = '/login';
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <a className="brand" href="/">
          <CoffeeLogo size={36} variant="dark" />
          <div className="brand-name">
            PT Kopi Nusantara Jaya
            <small>Outlet Dago · Bandung</small>
          </div>
        </a>
        <div className="nav-label">Menu</div>
        <nav className="nav" aria-label="Menu utama">
          {visible.map(([label, href]) => (
            <button
              key={label}
              type="button"
              title={label}
              className={active === label ? 'active' : ''}
              onClick={() => { if (location.pathname !== href) location.href = href; }}
            >
              <i className="nav-icon"><NavIcon name={label} /></i>
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="avatar" title={user?.name ?? ''}>{initials}</div>
          <div style={{ minWidth: 0 }}>
            <div className="user-name">{user?.name ?? '…'}</div>
            <div className="user-role">{roleLabel} · Dago</div>
          </div>
        </div>
        <button type="button" className="logout" title="Keluar" onClick={handleLogout}>
          <i className="nav-icon"><NavIcon name="Logout" /></i>
          <span>Keluar</span>
        </button>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
