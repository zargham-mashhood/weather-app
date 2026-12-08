// api.js — every call the frontend makes to our own Express backend.
// The backend (port 3001) talks to the free public APIs (Open-Meteo,
// Nominatim, REST Countries), so the browser never needs an API key.

// Search locations by name / town / landmark / postal code.
// Returns up to 5 suggestions, or throws an Error with a friendly message.
export async function searchLocations(query) {
  const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Location search failed.');
  return data.results;
}

// Current weather + 5-day forecast for coordinates.
export async function getWeather(lat, lon) {
  const res = await fetch(`/api/weather?lat=${lat}&lon=${lon}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Weather service is unavailable.');
  return data;
}

// Address + country facts for coordinates (Nominatim + REST Countries).
export async function getLocationDetails(lat, lon) {
  const res = await fetch(`/api/location-details?lat=${lat}&lon=${lon}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Location details are unavailable.');
  return data;
}

// --- Saved records (CRUD) ---
export async function listRecords() {
  const res = await fetch('/api/records');
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not load saved records.');
  return data.records;
}

export async function createRecord(payload) {
  const res = await fetch('/api/records', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not save the record.');
  return data.record;
}

export async function updateRecord(id, payload) {
  const res = await fetch(`/api/records/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not update the record.');
  return data.record;
}

export async function deleteRecord(id) {
  const res = await fetch(`/api/records/${id}`, { method: 'DELETE' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not delete the record.');
  return data;
}

// Download URLs for export (plain links — the browser downloads the file).
export const exportJsonUrl = '/api/records/export/json';
export const exportCsvUrl = '/api/records/export/csv';

// "29.39, 71.68" style input -> { lat, lon } or null.
export function parseCoordinates(text) {
  const m = text.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lon = Number(m[2]);
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  return { lat, lon };
}
