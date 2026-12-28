'use client';
import { useEffect, useState } from 'react';
import { CoffeeLogo, NavIcon } from './logo';
import '../globals.css';

type User = { name?: string; role?: string; employee_id?: number | null };
const NAV = [
  ['Dashboard', '/'],
  ['Input Capaian', '/kpi-saya'],
  ['Absensi', '/absensi'],
  ['Tim & Penilaian', '/tim'],
  ['Laporan', '/laporan'],
  ['Master KPI', '/library'],
  ['Periode', '/periode'],
  ['Pengaturan', '/pengaturan'],
  ['Audit', '/audit'],
] as const;

export function Shell({ children, active }: { children: React.ReactNode; active: string }) {
  const [user, setUser] = useState<User | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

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
      ? NAV.filter(([, href]) => !['/audit', '/absensi'].includes(href))
      : user ? NAV : [];

  function handleLogout() {
    localStorage.removeItem('kpisys_token');
    localStorage.removeItem('kpisys_user');
    location.href = '/login';
  }

  function navigate(href: string) {
    setMenuOpen(false);
    if (location.pathname !== href) location.href = href;
  }

  return (
    <div className="app">
      {/* Mobile sticky topbar */}
      <header className="mobile-header">
        <a className="mobile-brand" href="/">
          <CoffeeLogo size={32} variant="dark" />
          <div>
            <div className="mobile-brand-name">Kopi Nusantara Jaya</div>
            <div className="mobile-brand-sub">{active} · {roleLabel}</div>
          </div>
        </a>
        <button
          type="button"
          className="mobile-menu-btn"
          aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
          )}
        </button>
      </header>

      {/* Mobile backdrop */}
      {menuOpen && (
        <div
          className="mobile-backdrop"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={'sidebar ' + (menuOpen ? 'open' : '')}>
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
              onClick={() => navigate(href)}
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
