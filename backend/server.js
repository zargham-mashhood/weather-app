// server.js — Express REST API for the Weather App
// Free APIs used (NO key, NO signup needed):
//   1. Open-Meteo — geocoding, current weather, 5-day forecast, archive temperatures
//      https://open-meteo.com/  (geocoding-api.open-meteo.com, api.open-meteo.com,
//      archive-api.open-meteo.com)
//   2. Nominatim (OpenStreetMap) — reverse geocoding / address details
//      https://nominatim.openstreetmap.org/
//   3. World Bank API — country facts (capital, region, income level, population)
//      https://api.worldbank.org/ (free, no key; REST Countries v3/v5 is deprecated)
// Storage: SQLite file weather-app.db (Node.js built-in node:sqlite), see db.js.

const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const USER_AGENT = 'pm-accelerator-weather-app/1.0 (student project; contact: zarghamkhan176@gmail.com)';

// ---------------------------------------------------------------- WMO weather codes
// Open-Meteo returns a numeric "weather_code". This table turns it into words + icon.
const WMO = {
  0: ['Clear sky', '☀️'],
  1: ['Mainly clear', '🌤️'],
  2: ['Partly cloudy', '⛅'],
  3: ['Overcast', '☁️'],
  45: ['Fog', '🌫️'],
  48: ['Depositing rime fog', '🌫️'],
  51: ['Light drizzle', '🌦️'],
  53: ['Drizzle', '🌦️'],
  55: ['Dense drizzle', '🌦️'],
  56: ['Freezing drizzle', '🌧️'],
  57: ['Freezing drizzle', '🌧️'],
  61: ['Slight rain', '🌧️'],
  63: ['Rain', '🌧️'],
  65: ['Heavy rain', '🌧️'],
  66: ['Freezing rain', '🌧️'],
  67: ['Freezing rain', '🌧️'],
  71: ['Slight snow', '🌨️'],
  73: ['Snow', '❄️'],
  75: ['Heavy snow', '❄️'],
  77: ['Snow grains', '🌨️'],
  80: ['Slight rain showers', '🌦️'],
  81: ['Rain showers', '🌧️'],
  82: ['Violent rain showers', '🌧️'],
  85: ['Snow showers', '🌨️'],
  86: ['Snow showers', '🌨️'],
  95: ['Thunderstorm', '⛈️'],
  96: ['Thunderstorm with hail', '⛈️'],
  99: ['Thunderstorm with hail', '⛈️'],
};
function describeCode(code) {
  const hit = WMO[code];
  return hit ? { label: hit[0], icon: hit[1] } : { label: 'Unknown', icon: '🌡️' };
}

// ---------------------------------------------------------------- helpers
function todayStr() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
}
function isValidDate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z'));
}
function daysBetween(a, b) {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
}
function nowIso() {
  return new Date().toISOString();
}
async function fetchJson(url, headers = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, ...headers } });
  if (!res.ok) throw new Error(`Upstream API failed (${res.status}) for ${url}`);
  return res.json();
}

// ---------------------------------------------------------------- Open-Meteo calls
// Geocoding: fuzzy-matches a typed name ("Bahawalpr" still finds Bahawalpur),
// a town, a landmark, or a postal code. Returns [] when nothing matches.
async function geocodeLocation(query) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
  const data = await fetchJson(url);
  return (data.results || []).map((r) => ({
    name: r.name,
    country: r.country || '',
    admin1: r.admin1 || '',
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone || '',
    population: r.population || 0,
    country_code: r.country_code || '',
  }));
}

