'use client';
import { useState } from 'react';
import { signIn } from 'next-auth/react';
import ParticleBackground from '../../components/ParticleBackground';
import styles from './auth.module.css';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    
    if (isLogin) {
      const res = await signIn('credentials', { redirect: false, email, password });
      if (res.error) setError(res.error);
      else window.location.href = '/networks';
    } else {
      const res = await fetch('/api/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) setError(data.error);
      else {
        await signIn('credentials', { redirect: false, email, password });
        window.location.href = '/networks';
      }
    }
    setLoading(false);
  };

  return (
    <div className={styles.container}>
      <ParticleBackground />
      <div className={styles.glow}></div>
      <div className={`glass-panel ${styles.card}`}>
        <div className={styles.cornerTl}></div><div className={styles.cornerBr}></div>
        <div className={styles.logoRing}><span className={styles.logoGlyph}>◈</span></div>
        <h2 className={styles.title}>CY-GRAPH SYSTEM</h2>
        
        <div className={styles.tabs}>
          <button className={`${styles.tab} ${isLogin ? styles.active : ''}`} onClick={() => setIsLogin(true)}>SIGN IN</button>
          <button className={`${styles.tab} ${!isLogin ? styles.active : ''}`} onClick={() => setIsLogin(false)}>REGISTER</button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          {error && <div className={styles.error}>{error}</div>}
          <div className={styles.inputGroup}>
            <label>EMAIL</label>
            <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
          </div>
          <div className={styles.inputGroup}>
            <label>PASSWORD</label>
            <input type="password" value={password} onChange={e=>setPassword(e.target.value)} required />
          </div>
          <button type="submit" className={`btn-primary ${styles.submit}`} disabled={loading}>
            {loading ? 'AUTHENTICATING...' : (isLogin ? 'ACCESS SYSTEM' : 'INITIALIZE ACCOUNT')}
          </button>
        </form>
      </div>
      <div className={styles.footer}>● Encrypted Connection Active</div>
    </div>
  );
}