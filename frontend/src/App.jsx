import { useEffect, useState } from 'react';
import {
  searchLocations,
  getWeather,
  getLocationDetails,
  listRecords,
  createRecord,
  updateRecord,
  deleteRecord,
  exportJsonUrl,
  exportCsvUrl,
  parseCoordinates,
} from './api.js';

// Default place shown when the app first loads.
const DEFAULT_PLACE = {
  name: 'Bahawalpur',
  country: 'Pakistan',
  admin1: 'Punjab',
  latitude: 29.39779,
  longitude: 71.6752,
};

function dayName(dateStr) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' });
}

export default function App() {
  // --- search state ---
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);

  // --- weather state ---
  const [place, setPlace] = useState(DEFAULT_PLACE);
  const [weather, setWeather] = useState(null);
  const [details, setDetails] = useState(null);
  const [loadingWeather, setLoadingWeather] = useState(false);

  // --- messages ---
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // --- saved records (CRUD) ---
  const [records, setRecords] = useState([]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Load weather + location details whenever the chosen place changes.
  useEffect(() => {
    async function load() {
      setLoadingWeather(true);
      setError('');
      try {
        const w = await getWeather(place.latitude, place.longitude);
        setWeather(w);
        try {
          setDetails(await getLocationDetails(place.latitude, place.longitude));
        } catch {
          setDetails(null); // details are extra — weather still works without them
        }
      } catch (e) {
        setError(e.message);
        setWeather(null);
      } finally {
        setLoadingWeather(false);
      }
    }
    load();
  }, [place]);

  // Load saved records once on start.
  useEffect(() => {
    listRecords().then(setRecords).catch(() => setRecords([]));
  }, []);

  // Live suggestions while typing (only for text, not for "lat, lon" input).
  async function onQueryChange(value) {
    setQuery(value);
    setError('');
    if (parseCoordinates(value)) {
      setSuggestions([]);
      return;
    }
    if (value.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    try {
      setSuggestions(await searchLocations(value.trim()));
    } catch {
      setSuggestions([]);
    }
  }

  // User pressed Search (or Enter).
  async function onSearch() {
    const text = query.trim();
    if (!text) {
      setError('Please type a city, town, postal code or coordinates first.');
      return;
    }
    // "29.39, 71.68" -> use the coordinates directly.
    const coords = parseCoordinates(text);
    if (coords) {
      setSuggestions([]);
      setPlace({ name: `${coords.lat}, ${coords.lon}`, country: '', admin1: '', ...coords });
      return;
    }
    setSearching(true);
    setError('');
    try {
      const results = await searchLocations(text);
      if (results.length === 0) {
        setError(`"${text}" was not found. Please check the spelling and try again.`);
        setSuggestions([]);
      } else {
        setSuggestions(results);
        pickPlace(results[0]); // best match wins, list stays open to pick another
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setSearching(false);
    }
  }

  function pickPlace(p) {
    setPlace(p);
    setSuggestions([]);
    setQuery(`${p.name}${p.country ? ', ' + p.country : ''}`);
  }

  // "Use my current location" — browser geolocation, then reverse lookup.
  function useMyLocation() {
    setError('');
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        try {
          const d = await getLocationDetails(lat, lon);
          setPlace({
            name: d.address?.city || 'My location',
            country: d.address?.country || '',
            admin1: d.address?.state || '',
            latitude: lat,
            longitude: lon,
          });
        } catch {
          setPlace({ name: 'My location', country: '', admin1: '', latitude: lat, longitude: lon });
        }
      },
      () => setError('Location permission was denied. Please allow location access or type a city name instead.')
    );
  }

  // --- Save / Update / Delete a record ---
  async function onSaveRecord(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!dateFrom || !dateTo) {
      setError('Please pick both a start date and an end date for the record.');
      return;
    }
    setSaving(true);
    try {
      const payload = { location: place.name, dateFrom, dateTo, notes };
      if (editingId) {
        const updated = await updateRecord(editingId, payload);
        setRecords(records.map((r) => (r.id === editingId ? updated : r)));
        setNotice(`Record #${editingId} updated.`);
        setEditingId(null);
      } else {
        const created = await createRecord(payload);
        setRecords([created, ...records]);
        setNotice(`Saved: ${created.location_name} (${created.date_from} to ${created.date_to}), avg ${created.avg_temp}°C.`);
      }
      setDateFrom('');
      setDateTo('');
      setNotes('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function startEdit(r) {
    setEditingId(r.id);
    setPlace({ name: r.location_name, country: r.country || '', admin1: '', latitude: r.latitude, longitude: r.longitude });
    setDateFrom(r.date_from);
    setDateTo(r.date_to);
    setNotes(r.notes || '');
    setNotice('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function onDeleteRecord(id) {
    if (!window.confirm('Delete this saved record?')) return;
    try {
      await deleteRecord(id);
      setRecords(records.filter((r) => r.id !== id));
      setNotice(`Record #${id} deleted.`);
    } catch (err) {
      setError(err.message);
    }
  }

  const mapBbox = weather
    ? `${weather.longitude - 0.15}%2C${weather.latitude - 0.1}%2C${weather.longitude + 0.15}%2C${weather.latitude + 0.1}`
    : '';

  return (
    <div className="app">
      <header className="header">
        <h1>🌤️ Weather App</h1>
        <p className="byline">
          Built by <strong>Zargham Khan</strong> — Technical Assessment, PM Accelerator AI Engineer Intern
        </p>
      </header>

      {error && <div className="alert error">⚠️ {error}</div>}
      {notice && <div className="alert ok">✅ {notice}</div>}

      {/* ---------- Search ---------- */}
      <section className="card">
        <h2>Search a place</h2>
        <p className="hint">
          Type a city, town, landmark or postal code — or paste GPS coordinates like <code>29.39, 71.68</code>.
        </p>
        <div className="search-row">
          <input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onSearch()}
            placeholder="e.g. Lahore, London, 63100, Murree…"
            aria-label="Search a place"
          />
          <button onClick={onSearch} disabled={searching}>{searching ? 'Searching…' : 'Search'}</button>
          <button className="secondary" onClick={useMyLocation}>📍 Use my location</button>
        </div>
        {suggestions.length > 0 && (
          <ul className="suggestions">
            {suggestions.map((s) => (
              <li key={`${s.name}-${s.latitude}-${s.longitude}`}>
                <button onClick={() => pickPlace(s)}>
                  {s.name}{s.admin1 ? `, ${s.admin1}` : ''}{s.country ? ` — ${s.country}` : ''}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ---------- Current weather ---------- */}
      <section className="card">
        <h2>
          {place.name}
          {place.admin1 ? `, ${place.admin1}` : ''}
          {place.country ? ` — ${place.country}` : ''}
        </h2>
        {loadingWeather && <p>Loading live weather…</p>}
        {weather && !loadingWeather && (
          <>
            <div className="current">
              <span className="big-icon">{weather.current.icon}</span>
              <div>
                <div className="big-temp">{Math.round(weather.current.temperature)}°C</div>
                <div>{weather.current.label}</div>
                <div className="muted">Feels like {Math.round(weather.current.feelsLike)}°C</div>
              </div>
              <div className="facts">
                <div>💧 Humidity: {weather.current.humidity}%</div>
                <div>💨 Wind: {weather.current.windSpeed} km/h</div>
                <div>🕐 Local time: {weather.current.time.replace('T', ' ')}</div>
                <div>🌍 Timezone: {weather.timezone}</div>
              </div>
            </div>

            <h3>5-day forecast</h3>
            <div className="forecast">
              {weather.forecast.map((d) => (
                <div className="day" key={d.date}>
                  <div className="day-name">{dayName(d.date)}</div>
                  <div className="day-date">{d.date}</div>
                  <div className="day-icon">{d.icon}</div>
                  <div>{d.label}</div>
                  <div><strong>{Math.round(d.tempMax)}°</strong> / {Math.round(d.tempMin)}°</div>
                  {d.precipChance !== null && <div className="muted">🌧️ {d.precipChance}% rain</div>}
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* ---------- Location details (2nd API) ---------- */}
      {details && (
        <section className="card">
          <h2>About this place</h2>
          {details.address && (
            <p>
              📍 {details.address.displayName}
              {details.address.postcode ? ` (${details.address.postcode})` : ''}
            </p>
          )}
          {details.country && (
            <div className="country-grid">
              <div><strong>{details.country.name}</strong></div>
              <div>Capital: {details.country.capital || '—'}</div>
              <div>Population: {details.country.population?.toLocaleString() || '—'}</div>
              <div>Region: {details.country.region || '—'}</div>
              <div>Income level: {details.country.incomeLevel || '—'}</div>
            </div>
          )}
          {details.warnings.map((w) => (
            <p className="muted" key={w}>⚠️ {w}</p>
          ))}
          {weather && (
            <iframe
              title={`Map of ${place.name}`}
              className="map"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${mapBbox}&layer=mapnik&marker=${weather.latitude}%2C${weather.longitude}`}
            />
          )}
        </section>
      )}

      {/* ---------- Save a record (CRUD: Create) ---------- */}
      <section className="card">
        <h2>💾 Save this place as a weather record</h2>
        <p className="hint">
          Pick a date range (max 30 days). The backend checks that the place exists, fetches the real
          temperatures for those dates from Open-Meteo, and saves the record in the SQLite database.
        </p>
        <form onSubmit={onSaveRecord} className="record-form">
          <label>
            Location
            <input value={place.name} readOnly />
          </label>
          <label>
            From
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </label>
          <label>
            To
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </label>
          <label>
            Notes (optional)
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Trip to Murree" maxLength={500} />
          </label>
          <button type="submit" disabled={saving}>
            {saving ? 'Saving…' : editingId ? `Update record #${editingId}` : 'Save record'}
          </button>
          {editingId && (
            <button type="button" className="secondary" onClick={() => { setEditingId(null); setDateFrom(''); setDateTo(''); setNotes(''); }}>
              Cancel edit
            </button>
          )}
        </form>
      </section>

      {/* ---------- Saved records (CRUD: Read / Update / Delete + Export) ---------- */}
      <section className="card">
        <h2>📋 Saved records ({records.length})</h2>
        <div className="export-row">
          <a className="btn" href={exportJsonUrl} download>⬇️ Export JSON</a>
          <a className="btn" href={exportCsvUrl} download>⬇️ Export CSV</a>
        </div>
        {records.length === 0 && <p className="muted">No records saved yet — save one above.</p>}
        {records.length > 0 && (
          <table className="records">
            <thead>
              <tr>
                <th>#</th><th>Location</th><th>Dates</th><th>Avg</th><th>Min / Max</th><th>Condition</th><th>Notes</th><th></th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td>{r.location_name}{r.country ? `, ${r.country}` : ''}</td>
                  <td>{r.date_from} → {r.date_to}</td>
                  <td>{r.avg_temp}°C</td>
                  <td>{r.min_temp}°C / {r.max_temp}°C</td>
                  <td>{r.condition}</td>
                  <td>{r.notes || '—'}</td>
                  <td className="actions">
                    <button onClick={() => startEdit(r)}>Edit</button>
                    <button className="danger" onClick={() => onDeleteRecord(r.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* ---------- About PM Accelerator (assessment requirement) ---------- */}
      <section className="card about">
        <h2>About PM Accelerator</h2>
        <p>
          <strong>Product Manager Accelerator (PM Accelerator)</strong> is a global community and
          training program for aspiring and current Product Managers. It helps people break into
          product management and AI product roles through its AI PM Bootcamp and interview coaching —
          including resume reviews, 1:1 coaching with head coach Dr. Nancy Li, and salary negotiation
          help. More than 2,000 product managers and AI leaders have taken the program, its alumni
          work at companies such as Google, Amazon, Microsoft, Meta and Apple, and over 96% of
          students report increased interview confidence. It also runs a non-profit, PMA KIDS,
          offering free product management education to teenagers from underserved families.
        </p>
        <p className="muted">
          Source: the official PM Accelerator website (pmaccelerator.io) — the LinkedIn company page
          requires sign-in to read, so the facts above come from their public website.
        </p>
        <p className="muted">
          Weather data: Open-Meteo (free, no key). Address: Nominatim / OpenStreetMap. Country facts:
          World Bank API. Map: OpenStreetMap embed.
        </p>
      </section>

      <footer className="footer">
        Weather App — Zargham Khan • PM Accelerator AI Engineer Intern technical assessment
      </footer>
    </div>
  );
}
