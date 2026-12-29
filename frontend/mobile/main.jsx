import { Gestures, StudentReport } from "./Phone";
import {
  Accounts,
  Login,
  Monitor,
  FilterBox,
  Launch,
  tracked,
  sites,
  fresh,
  matches,
} from "./Workspace";
import React, { useState as state } from "react";
import { createRoot } from "react-dom/client";
import Papa from "papaparse";
import { getInitials, formatDateTime } from "../src/lib/utils";
import {
  ShieldCheck,
  House,
  Users,
  Files,
  Menu,
  Plus,
  ChevronRight,
  GraduationCap,
  UserRoundCheck,
  FileCheck2,
  Search,
  Pencil,
  Trash2,
  Download,
  Upload,
  History,
  X,
  ChartColumn,
  BookOpen,
  Check,
  FileSpreadsheet,
  Database,
  ArrowLeft,
  FileText,
  Layers,
  UserPlus,
  Clock3,
  Award,
} from "lucide-react";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import "./add.css";
import "./nexus.css";
import {
  Overview,
  StudentTracking,
  Goals,
  Insights,
  indexAccounts,
} from "./Tracking";
const phone = window.Phone || {
  read: () => localStorage.nexus,
  save: (s) => {
    localStorage.nexus = s;
    return true;
  },
  write: (d, n) => {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([d]));
    a.download = n;
    a.click();
  },
};
const blank = { version: 1, students: [], mentors: [], records: [], log: [] },
  keys = [
    "register_number",
    "full_name",
    "institutional_email",
    "academic_year",
    "section",
  ];
const years = ["1", "2", "3", "4"],
  platforms = [
    "TryHackMe",
    "Hack The Box",
    "PortSwigger",
    "Cisco NetAcad",
    "LeetCode",
    "GitHub",
    "Other",
  ],
  kinds = [
    "Certificate",
    "Platform account",
    "Lab evidence",
    "Course",
    "Mentor note",
  ],
  statuses = ["Pending", "Verified", "Needs revision", "Rejected"];
const role = window.Phone ? phone.role() : "HOD",
  owner = role === "HOD",
  manager = owner || role === "Admin",
  student = role === "Student";
