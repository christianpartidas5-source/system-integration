import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { Field, Modal, Pager, STAGES, StagePill, fmtDate, fmtDateTime, useDebounced } from '../ui.jsx';

const today = () => new Date().toISOString().slice(0, 10);

export default function Applications() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], counts: {}, total: 0, pages: 1 });
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | application row
  const dq = useDebounced(q);

  const load = useCallback(() => {
    api.applications({ q: dq, status, page }).then(setData).catch((e) => setError(e.message));
  }, [dq, status, page]);
  useEffect(load, [load]);
  useEffect(() => setPage(1), [dq, status]);

  const all = STAGES.reduce((n, s) => n + (data.counts[s.key] ?? 0), 0);

  // Items arrive ordered by stage, so grouping is just a pass over consecutive rows.
  const groups = [];
  data.items.forEach((a) => {
    const last = groups[groups.length - 1];
    if (last && last.stage === a.status) last.rows.push(a);
    else groups.push({ stage: a.status, rows: [a] });
  });

  return (
    <>
      <div className="page-head">
        <h1>My applications</h1>
        <button className="btn btn-primary" onClick={() => setEditing('new')}>Add application</button>
      </div>

      <div className="pipeline" role="group" aria-label="Filter by stage">
        <button className={`stage${status === '' ? ' on' : ''}`} onClick={() => setStatus('')}>
          <b>{all}</b><span>All</span>
        </button>
        {STAGES.map((s) => (
          <button key={s.key} className={`stage stage-${s.key}${status === s.key ? ' on' : ''}`} onClick={() => setStatus(s.key)}>
            <b>{data.counts[s.key] ?? 0}</b><span>{s.label}</span>
          </button>
        ))}
      </div>

      <input className="search" placeholder="Search by position or company" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search applications" />
      {error && <p className="error">{error}</p>}

      {data.items.length === 0 && !error && (
        <div className="empty">
          {all === 0 && !dq ? 'No applications yet. Add the first company you applied to.' : 'No applications match this search.'}
        </div>
      )}

      {groups.map((g) => (
        <section key={g.stage + g.rows[0].id} className="group">
          <h3 className={`group-title t-${g.stage}`}>{STAGES.find((s) => s.key === g.stage).label}</h3>
          <ul className="rows">
            {g.rows.map((a) => (
              <li key={a.id}>
                <button className="row" onClick={() => setEditing(a)}>
                  <span className="row-main"><strong>{a.position}</strong><em>{a.company_name}</em></span>
                  <span className="row-meta">
                    {a.interview_count > 0 && <span>{a.interview_count} interview{a.interview_count > 1 ? 's' : ''}</span>}
                    <span>Applied {fmtDate(a.date_applied)}</span>
                  </span>
                  <StagePill stage={a.status} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <Pager page={page} pages={data.pages} total={data.total} onPage={setPage} />

      {editing && <ApplicationModal app={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} onChanged={load} />}
    </>
  );
}

function ApplicationModal({ app, onClose, onSaved, onChanged }) {
  const [companies, setCompanies] = useState([]);
  const [f, setF] = useState({
    company_id: app?.company_id ?? '',
    position: app?.position ?? '',
    status: app?.status ?? 'applied',
    date_applied: app?.date_applied ?? today(),
    notes: app?.notes ?? '',
  });
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    // Company dropdown pulls every page so a long list stays selectable.
    (async () => {
      let page = 1, pages = 1, list = [];
      while (page <= pages) {
        const r = await api.companies({ page });
        list = list.concat(r.items);
        pages = r.pages;
        page += 1;
      }
      setCompanies(list);
    })().catch((e) => setError(e.message));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.saveApplication(app?.id, f);
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this application and its interviews?')) return;
    try {
      await api.deleteApplication(app.id);
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Modal title={app ? 'Edit application' : 'Add application'} onClose={onClose} wide={!!app}>
      <form onSubmit={save} className="form">
        <Field label="Company">
          <select value={f.company_id} onChange={set('company_id')} required>
            <option value="" disabled>Choose a company</option>
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Position"><input value={f.position} onChange={set('position')} required maxLength={150} /></Field>
        <div className="two">
          <Field label="Stage">
            <select value={f.status} onChange={set('status')}>
              {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Date applied"><input type="date" value={f.date_applied} onChange={set('date_applied')} required /></Field>
        </div>
        <Field label="Notes (only you can see these)"><textarea rows={3} value={f.notes} onChange={set('notes')} maxLength={2000} /></Field>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          {app && <button type="button" className="btn btn-danger" onClick={remove}>Delete</button>}
          <span className="spacer" />
          <button type="button" className="btn btn-quiet" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary">Save application</button>
        </div>
      </form>
      {app && <InterviewPanel appId={app.id} onChanged={onChanged} />}
    </Modal>
  );
}

const blankInterview = { interview_date: '', mode: 'online', location: '', result: 'pending', notes: '' };

function InterviewPanel({ appId, onChanged }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(null); // null | { id?, ...fields }
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.interviews(appId).then((r) => setItems(r.items)).catch((e) => setError(e.message));
  }, [appId]);
  useEffect(load, [load]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.saveInterview(appId, form.id, form);
      setForm(null);
      load();
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this interview?')) return;
    await api.deleteInterview(id).catch((e) => setError(e.message));
    load();
    onChanged();
  };

  return (
    <div className="interviews">
      <div className="page-head small">
        <h3>Interviews</h3>
        {!form && <button className="btn btn-quiet" onClick={() => setForm({ ...blankInterview })}>Add interview</button>}
      </div>
      {items.length === 0 && !form && <p className="muted">No interviews scheduled for this application.</p>}
      <ul className="rows">
        {items.map((i) => (
          <li key={i.id} className="int-row">
            <div>
              <strong>{fmtDateTime(i.interview_date)}</strong>
              <em>{i.mode}{i.location ? ` · ${i.location}` : ''} · {i.result}</em>
              {i.notes && <p className="muted">{i.notes}</p>}
            </div>
            <div className="int-actions">
              <button className="link" onClick={() => setForm({ ...i, interview_date: i.interview_date.replace(' ', 'T').slice(0, 16), location: i.location ?? '', notes: i.notes ?? '' })}>Edit</button>
              <button className="link danger" onClick={() => remove(i.id)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
      {form && (
        <form onSubmit={save} className="form boxed">
          <div className="two">
            <Field label="Date and time"><input type="datetime-local" value={form.interview_date} onChange={set('interview_date')} required /></Field>
            <Field label="Mode">
              <select value={form.mode} onChange={set('mode')}><option value="online">Online</option><option value="onsite">On-site</option><option value="phone">Phone</option></select>
            </Field>
          </div>
          <div className="two">
            <Field label="Location or link"><input value={form.location} onChange={set('location')} maxLength={150} /></Field>
            <Field label="Result">
              <select value={form.result} onChange={set('result')}><option value="pending">Pending</option><option value="passed">Passed</option><option value="failed">Failed</option></select>
            </Field>
          </div>
          <Field label="Notes"><textarea rows={2} value={form.notes} onChange={set('notes')} maxLength={2000} /></Field>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="actions">
            <span className="spacer" />
            <button type="button" className="btn btn-quiet" onClick={() => setForm(null)}>Cancel</button>
            <button className="btn btn-primary">Save interview</button>
          </div>
        </form>
      )}
      {!form && error && <p className="error">{error}</p>}
    </div>
  );
}
