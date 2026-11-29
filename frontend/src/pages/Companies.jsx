import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { Field, Modal, Pager, useDebounced } from '../ui.jsx';

export default function Companies({ canEdit }) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const dq = useDebounced(q);

  const load = useCallback(() => {
    api.companies({ q: dq, page }).then(setData).catch((e) => setError(e.message));
  }, [dq, page]);
  useEffect(load, [load]);
  useEffect(() => setPage(1), [dq]);

  return (
    <>
      <div className="page-head">
        <h1>Companies</h1>
        {canEdit && <button className="btn btn-primary" onClick={() => setEditing('new')}>Add company</button>}
      </div>
      <input className="search" placeholder="Search by name, industry, or location" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search companies" />
      {error && <p className="error">{error}</p>}
      {data.items.length === 0 && !error ? (
        <div className="empty">{dq ? 'No companies match this search.' : 'No companies yet.'}</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Industry</th><th>Location</th><th>Contact</th>{canEdit && <th />}</tr></thead>
            <tbody>
              {data.items.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.name}</strong></td>
                  <td>{c.industry}</td>
                  <td>{c.location}</td>
                  <td>{c.contact_email}</td>
                  {canEdit && <td className="right"><button className="link" onClick={() => setEditing(c)}>Edit</button></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pages={data.pages} total={data.total} onPage={setPage} />
      {editing && <CompanyModal company={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </>
  );
}

function CompanyModal({ company, onClose, onSaved }) {
  const [f, setF] = useState({
    name: company?.name ?? '', industry: company?.industry ?? '', location: company?.location ?? '', contact_email: company?.contact_email ?? '',
  });
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    try { await api.saveCompany(company?.id, f); onSaved(); } catch (err) { setError(err.message); }
  };
  const remove = async () => {
    if (!window.confirm('Delete this company?')) return;
    try { await api.deleteCompany(company.id); onSaved(); } catch (err) { setError(err.message); }
  };

  return (
    <Modal title={company ? 'Edit company' : 'Add company'} onClose={onClose}>
      <form onSubmit={save} className="form">
        <Field label="Company name"><input value={f.name} onChange={set('name')} required maxLength={150} /></Field>
        <div className="two">
          <Field label="Industry"><input value={f.industry} onChange={set('industry')} maxLength={100} /></Field>
          <Field label="Location"><input value={f.location} onChange={set('location')} maxLength={150} /></Field>
        </div>
        <Field label="Contact email"><input type="email" value={f.contact_email} onChange={set('contact_email')} maxLength={150} /></Field>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          {company && <button type="button" className="btn btn-danger" onClick={remove}>Delete</button>}
          <span className="spacer" />
          <button type="button" className="btn btn-quiet" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary">Save company</button>
        </div>
      </form>
    </Modal>
  );
}
