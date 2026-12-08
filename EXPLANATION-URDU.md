# Weather App — Mukammal Explanation (Roman Urdu)

**Banane wala:** Zargham Khan (BS Software Engineering, 6th semester, Islamia University of Bahawalpur)
**Kis liye:** PM Accelerator AI Engineer Intern — Technical Assessment (Full Stack: Frontend #1 + Backend #2)
**Deadline:** 9 December 2026 (dono parts karne par 12 December tak)
**Location:** `weather-app/` folder

---

## 1. Ye app kya hai? (ek line mein)

Ye ek weather app hai jo **asal (live) mausam** dikhati hai — koi nakli ya pehle se likha hua data nahi. Aap kisi bhi sheher ka naam likhein, to app internet se us waqt ka asal mausam aur agle 5 din ki forecast le kar dikhati hai. Is ke saath aap mausam ke record **save, dekh, edit, delete aur download (JSON/CSV)** bhi kar sakte hain.

---

## 2. App kaise kaam karti hai? (overall flow)

App ke **do hisse** hain jo side by side chalte hain:

```
Aap (browser)  →  Frontend (React, port 5173)  →  Backend (Express, port 3001)
                                                            ↓
                                              SQLite database (records save hote hain)
                                                            ↓
                                              Free APIs (Open-Meteo, Nominatim, World Bank)
```

**Seedha matlab:**

1. Aap browser mein app kholte hain — jo dikhta hai wo **Frontend** hai (React).
2. Frontend khud mausam nahi janta — wo **Backend** se poochta hai (`/api/...`).
3. Backend internet par **Open-Meteo** (free weather API) se asal mausam le kar wapas bhejta hai.
4. Jab aap koi record save karte hain, to Backend use **SQLite database** file mein save kar deta hai.

**Misal — "Lahore" search karna:**

1. Aap search box mein "Lahore" likhte hain.
2. Frontend Backend ko kehta hai: `GET /api/geocode?q=Lahore`
3. Backend Open-Meteo Geocoding API se poochta hai — "Lahore kahan hai?"
4. Open-Meteo jawab deta hai: Lahore, Punjab, Pakistan — latitude 31.558, longitude 74.35.
5. Aap us par click karte hain, to Frontend kehta hai: `GET /api/weather?lat=31.55&lon=74.35`
6. Backend Open-Meteo Forecast API se mausam le kar bhejta hai: abhi 15°C, halke badal, agle 5 din ka forecast.
7. Frontend ye sab screen par dikha deta hai.

**Ahem baat:** Browser kabhi seedha Open-Meteo se baat nahi karta — sab kuch Backend ke zariye hota hai. Isi liye **koi API key nahi chahiye** aur key kahin save bhi nahi hai.

---

## 3. File by file explanation

### 3.1 Backend — `backend/package.json`

Ye file batati hai ke Backend ko kin packages ki zaroorat hai:

- **express** — web server banane ke liye (routes, request/response).
- **cors** — Frontend (port 5173) ko Backend (port 3001) se baat karne ki ijazat deta hai. Warna browser rok deta hai (CORS error).
- `"start": "node server.js"` — `npm start` likhne par server chalta hai.
- `"engines": node >= 22.5` — is version se neeche Node par database nahi chalega.

### 3.2 Backend — `backend/db.js` (database)

Ye file **SQLite database** banati hai. SQLite ek chhoti si database hai jo ek file (`weather-app.db`) mein rehti hai — is ke liye alag se koi database server install nahi karna parta.

- `node:sqlite` — Node.js ka built-in module hai (Node 22.5+ mein aata hai), is liye koi extra package install nahi karna para.
- Sirf **ek table** hai: `records`. Is ke columns hain:
  - `id` — har record ka number (khud barhta hai)
  - `location_name`, `latitude`, `longitude`, `country` — jagah ki maloomat
  - `date_from`, `date_to` — date range
  - `avg_temp`, `min_temp`, `max_temp` — us range ka ausat, kam se kam aur zyada se zyada temperature
  - `condition` — mausam kaisa tha (jaise "Clear sky", "Rain")
  - `notes` — aap ka apna note
  - `created_at`, `updated_at` — kab banaya / kab change kiya
- File pehli dafa server chalte hi khud ban jati hai — aap ko kuch nahi karna.

### 3.3 Backend — `backend/server.js` (sab se ahem file)

Ye poora Backend hai. Is ke hisse:

**a) WMO weather codes table (`WMO`)**

