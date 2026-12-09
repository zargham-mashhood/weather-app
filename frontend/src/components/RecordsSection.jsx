import { useEffect, useState } from 'react';
import RecordForm from './RecordForm.jsx';
import ErrorMessage from './ErrorMessage.jsx';
import { createRecord, deleteRecord, exportUrl, listRecords, updateRecord } from '../services/api.js';
import { Bookmark } from 'lucide-react';
import { describeWeather } from '../utils/weatherCodes.js';
import { round, shortDate } from '../utils/format.js';

export default function RecordsSection({ defaultLocation, defaultStart, defaultEnd }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null = closed, 'new' = create form, or a record
  const [openId, setOpenId] = useState(null);

  async function loadRecords() {
    try {
      const data = await listRecords();
      setRecords(data.records);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadRecords(); }, []);

  async function handleSave(payload) {
    if (editing && editing !== 'new') await updateRecord(editing.id, payload);
    else await createRecord(payload);
    setEditing(null);
    await loadRecords();
  }

  async function handleDelete(record) {
    if (!window.confirm(`Delete the record for ${record.location_name}?`)) return;
    try {
      await deleteRecord(record.id);
      setRecords((list) => list.filter((r) => r.id !== record.id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="card">
      <div className="card-head">
        <div className="head-with-icon">
          <span className="icon-tile tint"><Bookmark size={22} /></span>
          <div>
            <h3>Saved Records</h3>
            <p className="muted">Save a place and date range, then view, edit or export it</p>
          </div>
        </div>
        <div className="row">
          <a className="btn-soft" href={exportUrl('json')} download>Export JSON</a>
          <a className="btn-soft" href={exportUrl('csv')} download>Export CSV</a>
          <button className="btn-blue" onClick={() => setEditing('new')}>New record</button>
        </div>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {editing && (
        <RecordForm
          key={editing === 'new' ? 'new' : editing.id}
          initial={editing === 'new' ? null : editing}
          defaultLocation={defaultLocation}
          defaultStart={defaultStart}
          defaultEnd={defaultEnd}
          onSave={handleSave}
          onCancel={() => setEditing(null)}
        />
      )}

      {loading && <p className="muted">Loading records...</p>}
      {!loading && records.length === 0 && (
        <p className="muted">No records yet. Choose a location and a date range, then save your first record.</p>
      )}

      <ul className="records">
        {records.map((record) => (
          <li key={record.id}>
            <div className="record-top">
              <div>
                <strong>{record.location_name}</strong>
                <p className="muted">{shortDate(record.date_from)} to {shortDate(record.date_to)}</p>
                {record.notes && <p>{record.notes}</p>}
              </div>
              <div className="row">
                <button className="link-button" onClick={() => setOpenId(openId === record.id ? null : record.id)}>
                  {openId === record.id ? 'Hide' : 'View'}
                </button>
                <button className="link-button" onClick={() => setEditing(record)}>Edit</button>
                <button className="link-button danger" onClick={() => handleDelete(record)}>Delete</button>
              </div>
            </div>
            {openId === record.id && (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Condition</th><th>Average</th><th>High</th><th>Low</th></tr></thead>
                  <tbody>
                    <tr>
                      <td>{record.condition || '--'}</td>
                      <td>{record.avg_temp === null || record.avg_temp === undefined ? '--' : `${round(record.avg_temp)}°C`}</td>
                      <td>{record.max_temp === null || record.max_temp === undefined ? '--' : `${round(record.max_temp)}°C`}</td>
                      <td>{record.min_temp === null || record.min_temp === undefined ? '--' : `${round(record.min_temp)}°C`}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
