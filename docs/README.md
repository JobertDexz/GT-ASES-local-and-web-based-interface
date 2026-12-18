# GT-ASES Developer Documentation

Index for developer notes on the GT-ASES local and web-based interface. For setup and usage, start with the [root README](../README.md).

<!-- TODO: add architecture diagrams, expanded API reference, and deployment notes -->

## Architecture at a Glance

- **Web API + SPA** — `server.ts` handles Express routes, JWT cookie auth, validation, scoring, and JSON persistence. In development it mounts Vite as middleware; in production it serves the built `dist/` SPA. The frontend in `src/` uses React 19, React Router 7, Tailwind CSS 4, Motion, and Sonner.
- **Desktop client** — `desktop_version/main.py` starts the Tkinter UI. Screens live in `desktop_version/pages/`; `desktop_version/login.py` handles authentication; `desktop_version/theme.py` holds shared styles.
- **Shared data layer** — Both clients read and write `server_data/applicants.json`, `server_data/users.json`, and `server_data/config.json`. The folder is created at runtime and git-ignored.
- **Scoring** — `computeScore` in `server.ts` and `compute_score` in `desktop_version/data_manager.py` implement the same rules from the shared config, including 2x points for position-relevant skills and certifications.
- **Data safety** — Node writes JSON via temp file + rename with retries on `EBUSY`/`EPERM`. The desktop client writes backups to `server_data/backups/` (last 10 per file) and appends actions to `server_data/audit_log.jsonl`.

## Source-Level References

| Topic | File |
| --- | --- |
| HTTP routes, auth, validation, scoring, storage | [`server.ts`](../server.ts) |
| Web routes and auth context | [`src/App.tsx`](../src/App.tsx) |
| Web pages | [`src/pages/`](../src/pages) |
| Web shared components | [`src/components/`](../src/components) |
| Desktop entry point | [`desktop_version/main.py`](../desktop_version/main.py) |
| Desktop data layer | [`desktop_version/data_manager.py`](../desktop_version/data_manager.py) |
| Desktop config loading | [`desktop_version/config_loader.py`](../desktop_version/config_loader.py) |
| Desktop bundled config template | [`desktop_version/config.json`](../desktop_version/config.json) |
| Team module map | [`desktop_version/code_map.txt`](../desktop_version/code_map.txt) |
| Environment variables | [`.env.example`](../.env.example) |

## Shared Storage Files

| File | Contents |
| --- | --- |
| `server_data/applicants.json` | Applicant records with computed `score` and `status` |
| `server_data/users.json` | User accounts with salted SHA-256 password hashes |
| `server_data/config.json` | Scoring thresholds, option lists, and `POSITION_RELEVANCE` |
| `server_data/backups/` | Timestamped backups written by the desktop client before saves |
| `server_data/audit_log.jsonl` | Append-only action log written by the desktop client |
