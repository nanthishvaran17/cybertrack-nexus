<div align="center">
  <img src="docs/assets/nexus.svg" width="100%" alt="CyberTrack Nexus — Nandha Engineering College"/>
  <p><strong>One place to see who is practising, what they completed and what still needs review.</strong></p>
  <p>
    <a href="https://github.com/nanthishvaran17/cybertrack-nexus/raw/refs/heads/main/downloads/CyberTrack-Nexus-v2.1.apk"><img alt="Download Android APK v2.1" src="https://img.shields.io/badge/Download_APK-v2.1-08796c?style=for-the-badge&amp;logo=android&amp;logoColor=white"/></a>
    <a href="android/README.md"><img alt="Android setup guide" src="https://img.shields.io/badge/Android-Setup_guide-17395d?style=for-the-badge"/></a>
  </p>
  <p><a href="#app-tour">App tour</a> · <a href="#review-workflow">Review workflow</a> · <a href="#access">Access</a> · <a href="#developer-setup">Developer setup</a> · <a href="#checks">Checks</a></p>
</div>

## Start with the HOD dashboard

<img src="docs/assets/overview.png" align="right" width="225" alt="Android overview with synthetic data for 120 students, five pending reviews and 311 verified accounts"/>

CyberTrack Nexus helps the **CSE (Cyber Security)** department at Nandha Engineering College, Erode, review student progress across four learning platforms.

**For a weekly review**, tap a year on the dashboard, choose a section and mentor, then select a platform. Filter by **Missing** to find students without a recorded account. Use **Pending** to review submitted work or **Stale** to find accounts with no update in 30 days.

| Platform | Cumulative measure |
| --- | --- |
| TryHackMe | Rooms completed |
| Hack The Box | Machines completed |
| PortSwigger | Labs completed |
| Cisco NetAcad | Courses completed |

**Android v2.1** stores one workspace on the device. Progress comes from manual entries and CSV imports. Opening a platform launches the external browser. Automatic progress collection and synchronization with the web database are unavailable.

<br clear="right"/>

## Android controls and student reports

Tap the menu or swipe right from the left edge to open the Android drawer. Pull down at the top of a page to reload the current device records. Forms ignore these gestures while open. The dashboard and forms run inside a bundled WebView.

Open a student profile or go to **Reports**, search by name or register number and select the student. **Save PDF** and **CSV** open Android’s file picker. **Share PDF** opens the Android share sheet. Check the recipient before sharing. A saved or shared copy can leave the phone. The temporary share link expires after one hour.

HOD and Admin can report on any student. Staff can report on their current assignments. Students can export only their own report. Java checks the current assignment before generating the file. Individual reports omit notes and show all submitted totals separately from verified progress.

To remove a student, use the trash button on their profile. Review the affected record count before confirming. Deletion also revokes linked student logins. Back up the workspace first.

## App tour

These v1.2 walkthroughs use fictional students. The v2.1 dashboard and profile have a new layout. Select an animation to view it at full size.

| 01 · Filter a cohort | 02 · Monitor accounts | 03 · Review evidence |
| :---: | :---: | :---: |
| [![Select a year, section and platform, then open a profile](docs/assets/cohort-filter.gif)](docs/assets/cohort-filter.gif) | [![Switch between the four platforms and compare recorded progress](docs/assets/platform-tour.gif)](docs/assets/platform-tour.gif) | [![Filter pending records and verify a certificate](docs/assets/progress-review.gif)](docs/assets/progress-review.gif) |
| Narrow the register by year, section, mentor or certificate. | Check account coverage and verified totals for each platform. | Inspect the submission, update its status and save the review. |

## Install on Android

