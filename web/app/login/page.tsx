'use client';
import { FormEvent, useState } from 'react';
import { login } from '../lib/api';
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
  function chooseAccount(account: typeof demoAccounts[number]) {
    setUsername(account.username);
    setPassword('password123');
    setError('');
  }
  async function submit(event: FormEvent) {
    event.preventDefault(); setLoading(true); setError('');
    try { await login(username, password); window.location.href = '/'; }
    catch (e) { setError(e instanceof Error ? e.message : 'Login gagal'); }
    finally { setLoading(false); }
  }
  return <main style={{minHeight:'100vh',display:'grid',gridTemplateColumns:'1fr 1fr'}}>
    <section style={{background:'#31201a',color:'#fff',padding:'70px 8%',display:'flex',flexDirection:'column',justifyContent:'space-between'}}>
      <div style={{display:'flex',gap:10,alignItems:'center'}}><div style={{width:38,height:38,background:'#523124',color:'#f4b36e',borderRadius:10,display:'grid',placeItems:'center',fontFamily:'Space Grotesk',fontWeight:700}}>K</div><div style={{fontFamily:'Space Grotesk',fontWeight:700,fontSize:15}}>PT Kopi Nusantara Jaya<div style={{color:'#9b8779',fontFamily:'DM Sans',fontSize:11,fontWeight:400,marginTop:4}}>Outlet Dago · Bandung</div></div></div>
      <div><div style={{fontFamily:'Space Grotesk',fontSize:44,lineHeight:1.08,maxWidth:460,letterSpacing:'-1.2px'}}>Kinerja yang jelas.<br/>Tim yang tumbuh.</div><p style={{color:'#b39f92',fontSize:14,lineHeight:1.7,maxWidth:390,marginTop:22}}>Kelola target, realisasi, dan evaluasi kinerja dalam satu ruang kerja yang terukur.</p></div>
      <div style={{color:'#7a6a61',fontSize:11}}>© 2026 Kopi Nusantara Jaya</div>
    </section>
    <section style={{display:'grid',placeItems:'center',padding:30}}>
      <form onSubmit={submit} style={{width:'min(100%,390px)'}}>
        <div style={{fontFamily:'Space Grotesk',fontSize:26,fontWeight:600,marginBottom:30}}>Masuk ke KPIsys</div>
        <label style={{display:'block',fontSize:11,fontWeight:700,marginBottom:8}}>Username</label>
        <input className="input" style={{marginBottom:17}} type="text" value={username} onChange={e => setUsername(e.target.value)} required />
        <label style={{display:'block',fontSize:11,fontWeight:700,marginBottom:8}}>Password</label>
        <div style={{position:'relative',marginBottom:12}}>
          <input className="input" style={{paddingRight:42}} type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required />
          <button type="button" aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'} onClick={() => setShowPassword(v => !v)} style={{position:'absolute',right:8,top:'50%',transform:'translateY(-50%)',border:0,background:'transparent',color:'var(--muted)',display:'grid',placeItems:'center'}}>
            {showPassword
              ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10.7 5.1A10 10 0 0 1 12 5c7 0 10 7 10 7a17 17 0 0 1-2 3.4M6.5 6.5A16.6 16.6 0 0 0 2 12s3 7 10 7a10 10 0 0 0 5.1-1.4"/><line x1="2" y1="2" x2="22" y2="22"/></svg>
              : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s3-7 11-7 11 7 11 7-3 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>}
          </button>
        </div>
        {error && <div style={{color:'var(--red)',fontSize:12,margin:'5px 0 12px'}}>{error}</div>}
        <button type="submit" disabled={loading} style={{width:'100%',background:'var(--coffee)',color:'#fff',border:0,borderRadius:8,padding:13,fontWeight:700,marginTop:14}}>{loading ? 'Memeriksa…' : 'Masuk'}</button>
        <div className="demo-login"><div className="demo-login-title">Masuk cepat sebagai</div><div className="demo-login-options">{demoAccounts.map((account) => <button type="button" className={'demo-login-option ' + (username === account.username ? 'selected' : '')} onClick={() => chooseAccount(account)} key={account.username}><span className="demo-role-mark">{account.label.slice(0, 1)}</span><span><b>{account.label}</b><small>{account.detail}</small></span></button>)}</div></div>
        <p style={{color:'var(--muted)',fontSize:11,textAlign:'center',marginTop:18}}>Password demo semua akun: <b>password123</b></p>
      </form>
    </section>
  </main>;
}
