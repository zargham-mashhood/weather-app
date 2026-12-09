import { useState } from 'react';
import { CloudSun } from 'lucide-react';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import SearchPanel from './components/SearchPanel.jsx';
import CurrentCard from './components/CurrentCard.jsx';
import ForecastCard from './components/ForecastCard.jsx';
import PlaceCard from './components/PlaceCard.jsx';
import MapCard from './components/MapCard.jsx';
import RecordsSection from './components/RecordsSection.jsx';
import ErrorMessage from './components/ErrorMessage.jsx';
import usePlaceDetails from './hooks/usePlaceDetails.js';
import { getForecastRange, getWeather, reversePlace } from './services/api.js';
import { checkDates } from './utils/dateRules.js';
import { isoDate } from './utils/format.js';

const GEO_ERRORS = {
  1: 'Location access was blocked. Allow it in your browser settings or search for a place instead.',
  2: 'Your device could not work out its location. Try searching for a place instead.',
  3: 'Finding your location took too long. Please try again.',
};

export default function App() {
  const [place, setPlace] = useState(null);
  const [now, setNow] = useState(null); // current weather + time zone
  const [days, setDays] = useState([]);
  const [unit, setUnit] = useState('C');
  const [from, setFrom] = useState(isoDate(1));
  const [to, setTo] = useState(isoDate(5));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { details, error: detailsError } = usePlaceDetails(place);

  async function loadWeather(selected, start = from, end = to) {
    const dateError = checkDates(start, end);
    if (dateError) { setError(dateError); return; }
    setError('');
    setLoading(true);
    try {
      const [current, range] = await Promise.all([
        getWeather(selected.latitude, selected.longitude),
        getForecastRange(selected.latitude, selected.longitude, start, end),
      ]);
      setPlace(selected);
      setNow(current);
      setDays(range.daily);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function changeDates(nextFrom, nextTo) {
    setFrom(nextFrom);
    setTo(nextTo);
    if (place) loadWeather(place, nextFrom, nextTo);
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError('This browser does not support location access. Search for a place instead.');
      return;
    }
    setError('');
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const { place: found } = await reversePlace(coords.latitude, coords.longitude);
          await loadWeather(found || { name: 'My location', country: '', admin: '', latitude: coords.latitude, longitude: coords.longitude });
        } catch (err) {
          setError(err.message);
          setLoading(false);
        }
      },
      (err) => { setError(GEO_ERRORS[err.code] || 'Could not get your location.'); setLoading(false); },
      { timeout: 10000 }
    );
  }

  return (
    <>
      <Header />
      <main className="container">
        <SearchPanel from={from} to={to} onDates={changeDates} onSelect={loadWeather} onError={setError} onLocate={useMyLocation} busy={loading} />
        <ErrorMessage message={error} onDismiss={() => setError('')} />
        {loading && <div className="loading"><span className="spinner" /> Loading weather...</div>}

        {!now && !loading && (
          <section className="card empty">
            <span className="icon-tile tint"><CloudSun size={28} /></span>
            <h3>Check the weather anywhere</h3>
            <p className="muted">Search for a place or use your current location to see today's weather, a forecast for your dates, and details about the place.</p>
          </section>
        )}

        {now && place && (
          <>
            <div className="top-grid">
              <CurrentCard place={place} current={now.current} timezone={now.timezone} unit={unit} onUnit={setUnit} />
              {days.length > 0 && <ForecastCard days={days} unit={unit} from={from} to={to} current={now.current} />}
            </div>
            <div className="two-col">
              <PlaceCard place={place} details={details} error={detailsError} />
              <MapCard place={place} />
            </div>
          </>
        )}

        <RecordsSection defaultLocation={place?.name} defaultStart={from} defaultEnd={to} />
      </main>
      <Footer />
    </>
  );
}
