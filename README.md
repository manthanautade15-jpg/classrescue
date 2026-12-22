# ClassRescue — AI-Powered Smart Timetable Recovery System

> **"Disruptions happen. ClassRescue handles them."**  
> Built for **AIgnite 2026**, JSPM's Rajarshi Shahu College of Engineering, Pune.

ClassRescue is a full-stack, zero-clash timetable recovery platform for college timetable coordinators. Coordinators report disruptions in everyday language (e.g., *"Patil sir is on leave after 11."*, *"Lab 2 computers are not working today."*), and ClassRescue parses the intent, finds affected sessions, ranks valid replacements using declared availability and workload balancing, validates zero clashes independently, updates the persistent SQLite timetable, and generates copy-ready student notices.

---

## Project Structure

```text
Hackethon/
├── package.json
├── .env.example
├── vite.config.js
├── index.html
├── data/
│   └── classrescue.db          # Auto-created persistent SQLite database
├── server/
│   ├── index.js                # Express REST API + production static server
│   ├── db.js                   # SQLite schema (node:sqlite), official seed, version history
│   ├── constants.js            # Official dataset & time interval helpers
│   ├── nlpParser.js            # Hybrid AI (optional LLM) + deterministic NLP parser
│   ├── validator.js            # Independent Zero-Clash validation engine
│   ├── recoveryEngine.js       # Constraint-based scheduling & ranking engine
│   └── notifier.js             # Student notification generator
├── src/
│   ├── main.jsx
│   ├── index.css               # Tailwind CSS v4 + light/dark SaaS theme tokens
│   ├── api.js                  # Frontend REST client
│   ├── App.jsx                 # App shell, navigation, theme toggle, toast notifications
│   ├── components/
│   │   ├── Sidebar.jsx
│   │   ├── Header.jsx
│   │   ├── MetricCard.jsx
│   │   ├── TimetableGrid.jsx
│   │   ├── NotificationCard.jsx
│   │   └── Toast.jsx
│   └── pages/
│       ├── Dashboard.jsx
│       ├── DisruptionCenter.jsx
│       ├── AffectedClasses.jsx
│       ├── RecoveryRecommendations.jsx
│       ├── UpdatedTimetable.jsx
│       └── StudentNotifications.jsx
└── tests/
    └── engine.test.js          # Automated unit & integration test suite
```

---

## Installation & Running Locally

### Prerequisites
- Node.js **v22+** (built and verified on **v24.22.0**, uses built-in `node:sqlite` — zero native C++ build tools required)

### 1. Install dependencies
```bash
npm install
```

### 2. Optional Environment Configuration
Copy `.env.example` to `.env` if you want to enable optional LLM-backed parsing:
```env
PORT=3001
# GEMINI_API_KEY=your_gemini_api_key_here
# OPENAI_API_KEY=your_openai_api_key_here
```
Without API keys, ClassRescue runs seamlessly with its built-in deterministic NLP parser and constraint-based scheduling engine.

### 3. Run in Development (API + Vite HMR)
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3001`

### 4. Run in Production Mode
```bash
npm run build
npm start
```
Serves both the REST API and compiled frontend on `http://localhost:3001`.

### 5. Run Automated Tests
```bash
npm test
```

---

## REST API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service status & active AI mode |
| `GET` | `/api/timetable` | Current timetable, resources, health metrics, disruptions & notices |
| `POST` | `/api/disruptions/analyze` | Parse natural-language input & identify affected classes / ambiguity |
| `POST` | `/api/disruptions/recover` | Run recovery engine + independent validation + explanation |
| `POST` | `/api/timetable/validate` | Independent zero-clash validator (Teacher, Class, Room, Lab rules) |
| `POST` | `/api/timetable/apply` | Re-validate & commit update to SQLite, record history, auto-generate notices |
| `GET` | `/api/history` | Version snapshots & disruption audit log |
| `POST` | `/api/timetable/undo` | Revert last applied timetable change |
| `POST` | `/api/timetable/reset` | Reset to official baseline dataset |
| `GET` | `/api/notifications` | List generated student notices |
| `POST` | `/api/notifications/generate` | Generate notices from latest modified entries |

---

## Deployment Notes
1. Set `NODE_ENV=production` and `PORT` (e.g., on Render, Railway, or Fly.io).
2. Build step: `npm install && npm run build`
3. Start command: `npm start`
4. Mount a persistent volume at `/app/data` (or set `DB_PATH`) so `classrescue.db` persists across restarts.

---

## 2-Minute Hackathon Demo Script
1. **Dashboard**: Show baseline timetable (4 sessions), declared free periods, and `100%` Timetable Health.
2. **First Disruption**: Open **AI Disruption Center** → click **Teacher Absent** (*"Patil sir is on leave after 11."*). Highlight structured interpretation, `SY-B DSA` affected, **Deshmukh** ranked #1 (keeps Room 302), and zero-clash validation badges.
3. **Apply Recovery**: Click **Apply Recovery Now** → see the **Updated Timetable** diff (`Patil → Deshmukh`), version `v1.1`, and auto-generated notice inside **Student Notices** (click **Copy**).
4. **Consecutive Disruption (No-Solution Proof)**: Return to **AI Disruption Center** → click **Laboratory Failure** (*"Lab 2 computers are not working today."*). Show that ClassRescue:
   - starts from the updated timetable,
   - refuses to assign `Lab 1` during `11–12` (declared free `12–1` only),
   - refuses to put `DBMS Lab` inside a regular classroom (`Room 303`),
   - reports **No Valid In-Slot Solution**, offers a manual-only out-of-slot advisory, and preserves `Deshmukh` in `SY-B DSA`.
5. **Live Conflict Guard**: Open **Updated Timetable** → click **Test Teacher Clash**, **Test Class Clash**, and **Test Room Clash** in the sandbox to prove real-time detection.
6. **Undo / Reset**: Use **Undo** or **Reset** in the header to replay smoothly for the next judge.
