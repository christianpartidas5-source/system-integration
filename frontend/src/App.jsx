import { useEffect, useState } from 'react';
import { api } from './api';
import Auth from './pages/Auth.jsx';
import Applications from './pages/Applications.jsx';
import Companies from './pages/Companies.jsx';
import Summary from './pages/Summary.jsx';

export default function App() {
  const [user, setUser] = useState(undefined);
  const [view, setView] = useState('applications');

  const enter = (u) => {
    setUser(u);
    setView(u?.role === 'placement_officer' ? 'summary' : 'applications');
  };

  useEffect(() => {
    api.me().then((r) => enter(r.user)).catch(() => setUser(null));
  }, []);

  if (user === undefined) return <div className="boot">Loading…</div>;
  if (!user) return <Auth onAuth={enter} />;

  const officer = user.role === 'placement_officer';
  const tabs = officer
    ? [['summary', 'Summary'], ['companies', 'Companies']]
    : [['applications', 'My applications'], ['companies', 'Companies']];

  const logout = async () => {
    await api.logout().catch(() => {});
    setUser(null);
  };

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">AplayLumina</div>
        <nav>
          {tabs.map(([k, label]) => (
            <button key={k} className={`nav-btn${view === k ? ' active' : ''}`} onClick={() => setView(k)}>{label}</button>
          ))}
        </nav>
        <div className="who">
          <span>{user.name}{user.program ? ` · ${user.program}` : ''}</span>
          <button className="btn btn-quiet" onClick={logout}>Log out</button>
        </div>
      </header>
      <main className="page">
        {view === 'applications' && !officer && <Applications />}
        {view === 'companies' && <Companies canEdit={!officer} />}
        {view === 'summary' && officer && <Summary />}
      </main>
    </div>
  );
}
