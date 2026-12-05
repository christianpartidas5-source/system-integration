import { useState } from 'react';
import { api } from '../api';
import { Field } from '../ui.jsx';

// Sample data from database.sql (safe to show: the live site holds sample data only)
const DEMOS = [
  { label: 'Student', email: 'student1@lcc.test', password: 'student123' },
  { label: 'Placement officer', email: 'placement@lcc.test', password: 'placement123' },
];

export default function Auth({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '', program: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = mode === 'login' ? await api.login({ email: f.email, password: f.password }) : await api.register(f);
      onAuth(r.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth-side">
        <h1>AplayLumina</h1>
        <p>Every application, interview, and offer in one place, so no deadline slips by.</p>
      </div>
      <form className="auth-card" onSubmit={submit}>
        <h2>{mode === 'login' ? 'Log in' : 'Create student account'}</h2>
        {mode === 'register' && (
          <>
            <Field label="Full name"><input value={f.name} onChange={set('name')} required maxLength={100} /></Field>
            <Field label="Program">
              <input value={f.program} onChange={set('program')} required maxLength={100} list="programs" placeholder="e.g. BSIT" />
              <datalist id="programs"><option value="BSIT" /><option value="BSCS" /><option value="BSBA" /><option value="BSA" /><option value="BSED" /><option value="BSHM" /></datalist>
            </Field>
          </>
        )}
        <Field label="Email"><input type="email" value={f.email} onChange={set('email')} required autoComplete="email" /></Field>
        <Field label="Password">
          <input type="password" value={f.password} onChange={set('password')} required minLength={mode === 'register' ? 8 : undefined} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        </Field>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary" disabled={busy}>{mode === 'login' ? 'Log in' : 'Create account'}</button>
        <button type="button" className="link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
          {mode === 'login' ? 'New student? Create an account' : 'Have an account? Log in'}
        </button>
        {mode === 'login' && (
          <div className="demo">
            <strong>Demo accounts</strong>
            {DEMOS.map((d) => (
              <button type="button" className="demo-btn" key={d.email}
                      onClick={() => { setF({ ...f, email: d.email, password: d.password }); setError(''); }}>
                {d.label}<span>{d.email} · {d.password}</span>
              </button>
            ))}
          </div>
        )}
      </form>
    </div>
  );
}