Open-Meteo temperature ke saath ek number bhejta hai — jaise `0` ka matlab "Clear sky", `61` ka matlab "Slight rain", `95` ka matlab "Thunderstorm". Ye table number ko lafzon + emoji mein badalta hai (☀️ 🌧️ ⛈️). Function `describeCode(code)` ye kaam karta hai.

**b) Helper functions**

- `todayStr()` — aaj ki date `YYYY-MM-DD` format mein deti hai.
- `isValidDate(s)` — check karti hai ke date sahi format mein hai ya nahi.
- `daysBetween(a, b)` — do dates ke beech kitne din hain.
- `fetchJson(url)` — kisi bhi bahar wali API se data mangwane ke liye. Har request ke saath `User-Agent` header bhejta hai (Nominatim ki shart hai).

**c) `geocodeLocation(query)` — jagah dhoondna**

- Open-Meteo Geocoding API ko naam bhejta hai.
- Ye API **fuzzy match** karti hai — matlab halki spelling ghalti par bhi jagah mil jati hai ("Bahawalpr" likhne par bhi Bahawalpur mil jata hai).
- Naam, sheher, landmark ya postal code (jaise `63100`) — sab chalta hai.
- Kuch na mile to khali list wapas aati hai — phir Backend "not found" error deta hai.

**d) `fetchRangeTemps(lat, lon, from, to)` — date range ka temperature nikalna**

Ye record save karte waqt use hota hai. Teen cases hain:

1. **Poori range guzre hue dinon ki hai** (jaise 25–28 Nov) → **Archive API** se data aata hai (Open-Meteo ke paas 1940 se data hai).
2. **Poori range aane wale dinon ki hai** (jaise 4–6 Dec) → **Forecast API** se data aata hai. Sirf **16 din aage tak** forecast milti hai — is se aage ki date ho to error de deta hai.
3. **Range aadhi guzri, aadhi aane wali** (jaise 1–5 Dec) → dono APIs se data le kar jor deta hai.

Phir hisab lagata hai: **avg** (rozana ausat ka ausat), **min** (sab se kam), **max** (sab se zyada), aur sab se zyada baar aaya hua weather code = us range ki **condition**.

**e) `validateRecordInput(body)` — validation (Create aur Update dono ke liye)**

Record save karne se pehle ye checks hoti hain:

| Check | Rule | Ghalat ho to |
|---|---|---|
| Location | kam se kam 2 harf hon | "Location is required" |
| Dates | sahi format `YYYY-MM-DD` hon | "not a valid date" |
| Start ≤ End | shuru ki date aakhir se pehle ya barabar ho | "Start date must be on or before the end date" |
| Range | zyada se zyada **30 din** | "Date range is too long" |

**f) Routes (API endpoints) — ek ek kar ke**

| Route | Kya karta hai |
|---|---|
| `GET /api/health` | Batata hai server chal raha hai ya nahi + kitne records hain |
| `GET /api/geocode?q=Lahore` | Jagah search karta hai, 5 tak suggestions deta hai |
| `GET /api/weather?lat=..&lon=..` | Abhi ka mausam + 5 din ki forecast deta hai |
| `GET /api/location-details?lat=..&lon=..` | Pata (Nominatim) + mulk ki maloomat (World Bank) deta hai |
| `GET /api/records` | Saare save kiye hue records dikhata hai (naye pehle) |
| `GET /api/records/:id` | Ek record dikhata hai |
| `POST /api/records` | **Create** — naya record banata hai (neeche flow dekhein) |
| `PUT /api/records/:id` | **Update** — record badalta hai (Create wali hi validation) |
| `DELETE /api/records/:id` | **Delete** — record mita deta hai |
| `GET /api/records/export/json` | Saare records JSON file ke tor par download karwata hai |
| `GET /api/records/export/csv` | Saare records CSV file (Excel mein khulne wali) ke tor par download karwata hai |

**g) `POST /api/records` ka mukammal flow (Create)**

