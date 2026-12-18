================================================================================
          GT-ASES: APPLICANT SCREENING & EVALUATION SYSTEM (DESKTOP CLIENT)
================================================================================
Python/Tkinter desktop client that shares its JSON data store with the web
interface in ../server_data/.

PROJECT OVERVIEW:
GT-ASES is a synchronized recruitment screening platform. This folder contains
the local desktop client, which functions as a high-fidelity offline client
while staying in sync with the GT-ASES web interface.

KEY FEATURES:
- Shared database: candidates, users, and scoring config live in ../server_data/.
- Position-aware scoring: relevant skills and certifications earn double points.
- Screening page: recalculate scores for all applicants with one click.
- CSV export: qualified-only or full applicant exports.
- Desktop data safety: automatic backups in server_data/backups/ and an
  audit trail in server_data/audit_log.jsonl.

TEAM ROLES & CONTRIBUTIONS:
--------------------------------------------------------------------------------
- JOBERT DEXZ P. BAUTISTA (Project Leader & Master Compiler)
  Integrated module logic into the unified shell, data sync layer, scoring,
  export, screening, and user management.

- CHRISTINE JOY GALOPE ADSUARA (Lead UI/UX Designer)
  Designed theme.py and the visual standards applied across all screens.

- ANNE CHEL MARIE (Dashboard & Statistics)
  Dashboard aggregation and recent applicant ordering logic.

- JAN JEROX AGUSTIN (Records & Search)
  Applicant directory search/filtering and detail view.

- SAM (Login & Security)
  Authentication flow and credential masking.

DOCUMENTATION IN THIS FOLDER:
--------------------------------------------------------------------------------
- code_map.txt                  Guide to member contributions in the source code.
- presentation_outline.txt      Slide-by-slide presentation guide.
- team_reviewer.txt             Technical Q&A for reviewers/examiners.
- video_walkthrough_script.txt  Scene-by-scene demo walkthrough script.

HOW TO RUN (DESKTOP):
--------------------------------------------------------------------------------
1. Install Python 3.10+ with Tkinter (standard on Windows/macOS installers).
2. From the repository root:  cd desktop_version
3. Start the app:             python main.py

The desktop client reads/writes ../server_data/. The web server creates the
same folder when started, so both clients can run together.

DEFAULT CREDENTIALS (change before any shared/public deployment):
- Admin account:  admin    / admin123
- Staff account:  hrstaff  / staff123

TECHNICAL REQUIREMENTS:
- Python 3.x (standard library only - Tkinter)
- Shared data store: ../server_data/

Developed for OLSHCO Information Technology Project - April 2026.
Academic project; not affiliated with or endorsed by Globe Telecom.
================================================================================