1. [Download the signed APK](https://github.com/nanthishvaran17/cybertrack-nexus/raw/refs/heads/main/downloads/CyberTrack-Nexus-v2.1.apk) for Android 8.0 or newer. Use a current Android System WebView. The [SHA-256 checksum](downloads/SHA256SUMS) identifies this build.
2. If upgrading, back up the workspace first. Install over the existing version to keep the local data.
3. Choose **HOD → Unlock with phone**. Anyone with the device credential can access the HOD workspace. Keep it private and sign out before handing over the phone.
4. Open **More → Mentors** to add faculty. Under **Import & backup**, download the student template and import the roster. Assign mentors from **Edit student**.
5. Open **More → Access** to create separate local accounts. Link staff to mentors and students to their own profiles.

> [!IMPORTANT]
> Export a backup before changing phones. CSV and JSON files contain readable student data. Store them privately. Restoring a backup replaces the workspace and clears local logins.

## Review workflow

```mermaid
flowchart TD
    A["Student entry or CSV update"] --> B["Pending review"]
    B --> C{"Reviewer decision"}
    C -->|Accept| D["Verified"]
    C -->|Request changes| E["Needs revision"]
    E --> F["Submit corrected work"]
    F --> B
    C -->|Decline| G["Rejected"]
    D --> H["Include eligible progress in totals"]
```

The platform monitor uses the **latest account record for each student and platform**. Only verified latest records count toward the displayed progress. Editing an earlier record updates its timestamp. A new pending entry can therefore change the verified total until a reviewer checks it.

<details>
<summary><strong>CSV examples and import rules</strong></summary>

Create the students first. Use the template header even if an optional email is empty.

```csv
register_number,full_name,institutional_email,academic_year,section
DEMO001,Demo Student,demo@example.org,3,A
```

Then select **Import progress CSV**. Use cumulative counts, so a student who goes from 10 to 12 rooms enters 12.

```csv
register_number,platform,account,progress
DEMO001,TryHackMe,demo_learner,12
DEMO001,Hack The Box,123456,4
DEMO001,PortSwigger,demo_learner,8
DEMO001,Cisco NetAcad,demo@example.org,2
```

Unknown register numbers, invalid platforms, duplicate student/platform pairs within one file and invalid counts stop the import. Successful updates enter the pending queue.

</details>

## Access

**Who can see a student's work?** On Android, the HOD and Admin see the department register. A staff member sees only their assigned students. A student sees their own submissions and decisions. Mentor notes stay private from students.

| Android action | HOD | Admin | Staff | Student |
| --- | :---: | :---: | :---: | :---: |
| View learning records | All | All | Assigned | Own |
| Add learning records | Yes | Yes | Assigned | Pending only |
| Verify, reject or request revisions | Yes | Yes | Assigned | No |
| Read and write mentor notes | Yes | Yes | Assigned | No |
| Delete records or assign mentors | Yes | Yes | No | No |
| Import CSV, export reports or save a backup | Yes | Yes | No | No |
| Create or revoke logins and restore backups | Yes | No | No | No |

**Set up a staff account** by adding a mentor, assigning students under **Edit student**, then choosing **More → Access → Staff** and linking the mentor. An empty staff register usually means no students are assigned to that mentor.

**Set up a student account** under **More → Access → Student**. Link the correct register number. When a student submits a correction, the app creates a new pending entry and keeps the earlier decision.

<details>
<summary><strong>Where permissions are checked</strong></summary>

- [Access.java](android/Access.java) filters the local roster, hides mentor notes from students and checks submissions.
- [Main.java](android/Main.java) checks the active role before granting access, saving data, restoring backups or exporting files.
- [FastAPI dependencies](backend/app/core/dependencies.py) and [endpoint handlers](backend/app/api/v1/endpoints/) govern web requests. Creating an account on the phone does not create a web login.

</details>

## Developer setup

Choose the part you want to run. The **Android app works offline**. The **web dashboard requires the API and PostgreSQL**.

| Component | Start here | Main files |
| --- | --- | --- |
| Android · Java, WebView, React | [Build and sign an APK](android/README.md#build) | [Android entry point](android/Main.java) · [Mobile UI](frontend/mobile/main.jsx) · [Platform monitor](frontend/mobile/Workspace.jsx) |
| Dashboard · React, TypeScript, Vite, TanStack Query | [Start the web app](#run-the-web-application-locally) | [Routes](frontend/src/App.tsx) · [API client](frontend/src/lib/api.ts) · [Vite proxy](frontend/vite.config.ts) |
| API · FastAPI, SQLAlchemy, PostgreSQL | [Environment template](.env.example) | [Application](backend/app/main.py) · [Endpoints](backend/app/api/v1/endpoints/) · [Models](backend/app/models/models.py) |

### Run the web application locally

Use Python 3.12, Node.js 22 and a fresh PostgreSQL 16 database. Start both terminals in the repository root. The commands below use Bash.

**1. Prepare the API in terminal 1**

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
python -m pip install -e ".[dev]"
cp -n ../.env.example .env
```

Edit `backend/.env` before starting the API. Keep the file private.

| Variable | Local value |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection URL for an empty development database |
| `JWT_SECRET_KEY` | A private random value generated with `openssl rand -hex 32` |
| `SEED_HOD_EMAIL` | The email address for the first web HOD login |
| `SEED_HOD_PASSWORD` | A new password for that account |
| `ALLOWED_ORIGINS` | `["http://localhost:5174"]` |
| `DEV_AUTH_ENABLED` | `true` for local development only. Disable in production. |

**2. Create the schema, seed the department and start the API**

```bash
alembic upgrade head
python -m app.db.seed
python run_server.py
```

Open [the readiness endpoint](http://127.0.0.1:8002/health/ready). A working database returns `{"status":"ready","db":"ok"}`. The [interactive API docs](http://127.0.0.1:8002/api/docs) are available in development.

**3. Start the dashboard in terminal 2**

```bash
cd frontend
npm ci
npm run dev -- --strictPort
```

Open [localhost:5174](http://localhost:5174) and sign in with the seeded HOD email and password. Vite forwards requests under `/api` to port 8002.

<details>
<summary><strong>Troubleshoot the first sign-in</strong></summary>

| Symptom | What to check |
| --- | --- |
| The API reports a degraded database | Verify the database URL and confirm PostgreSQL is running. Run migrations from the backend directory. |
| The dashboard cannot reach the API | Start the API on port 8002 and check the readiness endpoint before restarting Vite. |
| The HOD login fails after changing the seed password | The seed command creates a missing account. Running it again leaves an existing password unchanged. |
| A platform sync job completed but progress did not change | The web sync handler updates local metadata. It does not confirm that the provider supplied progress. |

</details>

## Checks

[![Mobile checks](https://github.com/nanthishvaran17/cybertrack-nexus/actions/workflows/mobile.yml/badge.svg?branch=main)](https://github.com/nanthishvaran17/cybertrack-nexus/actions/workflows/mobile.yml)
[![Web checks](https://github.com/nanthishvaran17/cybertrack-nexus/actions/workflows/web.yml/badge.svg?branch=main)](https://github.com/nanthishvaran17/cybertrack-nexus/actions/workflows/web.yml)

| Test area | What the checks cover |
| --- | --- |
| [Android roles](android/AccessTest.java) | Linked profiles, staff assignments, private mentor notes and restrictions on self-approval |
| [Student reports](android/ReportTest.java) | Assignment checks, individual totals, CSV escaping and note exclusion |
| [Touch navigation](android/phone.py) | Pull to refresh, menu requests and student export requests using a simulated Android bridge |
| [Platform monitor](android/platforms.py) | All four platforms, review decisions, progress totals, filters and CSV export |
| [Progress tracking](android/tracking.py) | Goal persistence, year filters, progress changes, four-platform export, consecutive reviews and launch animation |
| [Roster and backups](android/scale.py) | A synthetic 652-student register, duplicate rejection, editing, deletion and restore |
| [Mobile layouts](android/screens.py) | Forms and administration pages in portrait and landscape, alongside [tablet and navigation checks](android/ui.py) |
| [Web dashboard](frontend/src/tests/) | Production build and 18 tests covering login, settings, platform screens and analytics |
| [Backend API](backend/app/tests/) | Database migrations, a seeded HOD sign-in, four platform entries and 25 API tests |

<details>
<summary><strong>Repeat the checks locally</strong></summary>

Run these commands from the repository root after completing setup. Use a separate test database for the API suite.

```bash
(cd frontend && npm run build && npm test -- --maxWorkers=2)
(cd backend && .venv/bin/python -m pytest -q)
sha256sum -c downloads/SHA256SUMS
```

The [Android test guide](android/README.md#verification) includes the Java permission tests and browser tests for assets extracted from the APK.

</details>

**Before handing the phone to faculty**, test device unlock, file selection, background locking and browser handoff on the target handset. Browser and JVM tests cannot verify those Android interactions.

---

**Project maintainer** · [Nanthish S](https://github.com/nanthishvaran17)<br/>
Department of CSE (Cyber Security) · Nandha Engineering College · Erode