1. Validation chalti hai (upar wali table).
2. Location ki **asliyat check** hoti hai: Open-Meteo geocoding se poochta hai — agar jagah mili hi nahi to **400 error**: "Location was not found. Please check the spelling."
3. Date range ka **asal temperature** nikala jata hai (`fetchRangeTemps`).
4. Sab kuch **SQLite** mein save ho jata hai.
5. Jawab mein bana hua record + mili hui jagah + kitne din cover hue — wapas bhejta hai.

**h) `GET /api/location-details` — doosri APIs ka istemal**

Ye assessment ki "extra API integration" wali shart poori karta hai:

1. **Nominatim (OpenStreetMap)** se coordinates ka asal pata milta hai — jaise "Bahawalpur City Tehsil, Bahawalpur District, Punjab, Pakistan".
2. Mulk ka code (jaise `PK`) milne par **World Bank API** se mulk ki maloomat aati hai: naam, capital (Islamabad), aabadi (255,219,554), region, income level.
3. Agar ek API band ho to doosri ki maloomat phir bhi dikhti hai + warning likha aata hai. App crash nahi hoti.

**Ahem note:** Pehle **REST Countries** API use ki thi, lekin wo **band (deprecated)** ho chuki hai — har request par "version deprecated" ka error deti hai. Is liye us ki jagah **World Bank API** use ki gayi, jo theek se kaam karti hai.

**i) CSV export kaise banta hai**

`csvEscape` function har value ko check karta hai — agar value mein comma ya quotes hon to use quotes mein lapet deta hai, taake CSV kharab na ho. Pehli line header hoti hai (`id,location_name,latitude,...`), phir har record ek line.

### 3.4 Frontend — `frontend/package.json`

- **react / react-dom** — UI banane ke liye.
- **vite** — dev server + production build ke liye (bohat tez hai).
- `@vitejs/plugin-react` — Vite ko React samjhane ke liye.
- `"dev": "vite"` — `npm run dev` se app `http://localhost:5173` par chalti hai.
- `"build": "vite build"` — production wali file banata hai (`dist/` folder).

### 3.5 Frontend — `frontend/vite.config.js`

- Dev server **port 5173** par chalta hai.
- **Proxy:** Frontend mein jo bhi request `/api/...` se shuru hoti hai, Vite use chupke se Backend (`http://localhost:3001`) ko bhej deta hai. Is se Frontend ke code mein sirf `/api/records` likhna parta hai — alag port ya poora URL likhne ki zaroorat nahi. Yehi wajah hai ke browser ko kabhi pata hi nahi chalta ke peeche kaun si API hai.

### 3.6 Frontend — `frontend/index.html`

Browser mein khulne wala pehla page. Sirf ek khali `<div id="root">` hota hai — React is ke andar poori app bana deta hai. Title hai: "Weather App — Zargham Khan | PM Accelerator".

### 3.7 Frontend — `frontend/src/main.jsx`

App ka starting point. `ReactDOM.createRoot` se React ko `#root` div se jorta hai aur `App` component chalata hai. `App.css` bhi yahin se load hoti hai.

### 3.8 Frontend — `frontend/src/api.js`

Frontend ke **saare Backend calls ek jagah** hain — taake code saaf rahe:

- `searchLocations(query)` → `GET /api/geocode`
- `getWeather(lat, lon)` → `GET /api/weather`
- `getLocationDetails(lat, lon)` → `GET /api/location-details`
- `listRecords()` → `GET /api/records`
- `createRecord(payload)` → `POST /api/records`
- `updateRecord(id, payload)` → `PUT /api/records/:id`
- `deleteRecord(id)` → `DELETE /api/records/:id`
- `exportJsonUrl` / `exportCsvUrl` → download links
- `parseCoordinates(text)` → `"29.39, 71.68"` jaisi input ko latitude/longitude mein badalta hai. Ghalat numbers (jaise latitude 999) hon to `null` deta hai.

Har function mein: agar Backend error de to us ka message seedha user ko dikhaya jata hai (throw Error).

### 3.9 Frontend — `frontend/src/App.jsx` (poori UI)

Ye ek hi file mein poori app hai. Is ke hisse:

