<h1 align="center">GT-ASES-local-and-web-based-interface</h1>

<p align="center">
  <strong>GT-ASES — Applicant Screening &amp; Evaluation System</strong><br />
  Local desktop + web-based interface over one shared JSON data store
</p>

<!-- TODO: add project logo above the title -->

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" />
  <img alt="Vite 6" src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" />
  <img alt="TypeScript 5.8" src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white" />
  <img alt="Express 4" src="https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white" />
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" />
  <img alt="Node.js 18+" src="https://img.shields.io/badge/Node.js-18%2B-5FA04E?logo=nodedotjs&logoColor=white" />
  <img alt="Python 3.10+ / Tkinter" src="https://img.shields.io/badge/Python-3.10%2B_%7C_Tkinter-3776AB?logo=python&logoColor=white" />
  <img alt="Academic project" src="https://img.shields.io/badge/status-academic_project-blueviolet" />
</p>

<p align="center">
  A synchronized recruitment screening system for HR teams with two clients — a <strong>React + Express web interface</strong> and a <strong>Python + Tkinter desktop client</strong> — that read and write the same JSON files. Applicants are scored against configurable, position-aware rules and classified as <em>Qualified</em>, <em>For Review</em>, or <em>Disqualified</em>.
</p>

## Quick Links

- **[Web interface](server.ts)** — React 19 SPA (`src/`) served by the Express API in `server.ts`; run `npm run dev` and open <http://localhost:3000>.
- **[Desktop interface](desktop_version/main.py)** — Python/Tkinter client; run `cd desktop_version` then `python main.py`.
- **[Shared data layer](desktop_version/data_manager.py)** — `server_data/` JSON files written by both clients (created at runtime, git-ignored).
- **[Architecture & developer docs](docs/README.md)** — module map, data flow, and source-level references in `docs/`.

## Table of Contents

