<div align="center">
  <img src="docs/assets/nexus.svg" width="100%" alt="CyberTrack Nexus — Nandha Engineering College"/>
  <p><strong>One place to see who is practising, what they completed and what still needs review.</strong></p>
  <p>
    <a href="https://github.com/nanthishvaran17/cybertrack-nexus/raw/refs/heads/main/downloads/CyberTrack-Nexus-v1.2.apk"><img alt="Download Android APK v1.2" src="https://img.shields.io/badge/Download_APK-v1.2-08796c?style=for-the-badge&amp;logo=android&amp;logoColor=white"/></a>
    <a href="android/README.md"><img alt="Android setup guide" src="https://img.shields.io/badge/Android-Setup_guide-17395d?style=for-the-badge"/></a>
  </p>
  <p><a href="#app-tour">App tour</a> · <a href="#review-workflow">Review workflow</a> · <a href="#access">Access</a> · <a href="#developer-setup">Developer setup</a> · <a href="#checks">Checks</a></p>
</div>

## Start with the HOD dashboard

<img src="docs/assets/overview.png" align="right" width="225" alt="Android overview with synthetic data for 120 students, six pending reviews and 48 verified certificates"/>

CyberTrack Nexus helps the **CSE (Cyber Security)** department at Nandha Engineering College, Erode, review student progress across four learning platforms.

**For a weekly review**, tap a year on the dashboard, choose a section and mentor, then select a platform. Filter by **Missing** to find students without a recorded account. Use **Pending** to review submitted work or **Stale** to find accounts with no update in 30 days.

| Platform | Cumulative measure |
| --- | --- |
| TryHackMe | Rooms completed |
| Hack The Box | Machines completed |
| PortSwigger | Labs completed |
| Cisco NetAcad | Courses completed |

**Android v1.2** stores one workspace on the device. Progress comes from manual entries and CSV imports. Opening a platform launches the external browser. Automatic progress collection and synchronization with the web database are unavailable.

<br clear="right"/>

## App tour

The screens below use fictional students and sample counts. Select an animation to view it at full size.

| 01 · Filter a cohort | 02 · Monitor accounts | 03 · Review evidence |
| :---: | :---: | :---: |
| [![Select a year, section and platform, then open a profile](docs/assets/cohort-filter.gif)](docs/assets/cohort-filter.gif) | [![Switch between the four platforms and compare recorded progress](docs/assets/platform-tour.gif)](docs/assets/platform-tour.gif) | [![Filter pending records and verify a certificate](docs/assets/progress-review.gif)](docs/assets/progress-review.gif) |
| Narrow the register by year, section, mentor or certificate. | Check account coverage and verified totals for each platform. | Inspect the submission, update its status and save the review. |

## Install on Android

1. [Download the signed APK](https://github.com/nanthishvaran17/cybertrack-nexus/raw/refs/heads/main/downloads/CyberTrack-Nexus-v1.2.apk) for Android 8.0 or newer. Use a current Android System WebView. The [SHA-256 checksum](downloads/SHA256SUMS) identifies this build.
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

| Android role | Visible records | Actions |
| --- | --- | --- |
| HOD | Whole department | Manage data, grant and revoke local access, restore backups |
| Admin | Whole department | Manage records, assign mentors, import and export data |
| Staff | Assigned students | Add records, write mentor notes and review submissions |
| Student | Own work, excluding mentor notes | Submit progress for review and view decisions |

Android permissions are enforced in [Access.java](android/Access.java). The web application uses its own [API dependencies](backend/app/core/dependencies.py) and accounts.

## Developer setup

| Component | Implementation | Entry point |
| --- | --- | --- |
| Android app | Java, WebView and a bundled React interface | [Build and sign](android/README.md) · [Mobile UI](frontend/mobile/) |
| Web dashboard | React, TypeScript, Vite and TanStack Query | [Routes](frontend/src/App.tsx) · [API client](frontend/src/lib/api.ts) |
| API | FastAPI, SQLAlchemy and PostgreSQL | [Endpoints](backend/app/api/v1/endpoints/) · [Data model](backend/app/models/models.py) |

<details>
<summary><strong>Run the web application locally</strong></summary>

Use Python 3.12+, PostgreSQL and Node.js 22. Run these commands from the repository root in a Bash terminal.

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
python -m pip install -e ".[dev]"
cp ../.env.example .env
```

Set a private development database URL, a random JWT secret, a seed email and a new seed password in the local environment file. Use the variable names in [.env.example](.env.example). Keep local development authentication disabled in production.

```bash
alembic upgrade head
python -m app.db.seed
python run_server.py
```

In a second terminal at the repository root, start the web interface.

```bash
cd frontend
npm ci
npm run dev
```

Open [localhost:5174](http://localhost:5174). Vite forwards API requests to port 8002. The web platform sync handler updates local tracking metadata. A completed job does not confirm progress was fetched from a provider.

</details>

## Checks

The v1.2 test suite covers four platform workflows, permission boundaries, CSV validation, backup and restore, and a synthetic roster of 652 students. Layout checks include portrait, landscape and tablet browser sizes. The [test guide](android/README.md#verification) explains how to repeat them.

Physical Android checks are still needed for the device credential prompt, system file picker, background lock and external browser handoff.

---

**Project maintainer** · [Nanthish S](https://github.com/nanthishvaran17)<br/>
Department of CSE (Cyber Security) · Nandha Engineering College · Erode
