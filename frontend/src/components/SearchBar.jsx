import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import useDebounce from '../hooks/useDebounce.js';
import { searchPlaces } from '../services/api.js';

export default function SearchBar({ onSelect, onError }) {
  const [text, setText] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const debounced = useDebounce(text);
  const latestRequest = useRef(0);

  useEffect(() => {
    if (debounced.trim().length < 2) { setSuggestions([]); return; }
    const requestId = ++latestRequest.current;
    setBusy(true);
    searchPlaces(debounced)
      .then((data) => {
        if (requestId !== latestRequest.current) return; // a newer search replaced this one
        setSuggestions(data.results);
        setOpen(true);
        if (data.results.length === 0) onError(`No place found for "${debounced}". Check the spelling or try a nearby city.`);
      })
      .catch((err) => requestId === latestRequest.current && onError(err.message))
      .finally(() => requestId === latestRequest.current && setBusy(false));
  }, [debounced]);

  function choose(place) {
    setText(place.displayName);
    setOpen(false);
    onSelect(place);
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (suggestions.length > 0) choose(suggestions[0]);
    else if (text.trim().length < 2) onError('Please type at least 2 characters to search.');
  }

  return (
    <form className="searchbar" onSubmit={handleSubmit} role="search">
      <Search className="sb-icon" size={20} />
      <input
        type="text"
        value={text}
        placeholder="Search city, landmark, postal code, or coordinates..."
        aria-label="Search for a place"
        onChange={(e) => setText(e.target.value)}
        onFocus={() => suggestions.length > 0 && setOpen(true)}
      />
      {busy && <span className="spinner small" aria-hidden="true" />}
      <button type="submit" className="btn-blue small">Search</button>
      {open && suggestions.length > 0 && (
        <ul className="suggestions">
          {suggestions.map((place, i) => (
            <li key={`${place.latitude}-${place.longitude}-${i}`}>
              <button type="button" onClick={() => choose(place)}>
                <strong>{place.name}</strong>
                <span>{[place.admin, place.country].filter(Boolean).join(', ')}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