// Temperature history for a date range. Past dates come from the Archive API,
// future dates (max 16 days ahead) from the Forecast API. A mixed range
// fetches both parts and merges them. Returns { avg, min, max, code }.
async function fetchRangeTemps(lat, lon, from, to) {
  const today = todayStr();
  const days = [];

  if (to < today) {
    // Whole range is in the past -> archive only.
    const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${from}&end_date=${to}&daily=temperature_2m_mean,temperature_2m_max,temperature_2m_min,weathercode&timezone=auto`;
    const data = await fetchJson(url);
    for (let i = 0; i < (data.daily?.time?.length || 0); i++) {
      days.push({ mean: data.daily.temperature_2m_mean[i], max: data.daily.temperature_2m_max[i], min: data.daily.temperature_2m_min[i], code: data.daily.weathercode[i] });
    }
  } else if (from >= today) {
    // Whole range is today/future -> forecast only (max 16 days ahead).
    if (daysBetween(today, from) > 16) {
      throw new Error('Forecast data is only available up to 16 days ahead. Please pick a closer date range.');
    }
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&start_date=${from}&end_date=${to}&daily=temperature_2m_mean,temperature_2m_max,temperature_2m_min,weathercode&timezone=auto`;
    const data = await fetchJson(url);
    for (let i = 0; i < (data.daily?.time?.length || 0); i++) {
      days.push({ mean: data.daily.temperature_2m_mean[i], max: data.daily.temperature_2m_max[i], min: data.daily.temperature_2m_min[i], code: data.daily.weathercode[i] });
    }
  } else {
    // Mixed range: archive for the past part, forecast for the future part.
    const yesterday = new Date(Date.parse(today + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
    const past = await fetchRangeTemps(lat, lon, from, yesterday);
    const future = await fetchRangeTemps(lat, lon, today, to);
    return {
      avg: round1((past.avg * past.days + future.avg * future.days) / (past.days + future.days)),
      min: Math.min(past.min, future.min),
      max: Math.max(past.max, future.max),
      code: future.code,
      days: past.days + future.days,
    };
  }

  if (days.length === 0) throw new Error('No temperature data returned for this date range.');
  const means = days.map((d) => d.mean).filter((v) => v !== null && v !== undefined);
  const avg = means.reduce((a, b) => a + b, 0) / means.length;
  const min = Math.min(...days.map((d) => d.min));
  const max = Math.max(...days.map((d) => d.max));
  // Most common weather code in the range = the "condition" of the record.
  const counts = {};
  days.forEach((d) => { counts[d.code] = (counts[d.code] || 0) + 1; });
  const code = Number(Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]);
  return { avg: round1(avg), min: round1(min), max: round1(max), code, days: days.length };
}

// Daily rows for a date range, for the UI v2 forecast view. Past dates come
// from the Archive API, today/future dates (max 16 days ahead) from the
// Forecast API; a mixed range merges both. Returns
// [{ date, tempMax, tempMin, mean, weatherCode, rainChance }] (rainChance is
// null for archive days — the Archive API has no precipitation probability).
async function fetchRangeDaily(lat, lon, from, to) {
  const today = todayStr();
  if (to < today) {
    const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${from}&end_date=${to}&daily=temperature_2m_mean,temperature_2m_max,temperature_2m_min,weathercode&timezone=auto`;
    const data = await fetchJson(url);
    return (data.daily?.time || []).map((date, i) => ({
      date,
      tempMax: data.daily.temperature_2m_max[i],
      tempMin: data.daily.temperature_2m_min[i],
      mean: data.daily.temperature_2m_mean[i],
      weatherCode: data.daily.weathercode[i],
      rainChance: null,
    }));
  }
  if (from >= today) {
    if (daysBetween(today, from) > 16) {
      throw new Error('Forecast data is only available up to 16 days ahead. Please pick a closer date range.');
    }
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&start_date=${from}&end_date=${to}&daily=temperature_2m_mean,temperature_2m_max,temperature_2m_min,weathercode,precipitation_probability_max&timezone=auto`;
    const data = await fetchJson(url);
    return (data.daily?.time || []).map((date, i) => ({
      date,
      tempMax: data.daily.temperature_2m_max[i],
      tempMin: data.daily.temperature_2m_min[i],
      mean: data.daily.temperature_2m_mean[i],
      weatherCode: data.daily.weathercode[i],
      rainChance: data.daily.precipitation_probability_max?.[i] ?? null,
    }));
  }
  const yesterday = new Date(Date.parse(today + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
  const past = await fetchRangeDaily(lat, lon, from, yesterday);
  const future = await fetchRangeDaily(lat, lon, today, to);
  return [...past, ...future];
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

// ---------------------------------------------------------------- validation
// Shared by POST and PUT. Returns an error string, or null when the input is OK.
function validateRecordInput(body) {
  const { location, dateFrom, dateTo } = body;
  if (!location || typeof location !== 'string' || location.trim().length < 2) {
    return 'Location is required (type at least 2 characters).';
  }
  if (!dateFrom || !isValidDate(dateFrom)) return 'Start date is missing or not a valid date (YYYY-MM-DD).';
  if (!dateTo || !isValidDate(dateTo)) return 'End date is missing or not a valid date (YYYY-MM-DD).';
  if (dateFrom > dateTo) return 'Start date must be on or before the end date.';
  if (daysBetween(dateFrom, dateTo) > 30) return 'Date range is too long — maximum 30 days.';
  return null;
}

// ---------------------------------------------------------------- routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: nowIso(), records: db.prepare('SELECT COUNT(*) AS n FROM records').get().n });
});

// Geocoding proxy — GET /api/geocode?q=Lahore
app.get('/api/geocode', async (req, res) => {
  const q = (req.query.q || '').trim();
  if (q.length < 2) return res.status(400).json({ error: 'Please type at least 2 characters to search.' });
  try {
    const results = await geocodeLocation(q);
    res.json({ results });
  } catch (e) {
    res.status(502).json({ error: 'Location search is unavailable right now. Please try again.' });
  }
});

// Current weather + 5-day forecast proxy — GET /api/weather?lat=..&lon=..
app.get('/api/weather', async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return res.status(400).json({ error: 'Valid latitude (-90..90) and longitude (-180..180) are required.' });
  }
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,is_day,surface_pressure,wind_speed_10m,wind_direction_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max` +
      `&timezone=auto&forecast_days=5`;
    const data = await fetchJson(url);
    const days = data.daily.time.map((date, i) => ({
      date,
      ...describeCode(data.daily.weather_code[i]),
      weatherCode: data.daily.weather_code[i],
      tempMax: data.daily.temperature_2m_max[i],
      tempMin: data.daily.temperature_2m_min[i],
      precipChance: data.daily.precipitation_probability_max?.[i] ?? null,
      rainChance: data.daily.precipitation_probability_max?.[i] ?? null,
    }));
    res.json({
      latitude: data.latitude,
      longitude: data.longitude,
      timezone: data.timezone,
      current: {
        time: data.current.time,
        temperature: data.current.temperature_2m,
        feelsLike: data.current.apparent_temperature,
        humidity: data.current.relative_humidity_2m,
        windSpeed: data.current.wind_speed_10m,
        windDirection: data.current.wind_direction_10m,
        weatherCode: data.current.weather_code,
        isDay: data.current.is_day === 1,
        pressure: data.current.surface_pressure ?? null,
        uvIndex: data.daily.uv_index_max?.[0] ?? null,
        visibility: null,
        ...describeCode(data.current.weather_code),
      },
      forecast: days,
    });
  } catch (e) {
    res.status(502).json({ error: 'Weather service is unavailable right now. Please try again.' });
  }
});

// Reverse geocoding for "Use my location" — GET /api/reverse?lat=..&lon=..
// Nominatim turns coordinates into a place; shape matches /api/geocode rows.
app.get('/api/reverse', async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return res.status(400).json({ error: 'Valid latitude (-90..90) and longitude (-180..180) are required.' });
  }
  try {
    const nom = await fetchJson(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=10&addressdetails=1`,
      { 'Accept-Language': 'en' }
    );
    const a = nom.address || {};
    const name = a.city || a.town || a.village || a.county || a.state || 'My location';
    res.json({
      place: {
        name,
        displayName: [name, a.state, a.country].filter(Boolean).join(', '),
        country: a.country || '',
        admin: a.state || '',
        countryCode: (a.country_code || '').toUpperCase(),
        latitude: lat,
        longitude: lon,
      },
    });
  } catch (e) {
    res.status(502).json({ error: 'Could not work out the place for these coordinates right now. Please try again.' });
  }
});

