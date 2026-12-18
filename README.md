# GT-ASES — Applicant Screening & Evaluation System

A synchronized recruitment screening system with two clients sharing one JSON data store:

- **Web interface** — React 19 + Vite + Tailwind CSS frontend served by an Express/Node.js API (TypeScript).
- **Desktop client** — Python + Tkinter application for local/offline HR use.

Both interfaces read and write the same `server_data/` files (applicants, users, scoring configuration), so records stay consistent across the web and desktop versions.

> **Note:** This is an academic project developed for OLSHCO Information Technology. It is not affiliated with, endorsed by, or an official property of Globe Telecom. All seeded applicant records are fictional sample data.

---

## Features

- **Role-based login** — Admin and Staff accounts, JWT session cookies, hashed passwords shared between clients.
- **Applicant management** — Create, edit, search, filter, and delete applicant records from the web; browse, search, view, and delete from desktop.
- **Position-aware screening** — Education, experience, skills, and certifications are scored against configurable rules. Skills/certifications relevant to the applied position earn double points.
- **Dashboard & insights** — Live totals for Qualified / For Review / Disqualified, qualified rate, average score, and recent applications.
- **CSV export** — Export the filtered applicant list from the web, or all/qualified applicants from the desktop app.
- **User management (Admin)** — Register users, reset passwords, and remove accounts.
- **Shared configuration** — Scoring thresholds, option lists, and position relevance rules live in `server_data/config.json` and are used by both clients.
- **Desktop data safety** — Automatic timestamped backups before writes and an append-only audit log (`server_data/audit_log.jsonl`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Web frontend | React 19, React Router 7, Vite 6, Tailwind CSS 4, Motion, Lucide icons, Sonner |
| Web backend | Node.js, Express 4, TypeScript, `jsonwebtoken`, `cookie-parser`, `dotenv` |
| Desktop client | Python 3, Tkinter, standard library only |
| Storage | JSON files in `server_data/` |

---

## Repository Structure

```text
.
├── server.ts                  # Express API + Vite middleware / production static server
├── src/                       # React web frontend
│   ├── pages/                 # Login, Dashboard, Applicants, AddApplicant, Users
│   ├── components/            # Sidebar, SystemGuide
│   ├── App.tsx, main.tsx, types.ts, index.css
├── desktop_version/           # Python/Tkinter desktop client
│   ├── main.py                # Entry point
│   ├── login.py, dashboard.py, theme.py
│   ├── data_manager.py        # Shared JSON read/write, scoring, backups, audit log
│   ├── config_loader.py       # Reads ../server_data/config.json
│   ├── config.json            # Bundled default config template
│   ├── pages/                 # applicants, add_applicant, screening, export, users
│   └── *.txt                  # Team code map and presentation documentation
├── .env.example               # Environment variable template
├── package.json
└── README.md
```

`server_data/` is created automatically on first run and is git-ignored because it contains runtime applicant/user data.

---

## Getting Started

### Prerequisites

- **Node.js** 18 or newer (with npm)
- **Python** 3.10 or newer with Tkinter (included with the standard Windows/macOS installers; on Linux install `python3-tk`)

### Web Version (development)

```bash
npm install
# Optional for local development: copy .env.example to .env and edit values
npm run dev
```

Open <http://localhost:3000>.

`npm run dev` runs `server.ts` with tsx and mounts Vite in middleware mode, so API and frontend run on one port.

### Web Version (production)

```bash
npm run build
npm start
```

`npm run build` outputs the frontend to `dist/`. `npm start` serves `dist/` and the API from `server.ts` on port `3000` (or `PORT`). Set a strong `JWT_SECRET` in `.env` for any shared or public deployment.

### Desktop Version

```bash
cd desktop_version
python main.py
```

The desktop client uses `../server_data/` relative to `desktop_version/`, so run it from this repository so it shares data with the web server. Both may run at the same time; the Node server retries file access on lock conflicts and the desktop writes through a backup step.

### Default Accounts

| Role | Username | Password |
| --- | --- | --- |
| Admin | `admin` | `admin123` |
| Staff | `hrstaff` | `staff123` |

Change these credentials (via User Management or by editing the seeded accounts) before exposing the app beyond a local demo. Passwords are stored as salted SHA-256 hashes in `server_data/users.json`; legacy plaintext entries are migrated on startup.

---

## Configuration

### Environment variables (`.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `JWT_SECRET` | random per process | Secret for signing session tokens. Set a long random value in production; if unset the server warns and generates an ephemeral secret. |
| `PORT` | `3000` | HTTP port for the web server. |
| `COOKIE_SECURE` | `false` | Set `true` to force `Secure` cookies. Automatically enabled when the request is HTTPS or arrives via an HTTPS proxy (`x-forwarded-proto`). |

### Scoring rules

Default scoring is seeded into `server_data/config.json` on first run. Edit that file to tune scoring (the desktop client reloads it on next launch; restart the web server after changes):

- Education points (`EDU_SCORES`) and experience points (`EXP_SCORES`)
- Points per skill / certification (`SKILL_PTS`, `CERT_PTS`)
- Thresholds: `QUALIFIED_MIN` (default 80), `FOR_REVIEW_MIN` (default 50)
- Option lists: `POSITIONS`, `SKILLS_LIST`, `CERTS_LIST`
- `POSITION_RELEVANCE`: relevant skills/certifications per position earn 2x points

Status rules: `Qualified` at or above `QUALIFIED_MIN`, `For Review` at or above `FOR_REVIEW_MIN`, otherwise `Disqualified`.

---

## API Overview

All `/api/*` routes except `/api/login` and `/api/logout` require the session cookie. User management routes additionally require the `Admin` role.

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/api/login` | Authenticate and set session cookie |
| `POST` | `/api/logout` | Clear session cookie |
| `GET` | `/api/me` | Current authenticated user |
| `GET` | `/api/config` | Scoring configuration |
| `GET` | `/api/applicants` | List all applicants |
| `POST` | `/api/applicants` | Create applicant and compute score/status |
| `PUT` | `/api/applicants/:id` | Update applicant and recompute score/status |
| `DELETE` | `/api/applicants/:id` | Delete applicant |
| `GET` | `/api/stats` | Aggregate counts by status |
| `GET` | `/api/users` | List users (Admin) |
| `POST` | `/api/users` | Create user (Admin) |
| `POST` | `/api/users/:id/reset` | Reset a user's password (Admin) |
| `DELETE` | `/api/users/:id` | Delete user (Admin; primary admin protected) |

---

## Team

Developed as a "master compilation" project where individual modules were integrated into one system:

- **Jobert Dexz P. Bautista** — Project Leader & Master Compiler (integration, data sync, screening/export logic)
- **Christine Joy Galope Adsuara** — Lead UI/UX Designer (design system, theme, branding)
- **Anne Chel Marie** — Dashboard & Statistics module
- **Jan Jerox Agustin** — Records & Search module
- **Sam** — Login & Security module

See [`desktop_version/code_map.txt`](desktop_version/code_map.txt) for the module-to-file breakdown and the other files in `desktop_version/` for the presentation outline, walkthrough script, and reviewer Q&A.

---

## License

No license file is included yet. Contact the project authors before redistributing or reusing this code.