const uid = () => crypto.getRandomValues(new Uint32Array(3)).join("-");
const need = (ok, msg) => {
  if (!ok) throw Error(msg);
};
function validate(d) {
  need(d.version === 1 && Array.isArray(d.log), "Choose a Nexus backup");
  need(
    d.targets == null ||
      (Array.isArray(d.targets) &&
        d.targets.length === 4 &&
        d.targets.every((x) => Number.isInteger(x) && x >= 0 && x <= 1000000)),
    "Invalid platform targets",
  );
  const ids = new Set(),
    regs = new Set(),
    emails = new Set();
  for (let list of [d.mentors, d.students, d.records])
    for (let o of list) {
      need(
        Object.values(o).every((v) => typeof v === "string") &&
          o.id &&
          !ids.has(o.id),
        "Invalid or duplicate ID",
      );
      ids.add(o.id);
    }
  for (let p of [...d.mentors, ...d.students]) {
    need(p.full_name?.trim(), "Enter a name");
    if (p.institutional_email) {
      let e = p.institutional_email.toLowerCase();
      need(
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e),
        "Invalid email for " + p.full_name,
      );
      need(!emails.has(e), "Duplicate email for " + p.full_name);
      emails.add(e);
    }
  }
  for (let s of d.students) {
    let reg = s.register_number?.trim().toUpperCase();
    need(
      reg && s.section?.trim() && years.includes(s.academic_year),
      "Check register number, section and year (1–4) for " + s.full_name,
    );
    need(!regs.has(reg), "Duplicate register number " + reg);
    regs.add(reg);
    need(
      !s.mentor || d.mentors.some((m) => m.id === s.mentor),
      "Unknown mentor",
    );
  }
  for (let r of d.records)
    need(
      d.students.some((s) => s.id === r.student) &&
        r.title?.trim() &&
        platforms.includes(r.platform) &&
        (r.progress == null ||
          (/^\d{1,7}$/.test(r.progress) && Number(r.progress) <= 1000000)) &&
        statuses.includes(r.status) &&
        kinds.includes(r.kind),
      "Invalid learning record",
    );
  need(
    d.log.every(
      (l) =>
        typeof l.action === "string" && Number.isFinite(Date.parse(l.time)),
    ),
    "Invalid history",
  );
  return d;
}
function Crest() {
  return (
    <svg className="crest" aria-hidden="true" viewBox="0 0 180 150">
      <defs>
        <linearGradient id="plate" x2="1" y2=".6">
          <stop stopColor="#3369ad" />
          <stop offset="1" stopColor="#0bc2b2" />
        </linearGradient>
        <linearGradient id="face" x2=".9" y2=".85">
          <stop stopColor="#acfff4" />
          <stop offset=".5" stopColor="#36e8d6" />
          <stop offset="1" stopColor="#028ba7" />
        </linearGradient>
        <linearGradient id="core" x2=".35" y2="1">
          <stop stopColor="#137789" />
          <stop offset="1" stopColor="#09234b" />
        </linearGradient>
        <radialGradient id="glow">
          <stop stopColor="#48fff4" stopOpacity=".6" />
          <stop offset="1" stopColor="#29ffeb" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse fill="url(#glow)" cx="94" cy="90" rx="83" ry="55" />
      {[24, 12, 0].map((y, i) => (
        <g
          key={y}
          transform={"translate(0 " + y + ")"}
          opacity={0.42 + i * 0.27}
        >
          <path
            d="M22 86L90 58 158 86V92Q158 95 153 97L96 122Q90 125 84 122L27 97Q22 95 22 92Z"
            fill="#092446"
            stroke="url(#plate)"
          />
          <path
            d="M26 83L83 59Q90 56 97 59L154 83Q162 86 154 90L97 115Q90 118 83 115L26 90Q18 86 26 83Z"
            fill="url(#plate)"
            fillOpacity=".38"
            stroke="#73fdec"
            strokeWidth=".85"
          />
        </g>
      ))}
      <ellipse cx="90" cy="89" rx="46" ry="16" fill="url(#glow)" />
      <g transform="translate(50 6) rotate(8 40 50)">
        <path
          d="M40 2L79 17V45Q78 74 40 94L33 93 1 21Z"
          fill="#0a9dba"
          stroke="#7dfbf7"
        />
        <path
          d="M34 1Q54 12 73 16V43Q72 72 34 93Q-2 75 -3 44V16Q18 11 34 1Z"
          fill="url(#face)"
          stroke="#c3fffb"
          strokeWidth="1.4"
        />
        <path
          d="M34 10L65 22V44Q64 66 34 84Q5 67 5 43V22Z"
          fill="url(#core)"
          stroke="#66fff1"
        />
        <path
          d="M19 45L31 56 52 31"
          fill="none"
          stroke="#89fff1"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="7"
        />
      </g>
      {[
        [26, 45],
        [151, 54],
        [137, 18],
        [39, 68],
        [12, 82],
        [163, 104],
      ].map(([x, y]) => (
        <g key={x}>
          <path d={`M${x} ${y}v17`} stroke="#6effef" opacity=".38" />
          <circle cx={x} cy={y} r="1.7" fill="#74fff3" />
        </g>
      ))}
    </svg>
  );
}
function Row({ icon: I, title, sub, onClick, extra }) {
  return (
    <button className="row" onClick={onClick}>
      <i>{I ? <I size={21} /> : getInitials(title)}</i>
      <span>
        {title}
        <small>{sub}</small>
      </span>
      {extra}
      <ChevronRight size={16} />
    </button>
  );
}
function App({ initial }) {
  const [adv, A] = state({}),
    [kind, kindSet] = state(kinds[0]),
    [platform, platformSet] = state(tracked[0]);
  const [lookup, findStudent] = state("");
  const [from, remember] = state(null);
  const scroll = React.useRef(null);
  const [db, set] = state(initial),
    [page, route] = state("Home"),
    [modal, show] = state(null),
    [query, Q] = state(""),
    [filter, F] = state("All"),
    [who, W] = state(""),
    [error, E] = state(""),
    [toast, T] = state(""),
    [type, K] = state("All");
  const { students: S, mentors: M, records: R } = db;
  const accounts = React.useMemo(() => indexAccounts(R), [R]);
  const targets = db.targets || [0, 0, 0, 0];
  const [preset, Preset] = state({});
  function view(i, status = "All", yr = "All") {
    go("Platforms");
    Preset({ i, status, yr });
  }
  const people = new Map(S.map((s) => [s.id, s])),
    faculty = new Map(M.map((m) => [m.id, m])),
    person = (id) => people.get(id),
    mentor = (id) => faculty.get(id),
    selected = person(who),
    pending = R.filter((r) => r.status === "Pending"),
    certs = R.filter(
      (r) => r.kind === "Certificate" && r.status === "Verified",
    );
  const go = (p, f = "All", id = "") => {
    A({});
    T("");
    if (p === "Platforms") Preset({});
    route(p);
    F(f);
    Q("");
    K("All");
    W(id);
    show(null);
    E("");
    window.scrollTo(0, 0);
  };
  const open = (mode, data = {}, more = {}) => {
    kindSet(data.kind || kinds[0]);
    platformSet(data.platform || tracked[0]);
    findStudent("");
    T("");
    E("");
    show({ mode, data, ...more });
  };
  const close = () => {
    show(null);
    E("");
  };
  const back = () => {
    if (modal) close();
    else if (page === "Profile" && from) {
      if (from.monitor) {
        view(from.monitor.i, from.monitor.status, from.monitor.yr);
        Preset(from.monitor);
      } else go("Students", from.filter);
      Q(from.query);
      A(from.adv);
      scroll.current = from.y;
    } else if (page === "Profile") go("Students");
    else if (["Mentors", "History", "Reports", "Data", "Access"].includes(page))
      go("More");
    else if (page !== "Home") go("Home");
    else return false;
    return true;
  };
  React.useLayoutEffect(() => {
    if (
      (page === "Students" || page === "Platforms") &&
      scroll.current != null
    ) {
      window.scrollTo(0, scroll.current);
      scroll.current = null;
    }
  }, [page]);
  window.goBack = back;
  const menu = () => (phone.menu ? phone.menu(page) : go("More"));
  function refresh() {
    if (modal) return;
    try {
      const fresh = validate(
        JSON.parse(
          phone.read() || (window.Phone ? "null" : JSON.stringify(blank)),
        ),
      );
      set(fresh);
      if (page === "Profile" && !fresh.students.some((s) => s.id === who))
        go("Students");
      T("Refreshed from this device");
    } catch {
      T("Refresh failed. Current view kept.");
    }
    clearTimeout(window.timer);
    window.timer = setTimeout(() => T(""), 2000);
  }
  window.navigatePhone = (target) => {
    if (modal) return;
    if (target === "Refresh") return refresh();
    if (
      [
        "Home",
        "Reports",
        "Students",
        "Records",
        "Platforms",
        "More",
        ...(manager ? ["Mentors", "Data", "History"] : []),
        ...(owner ? ["Access"] : []),
      ].includes(target)
    )
      go(target);
  };

  function commit(changes, action, after) {
    try {
      let d = validate({
        ...db,
        ...changes,
        log: [
          { time: new Date().toISOString(), action },
          ...(changes.log || db.log),
        ].slice(0, 500),
      });
      if (!manager) {
        need(
          mode === "records" && phone.submit(JSON.stringify(d.records[0])),
          "Could not save this record. Check your permissions.",
        );
        d = validate(JSON.parse(phone.read()));
      } else
        need(
          phone.save(JSON.stringify(d), mode === "Restore"),
          "Save failed. Check available storage.",
        );
      set(d);
      close();
      after?.();
      T(action);
      clearTimeout(window.timer);
      window.timer = setTimeout(() => T(""), 1600);
    } catch (e) {
      E(e.message);
    }
  }
  const mode = modal?.mode,
    o = modal?.data || {},
    label = { students: "student", mentors: "mentor", records: "record" }[mode];
  function save(e) {
    e.preventDefault();
    let item = {
      ...o,
      id: o.id || uid(),
      ...Object.fromEntries(
        [...new FormData(e.target)].map(([k, v]) => [k, v.trim()]),
      ),
    };
    if (mode === "students") {
      item.register_number = item.register_number.toUpperCase();
      item.section = item.section.toUpperCase();
    }
    if (mode === "records") {
      item.updated = new Date().toISOString();
      if (student) item.status = "Pending";
      if (item.kind !== "Platform account") delete item.progress;
      if (item.kind === "Platform account" && item.progress === "")
        delete item.progress;
    }
    commit(
      { [mode]: [item, ...db[mode].filter((a) => a.id !== item.id)] },
      (o.id ? "Updated " : "Added ") +
        label +
        " · " +
        (item.full_name || item.title),
      () => {
        if (e.nativeEvent.submitter?.value === "next") {
          const n = pending.find((x) => x.id !== o.id);
          if (n) {
            open("records", n);
            return;
          }
        }
        if (!o.id && mode === "students") {
          remember(null);
          go("Profile", "All", item.id);
        } else if (!o.id && mode === "records" && page !== "Profile")
          go("Records");
      },
    );
  }
  function remove() {
    let { list } = modal,
      changes = { [list]: db[list].filter((a) => a.id !== o.id) };
    if (list === "students")
      changes.records = R.filter((r) => r.student !== o.id);
    if (list === "mentors")
      changes.students = S.map((s) =>
        s.mentor === o.id ? { ...s, mentor: "" } : s,
      );
    commit(changes, "Deleted " + (o.full_name || o.title), () => {
      if (list === "students") go("Students");
    });
  }
  const file = async (e, restore) => {
    let f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      need(f.size < 12000000, "File exceeds 12 MB");
      let raw = (await f.text()).replace(/^\uFEFF/, "");
      if (restore) {
        const { version, students, mentors, records, log, targets } =
          JSON.parse(raw);
        open(
          "Restore",
          validate({ version, students, mentors, records, log, targets }),
        );
        return;
      }
      let p = Papa.parse(raw, {
        header: true,
        skipEmptyLines: "greedy",
        transformHeader: (k) => k.trim().toLowerCase(),
      });
      need(
        !p.errors.length && keys.every((k) => p.meta.fields.includes(k)),
        "Use the CSV template with all five headers.",
      );
      let rows = p.data.map((row) => ({
        ...Object.fromEntries(keys.map((k) => [k, row[k].trim()])),
        register_number: row.register_number.trim().toUpperCase(),
        id: uid(),
        mentor: "",
      }));
      need(rows.length, "CSV has no students");
      validate({ ...db, students: [...S, ...rows] });
      open("Import", rows);
    } catch (err) {
      open("File error");
      E(err.message);
    }
  };
  const csv = (name, fields, rows) =>
    phone.write(
      "\uFEFF" +
        Papa.unparse(
          { fields, data: rows.map((r) => fields.map((k) => r[k] || "")) },
          { escapeFormulae: true },
        ),
      "Nexus-" + name + ".csv",
    );
  const search = (a) =>
    a.join(" ").toLowerCase().includes(query.toLowerCase().trim());
  const importProgress = async (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      need(f.size < 5000000, "Choose a CSV smaller than 5 MB");
      const p = Papa.parse((await f.text()).replace(/^\uFEFF/, ""), {
        header: true,
        skipEmptyLines: "greedy",
        transformHeader: (k) => k.trim().toLowerCase(),
      });
      need(
        !p.errors.length &&
          p.data.length &&
          progressFields.every((k) => p.meta.fields.includes(k)),
        "Use the platform CSV template.",
      );
      const index = new Map(
        S.map((s) => [s.register_number.trim().toUpperCase(), s.id]),
      );
      const seen = new Set();
      const items = p.data.map((r, i) => {
        const student = index.get(r.register_number?.trim().toUpperCase()),
          platform = tracked.find(
            (x) => x.toLowerCase() === r.platform?.trim().toLowerCase(),
          );
        const title = r.account?.trim(),
          progress = r.progress?.trim();
        need(
          student &&
            platform &&
            title &&
            title.length <= 140 &&
            /^\d{1,7}$/.test(progress) &&
            Number(progress) <= 1000000,
          "Check register number, platform, account and whole-number progress on row " +
            (i + 2),
        );
        const key = student + "|" + platform;
        need(
          !seen.has(key),
          "Duplicate student and platform on row " + (i + 2),
        );
        seen.add(key);
        return {
          id: uid(),
          student,
          platform,
          title,
          progress: String(Number(progress)),
          kind: "Platform account",
          status: "Pending",
          notes: "CSV progress update",
          updated: new Date().toISOString(),
        };
      });
      open("Import progress", items);
    } catch (err) {
      open("File error");
      E(err.message);
    }
  };
  const progressFields = ["register_number", "platform", "account", "progress"];
  const grouped = new Map();
  for (const r of R) {
    if (!grouped.has(r.student)) grouped.set(r.student, []);
    grouped.get(r.student).push(r);
  }
  const relevant = (s) => {
    if (!matches(s, adv)) return false;
    const list = (grouped.get(s.id) || []).filter(
      (r) => !adv.platform || r.platform === adv.platform,
    );
    const accounts = list.filter(
      (r) => r.kind === "Platform account" && tracked.includes(r.platform),
    );
    const current = accounts.filter(
      (r, i) => accounts.findIndex((a) => a.platform === r.platform) === i,
    );
    if (adv.platform && !adv.account && !adv.certificate && !current.length)
      return false;
    if (adv.account === "Missing" && current.length) return false;
    if (adv.account === "Added" && !current.length) return false;
    if (
      adv.account === "Stale (30 days)" &&
      !current.some((r) => !fresh(r, 30))
    )
      return false;
    if (
      statuses.includes(adv.account) &&
      !current.some((r) => r.status === adv.account)
    )
      return false;
    if (
      adv.certificate &&
      list.some((r) => r.kind === "Certificate" && r.status === "Verified") !==
        (adv.certificate === "Has one")
    )
      return false;
    return true;
  };
  const students = S.filter(
    (s) =>
      relevant(s) &&
      (filter === "All" || filter === s.academic_year) &&
      search([
        s.full_name,
        s.register_number,
        s.section,
        s.institutional_email,
        mentor(s.mentor)?.full_name,
      ]),
  );
  if (adv.sort)
    students.sort((a, b) =>
      a[
        {
          Name: "full_name",
          "Register number": "register_number",
          Year: "academic_year",
        }[adv.sort]
      ].localeCompare(
        b[
          {
            Name: "full_name",
            "Register number": "register_number",
            Year: "academic_year",
          }[adv.sort]
        ],
        undefined,
        { numeric: true },
      ),
    );
  const records = R.filter(
    (r) =>
      matches(person(r.student), adv) &&
      (!adv.platform || adv.platform === r.platform) &&
      (!adv.time ||
        (adv.time === "Last 7 days"
          ? fresh(r, 7)
          : adv.time === "Last 30 days"
            ? fresh(r, 30)
            : !fresh(r, 30))) &&
      (filter === "All" || r.status === filter) &&
      (type === "All" || type === r.kind) &&
      search([
        r.title,
        r.platform,
        person(r.student)?.full_name,
        person(r.student)?.register_number,
      ]),
  );
  const inspect = (r) => open(student ? "Record details" : "records", r);
  const exportRows = (name, rows) =>
    csv(
      name,
      [
        "register_number",
        "full_name",
        "academic_year",
        "section",
        "platform",
        "account",
        "progress",
        "status",
        "updated",
      ],
      rows.map(({ s, r }) => ({
        ...s,
        platform: name,
        account: r?.title,
        progress: r?.progress,
        status: r?.status || "No account",
        updated: r?.updated,
      })),
    );
  const record = (r) => (
    <Row
      key={r.id}
      icon={r.kind === "Certificate" ? Award : FileText}
      title={r.title}
      sub={person(r.student).full_name + " · " + r.platform}
      onClick={() => inspect(r)}
      extra={
        <b className={"status s" + statuses.indexOf(r.status)}>{r.status}</b>
      }
    />
  );
  const addRecord = () =>
    S.length
      ? open("records", { student: who || (student ? S[0].id : "") })
      : open(manager ? "First student" : "No assigned students");
  const add = () =>
    page === "Mentors"
      ? open("mentors")
      : page === "Students"
        ? open("students")
        : addRecord();
  const field = (name, title, opts, def = "", optional = false) => (
    <label>
      {title}
      {opts ? (
        <select name={name} required={!optional} defaultValue={o[name] || def}>
          {opts.map((a) => {
            let [v, l] = Array.isArray(a) ? a : [a, a];
            return (
              <option key={v} value={v}>
                {l}
              </option>
            );
          })}
        </select>
      ) : (
        <input
          name={name}
          type={name === "institutional_email" ? "email" : "text"}
          required={!optional}
          defaultValue={o[name] || def}
          maxLength="140"
        />
      )}
    </label>
  );
  const chips = (arr) => (
    <div className="chips">
      {["All", ...arr].map((a) => (
        <button
          key={a}
          className={a === filter ? "active" : ""}
          aria-pressed={a === filter}
          onClick={() => F(a)}
        >
          {a !== "All" && arr === years ? "Year " + a : a}
        </button>
      ))}
    </div>
  );
  const empty = (title, desc, act, cb) => (
    <div className="empty">
      <Layers />
      <h3>{title}</h3>
      <small>{desc}</small>
      {act && (
        <button className="primary" onClick={cb}>
          {act}
        </button>
      )}
    </div>
  );
  const setup = manager && !S.length;
  const quickActions = (
    <>
      <h2>{setup ? "Start your roster" : "Quick actions"}</h2>
      <div
        className="actions"
        style={setup ? { gridTemplateColumns: "1fr 1fr" } : undefined}
      >
        {manager ? (
          <>
            <button onClick={() => open("students")}>
              <UserPlus />
              Add student
            </button>
            <button onClick={() => go("Data")}>
              <Upload />
              Import CSV
            </button>
          </>
        ) : (
          <>
            <button onClick={() => go("Students")}>
              <Users />
              Directory
            </button>
            <button onClick={() => go("Records")}>
              <Files />
              Records
            </button>
          </>
        )}
        {!setup && (
          <button onClick={addRecord}>
            <FileCheck2 />
            Add record
          </button>
        )}
      </div>
    </>
  );
  return (
    <>
      <Gestures disabled={!!modal} menu={menu} refresh={refresh} />
      <header>
        <button
          className="menuKey"
          aria-label="Open navigation drawer"
          onClick={menu}
        >
          <Menu size={23} />
        </button>
        <div>
          CyberTrack <em>Nexus</em>
          <small>Nandha Engineering College</small>
        </div>
        <button className="hod" onClick={() => go("More")}>
          {role}
        </button>
      </header>
      <main key={page}>
        <div className="heading">
          {!["Home", "Students", "Records", "More"].includes(page) && (
            <button onClick={back}>
              <ArrowLeft />
            </button>
          )}
          <h1>
            {page === "Home"
              ? "Overview"
              : page === "Profile"
                ? "Student profile"
                : page === "Data"
                  ? "Import & backup"
                  : page}
          </h1>
          {page === "Home" && (
            <button className="reportlink" onClick={() => go("Reports")}>
              <ChartColumn size={17} /> Reports
            </button>
          )}
          {(manager
            ? ["Students", "Records", "Profile", "Mentors"]
            : ["Records", "Profile"]
          ).includes(page) && (
            <button className="primary" onClick={add}>
              <Plus size={19} /> Add
            </button>
          )}
        </div>
        {page === "Home" && (
          <>
            <div className="dateLine">
              {new Date().toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}{" "}
              · On device
            </div>
            {setup && quickActions}
            <Overview
              {...{ S, accounts, go, student, manager, years, targets, view }}
            />
            <div className="stats">
              {[
                [
                  Clock3,
                  pending.length,
                  "To review",
                  () => go("Records", "Pending"),
                ],
                [
                  Award,
                  certs.length,
                  "Verified certs",
                  () => {
                    go("Records", "Verified");
                    K("Certificate");
                  },
                ],
                manager
                  ? [UserRoundCheck, M.length, "Mentors", () => go("Mentors")]
                  : [BookOpen, 4, "Platforms", () => go("Platforms")],
              ].map(([I, v, l, cb]) => (
                <button key={l} onClick={cb}>
                  <span>
                    <I size={19} />
                    <strong>{v}</strong>
                  </span>
                  {l}
                </button>
              ))}
            </div>
            {!setup && quickActions}
            <h2>
              {student ? "My submissions" : "Review queue"}
              <button onClick={() => go("Records", "Pending")}>
                View all <ChevronRight size={15} />
              </button>
            </h2>
            {pending.length ? (
              <section>{pending.slice(0, 4).map(record)}</section>
            ) : (
              <section className="clear">
                <i>
                  <FileCheck2 />
                </i>
                <div>
                  No pending reviews
                  <small>
                    {S.length
                      ? "All caught up for now."
                      : "Add a student to start tracking work."}
                  </small>
                </div>
              </section>
            )}
            <p className="foot">Offline workspace · Saved on this phone</p>
          </>
        )}
        {["Students", "Records", "Mentors"].includes(page) && (
          <>
            <div className="search">
              <Search size={19} />
              <input
                aria-label="Search"
                value={query}
                onChange={(e) => Q(e.target.value)}
                placeholder={
                  page === "Mentors"
                    ? "Search mentors"
                    : "Name or register number"
                }
              />
              {query && (
                <button aria-label="Clear search" onClick={() => Q("")}>
                  <X size={19} />
                </button>
              )}
            </div>
            {page === "Students" && (
              <>
                {chips(years)}
                <FilterBox students={S} mentors={M} values={adv} change={A} />
              </>
            )}
          </>
        )}
        {page === "Students" && (
          <>
            <h2>
              {students.length} students
              {manager && (
                <button
                  onClick={() => csv("filtered-students", keys, students)}
                >
                  Export CSV
                </button>
              )}
            </h2>
            {students.length ? (
              <section>
                {students.map((s) => (
                  <Row
                    key={s.id}
                    title={s.full_name}
                    extra={
                      <span
                        className="miniScore"
                        aria-label="Verified platforms"
                      >
                        {
                          tracked.filter(
                            (p) => accounts(s.id, p)[0]?.status === "Verified",
                          ).length
                        }
                        /4
                      </span>
                    }
                    sub={
                      s.register_number +
                      " · Year " +
                      s.academic_year +
                      " / " +
                      s.section
                    }
                    onClick={() => {
                      remember({ filter, query, adv, y: window.scrollY });
                      go("Profile", "All", s.id);
                    }}
                  />
                ))}
              </section>
            ) : (
              empty(
                S.length ? "No matches" : "No students yet",
                "Check the filters or contact the HOD.",
                manager ? "Add student" : "",
                add,
              )
            )}
          </>
        )}
        {page === "Profile" && selected && (
          <>
            <section className="profile">
              <div className="profiletop">
                <i>{getInitials(selected.full_name)}</i>
                <div>
                  <h2>{selected.full_name}</h2>
                  <small>
                    {selected.register_number} · Year {selected.academic_year} /{" "}
                    {selected.section}
                  </small>
                </div>
              </div>
              <div className="details">
                <small>Institutional email</small>
                {selected.institutional_email || "Not added"}
                {!student && (
                  <>
                    <small>Assigned mentor</small>
                    {mentor(selected.mentor)?.full_name || "Unassigned"}
                  </>
                )}
              </div>
              {manager && (
                <div className="profileTools">
                  <button
                    className="primary"
                    onClick={() => open("students", selected)}
                  >
                    <Pencil size={17} />
                    Edit student
                  </button>
                  <button
                    className="removeNow"
                    aria-label="Remove student"
                    onClick={() =>
                      open("Confirm deletion", selected, { list: "students" })
                    }
                  >
                    <Trash2 size={19} />
                  </button>
                </div>
              )}
            </section>
            <StudentReport students={[selected]} profile />
            <StudentTracking
              s={selected}
              {...{ accounts, targets, open, inspect }}
            />
            <h2>Learning records</h2>
            {R.some((r) => r.student === who) ? (
              <section>
                {R.filter((r) => r.student === who).map(record)}
              </section>
            ) : (
              empty(
                "No records yet",
                "Track an account, achievement or mentor note.",
                "Add record",
                addRecord,
              )
            )}
          </>
        )}
        {page === "Records" && (
          <>
            <div className="pair filters">
              <label>
                Status
                <select value={filter} onChange={(e) => F(e.target.value)}>
                  {["All", ...statuses].map((v) => (
                    <option key={v} value={v}>
                      {v === "All" ? "All statuses" : v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Record type
                <select value={type} onChange={(e) => K(e.target.value)}>
                  {["All", ...kinds].map((v) => (
                    <option key={v} value={v}>
                      {v === "All" ? "All types" : v}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <FilterBox
              records
              students={S}
              mentors={M}
              values={adv}
              change={A}
            />
            <h2>
              {records.length} {records.length === 1 ? "record" : "records"}
              {(type !== "All" ||
                filter !== "All" ||
                query ||
                Object.values(adv).some(Boolean)) && (
                <button onClick={() => go("Records")}>Clear filters</button>
              )}
            </h2>
            {records.length ? (
              <section>{records.map(record)}</section>
            ) : (
              empty(
                "No matching records",
                "Try a different status or add a record.",
                "Add record",
                addRecord,
              )
            )}
          </>
        )}
        {page === "Mentors" && (
          <>
            <p>Assign a mentor from Edit student.</p>
            <section>
              {M.filter((m) =>
                search([m.full_name, m.institutional_email]),
              ).map((m) => (
                <Row
                  key={m.id}
                  title={m.full_name}
                  sub={S.filter((s) => s.mentor === m.id).length + " students"}
                  onClick={() => open("mentors", m)}
                />
              ))}
            </section>
            {!M.length &&
              empty(
                "No mentors yet",
                "Create your department mentor list.",
                "Add mentor",
                add,
              )}
          </>
        )}
        {page === "Platforms" && (
          <Monitor
            preset={preset}
            targets={targets}
            S={S}
            M={M}
            R={R}
            student={student}
            open={open}
            inspect={inspect}
            profile={(id, monitor) => {
              remember({ monitor, query: "", adv: {}, y: window.scrollY });
              go("Profile", "All", id);
            }}
            exportRows={manager ? exportRows : null}
          />
        )}
        {page === "Access" && owner && <Accounts S={S} M={M} />}
        {page === "More" && (
          <>
            <section>
              {[
                [BookOpen, "Platforms", "Four learning platforms"],
                ...(owner
                  ? [
                      [
                        ShieldCheck,
                        "Access",
                        "Manage local roles and passwords",
                      ],
                    ]
                  : []),
                [Users, "Mentors", "Faculty and student assignments"],
                [
                  ChartColumn,
                  "Reports",
                  "Year totals, platform activity and CSV",
                ],
                [Database, "Data", "Import students, back up or restore"],
                [History, "History", "Last 500 changes on this phone"],
              ]
                .filter(
                  ([, t]) => manager || ["Platforms", "Reports"].includes(t),
                )
                .map(([I, t, s]) => (
                  <Row
                    key={t}
                    icon={I}
                    title={t === "Data" ? "Import & backup" : t}
                    sub={s}
                    onClick={() => go(t)}
                  />
                ))}
            </section>
            {window.Phone && (
              <button className="primary wide" onClick={() => phone.logout()}>
                Sign out
              </button>
            )}
            <p>
              Pull down at the top to refresh local data. Swipe right from the
              left edge or tap the menu to open navigation.
            </p>
            <p>CyberTrack Nexus · {role} · v2.1</p>
            <p>
              This workspace is private to this device. Records are entered
              manually. Back up before uninstalling or changing phones.
            </p>
          </>
        )}
        {page === "History" && (
          <section>
            {db.log.length
              ? db.log.map((l, i) => (
                  <div className="entry" key={i}>
                    {l.action}
                    <small>{formatDateTime(l.time)}</small>
                  </div>
                ))
              : empty("No changes yet", "Saved actions will appear here.")}
          </section>
        )}
        {page === "Reports" && (
          <>
            <StudentReport students={S} />
            <Insights
              {...{ S, R, accounts, targets, open, manager, csv, view, go }}
            />
            <h2>
              {student
                ? "My totals"
                : manager
                  ? "Department totals · All years"
                  : "Assigned students · All years"}
            </h2>
            <section>
              {[...years, ...tracked].map((a) => {
                let n = years.includes(a)
                  ? S.filter((s) => s.academic_year === a).length
                  : new Set(
                      R.filter(
                        (r) =>
                          r.platform === a && r.kind === "Platform account",
                      ).map((r) => r.student),
                    ).size;
                return (
                  <React.Fragment key={a}>
                    {a === platforms[0] && (
                      <h2 className="entry">Students with platform accounts</h2>
                    )}
                    <div className="bar">
                      {years.includes(a) ? "Year " + a : a}
                      <progress value={n} max={S.length || 1} />
                      {n}
                    </div>
                  </React.Fragment>
                );
              })}
            </section>
            {manager && (
              <>
                <h2>Export reports</h2>
                <section>
                  <Row
                    icon={Download}
                    title="Student register"
                    sub="CSV with mentors and certificate counts"
                    onClick={() =>
                      csv(
                        "students",
                        [...keys, "mentor_name", "verified_certificates"],
                        S.map((s) => ({
                          ...s,
                          mentor_name: mentor(s.mentor)?.full_name,
                          verified_certificates: String(
                            certs.filter((c) => c.student === s.id).length,
                          ),
                        })),
                      )
                    }
                  />
                  <Row
                    icon={Download}
                    title="Learning records"
                    sub="CSV with review status and notes"
                    onClick={() =>
                      csv(
                        "records",
                        [
                          "register_number",
                          "full_name",
                          "kind",
                          "title",
                          "platform",
                          "progress",
                          "status",
                          "notes",
                          "updated",
                        ],
                        R.map((r) => ({ ...person(r.student), ...r })),
                      )
                    }
                  />
                </section>
              </>
            )}
          </>
        )}
        {page === "Data" && (
          <>
            <h2>Student register</h2>
            <section>
              <Row
                icon={Download}
                title="Download CSV template"
                sub="Fill in one row per student. Use year 1–4."
                onClick={() => csv("template", keys, [])}
              />
              <Row
                icon={FileSpreadsheet}
                title="Import students"
                sub="Preview a CSV before adding students"
                onClick={() => document.querySelector("#csv").click()}
              />
            </section>
            <h2>Platform progress</h2>
            <section>
              <Row
                icon={Download}
                title="Progress CSV template"
                sub="One row per student and platform"
                onClick={() => csv("progress-template", progressFields, [])}
              />
              <Row
                icon={Upload}
                title="Import progress CSV"
                sub="Add updates to the review queue"
                onClick={() => document.querySelector("#progressCSV").click()}
              />
            </section>
            <input
              hidden
              id="progressCSV"
              type="file"
              onChange={importProgress}
            />
            <p>
              Use TryHackMe, Hack The Box, PortSwigger or Cisco NetAcad. Enter
              the total number of rooms, machines, labs or courses completed.
              Each import creates a new pending record.
            </p>
            <h2>Device backup</h2>
            <section>
              <Row
                icon={Database}
                title="Save full backup"
                sub="Students, mentors, records and history"
                onClick={() =>
                  phone.write(
                    JSON.stringify(db),
                    "Nexus-" + new Date().toISOString().slice(0, 10) + ".json",
                  )
                }
              />
              {owner && (
                <Row
                  icon={Upload}
                  title="Restore backup"
                  sub="Replace current data from a JSON file"
                  onClick={() => document.querySelector("#json").click()}
                />
              )}
            </section>
            <p>
              Exports contain readable student data. Keep them in a private
              location. Duplicate register numbers or emails stop the entire
              import.
            </p>
            <input
              hidden
              id="csv"
              type="file"
              onChange={(e) => file(e, false)}
            />
            <input
              hidden
              id="json"
              type="file"
              onChange={(e) => file(e, true)}
            />
          </>
        )}
      </main>
      <nav>
        {[
          [House, "Home"],
          [Users, "Students"],
          [Files, "Records"],
          [BookOpen, "Platforms"],
          [Menu, "More"],
        ].map(([I, t]) => (
          <button
            key={t}
            className={
              t ===
              (page === "Profile"
                ? "Students"
                : ["Data", "Reports", "Mentors", "History", "Access"].includes(
                      page,
                    )
                  ? "More"
                  : page)
                ? "active"
                : ""
            }
            onClick={() => go(t)}
          >
            <I size={21} />
            {t}
          </button>
        ))}
      </nav>
      {modal && (
        <div className="overlay" key={o.id || mode}>
          <div className="sheet" role="dialog" aria-modal="true" key={mode}>
            <h2>
              <i>
                {mode === "students" ? (
                  <GraduationCap />
                ) : mode === "mentors" ? (
                  <UserRoundCheck />
                ) : mode === "records" ? (
                  <FileCheck2 />
                ) : mode === "Confirm deletion" ? (
                  <Trash2 />
                ) : (
                  <Database />
                )}
              </i>
              {label ? (o.id ? "Edit " : "Add ") + label : mode}
              <button aria-label="Close" onClick={close}>
                <X size={21} />
              </button>
            </h2>
            {mode === "Learning goals" && (
              <Goals
                targets={targets}
                save={(t) => commit({ targets: t }, "Learning goals saved")}
              />
            )}
            {label && (
              <form onSubmit={save}>
                {mode === "records" && o.id && (
                  <div className="reviewInfo">
                    {person(o.student)?.full_name} ·{" "}
                    {person(o.student)?.register_number}
                    <small>
                      {o.platform} · {o.status}
                    </small>
                  </div>
                )}
                {mode !== "records" && (
                  <>
                    {field("full_name", "Full name")}
                    {mode === "students" &&
                      field("register_number", "Register number")}
                    {field(
                      "institutional_email",
                      "Email (optional)",
                      null,
                      "",
                      true,
                    )}
                  </>
                )}
                {mode === "students" && (
                  <>
                    <div className="pair">
                      {field("academic_year", "Year", years, "3")}
                      {field("section", "Section", null, "A")}
                    </div>
                    {field(
                      "mentor",
                      "Mentor",
                      [
                        ["", "Unassigned"],
                        ...M.map((m) => [m.id, m.full_name]),
                      ],
                      "",
                      true,
                    )}
                  </>
                )}
                {mode === "records" && (
                  <>
                    {S.length > 10 && (
                      <label>
                        Find student
                        <input
                          type="search"
                          placeholder="Name or register number"
                          value={lookup}
                          onChange={(e) => findStudent(e.target.value)}
                        />
                      </label>
                    )}
                    <React.Fragment key={lookup}>
                      {field("student", "Student", [
                        ["", "Select student"],
                        ...S.filter((s) =>
                          (s.full_name + " " + s.register_number)
                            .toLowerCase()
                            .includes(lookup.trim().toLowerCase()),
                        ).map((s) => [
                          s.id,
                          s.full_name + " · " + s.register_number,
                        ]),
                      ])}
                    </React.Fragment>
                    <label>
                      Record type
                      <select
                        name="kind"
                        value={kind}
                        onChange={(e) => kindSet(e.target.value)}
                      >
                        {kinds
                          .filter((k) => !student || k !== "Mentor note")
                          .map((k) => (
                            <option key={k}>{k}</option>
                          ))}
                      </select>
                    </label>
                    {field(
                      "title",
                      kind === "Platform account"
                        ? "Username or platform ID"
                        : "Title",
                    )}
                    <label>
                      Platform
                      <select
                        name="platform"
                        value={platform}
                        onChange={(e) => platformSet(e.target.value)}
                      >
                        {(o.platform && !tracked.includes(o.platform)
                          ? [...tracked, o.platform]
                          : tracked
                        ).map((p) => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                    </label>
                    {kind === "Platform account" && (
                      <>
                        <label>
                          Completed{" "}
                          {sites.find((x) => x[0] === platform)?.[2] || "units"}{" "}
                          (cumulative)
                          <input
                            name="progress"
                            type="number"
                            inputMode="numeric"
                            min="0"
                            max="1000000"
                            defaultValue={o.progress || ""}
                          />
                        </label>
                        <Launch platform={platform} name={o.title} />
                      </>
                    )}
                    {student ? (
                      <p>Submitted as Pending for review.</p>
                    ) : (
                      field("status", "Review status", statuses)
                    )}
                    <label>
                      Notes or evidence URL
                      <textarea
                        name="notes"
                        maxLength="2000"
                        defaultValue={o.notes}
                      />
                    </label>
                  </>
                )}
                <div className="savebar">
                  {error && <p className="error">{error}</p>}
                  {mode === "records" &&
                    o.status === "Pending" &&
                    !student &&
                    pending.length > 1 && (
                      <button
                        className="wide secondary"
                        type="submit"
                        value="next"
                      >
                        Save &amp; review next
                      </button>
                    )}
                  <button className="primary wide">
                    <Check size={19} />
                    Save {label}
                  </button>
                </div>
                {manager && o.id && (
                  <button
                    type="button"
                    className="danger wide"
                    onClick={() => open("Confirm deletion", o, { list: mode })}
                  >
                    <Trash2 size={17} />
                    Delete {label}
                  </button>
                )}
              </form>
            )}
            {mode === "Record details" && (
              <div className="entry">
                {o.title}
                <p>
                  {o.platform} · {o.kind} · {o.status}
                </p>
                <p>{o.notes}</p>
                {o.kind === "Platform account" && (
                  <>
                    <p>Completed · {o.progress || "Not entered"}</p>
                    <Launch platform={o.platform} name={o.title} />
                    <button
                      className="primary wide"
                      onClick={() =>
                        open("records", {
                          student: o.student,
                          kind: o.kind,
                          title: o.title,
                          platform: o.platform,
                          progress: o.progress || "",
                        })
                      }
                    >
                      Submit new progress
                    </button>
                  </>
                )}
              </div>
            )}
            {mode === "Confirm deletion" && (
              <>
                <p>
                  Delete {o.full_name || o.title}?{" "}
                  {modal.list === "students"
                    ? "This also removes linked logins and " +
                      R.filter((r) => r.student === o.id).length +
                      " learning records."
                    : modal.list === "mentors"
                      ? "Assigned students will become unassigned and linked staff logins will be removed."
                      : ""}{" "}
                  This cannot be undone.
                </p>
                <button className="danger wide" onClick={remove}>
                  Delete permanently
                </button>
              </>
            )}
            {mode === "No assigned students" && <p>Ask the HOD or Admin to assign a student to your account before adding records.</p>}
            {mode === "First student" && (
              <>
                <p>Create a student before adding a learning record.</p>
                <button
                  className="primary wide"
                  onClick={() => open("students")}
                >
                  Add student
                </button>
              </>
            )}
            {mode === "Import progress" && (
              <>
                <p>
                  {o.length} updates will be added as Pending. Earlier records
                  stay in history.
                </p>
                {tracked.map((p) => (
                  <p key={p}>
                    {p} · {o.filter((r) => r.platform === p).length}
                  </p>
                ))}
                <button
                  className="primary wide"
                  onClick={() =>
                    commit(
                      { records: [...o, ...R] },
                      "Imported " + o.length + " progress updates",
                      () => go("Platforms"),
                    )
                  }
                >
                  Confirm progress import
                </button>
              </>
            )}
            {mode === "Import" && (
              <>
                <p>
                  {o.length} new students · {S.length + o.length} after import
                </p>
                {o.slice(0, 5).map((s) => (
                  <p key={s.id}>
                    {s.register_number} · {s.full_name}
                  </p>
                ))}
                <button
                  className="primary wide"
                  onClick={() =>
                    commit(
                      { students: [...S, ...o] },
                      "Imported " + o.length + " students",
                      () => go("Students"),
                    )
                  }
                >
                  Confirm import
                </button>
              </>
            )}
            {mode === "Restore" && (
              <>
                <p>
                  Replace all data on this phone with {o.students.length}{" "}
                  students, {o.mentors.length} mentors and {o.records.length}{" "}
                  learning records? Local logins will be removed. This cannot be
                  undone.
                </p>
                <button
                  className="danger wide"
                  onClick={() => commit(o, "Restored backup", () => go("Home"))}
                >
                  Replace all data
                </button>
              </>
            )}
            {!label && error && <p className="error">{error}</p>}
            {!label && (
              <button className="wide" onClick={close}>
                Cancel
              </button>
            )}
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
try {
  if (role || sessionStorage.getItem("intro"))
    document.querySelector("#intro")?.remove();
  else {
    sessionStorage.setItem("intro", "1");
    setTimeout(() => document.querySelector("#intro")?.remove(), 1450);
  }
  createRoot(document.querySelector("#root")).render(
    !role ? (
      <Login logo={<Crest />} />
    ) : (
      <App
        initial={validate(JSON.parse(phone.read() || JSON.stringify(blank)))}
      />
    ),
  );
} catch (e) {
  document.querySelector("#root").textContent =
    "Cannot read app storage. Keep your data intact and reopen the app.";
}