// Forecast for a chosen date range — GET /api/forecast?lat=..&lon=..&start=..&end=..
app.get('/api/forecast', async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  const { start, end } = req.query;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return res.status(400).json({ error: 'Valid latitude (-90..90) and longitude (-180..180) are required.' });
  }
  if (!start || !isValidDate(start) || !end || !isValidDate(end)) {
    return res.status(400).json({ error: 'Start and end dates are required (YYYY-MM-DD).' });
  }
  if (start > end) return res.status(400).json({ error: 'Start date must be on or before the end date.' });
  if (daysBetween(start, end) > 30) return res.status(400).json({ error: 'Date range is too long — maximum 30 days.' });
  try {
    const daily = await fetchRangeDaily(lat, lon, start, end);
    res.json({ daily });
  } catch (e) {
    if (e.message.includes('16 days ahead')) return res.status(400).json({ error: e.message });
    res.status(502).json({ error: 'Forecast is unavailable right now. Please try again.' });
  }
});

// Location details — second free API integration.
// Nominatim reverse-geocodes the coordinates into a real address, and
// the World Bank API adds facts about that country (capital, population, ...).
// GET /api/location-details?lat=..&lon=..
app.get('/api/location-details', async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return res.status(400).json({ error: 'Valid latitude and longitude are required.' });
  }
  const out = { address: null, country: null, warnings: [] };
  try {
    const nom = await fetchJson(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=10&addressdetails=1`,
      { 'Accept-Language': 'en' }
    );
    out.address = {
      displayName: nom.display_name || '',
      city: nom.address?.city || nom.address?.town || nom.address?.village || nom.address?.county || '',
      state: nom.address?.state || '',
      country: nom.address?.country || '',
      countryCode: (nom.address?.country_code || '').toUpperCase(),
      postcode: nom.address?.postcode || '',
    };
  } catch (e) {
    out.warnings.push('Address lookup (Nominatim) is unavailable right now.');
  }
  const code = out.address?.countryCode;
  if (code) {
    try {
      const wb = await fetchJson(`https://api.worldbank.org/v2/country/${code}?format=json`);
      const info = Array.isArray(wb) ? wb[1]?.[0] : null;
      let population = null;
      try {
        const pop = await fetchJson(`https://api.worldbank.org/v2/country/${code}/indicator/SP.POP.TOTL?format=json&per_page=1`);
        population = Array.isArray(pop) ? pop[1]?.[0]?.value ?? null : null;
      } catch { /* population is extra — country facts still work without it */ }
      if (info) {
        out.country = {
          name: info.name || '',
          capital: info.capitalCity || '',
          population,
          region: info.region?.value || '',
          incomeLevel: info.incomeLevel?.value || '',
        };
      }
    } catch (e) {
      out.warnings.push('Country facts (World Bank) are unavailable right now.');
    }
  }
  if (!out.address && !out.country) {
    return res.status(502).json({ error: 'Location details are unavailable right now. Please try again.' });
  }
  res.json(out);
});

