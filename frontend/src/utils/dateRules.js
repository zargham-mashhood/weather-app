// Mirrors the server-side rules so people get instant feedback
const MAX_RANGE_DAYS = 30;
const MAX_FORECAST_DAYS = 16;
const DAY_MS = 86400000;

const toDay = (str) => new Date(`${str}T00:00:00Z`).getTime();

export function checkDates(start, end) {
  if (!start || !end) return 'Please choose both a start date and an end date.';
  if (start > end) return 'Start date must be on or before the end date.';
  if ((toDay(end) - toDay(start)) / DAY_MS + 1 > MAX_RANGE_DAYS) {
    return `The date range cannot be longer than ${MAX_RANGE_DAYS} days.`;
  }
  const today = new Date().toISOString().slice(0, 10);
  if ((toDay(end) - toDay(today)) / DAY_MS > MAX_FORECAST_DAYS) {
    return `Forecast data is only available up to ${MAX_FORECAST_DAYS} days ahead.`;
  }
  return '';
}
