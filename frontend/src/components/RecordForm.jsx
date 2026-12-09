import { useState } from 'react';
import { checkDates } from '../utils/dateRules.js';

export default function RecordForm({ initial, defaultLocation, defaultStart, defaultEnd, onSave, onCancel }) {
  const [location, setLocation] = useState(initial?.location_name || defaultLocation || '');
  const [startDate, setStartDate] = useState(initial?.date_from || defaultStart || '');
  const [endDate, setEndDate] = useState(initial?.date_to || defaultEnd || '');
  const [notes, setNotes] = useState(initial?.notes || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!location.trim()) { setError('Please enter a location.'); return; }
    const dateError = checkDates(startDate, endDate);
    if (dateError) { setError(dateError); return; }

    setError('');
    setSaving(true);
    try {
      await onSave({ location: location.trim(), startDate, endDate, notes });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form className="record-form" onSubmit={handleSubmit}>
      <label>Location
        <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, landmark, postal code or coordinates" />
      </label>
      <div className="row">
        <label>Start date
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </label>
        <label>End date
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </label>
      </div>
      <label>Notes
        <textarea rows="2" maxLength="500" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="row actions">
        <button className="btn-blue" type="submit" disabled={saving}>
          {saving ? 'Saving...' : initial ? 'Save changes' : 'Save record'}
        </button>
        <button className="btn-soft" type="button" onClick={onCancel} disabled={saving}>Cancel</button>
      </div>
    </form>
  );
}