**Header** — "🌤️ Weather App" + "Built by **Zargham Khan** — Technical Assessment, PM Accelerator AI Engineer Intern".

**Search section**

- Input box: sheher, landmark, postal code ya coordinates likhein.
- Type karte hi **live suggestions** aati hain (2 harf ke baad).
- **Search button** — behtareen match khud chun leta hai; agar kuch na mile to error: "was not found. Please check the spelling".
- **"📍 Use my location" button** — browser se aap ki asal location mangta hai (permission chahiye). Agar aap mana kar dein to saaf message aata hai.
- Coordinates likhne par (jaise `29.39, 71.68`) seedha un coordinates ka mausam dikhata hai.

**Current weather + 5-day forecast section**

- Bara temperature, icon, condition, "feels like", humidity, wind speed, local time, timezone.
- **5-day forecast:** har din ka card — din ka naam, date, icon, condition, max/min temperature, baarish ka chance (%).

**About this place section**

- Nominatim se asal pata, World Bank se mulk ki maloomat (capital, aabadi, region, income level).
- **OpenStreetMap ka map** (iframe) — us jagah par marker ke saath. Is ke liye koi key nahi chahiye.

**Save record form (Create)**

- Location (jo jagah search ki, wo khud bhari hoti hai), From date, To date, Notes.
- **Save** dabate hi Backend validation + temperature fetch + SQLite save hota hai, aur neeche list mein record aa jata hai.

**Saved records table (Read / Update / Delete + Export)**

- Har record: number, jagah, dates, avg/min/max temperature, condition, notes.
- **Edit** — record ka data upar wale form mein aa jata hai; badal kar "Update record" dabayein.
- **Delete** — pehle confirm poochta hai ("Delete this saved record?"), phir mitata hai.
- **Export JSON / CSV** — button dabate hi file download ho jati hai.

**About PM Accelerator section**

- Likha hai ke Product Manager Accelerator kya hai: product managers ki global community aur training program; AI PM Bootcamp aur interview coaching; head coach Dr. Nancy Li; 2,000+ graduates; alumni Google, Amazon, Microsoft, Meta, Apple mein; 96% students ki interview confidence barhi; non-profit PMA KIDS bhi chalate hain.
- Source neeche likha hai: official website pmaccelerator.io (LinkedIn page sign-in ke baghair nahi khulti, is liye website se facts liye gaye).

**Error / success messages**

- Har ghalti (sheher na mile, API band ho, date ghalat ho) laal box mein saaf lafzon mein dikhti hai.
- Kamyabi (record save/update/delete) hare box mein dikhti hai.

### 3.10 Frontend — `frontend/src/App.css`

Poori styling — responsive:

- **Desktop:** 5 forecast cards ek line mein.
- **Tablet (760px se kam):** 3 cards ek line mein.
- **Phone (480px se kam):** 2 cards, search button poori chaurai par.
- Records wali table phone par side-scroll ho jati hai (kharab nahi hoti).

### 3.11 `README.md` aur `REQUIREMENTS.md`

- **README.md** — assessment ke hisab se: approach overview, chalane ke tareeqe, assumptions, features checklist, API endpoints ki table. Ye submission mein chahiye (Lin ki email ke mutabiq README mein approach, setup/run, assumptions aur features hone chahiye).
- **REQUIREMENTS.md** — Node version, har package ka naam aur kaam, har API ka naam aur kaam.

---

## 4. Features ka flow (step by step)

### 4.1 Search + mausam dekhna

1. "Lahore" likhein → suggestions mein "Lahore, Punjab — Pakistan" aaye ga.
2. Click karein → abhi ka mausam + 5 din ki forecast aa jaye gi.
3. Neeche "About this place" mein pata, mulk ki maloomat aur map dikhe ga.

### 4.2 Record save karna

1. Koi jagah search karein (jaise Bahawalpur).
2. Form mein From: `2026-11-25`, To: `2026-11-28`, Notes: "test" likhein.
3. Save dabayein → Backend check kare ga: jagah asal hai? dates theek hain? range 30 din se zyada to nahi?
4. Phir asal temperature nikal kar save kare ga: "Saved: Bahawalpur (2026-11-25 to 2026-11-28), avg 20.5°C."

