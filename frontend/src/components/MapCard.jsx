import { useState } from 'react';
import { Map, Plus, Minus, ExternalLink } from 'lucide-react';

export default function MapCard({ place }) {
  const [zoom, setZoom] = useState(12);
  const [layer, setLayer] = useState('mapnik'); // mapnik = streets, cyclemap = terrain
  const { latitude: lat, longitude: lon } = place;

  // Width of the visible area in degrees shrinks by half with every zoom step
  const dLon = 492 / 2 ** zoom;
  const dLat = dLon / 2;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${lon - dLon},${lat - dLat},${lon + dLon},${lat + dLat}&layer=${layer}&marker=${lat},${lon}`;

  return (
    <section className="card">
      <div className="card-head">
        <div className="head-with-icon">
          <span className="icon-tile tint"><Map size={22} /></span>
          <div>
            <h3>Location Map</h3>
            <p className="muted">Interactive pin preview • Zoom {zoom}x</p>
          </div>
        </div>
        <div className="segmented">
          <button className={layer === 'mapnik' ? 'active' : ''} onClick={() => setLayer('mapnik')}>Streets</button>
          <button className={layer === 'cyclemap' ? 'active' : ''} onClick={() => setLayer('cyclemap')}>Terrain</button>
        </div>
      </div>
      <div className="map-frame">
        <iframe title={`Map of ${place.name}`} src={src} loading="lazy" />
        <div className="zoom-buttons">
          <button aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(z + 1, 18))}><Plus size={18} /></button>
          <button aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(z - 1, 3))}><Minus size={18} /></button>
        </div>
        <a className="open-map" href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=${zoom}/${lat}/${lon}`} target="_blank" rel="noreferrer">
          Open Full Map <ExternalLink size={14} />
        </a>
      </div>
    </section>
  );
}
