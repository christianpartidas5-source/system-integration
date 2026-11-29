import { useEffect, useState } from 'react';
import { api } from '../api';
import { STAGES } from '../ui.jsx';

export default function Summary() {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.summary().then(setS).catch((e) => setError(e.message)); }, []);

  if (error) return <p className="error">{error}</p>;
  if (!s) return <p className="muted">Loading…</p>;

  const totalApps = STAGES.reduce((n, x) => n + s.applications_by_stage[x.key], 0);
  const rate = s.students ? Math.round((s.students_with_offers / s.students) * 100) : 0;

  return (
    <>
      <div className="page-head"><h1>Placement summary</h1></div>

      <div className="headline">
        <div><b>{s.students_with_offers}</b><span>of {s.students} students have a job offer ({rate}%)</span></div>
        <div><b>{s.applicants}</b><span>students have applied somewhere</span></div>
        <div><b>{s.companies}</b><span>companies on file</span></div>
      </div>

      <h3>All applications by stage</h3>
      <div className="pipeline static">
        {STAGES.map((x) => (
          <div key={x.key} className={`stage stage-${x.key}`}><b>{s.applications_by_stage[x.key]}</b><span>{x.label}</span></div>
        ))}
        <div className="stage"><b>{totalApps}</b><span>Total</span></div>
      </div>

      <h3>Students with offers per program</h3>
      {s.programs.length === 0 ? <div className="empty">No student accounts yet.</div> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Program</th><th className="right">Students</th><th className="right">Applied</th><th className="right">With offers</th><th>Offer rate</th></tr></thead>
            <tbody>
              {s.programs.map((p) => {
                const pct = p.students ? Math.round((p.with_offers / p.students) * 100) : 0;
                return (
                  <tr key={p.program}>
                    <td><strong>{p.program}</strong></td>
                    <td className="right">{p.students}</td>
                    <td className="right">{p.applicants}</td>
                    <td className="right">{p.with_offers}</td>
                    <td><div className="bar"><i style={{ width: `${pct}%` }} /></div><small>{pct}%</small></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
