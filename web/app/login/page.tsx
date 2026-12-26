'use client';
import { FormEvent, useState } from 'react';
import { login } from '../lib/api';
import { CoffeeLogo } from '../components/logo';
import '../globals.css';

export default function LoginPage() {
  const [username, setUsername] = useState('sup123');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const demoAccounts = [
    { label: 'HR', username: 'hr123', detail: 'Kelola organisasi' },
    { label: 'Supervisor', username: 'sup123', detail: 'Pantau tim' },
    { label: 'Barista', username: 'bar123', detail: 'Isi capaian' },
  ];

  function chooseAccount(account: (typeof demoAccounts)[number]) {
    setUsername(account.username);
    setPassword('password123');
    setError('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(username, password);
      window.location.href = '/';
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Login gagal. Periksa username dan password Anda.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-hero">
        <div className="login-hero-brand">
          <CoffeeLogo size={42} variant="light" />
          <div>
            <div style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: 15.5, letterSpacing: '-0.2px' }}>
              PT Kopi Nusantara Jaya
            </div>
            <div style={{ color: '#a38f82', fontSize: 11.5, marginTop: 2 }}>
              Outlet Dago · Bandung
            </div>
          </div>
        </div>

        <div>
          <h1 className="login-hero-title">
            Kinerja yang jelas.
            <br />
            Tim yang tumbuh.
          </h1>
          <p className="login-hero-desc">
            Kelola target, catat realisasi harian, dan pantau evaluasi kinerja setiap anggota tim dari satu ruang kerja yang rapi.
          </p>
        </div>

        <div className="login-hero-foot">
          <span>KPIsys · Sistem Penilaian Kinerja</span>
          <span>© 2026</span>
        </div>
      </section>

      <section className="login-form-side">
        <form onSubmit={submit} className="login-card">
          <div className="login-card-head">
            <div>
              <h2 className="login-card-title">Masuk ke KPIsys</h2>
              <p className="login-card-sub">Gunakan akun outlet Anda untuk melanjutkan.</p>
            </div>
            <CoffeeLogo size={38} variant="dark" />
          </div>

          <div className="field">
            <label htmlFor="login-username">Username</label>
            <div className="input-icon-wrap">
              <span className="input-leading-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </span>
              <input
                id="login-username"
                className="input"
                type="text"
                autoComplete="username"
                placeholder="Masukkan username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <div className="input-icon-wrap">
              <span className="input-leading-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </span>
              <input
                id="login-password"
                className="input"
                style={{ paddingRight: 42 }}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="pwd-toggle"
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10.7 5.1A10 10 0 0 1 12 5c7 0 10 7 10 7a17 17 0 0 1-2 3.4M6.5 6.5A16.6 16.6 0 0 0 2 12s3 7 10 7a10 10 0 0 0 5.1-1.4" />
                    <line x1="2" y1="2" x2="22" y2="22" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s3-7 11-7 11 7 11 7-3 7-11 7S1 12 1 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="msg err" role="alert" style={{ marginBottom: 14 }}>
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={loading} className="btn login-submit">
            {loading ? 'Memeriksa akun…' : 'Masuk'}
          </button>

          <div className="login-divider">Masuk cepat akun demo</div>

          <div className="demo-login-options">
            {demoAccounts.map((account) => (
              <button
                type="button"
                className={'demo-login-option ' + (username === account.username ? 'selected' : '')}
                onClick={() => chooseAccount(account)}
                key={account.username}
              >
                <span className="demo-role-mark">{account.label.slice(0, 1)}</span>
                <span>
                  <b>{account.label}</b>
                  <small>{account.detail}</small>
                </span>
              </button>
            ))}
          </div>

          <p className="login-hint">
            Password demo semua akun: <b>password123</b>
          </p>
        </form>
      </section>
    </main>
  );
}
