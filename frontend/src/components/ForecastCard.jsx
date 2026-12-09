import { Droplet } from 'lucide-react';
import { describeWeather } from '../utils/weatherCodes.js';
import { formatTemp, round, shortDate, weekdayName, uvLabel } from '../utils/format.js';

export default function ForecastCard({ days, unit, from, to, current }) {
  const lowest = Math.min(...days.map((d) => d.tempMin));
  const highest = Math.max(...days.map((d) => d.tempMax));
  const span = Math.max(highest - lowest, 1);

  return (
    <section className="card forecast-card">
      <div className="card-head">
        <div>
          <h3>{days.length}-Day Forecast</h3>
          <p className="muted">Daily min/max temperatures &amp; chance of precipitation</p>
        </div>
        <span className="pill">{from} — {to}</span>
      </div>

      <ul className="day-grid">
        {days.map((day, i) => {
          const { label, Icon } = describeWeather(day.weatherCode);
          return (
            <li key={day.date} className={i === 0 ? 'day active' : 'day'}>
              <strong>{weekdayName(day.date)}</strong>
              <span className="muted">{shortDate(day.date)}</span>
              <span className="icon-tile"><Icon size={28} strokeWidth={1.6} /></span>
              <span className="day-label">{label}</span>
              <span className="rain-pill"><Droplet size={12} /> {day.rainChance === null ? '--' : `${day.rainChance}%`}</span>
              <div className="range">
                <span className="muted">{formatTemp(day.tempMin, unit)}</span>
                <strong>{formatTemp(day.tempMax, unit)}</strong>
              </div>
              <div className="bar">
                <i style={{ left: `${((day.tempMin - lowest) / span) * 100}%`, width: `${Math.max(((day.tempMax - day.tempMin) / span) * 100, 12)}%` }} />
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mini-stats">
        <div><span>UV Index</span><strong>{uvLabel(current.uvIndex)}</strong></div>
        <div><span>Visibility</span><strong>{current.visibility == null ? 'N/A' : `${round(current.visibility / 1000)} km`}</strong></div>
        <div><span>Pressure</span><strong>{round(current.pressure)} hPa</strong></div>
      </div>
    </section>
  );
}