### 4.3 Record edit karna

1. Table mein **Edit** dabayein → data form mein aa jaye ga.
2. Date ya jagah badal kar **Update record** dabayein → Backend dobara validation + naya temperature nikal kar save kare ga.

### 4.4 Record delete karna

Table mein **Delete** dabayein → confirm karein → record mit jaye ga.

### 4.5 Export karna

**Export JSON** ya **Export CSV** dabayein → file download ho jaye gi. CSV Excel mein bhi khul jati hai.

### 4.6 Error handling (ghalti par kya hota hai)

| Ghalti | App kya dikhati hai |
|---|---|
| Ghalat sheher ("Xyzabcqqq") | "Location was not found. Please check the spelling." |
| Khali search | "Please type a city, town, postal code or coordinates first." |
| Location permission mana kar di | "Location permission was denied… type a city name instead." |
| Start date, end date se baad ki | "Start date must be on or before the end date." |
| Range 30 din se zyada | "Date range is too long — maximum 30 days." |
| Forecast 16 din se aage | "Forecast data is only available up to 16 days ahead." |
| Weather API band ho | "Weather service is unavailable right now. Please try again." |

---

## 5. APIs — konsi, kyun, aur key kyun nahi chahiye

| API | Kaam | Key? |
|---|---|---|
| Open-Meteo Geocoding | Jagah dhoondna | Nahi — free hai |
| Open-Meteo Forecast | Abhi ka mausam + 5 din forecast + aane wale dinon ka temperature | Nahi |
| Open-Meteo Archive | Guzre hue dinon ka temperature | Nahi |
| Nominatim (OpenStreetMap) | Coordinates se pata nikalna | Nahi (sirf User-Agent header chahiye) |
| World Bank API | Mulk ki maloomat | Nahi |
| OpenStreetMap embed | Map dikhana | Nahi |

**REST Countries ke baare mein:** Pehle yehi use karne ki koshish ki thi, lekin wo API **deprecated (band)** ho chuki hai — har request par "This API version has been deprecated" ka error deti hai. Is liye us ki jagah **World Bank API** use ki gayi hai.

---

## 6. App kaise chalani hai (step by step)

**Zaroorat:** Node.js version 22.5 ya us se upar. Check karne ke liye: `node --version`

**Terminal 1 — Backend:**

```bash
cd weather-app/backend
npm install
npm start
```

Agar theek chale to likha aaye ga: `Weather App backend running at http://localhost:3001`

**Terminal 2 — Frontend:**

```bash
cd weather-app/frontend
npm install
npm run dev
```

Phir browser mein kholein: **http://localhost:5173**

**Band karne ke liye:** dono terminals mein `Ctrl + C` dabayein.

**Production build (agar chahiye):**

```bash
cd weather-app/frontend
npm run build
npm run preview
```

Ye `http://localhost:4173` par chalega.

---

## 7. Test results (3 Dec 2026 — verify kiya gaya)

Ye sab asal mein chala kar check kiya gaya hai:

- ✅ Backend start hua, `/api/health` ne `{"status":"ok"}` diya.
- ✅ Bahawalpur search kiya — asal data mila: **15.4°C, Clear sky**, humidity 75%, wind 6.4 km/h.
- ✅ 5-day forecast dikhi (3 Dec: Overcast 25.5°/13.3°, 4 Dec: Light drizzle…).
- ✅ Ghalat sheher "Xyzabcqqq" par "not found" error aaya.
- ✅ Location details: "Bahawalpur City Tehsil, Bahawalpur District, Punjab, Pakistan" + Pakistan, capital Islamabad, aabadi 255,219,554.
- ✅ Record banaya (past range): Bahawalpur 25–28 Nov → **avg 20.5°C, min 12.5°C, max 29.1°C, Clear sky**.
- ✅ Record banaya (future range): Lahore 4–6 Dec → **avg 14.9°C, min 11.5°C, max 20°C, Partly cloudy**.
- ✅ Ghalat inputs par sahi 400 errors aaye (fake city, ulta date range, 40 din ki range).
- ✅ Record update kiya (Bahawalpur → Multan, nayi dates) — **avg 21.6°C, Overcast**.
- ✅ CSV export: sahi header + dono records. JSON export: sahi format.
- ✅ Dono records delete kiye — list khali ho gayi. Dobara delete par 404 aaya.
- ✅ Ghalat coordinates (`lat=999`) par 400 error aaya.
- ✅ Frontend production build kamyab (32 modules, 1.12s).
- ✅ Dev server par page khula aur `/api` proxy ne Backend se data dilaya.
- ✅ Test records delete kar diye gaye — database khali hai, taake aap saaf shuruaat karein.

