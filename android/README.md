# CyberTrack Nexus for Android · 2.1

This offline Android companion keeps a single department workspace on one phone. Use the HOD device's screen lock to sign in as owner. Anyone who knows that credential can open the HOD workspace. Sign out before passing the phone to another person. The app has no network permission. Platform shortcuts launch the system browser.

## Android controls and student reports

Tap the menu or swipe right from the left edge to open the Android drawer. Pull down at the top of a page to reload the current device records. Forms ignore these gestures while open. The dashboard and forms run inside a bundled WebView.

Open a student profile or go to **Reports**, search by name or register number and select the student. **Save PDF** and **CSV** open Android’s file picker. **Share PDF** opens the Android share sheet. Check the recipient before sharing. A saved or shared copy can leave the phone. The temporary share link expires after one hour.

HOD and Admin can report on any student. Staff can report on their current assignments. Students can export only their own report. Java checks the current assignment before generating the file. Individual reports omit notes and show all submitted totals separately from verified progress.

To remove a student, use the trash button on their profile. Review the affected record count before confirming. Deletion also revokes linked student logins. Back up the workspace first.

## Weekly review

From **Reports → Set goals**, HOD or Admin can set cumulative completion targets. Zero leaves a goal disabled. Choose a year and a 7-day or 30-day window to see activity by last update date. Editing a record moves its activity to the new date. Use **Update** on a student profile to preserve the earlier entry and compare verified results. Use **Save & review next** to move through the queue.

## Start here

1. Back up the previous installation under More → Import & backup. Update using an APK signed with the same key.
2. Choose HOD on the login screen. Add mentors and import the student CSV. Assign each mentor under Edit student.
3. Open More → Access to grant local logins. Select a linked student or mentor for the corresponding role. Give each user a private password. To reset, revoke and recreate the account.
4. Open Platforms, select a card and add an account. Enter cumulative completions. Use the account ID for the title. TryHackMe usernames and numeric Hack The Box IDs have profile shortcuts. Other entries open the provider's site.
5. For bulk updates, use More → Import & backup → Progress CSV template. Use the exact platform names below. Duplicate student/platform pairs in one file reject that file.
6. Review pending entries. The monitor uses the most recently updated account per student and platform. Only verified latest accounts contribute to totals. Review older entries carefully since editing changes their update time. Stale means no account update in 30 days. Updates require entry or import. There is no automatic site polling or server synchronization.

| Platform | Cumulative unit |
| --- | --- |
| TryHackMe | Rooms |
| Hack The Box | Machines |
| PortSwigger | Labs |
| Cisco NetAcad | Courses |

| Role | Local permissions |
| --- | --- |
| HOD | Department data, exports, backup restore, grant and revoke local accounts |
| Admin | Department data, mentor assignments, imports and exports |
| Staff | Assigned students only, submit records and review work |
| Student | Own work only, submit pending updates, no mentor notes or self-approval |

Backups and CSV exports contain readable student information. Store them privately. Restoring a backup replaces the workspace and clears local logins. Password verifiers are stored separately. Removing a linked student or mentor removes access for that profile. The web project's accounts and PostgreSQL data are independent of this app.

## Build

Use Android SDK platform 35 and Build Tools 35.0.0, a JDK, Node, npm, Bash and zip. The script accepts an optional ECJ_JAR and BUILD_TOOLS_VERSION. Keep signing keys outside the repository. Supply absolute paths to an existing keystore with a single signing key and a private file containing the store password. Use a current Android System WebView.

```bash
(cd frontend && npm ci)
export ANDROID_HOME=/path/to/sdk
export KEYSTORE=/private/path/to/signing.p12
export KEYSTORE_PASSWORD_FILE=/private/path/to/password-file
bash android/build.sh
```

The output is android/build/CyberTrack-Nexus-v2.1.apk. A different key cannot update a previous installation directly.

## Verification

With Python Playwright installed, set CHROMIUM to the Chromium executable or install the browser through Playwright. Run the following in the repository root. Browser tests use synthetic data and the production assets extracted from the signed APK. The browser fallback is a local HOD test workspace. The roles test supplies a mock native bridge. Do not deploy the standalone mobile HTML as an authenticated website.

```bash
unzip -qo android/build/CyberTrack-Nexus-v2.1.apk 'assets/*' -d android/build
python -m http.server 8099 --bind 127.0.0.1 -d android/build/assets &
server=$!
trap 'kill "$server"' EXIT
for suite in scale ui platforms progress roles screens tracking phone; do
  python "android/$suite.py" || exit 1
done
```

The Java permission test uses org.json 20240303. Set JSON_JAR to its local jar path.

```bash
mkdir -p android/build/tests
javac -cp "$JSON_JAR" -d android/build/tests android/Access.java android/AccessTest.java android/Report.java android/ReportTest.java
java -cp "android/build/tests:$JSON_JAR" org.nandhaengg.cybertrack.hod.AccessTest
java -cp "android/build/tests:$JSON_JAR" org.nandhaengg.cybertrack.hod.ReportTest
```

Check the device credential prompt, file picker, background lock and external browser on an Android handset before operational rollout. Automated browser and JVM checks do not cover those Android interactions.
