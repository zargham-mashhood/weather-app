export const round = (n) => (n === null || n === undefined ? '--' : Math.round(n));

export const toUnit = (celsius, unit) => (celsius === null || celsius === undefined ? null : unit === 'F' ? (celsius * 9) / 5 + 32 : celsius);
export const formatTemp = (celsius, unit) => `${round(toUnit(celsius, unit))}°`;

export function shortDate(dateStr) {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function weekdayName(dateStr) {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short' });
}

// Local calendar date as YYYY-MM-DD, moved by a number of days
export function isoDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function flagEmoji(code) {
  if (!code || code.length !== 2) return '';
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 127397 + c.charCodeAt(0)));
}

export function formatPopulation(n) {
  if (n === null || n === undefined) return 'N/A';
  return n >= 1e6 ? `${(n / 1e6).toFixed(1)} Million` : n.toLocaleString('en-US');
}

export function formatCoords(lat, lon) {
  return `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(4)}° ${lon >= 0 ? 'E' : 'W'}`;
}

export function placeTime(timeZone) {
  try {
    return new Date().toLocaleString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short', timeZone,
    });
  } catch (err) {
    return '';
  }
}

export function uvLabel(uv) {
  if (uv === null || uv === undefined) return 'N/A';
  const level = uv < 3 ? 'Low' : uv < 6 ? 'Moderate' : uv < 8 ? 'High' : uv < 11 ? 'Very High' : 'Extreme';
  return `${Math.round(uv)} (${level})`;
}
