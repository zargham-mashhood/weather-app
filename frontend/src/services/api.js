// Thin wrapper around fetch that turns every failure into a readable Error.
// Adapted 9 Dec 2026 to the Weather App backend (server.js): the backend's
// real routes are /api/geocode, /api/weather, /api/location-details,
// /api/reverse, /api/forecast, /api/records (+ /api/records/export/json|csv),
// records use dateFrom/dateTo, and geocode results use name/admin1/country_code.
async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      ...options,
      headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
    });
  } catch (err) {
    throw new Error('Cannot reach the server. Make sure the backend is running and try again.');
  }
  if (res.status === 204) return null;
  let data = null;
  try { data = await res.json(); } catch (err) { /* empty body */ }
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status}).`);
  return data;
}

// Backend geocode rows are { name, country, admin1, country_code, latitude,
// longitude, ... }; the UI needs displayName / admin / countryCode.
function normalizePlace(r) {
  return {
    name: r.name,
    displayName: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
    country: r.country || '',
    admin: r.admin1 || '',
    countryCode: (r.country_code || '').toUpperCase(),
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone || '',
  };
}

export const searchPlaces = async (query) => {
  const data = await request(`/geocode?q=${encodeURIComponent(query)}`);
  return { results: (data.results || []).map(normalizePlace) };
};
export const reversePlace = (lat, lon) => request(`/reverse?lat=${lat}&lon=${lon}`);
export const getWeather = (lat, lon) => request(`/weather?lat=${lat}&lon=${lon}`);
export const getLocationDetails = async (lat, lon) => {
  const data = await request(`/location-details?lat=${lat}&lon=${lon}`);
  // PlaceCard reads details.place.displayName; the backend sends address.displayName.
  return { ...data, place: { displayName: data.address?.displayName || '' } };
};

export const listRecords = () => request('/records');
// The form sends { location, startDate, endDate, notes }; the backend
// validates { location, dateFrom, dateTo, notes }.
const toBackendRecord = (payload) => ({
  location: payload.location,
  dateFrom: payload.startDate || payload.dateFrom,
  dateTo: payload.endDate || payload.dateTo,
  notes: payload.notes || '',
});
export const createRecord = (payload) => request('/records', { method: 'POST', body: JSON.stringify(toBackendRecord(payload)) });
export const updateRecord = (id, payload) => request(`/records/${id}`, { method: 'PUT', body: JSON.stringify(toBackendRecord(payload)) });
export const deleteRecord = (id) => request(`/records/${id}`, { method: 'DELETE' });
export const exportUrl = (format) => `/api/records/export/${format === 'csv' ? 'csv' : 'json'}`;
export const getForecastRange = (lat, lon, start, end) => request(`/forecast?lat=${lat}&lon=${lon}&start=${start}&end=${end}`);
