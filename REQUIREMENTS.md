# Requirements — Weather App (PM Accelerator Technical Assessment)

## Runtime

- **Node.js v22.5 or newer** (tested on **Node v24.22.1**, npm 10.9.4).
  Node 22.5+ is required because the backend uses the built-in **`node:sqlite`** module (no separate database package to install). Check with `node --version`.

## Packages (installed with `npm install` in each folder)

### Backend (`backend/package.json`)
| Package | Version | Purpose |
|---|---|---|
| `express` | ^4.21.2 | HTTP server + REST API routes |
| `cors` | ^2.8.5 | Lets the React dev server (port 5173) call the API (port 3001) |

Database: **SQLite** via Node's built-in `node:sqlite` — no package needed. The database file `backend/weather-app.db` is created automatically on first run (table: `records`).

### Frontend (`frontend/package.json`)
| Package | Version | Purpose |
|---|---|---|
| `react` | ^18.3.1 | UI library |
| `react-dom` | ^18.3.1 | Renders React in the browser |
| `vite` | ^5.4.11 | Dev server + production build |
| `@vitejs/plugin-react` | ^4.3.4 | React support for Vite (dev only) |

## Free APIs used (no key, no signup, no payment)

| API | Used for | Base URL |
|---|---|---|
| **Open-Meteo Geocoding** | Search places by name / landmark / postal code (fuzzy match) | `https://geocoding-api.open-meteo.com/v1/search` |
| **Open-Meteo Forecast** | Current weather + 5-day forecast; future-date temperatures for saved records | `https://api.open-meteo.com/v1/forecast` |
| **Open-Meteo Archive** | Past-date temperatures for saved records | `https://archive-api.open-meteo.com/v1/archive` |
| **Nominatim (OpenStreetMap)** | Reverse geocoding — coordinates → readable address | `https://nominatim.openstreetmap.org/reverse` |
| **World Bank API** | Country facts — capital, population, region, income level | `https://api.worldbank.org/v2/country` |
| **OpenStreetMap embed** | Map shown in the UI (iframe, no key) | `https://www.openstreetmap.org/export/embed.html` |

Notes:
- **REST Countries (v3.1/v5) was tried first and is deprecated** — its API now answers every request with a "version deprecated" error, so it was replaced by the World Bank API.
- Open-Meteo forecast data is available **up to 16 days ahead**; the backend refuses future date ranges beyond that with a clear error.
- Nominatim's usage policy asks for a proper `User-Agent` header — the backend sends `pm-accelerator-weather-app/1.0 (student project; contact: zarghamkhan176@gmail.com)`.

## Ports

- Backend: **http://localhost:3001**
- Frontend dev server: **http://localhost:5173** (proxies `/api` → `http://localhost:3001`)
- Frontend production preview: **http://localhost:4173**

## What is NOT needed

- No API keys, no accounts, no credit card, no paid service.
- No GitHub account needed to run locally (only needed later, to submit the repo link).
- No deployment needed to run locally (a live link is only needed for the assessment submission).
