import { Globe, Building2, Users, Compass, BadgeCheck } from 'lucide-react';
import { flagEmoji, formatCoords, formatPopulation } from '../utils/format.js';

export default function PlaceCard({ place, details, error }) {
  const country = details?.country;
  return (
    <section className="card">
      <div className="card-head">
        <div className="head-with-icon">
          <span className="icon-tile tint"><Globe size={22} /></span>
          <div>
            <h3>Place &amp; Country Details</h3>
            <p className="muted">Verified address, coordinates &amp; country facts</p>
          </div>
        </div>
        <span className="flag" aria-hidden="true">{flagEmoji(place.countryCode)}</span>
      </div>

      {error && <p className="form-error">{error}</p>}
      {!details && !error && <p className="muted">Loading details...</p>}

      {details && (
        <>
          <div className="address-box">
            <div className="address-top">
              <span className="small-label">ADDRESS</span>
              <code>{formatCoords(place.latitude, place.longitude)}</code>
            </div>
            <p>{details.place.displayName}</p>
          </div>
          {country ? (
            <div className="fact-grid">
              <div className="fact"><span className="fact-icon"><Building2 size={18} /></span><div><small>Country &amp; Capital</small><strong>{country.name} • {country.capital}</strong></div></div>
              <div className="fact"><span className="fact-icon green"><Users size={18} /></span><div><small>Population</small><strong>{formatPopulation(country.population)}</strong></div></div>
              <div className="fact"><span className="fact-icon orange"><Compass size={18} /></span><div><small>Region</small><strong>{country.region}</strong></div></div>
              <div className="fact"><span className="fact-icon purple"><BadgeCheck size={18} /></span><div><small>Income Level</small><strong>{country.incomeLevel}</strong></div></div>
            </div>
          ) : <p className="muted">Country facts are not available for this place.</p>}
        </>
      )}
    </section>
  );
}
