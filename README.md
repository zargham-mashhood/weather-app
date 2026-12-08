# Weather App — PM Accelerator Technical Assessment

**Built by Zargham Khan** — Technical Assessment for the AI Engineer Intern role, PM Accelerator.
Full Stack (Frontend #1 + Backend #2). All weather data is **live** from free public APIs — no API key, no signup, no invented data.

## What the app does

- **Search any place** by city/town, landmark, postal code, or GPS coordinates (`29.39, 71.68`), or use the browser's **"Use my location"** button.
- **Current weather** (temperature, feels-like, humidity, wind, condition with icon) + a **5-day forecast** with daily min/max and rain chance.
- **Location details** from a second set of free APIs: a real street address (Nominatim / OpenStreetMap), country facts such as capital, population, region and income level (World Bank API), plus an embedded OpenStreetMap map.
- **Saved weather records (full CRUD)** stored in a SQLite database: save a location + date range, and the backend fetches the real temperatures for those dates (past dates from the Open-Meteo Archive API, future dates up to 16 days ahead from the Forecast API). List, edit and delete records.
- **Export** saved records as **JSON** or **CSV** (one-click download).
- **Error handling:** "city not found", invalid coordinates, bad date ranges, and API outages all show a clear message instead of crashing.
- **About PM Accelerator** section in the app, and the builder's name (Zargham Khan) in the header.
- **Responsive:** desktop, tablet and phone layouts.

## Approach overview

The app is split into two parts that run side by side:

1. **Frontend (`frontend/`)** — React 18 + Vite. It only renders the UI and calls our own backend (`/api/...`). In development, Vite proxies `/api` to the backend on port 3001, so the browser never talks to the weather APIs directly and never needs a key.
2. **Backend (`backend/`)** — Node.js + Express REST API on port 3001, with a SQLite database file (`weather-app.db`, created automatically by `node:sqlite` — Node's built-in SQLite, no extra package). The backend is the only part that calls the outside world:
   - **Open-Meteo** (geocoding, current weather, 5-day forecast, archive temperatures) — the weather source.
   - **Nominatim (OpenStreetMap)** — turns coordinates into a readable address.
   - **World Bank API** — country facts (capital, population, region, income level).
   - **Note:** REST Countries (v3.1) was tried first and is **deprecated** (it returns a "version deprecated" error), so the World Bank API is used instead.

**Request flow (example — searching Lahore):**
User types "Lahore" → React calls `GET /api/geocode?q=Lahore` → Express calls Open-Meteo Geocoding → returns matches → user picks one → React calls `GET /api/weather?lat=31.55&lon=74.35` → Express calls Open-Meteo Forecast → returns current weather + 5-day forecast → React renders it. Saving a record adds a SQLite write after the same geocoding check + a temperature fetch for the chosen dates.

**Validation (backend, enforced on both Create and Update):**
location must exist (Open-Meteo geocoding fuzzy match — "Bahawalpr" still finds Bahawalpur); dates must be valid `YYYY-MM-DD`; start date ≤ end date; range ≤ 30 days; forecast part of a range must be within 16 days ahead (Open-Meteo limit). Any failure returns HTTP 400 with a plain message.

## How to run

Requirements: **Node.js 22.5+** (tested on Node v24; `node:sqlite` is built in, nothing else to install for the database). No accounts, no API keys.

```bash
# 1. Backend (terminal 1)
cd backend
npm install
npm start
# -> http://localhost:3001  (check: GET /api/health)

# 2. Frontend (terminal 2)
cd frontend
npm install
npm run dev
# -> http://localhost:5173
```

Production build of the frontend: `cd frontend && npm run build` then `npm run preview` (serves the built app on port 4173).

## API endpoints (backend, port 3001)

| Method | Endpoint | What it does |
|---|---|---|
| GET | `/api/health` | Server status + record count |
| GET | `/api/geocode?q=Lahore` | Search places (name / landmark / postal code), up to 5 matches |
| GET | `/api/weather?lat=..&lon=..` | Current weather + 5-day forecast |
| GET | `/api/location-details?lat=..&lon=..` | Address (Nominatim) + country facts (World Bank) |
| GET | `/api/records` | List all saved records |
| GET | `/api/records/:id` | One record |
| POST | `/api/records` | Create a record `{ location, dateFrom, dateTo, notes? }` |
| PUT | `/api/records/:id` | Update a record (same validation as create) |
| DELETE | `/api/records/:id` | Delete a record |
| GET | `/api/records/export/json` | Download all records as JSON |
| GET | `/api/records/export/csv` | Download all records as CSV |

## Project structure

```
weather-app/
├── README.md                  # this file
├── REQUIREMENTS.md            # Node version, packages, APIs
├── EXPLANATION-URDU.md        # full explanation in Roman Urdu + demo-video script
├── weather-app-explanation-urdu.pdf
├── backend/
│   ├── package.json           # express, cors
│   ├── server.js              # all routes, validation, API calls
│   └── db.js                  # SQLite setup (records table)
└── frontend/
    ├── package.json           # react, vite
    ├── vite.config.js         # dev server + /api proxy to :3001
    ├── index.html
    └── src/
        ├── main.jsx           # React entry point
        ├── App.jsx            # whole UI: search, weather, forecast, details, records
        ├── App.css            # responsive styling
        └── api.js             # all backend calls in one place
```

## Assumptions

- All temperatures are in **°C**; dates are `YYYY-MM-DD`; times use the location's own timezone (`timezone=auto`).
- Open-Meteo forecast data is available only **16 days ahead**; past weather comes from the Archive API (data from 1940 onwards).
- The "best match" from geocoding is used when saving a record (fuzzy match — a small spelling mistake still finds the place). If nothing matches, saving is refused with a clear error.
- The app is built to run locally (both servers on `localhost`). For the assessment submission it still needs a **public GitHub repo + a live deployed link** (e.g. Vercel for the frontend, Render/Railway for the backend) — deployment is not part of this local build.
- No user accounts or login: the assessment does not ask for one.

## Features checklist (against the assessment)

- [x] Frontend #1: React app, responsive, search by city / zip / coordinates / landmark, current location, current weather with icons, 5-day forecast, error handling, builder's name + PM Accelerator description in the UI.
- [x] Backend #2: Node.js + Express, SQLite persistence, full CRUD with date-range + location validation, RESTful APIs, extra API integration (Nominatim + World Bank), data export (JSON + CSV).
- [x] Real API data only (Open-Meteo); nothing hardcoded or invented.
- [x] Brief README (this file) + requirements file (`REQUIREMENTS.md`).

## Verified (3 Dec 2026, local run)

Backend + frontend installed and started; live search for Bahawalpur/Lahore returned real weather (Bahawalpur 15.4°C, clear sky); 5-day forecast shown; fake city correctly returned "not found"; a past-range record (Bahawalpur 25–28 Nov, avg 20.5°C) and a future-range record (Lahore 4–6 Dec, avg 14.9°C) were created, listed, updated (to Multan), exported as JSON + CSV, then deleted; all validation errors (bad dates, 40-day range, fake location, bad coordinates) returned the right 400 messages. Frontend production build succeeded and the dev-server proxy served `/api` correctly.
