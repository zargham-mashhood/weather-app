import { Sun, Moon, CloudSun, Cloud, CloudFog, CloudDrizzle, CloudRain, CloudSnow, CloudLightning, Thermometer } from 'lucide-react';

// WMO weather codes used by Open-Meteo, mapped to a label and an icon component
const CODES = [
  [[0], 'Clear Sky', Sun],
  [[1], 'Mainly Clear', Sun],
  [[2], 'Partly Cloudy', CloudSun],
  [[3], 'Overcast', Cloud],
  [[45, 48], 'Fog', CloudFog],
  [[51, 53, 55, 56, 57], 'Drizzle', CloudDrizzle],
  [[61, 80], 'Light Rain', CloudRain],
  [[63, 81], 'Rain', CloudRain],
  [[65, 66, 67, 82], 'Heavy Rain', CloudRain],
  [[71, 73, 75, 77, 85, 86], 'Snow', CloudSnow],
  [[95, 96, 99], 'Thunderstorm', CloudLightning],
];

export function describeWeather(code, isDay = true) {
  const match = CODES.find(([codes]) => codes.includes(code));
  if (!match) return { label: 'Unknown', Icon: Thermometer };
  const [, label, Icon] = match;
  return { label, Icon: code <= 1 && !isDay ? Moon : Icon };
}