---

## 8. Demo video script (1–2 minute — kya bolna hai)

Demo video mein screen record karte hue ye bolna hai (simple English mein, aahista):

> "Hello, my name is Zargham Khan. This is my weather app for the PM Accelerator technical assessment. I built the full stack — frontend and backend."

*(Search box mein "Lahore" likhein, suggestion par click karein)*

> "Here I can search any city. I type Lahore, and it shows the live weather — right now it is 15 degrees, clear sky — and a five-day forecast, with minimum and maximum temperatures."

*(Neeche scroll karein — About this place + map dikhayein)*

> "It also shows the address and country facts, from OpenStreetMap and the World Bank API, and a map of the location."

*(Save record form mein dates bharein aur Save dabayein)*

> "I can also save a weather record. I pick a date range, and the backend checks the place, fetches the real temperatures from Open-Meteo, and saves it in a SQLite database."

*(Records table dikhayein, phir Export CSV dabayein)*

> "Here are my saved records. I can edit them, delete them, and export them as JSON or CSV."

*(Code editor mein server.js dikhayein — thora sa scroll karein)*

> "The backend is Node.js with Express. The frontend is React with Vite. The weather data comes from the free Open-Meteo API — no API key needed. The code and setup instructions are in the README file in the GitHub repository. Thank you."

**Video banane ke tareeqe:**

- Screen recording ke liye OBS Studio (free) ya phone se laptop ki screen record kar lein.
- Pehle ek dafa practice kar lein — poori video **1 se 2 minute** ki honi chahiye.
- Sirf wohi bole jo upar likha hai — jo code samajh na aaye, us par zyada der na rukein.

---

## 9. Submission ke liye baaki steps (ye abhi nahi hue)

Ye kaam **submit karne se pehle** karne honge — in ke liye aap ki zaroorat pare gi:

1. **GitHub repo banana** — GitHub par naya **public** repo banayein (jaise `weather-app`), aur is `weather-app/` folder ka saara code us mein push karein. (Is ke liye GitHub account + git chahiye.)
2. **Live deploy karna** — Frontend Vercel ya Netlify par, Backend Render ya Railway par deploy karein (free tier). Phir live link mile ga.
3. **Email bhejna** — `team@pmaccelerator.io` ko reply karein: GitHub repo ka link + live deployed link. README mein approach, setup, assumptions aur features pehle se likhe hain.
4. **Demo video** — upar wala script use kar ke 1–2 minute ki video banayein aur us ka link (Google Drive / YouTube / Vimeo) bhi email mein dein.

**Yaad rakhein:** Assessment mein likha hai — "AI tools are allowed… but make sure you understand the code you submit." Is liye ye document parh lein aur code ko samajh lein, taake interview mein koi bhi sawaal aaye to jawab de sakein.

---

## 10. Ahem files ki list (ek nazar mein)

| File | Kaam |
|---|---|
| `backend/package.json` | Backend ke packages (express, cors) |
| `backend/db.js` | SQLite database + records table |
| `backend/server.js` | Saara Backend — routes, validation, APIs |
| `frontend/package.json` | Frontend ke packages (react, vite) |
| `frontend/vite.config.js` | Dev server + /api proxy |
| `frontend/index.html` | Browser ka pehla page |
| `frontend/src/main.jsx` | React start |
| `frontend/src/api.js` | Saare Backend calls ek jagah |
| `frontend/src/App.jsx` | Poori UI |
| `frontend/src/App.css` | Styling (responsive) |
| `README.md` | Approach, setup, assumptions, features |
| `REQUIREMENTS.md` | Node version, packages, APIs |
| `EXPLANATION-URDU.md` | Ye file |
