import { Navigation, Calendar } from 'lucide-react';
import SearchBar from './SearchBar.jsx';

export default function SearchPanel({ from, to, onDates, onSelect, onError, onLocate, busy }) {
  return (
    <section className="search-panel">
      <SearchBar onSelect={onSelect} onError={onError} />
      <button className="btn-locate" onClick={onLocate} disabled={busy}>
        <Navigation size={18} /> Use my location
      </button>
      <label className="date-field">
        <span><Calendar size={13} /> FROM</span>
        <input type="date" value={from} onChange={(e) => onDates(e.target.value, to)} />
      </label>
      <label className="date-field">
        <span><Calendar size={13} /> TO</span>
        <input type="date" value={to} onChange={(e) => onDates(from, e.target.value)} />
      </label>
    </section>
  );
}
