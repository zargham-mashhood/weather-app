import { MapPin, Clock, Thermometer, Droplets, Wind } from 'lucide-react';
import { describeWeather } from '../utils/weatherCodes.js';
import { formatTemp, round, placeTime } from '../utils/format.js';

export default function CurrentCard({ place, current, timezone, unit, onUnit }) {
  const { label, Icon } = describeWeather(current.weatherCode, current.isDay);
  return (
    <section className="current-card">
      <div className="cc-top">
        <span className="glass-pill"><MapPin size={14} /> {place.country || 'Location'}</span>
        <div className="unit-toggle" role="group" aria-label="Temperature unit">
          {['C', 'F'].map((u) => (
            <button key={u} className={unit === u ? 'active' : ''} onClick={() => onUnit(u)}>°{u}</button>
          ))}
        </div>
      </div>
      <h2>{place.name}</h2>
      <p className="cc-time"><Clock size={15} /> {placeTime(timezone)}</p>
      <div className="cc-main">
        <span className="icon-tile big"><Icon size={64} strokeWidth={1.6} /></span>
        <div>
          <p className="cc-temp">{formatTemp(current.temperature, unit)}</p>
          <p className="cc-label">{label}</p>
        </div>
      </div>
      <div className="cc-stats">
        <div><span><Thermometer size={15} /> Feels Like</span><strong>{formatTemp(current.feelsLike, unit)}</strong></div>
        <div><span><Droplets size={15} /> Humidity</span><strong>{round(current.humidity)}%</strong></div>
        <div><span><Wind size={15} /> Wind</span><strong>{round(current.windSpeed)} <small>km/h</small></strong></div>
      </div>
    </section>
  );
}