// ---------------------------------------------------------------- CRUD: records
// READ all — GET /api/records
app.get('/api/records', (req, res) => {
  const rows = db.prepare('SELECT * FROM records ORDER BY created_at DESC').all();
  res.json({ records: rows });
});

// READ one — GET /api/records/:id
app.get('/api/records/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM records WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Record not found.' });
  res.json({ record: row });
});

// CREATE — POST /api/records  { location, dateFrom, dateTo, notes? }
// 1) validate input, 2) check the location really exists (Open-Meteo geocoding),
// 3) fetch real temperatures for the date range, 4) save to SQLite.
app.post('/api/records', async (req, res) => {
  const err = validateRecordInput(req.body);
  if (err) return res.status(400).json({ error: err });
  const { location, dateFrom, dateTo, notes = '' } = req.body;
  try {
    const matches = await geocodeLocation(location.trim());
    if (matches.length === 0) {
      return res.status(400).json({ error: `Location "${location.trim()}" was not found. Please check the spelling or pick a suggestion from the search.` });
    }
    const place = matches[0]; // fuzzy match: best result wins
    const temps = await fetchRangeTemps(place.latitude, place.longitude, dateFrom, dateTo);
    const { label } = describeCode(temps.code);
    const now = nowIso();
    const info = db.prepare(
      `INSERT INTO records (location_name, latitude, longitude, country, date_from, date_to,
        avg_temp, min_temp, max_temp, condition, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(place.name, place.latitude, place.longitude, place.country, dateFrom, dateTo,
      temps.avg, temps.min, temps.max, label, String(notes).slice(0, 500), now, now);
    const row = db.prepare('SELECT * FROM records WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json({ record: row, matchedLocation: place, daysCovered: temps.days });
  } catch (e) {
    if (e.message.includes('16 days ahead')) return res.status(400).json({ error: e.message });
    res.status(502).json({ error: 'Could not fetch weather data right now. Please try again.' });
  }
});

// UPDATE — PUT /api/records/:id  (same validation as create)
app.put('/api/records/:id', async (req, res) => {
  const existing = db.prepare('SELECT * FROM records WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Record not found.' });
  const err = validateRecordInput(req.body);
  if (err) return res.status(400).json({ error: err });
  const { location, dateFrom, dateTo, notes = '' } = req.body;
  try {
    const matches = await geocodeLocation(location.trim());
    if (matches.length === 0) {
      return res.status(400).json({ error: `Location "${location.trim()}" was not found. Please check the spelling.` });
    }
    const place = matches[0];
    const temps = await fetchRangeTemps(place.latitude, place.longitude, dateFrom, dateTo);
    const { label } = describeCode(temps.code);
    db.prepare(
      `UPDATE records SET location_name=?, latitude=?, longitude=?, country=?, date_from=?, date_to=?,
        avg_temp=?, min_temp=?, max_temp=?, condition=?, notes=?, updated_at=? WHERE id=?`
    ).run(place.name, place.latitude, place.longitude, place.country, dateFrom, dateTo,
      temps.avg, temps.min, temps.max, label, String(notes).slice(0, 500), nowIso(), req.params.id);
    const row = db.prepare('SELECT * FROM records WHERE id = ?').get(req.params.id);
    res.json({ record: row, matchedLocation: place, daysCovered: temps.days });
  } catch (e) {
    if (e.message.includes('16 days ahead')) return res.status(400).json({ error: e.message });
    res.status(502).json({ error: 'Could not fetch weather data right now. Please try again.' });
  }
});

// DELETE — DELETE /api/records/:id
app.delete('/api/records/:id', (req, res) => {
  const info = db.prepare('DELETE FROM records WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Record not found.' });
  res.json({ deleted: Number(req.params.id) });
});

// ---------------------------------------------------------------- export
function csvEscape(v) {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

// EXPORT JSON — GET /api/records/export/json  (downloads a .json file)
app.get('/api/records/export/json', (req, res) => {
  const rows = db.prepare('SELECT * FROM records ORDER BY created_at DESC').all();
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="weather-records.json"');
  res.send(JSON.stringify({ exportedAt: nowIso(), count: rows.length, records: rows }, null, 2));
});

// EXPORT CSV — GET /api/records/export/csv  (downloads a .csv file)
app.get('/api/records/export/csv', (req, res) => {
  const rows = db.prepare('SELECT * FROM records ORDER BY created_at DESC').all();
  const header = ['id', 'location_name', 'latitude', 'longitude', 'country', 'date_from', 'date_to',
    'avg_temp_c', 'min_temp_c', 'max_temp_c', 'condition', 'notes', 'created_at'];
  const lines = [header.join(',')];
  rows.forEach((r) => {
    lines.push([r.id, r.location_name, r.latitude, r.longitude, r.country, r.date_from, r.date_to,
      r.avg_temp, r.min_temp, r.max_temp, r.condition, r.notes, r.created_at].map(csvEscape).join(','));
  });
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="weather-records.csv"');
  res.send(lines.join('\n'));
});

// ---------------------------------------------------------------- serve frontend (Option A, deployment plan 2026-12-03)
// One Render service serves both: built frontend from frontend/dist + /api.
// Placed AFTER all /api routes and BEFORE the JSON 404 handler, so API
// routes win and unknown /api paths still 404 instead of serving HTML.
app.use(express.static(path.join(__dirname, '../frontend/dist')));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

// 404 + error handler
app.use((req, res) => res.status(404).json({ error: 'Route not found.' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

app.listen(PORT, () => {
  console.log(`Weather App backend running at http://localhost:${PORT}`);
  console.log('Health check: GET /api/health');
});
