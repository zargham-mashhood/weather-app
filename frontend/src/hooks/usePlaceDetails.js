import { useEffect, useState } from 'react';
import { getLocationDetails } from '../services/api.js';

// Loads address and country facts whenever the selected place changes
export default function usePlaceDetails(place) {
  const [details, setDetails] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!place) return undefined;
    let cancelled = false;
    setDetails(null);
    setError('');
    getLocationDetails(place.latitude, place.longitude)
      .then((data) => !cancelled && setDetails(data))
      .catch((err) => !cancelled && setError(err.message));
    return () => { cancelled = true; };
  }, [place?.latitude, place?.longitude]);

  return { details, error };
}