- [Screenshots](#screenshots)
- [Core Concepts](#core-concepts)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Quick Start](#quick-start)
  - [Prerequisites](#prerequisites)
  - [Web Interface (Development)](#web-interface-development)
  - [Web Interface (Production)](#web-interface-production)
  - [Desktop Interface](#desktop-interface)
  - [Default Accounts](#default-accounts)
- [Configuration](#configuration)
  - [Environment Variables](#environment-variables)
  - [Scoring Rules](#scoring-rules)
- [API Overview](#api-overview)
- [Project Structure](#project-structure)
- [Documentation](#documentation)
- [Team](#team)
- [License](#license)

## Screenshots

<!-- TODO: add screenshot of the web Dashboard -->
<!-- TODO: add screenshot of the web Applicants page -->
<!-- TODO: add screenshot of the desktop client -->

No screenshots are committed to this repository yet. Add images (for example under `docs/assets/`) and replace these comments with centered image tags.

## Core Concepts

GT-ASES has two front ends over one shared JSON database, so a record created in one client is visible to the other.

| Interface | Entry point | How it runs |
| --- | --- | --- |
| **Web** | `server.ts` + `src/` | Express API on port `3000` (default). `npm run dev` mounts Vite in middleware mode, so API and SPA share one port. `npm start` runs `server.ts --prod`, serving the built `dist/` SPA alongside the same `/api/*` routes. |
| **Desktop** | `desktop_version/main.py` | Python + Tkinter client that reads and writes the repository's `server_data/` folder directly, so it can be used without the Node.js server running. |

### One data store, two clients

- `server.ts` and `desktop_version/data_manager.py` both read and write `server_data/applicants.json`, `server_data/users.json`, and `server_data/config.json`.
- `desktop_version/config_loader.py` loads `../server_data/config.json` and seeds it from the bundled template `desktop_version/config.json` when missing.
- Passwords use the same salted SHA-256 format (`salt$sha256(salt + password)`) in both clients; legacy plaintext entries are migrated on load.
- The Node server retries file operations on `EBUSY`/`EPERM` and saves through a temp file + rename. The desktop client keeps timestamped backups (last 10 per file) in `server_data/backups/` and appends actions to `server_data/audit_log.jsonl`.

### Screening model

- Education and experience points come from `EDU_SCORES` and `EXP_SCORES`; each skill and certification adds `SKILL_PTS` / `CERT_PTS`.
- Skills and certifications listed for the applicant's target position in `POSITION_RELEVANCE` earn **double points**.
- Status thresholds: `Qualified` at or above `QUALIFIED_MIN` (default 80), `For Review` at or above `FOR_REVIEW_MIN` (default 50), otherwise `Disqualified`.
- Web sessions use a signed JWT in an `httpOnly`, `SameSite=Lax` cookie (24-hour expiry). User-management routes require the `Admin` role.

## Features

- **Role-based login** — Admin and Staff accounts; hashed passwords are shared between the web and desktop clients. The web client issues JWT session cookies.
- **Applicant management** — Web: create, edit, search, filter by status, and delete applicants. Desktop: add applicants, search by name/ID/position/status, view details, and delete records.
- **Position-aware screening** — Scores applicants against configurable rules; relevant skills and certifications earn double points.
- **Dashboard & statistics** — Live totals for Qualified / For Review / Disqualified, qualified rate, average score, and recent applications on the web; summary stats and recent records on desktop.
- **CSV export** — Web exports the currently filtered applicant list; desktop exports all applicants or Qualified applicants only, sorted by score.
- **User management (Admin)** — Web: register users, reset passwords, and delete accounts (primary admin protected). Desktop: add users and delete accounts (primary admin protected).
- **Screening page (Desktop)** — Recalculates scores for all applicants from the shared config with one click (`Run Full Re-Score`).
- **Shared scoring configuration** — Thresholds, option lists, and position relevance rules live in `server_data/config.json` and drive both clients.
- **Desktop data safety** — Automatic timestamped backups before writes and an append-only audit log (`server_data/audit_log.jsonl`).

## Tech Stack

| Layer | Technology |
| --- | --- |
| Web frontend | React 19, React Router 7, Vite 6, Tailwind CSS 4, Motion, Lucide React, Sonner |
| Web backend | Node.js, Express 4, TypeScript 5.8, `jsonwebtoken`, `cookie-parser`, `dotenv`, `tsx` |
| Desktop client | Python 3, Tkinter, standard library only |
| Storage | JSON files in `server_data/` |

## Quick Start

### Prerequisites

- **Node.js** 18 or newer (with npm) for the web interface.
- **Python** 3.10 or newer with Tkinter for the desktop client (included with standard Windows/macOS installers; on Linux install `python3-tk`).

### Web Interface (Development)

```bash
# Replace <repository-url> with this repository's URL
git clone <repository-url>
cd GT-ASES-local-web-based-interface

npm install

# Optional: copy the environment template and edit values
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env

npm run dev
```

Open <http://localhost:3000>. `npm run dev` runs `tsx server.ts`, which mounts Vite in middleware mode so the API and frontend share port `3000`.

### Web Interface (Production)

```bash
npm run build
npm start
```

`npm run build` outputs the frontend to `dist/`. `npm start` serves `dist/` and the API from `server.ts --prod` on port `3000` (or `PORT`). Set a strong `JWT_SECRET` in `.env` for any shared, public, or cloud deployment.

Other scripts from `package.json`:

```bash
npm run lint     # tsc --noEmit
npm run preview  # vite preview
npm run clean    # remove dist/
```

### Desktop Interface

No pip packages are required — the client uses only the Python standard library and Tkinter.

```bash
cd desktop_version
python main.py
```

The desktop client reads and writes `../server_data/` relative to `desktop_version/`, so running it from this repository shares data with the web server. The Node server creates the same folder on startup; both may run at the same time.

### Default Accounts

| Role | Username | Password |
| --- | --- | --- |
| Admin | `admin` | `admin123` |
| Staff | `hrstaff` | `staff123` |

Change these credentials (through User Management once running, or by editing the seeded accounts) before exposing the app beyond a local demo. Passwords are stored as salted SHA-256 hashes in `server_data/users.json`; legacy plaintext entries are migrated on startup.

## Configuration

### Environment Variables

Copy `.env.example` to `.env` and adjust as needed:

| Variable | Default | Purpose |
| --- | --- | --- |
| `JWT_SECRET` | random per process | Secret for signing session tokens. Set a long random value in production; if unset in production the server warns and uses an ephemeral secret. |
| `PORT` | `3000` | HTTP port for the web server. |
| `COOKIE_SECURE` | `false` | Set `true` to force `Secure` cookies. Automatically enabled when the request is HTTPS or arrives via an HTTPS proxy (`x-forwarded-proto: https`). |

### Scoring Rules

On first run the defaults are seeded into `server_data/config.json`. Edit that file to tune scoring (restart the web server after changes; the desktop reloads on next launch):

- Education points (`EDU_SCORES`) and experience points (`EXP_SCORES`)
- Points per skill / certification (`SKILL_PTS`, `CERT_PTS`)
- Thresholds: `QUALIFIED_MIN` (default 80), `FOR_REVIEW_MIN` (default 50)
- Option lists: `POSITIONS`, `SKILLS_LIST`, `CERTS_LIST`
- `POSITION_RELEVANCE`: relevant skills/certifications per position earn 2x points

Status rules: `Qualified` at or above `QUALIFIED_MIN`, `For Review` at or above `FOR_REVIEW_MIN`, otherwise `Disqualified`.

## API Overview

All `/api/*` routes except `/api/login` and `/api/logout` require the session cookie. User-management routes additionally require the `Admin` role.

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

Unknown `/api` routes return a JSON 404.

## Project Structure

```text
.
├── server.ts                       # Express API, auth, scoring, Vite/dev and static/prod server
├── src/                            # React web frontend
│   ├── pages/
│   │   ├── AddApplicant.tsx        # Create / edit applicant form with live score preview
│   │   ├── Applicants.tsx          # Search, status filter, delete, CSV export
│   │   ├── Dashboard.tsx           # Stats cards, qualified rate, recent applications
│   │   ├── Login.tsx               # Sign-in screen
│   │   └── Users.tsx               # Admin user management
│   ├── components/
│   │   ├── Sidebar.tsx             # Navigation shell
│   │   └── SystemGuide.tsx         # In-app system guide
│   ├── App.tsx                     # Routes and auth context
│   ├── main.tsx                    # React entry point
│   ├── types.ts                    # Shared TypeScript types
│   └── index.css                   # Tailwind entry styles
├── desktop_version/                # Python/Tkinter desktop client
│   ├── main.py                     # Entry point
│   ├── login.py                    # Login window
│   ├── dashboard.py                # Dashboard and statistics
│   ├── theme.py                    # Shared colors, fonts, UI styles
│   ├── data_manager.py             # Shared JSON access, scoring, backups, audit log
│   ├── config_loader.py            # Loads ../server_data/config.json
│   ├── config.json                 # Bundled default scoring config template
│   ├── pages/
│   │   ├── add_applicant.py        # Add New Applicant form
│   │   ├── applicants.py           # Records search, details, delete
│   │   ├── export.py               # CSV export (all or qualified only)
│   │   ├── screening.py            # Re-score all applicants
│   │   ├── users.py                # Add / delete users (Admin)
│   │   └── __init__.py
│   ├── code_map.txt                # Team module-to-file map
│   ├── README.txt                  # Desktop client overview
│   ├── presentation_outline.txt    # Presentation guide
│   ├── team_reviewer.txt           # Technical Q&A for reviewers
│   └── video_walkthrough_script.txt
├── docs/
│   └── README.md                   # Developer documentation index
├── .env.example                    # Environment variable template
├── .gitattributes                  # LF normalization for text files
├── .gitignore                      # Ignores node_modules, dist, server_data, .env, etc.
├── index.html                      # Vite HTML entry
├── package.json / package-lock.json
├── tsconfig.json
├── vite.config.ts                  # React + Tailwind plugins, "@" -> src alias
└── README.md
```

`server_data/` is created automatically on first run and is git-ignored because it contains runtime applicant/user data, backups, and audit logs. `dist/` is generated by `npm run build` and is also ignored.

## Documentation

- [`docs/README.md`](docs/README.md) — developer documentation index: architecture, module map, and source-level references.
- [`desktop_version/README.txt`](desktop_version/README.txt) — desktop client overview and run instructions.
- [`desktop_version/code_map.txt`](desktop_version/code_map.txt) — team contribution and module-to-file map.
- `desktop_version/presentation_outline.txt`, `team_reviewer.txt`, `video_walkthrough_script.txt` — academic presentation, reviewer Q&A, and walkthrough notes.

## Team

Developed as a "master compilation" project where individual modules were integrated into one system:

- **Jobert Dexz P. Bautista** — Project Leader & Master Compiler (integration, data sync, screening/export logic)
- **Christine Joy Galope Adsuara** — Lead UI/UX Designer (design system, theme, branding)
- **Anne Chel Marie** — Dashboard & Statistics module
- **Jan Jerox Agustin** — Records & Search module
- **Sam** — Login & Security module

## License

No license file is included in this repository yet. Contact the project authors before redistributing or reusing this code.

<!-- TODO: add a LICENSE file and update this section -->

This is an academic project developed for OLSHCO Information Technology. It is not affiliated with, endorsed by, or an official property of Globe Telecom. All seeded applicant records are fictional sample data.
