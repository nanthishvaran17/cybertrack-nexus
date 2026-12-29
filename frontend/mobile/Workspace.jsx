import React, { useState } from "react";
import {
  ShieldCheck,
  ExternalLink,
  ChevronRight,
  SlidersHorizontal,
  LogIn,
  Trash2,
  Plus,
} from "lucide-react";
import { formatDate } from "../src/lib/utils";

export const sites = [
  ["TryHackMe", "TH", "rooms", "https://tryhackme.com/"],
  ["Hack The Box", "HT", "machines", "https://app.hackthebox.com/"],
  ["PortSwigger", "PS", "labs", "https://portswigger.net/web-security"],
  ["Cisco NetAcad", "CN", "courses", "https://www.netacad.com/"],
];
export const tracked = sites.map((x) => x[0]);
const native = window.Phone;
const urls = (i, name) => {
  const user = encodeURIComponent(name || "");
  if (i === 0 && /^[a-zA-Z0-9_.-]+$/.test(name || ""))
    return sites[i][3] + "p/" + user;
  if (i === 1 && /^\d+$/.test(name || ""))
    return sites[i][3] + "profile/" + user;
  return sites[i][3];
};
export function Launch({ platform, name }) {
  const i = tracked.indexOf(platform);
  if (i < 0) return null;
  const url = urls(i, name);
  return (
    <button
      type="button"
      className="launch"
      onClick={() =>
        native
          ? native.visit(url)
          : window.open(url, "_blank", "noopener,noreferrer")
      }
    >
      <ExternalLink size={16} />
      Open {url === sites[i][3] ? platform : "profile"}
    </button>
  );
}
export function Login({ logo }) {
  const [msg, set] = useState("");
  function login(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const status = native.login(
      f.get("username").trim().toLowerCase(),
      f.get("password"),
    );
    if (status) set(status);
    else location.reload();
  }
  return (
    <main className="signin">
      <div className="welcome">
        {logo}
        <span>CYBER SECURITY</span>
        <h1>
          CyberTrack
          <br />
          Nexus
        </h1>
        <small>Nandha Engineering College</small>
      </div>
      <section>
        <h2>Open workspace</h2>
        <button className="primary wide" onClick={() => native.ownerLogin()}>
          <ShieldCheck size={20} />
          HOD · Unlock with phone
        </button>
        <small>Use the device credential on the HOD’s phone.</small>
        <h2>Local account</h2>
        <form onSubmit={login}>
          <label>
            Username
            <input
              required
              name="username"
              autoCapitalize="none"
              autoComplete="username"
            />
          </label>
          <label>
            Password
            <input
              required
              name="password"
              type="password"
              maxLength={128}
              autoComplete="current-password"
            />
          </label>
          {msg && <p className="error">{msg}</p>}
          <button className="primary wide">
            <LogIn size={18} />
            Sign in
          </button>
        </form>
      </section>
      <p>
        Admin, staff and student accounts are created by the HOD on this device.
        Never share the phone PIN.
      </p>
    </main>
  );
}

export function Accounts({ S, M }) {
  const [list, update] = useState(() => JSON.parse(native?.users?.() || "[]"));
  const [role, R] = useState("Staff"),
    [msg, set] = useState(""),
    [del, D] = useState(""),
    [query, Q] = useState("");
  const rows = role === "Student" ? S : role === "Staff" ? M : [];
  function add(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const ok = native?.grant(
      f.get("username").trim().toLowerCase(),
      f.get("password"),
      role,
      f.get("link") || "",
    );
    if (!ok) {
      set("Check the username is unique, password length and linked profile.");
      return;
    }
    e.target.reset();
    Q("");
    set("Account created");
    update(JSON.parse(native.users()));
  }
  return (
    <>
      <p>
        Only the device owner can grant or revoke access. Use a separate
        password for each person.
      </p>
      <section className="panel">
        <form onSubmit={add}>
          <label>
            Role
            <select
              value={role}
              onChange={(e) => {
                R(e.target.value);
                Q("");
                set("");
              }}
            >
              {["Staff", "Student", "Admin"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <p>
            {
              {
                Staff:
                  "Reviews assigned students only. Select the corresponding mentor.",
                Student: "Views their own records and submits work for review.",
                Admin:
                  "Manages all students, records and exports. Cannot grant roles or restore backups.",
              }[role]
            }
          </p>
          {role !== "Admin" && (
            <>
              <label>
                Filter profiles
                <input
                  type="search"
                  value={query}
                  onChange={(e) => Q(e.target.value)}
                />
              </label>
              <label>
                Linked profile
                <select required name="link" key={role + query}>
                  <option value="">Choose profile</option>
                  {rows
                    .filter((v) =>
                      (v.full_name + " " + (v.register_number || ""))
                        .toLowerCase()
                        .includes(query.trim().toLowerCase()),
                    )
                    .map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.full_name} {v.register_number}
                      </option>
                    ))}
                </select>
              </label>
            </>
          )}
          <label>
            Username
            <input
              name="username"
              pattern="[a-zA-Z0-9._\-]{3,48}"
              required
              autoCapitalize="none"
              placeholder="3–48 letters, digits, dot, _ or -"
            />
          </label>
          <label>
            New password
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={10}
              maxLength={128}
              placeholder="At least 10 characters"
            />
          </label>
          <button className="primary wide">
            <Plus />
            Create account
          </button>
          {msg && <p role="status">{msg}</p>}
        </form>
      </section>
      <h2>Accounts ({list.length})</h2>
      <section>
        {list.map((a) => (
          <div className="entry" key={a.name}>
            {a.name}
            <small>
              {a.role} ·{" "}
              {[...M, ...S].find((r) => r.id === a.link)?.full_name ||
                "Department"}
            </small>
            {del === a.name ? (
              <div className="pair">
                <button onClick={() => D("")}>Cancel</button>
                <button
                  className="danger"
                  onClick={() => {
                    if (native.revoke(a.name)) {
                      D("");
                      update(JSON.parse(native.users()));
                      set("Access revoked");
                    }
                  }}
                >
                  Confirm revoke
                </button>
              </div>
            ) : (
              <button onClick={() => D(a.name)}>
                <Trash2 size={16} />
                Revoke
              </button>
            )}
          </div>
        ))}
      </section>
    </>
  );
}

export const fresh = (record, days) =>
  !!record && Date.parse(record.updated) >= Date.now() - days * 86400000;
export function FilterBox({
  students,
  mentors,
  values,
  change,
  records = false,
  compact = false,
}) {
  const fields = [
    ["section", "Section", [...new Set(students.map((s) => s.section))].sort()],
    [
      "mentor",
      "Mentor",
      [["none", "Unassigned"], ...mentors.map((m) => [m.id, m.full_name])],
    ],
    ...(records || compact ? [["year", "Year", ["1", "2", "3", "4"]]] : []),
    ...(!compact ? [["platform", "Platform", tracked]] : []),
    ...(records
      ? [["time", "Updated", ["Last 7 days", "Last 30 days", "Over 30 days"]]]
      : compact
        ? []
        : [
            [
              "account",
              "Platform account",
              [
                "Added",
                "Missing",
                "Verified",
                "Pending",
                "Needs revision",
                "Rejected",
                "Stale (30 days)",
              ],
            ],
            ["certificate", "Verified certificates", ["Has one", "None"]],
            ["sort", "Sort by", ["Name", "Register number", "Year"]],
          ]),
  ];
  const count = fields.filter(([key]) => values[key]).length;
  return (
    <details className="advanced">
      <summary>
        <SlidersHorizontal size={17} />
        Filters {count ? "· " + count + " active" : ""}
        <ChevronRight size={18} />
      </summary>
      <div className="filtergrid">
        {fields.map(([key, label, opts]) => (
          <label key={key}>
            {label}
            <select
              aria-label={label}
              value={values[key] || ""}
              onChange={(e) => change({ ...values, [key]: e.target.value })}
            >
              <option value="">All</option>
              {opts.map((x) => {
                let [v, l] = Array.isArray(x) ? x : [x, x];
                return (
                  <option key={v} value={v}>
                    {l}
                  </option>
                );
              })}
            </select>
          </label>
        ))}
      </div>
      <button onClick={() => change({})}>Reset filters</button>
    </details>
  );
}
export function matches(s, f) {
  return (
    (!f.year || s.academic_year === f.year) &&
    (!f.section || s.section === f.section) &&
    (!f.mentor || (s.mentor || "none") === f.mentor)
  );
}
export function Monitor({
  S,
  M,
  R,
  open,
  inspect,
  profile,
  exportRows,
  student,
  preset = {},
  targets,
}) {
  const [site, choose] = useState(preset.i || 0),
    [q, Q] = useState(preset.q || ""),
    [status, F] = useState(preset.status || "All"),
    [values, V] = useState(
      preset.values ||
        (preset.yr && preset.yr !== "All" ? { year: preset.yr } : {}),
    );
  const [platform, , unit] = sites[site];
  const cohort = S.filter(
    (s) =>
      matches(s, values) &&
      (s.full_name + " " + s.register_number)
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const latest = new Map();
  for (const r of R) {
    if (r.kind !== "Platform account" || !tracked.includes(r.platform))
      continue;
    const key = r.platform + "|" + r.student,
      prev = latest.get(key);
    if (!prev || Date.parse(prev.updated) < Date.parse(r.updated))
      latest.set(key, r);
  }
  const get = (s, p = platform) => latest.get(p + "|" + s.id);
  const rows = cohort.map((s) => ({ s, r: get(s) }));
  const stats = {
    All: () => true,
    "No account": (r) => !r,
    Pending: (r) => r?.status === "Pending",
    Verified: (r) => r?.status === "Verified",
    "Follow-up": (r) => r && ["Rejected", "Needs revision"].includes(r.status),
    Stale: (r) => r && !fresh(r, 30),
  };
  if (targets[site]) {
    stats["On target"] = (r) =>
      r?.status === "Verified" && Number(r.progress || 0) >= targets[site];
    stats["Below target"] = (r) => !stats["On target"](r);
  }
  const selected = rows.filter(({ r }) => stats[status](r));
  const progress = rows.reduce(
    (a, { r }) => a + (r?.status === "Verified" ? Number(r.progress || 0) : 0),
    0,
  );
  return (
    <>
      <div className="grid">
        {sites.map(([p, b], i) => {
          let added = cohort.filter((s) => get(s, p)).length;
          return (
            <button
              key={p}
              className={"platform p" + i + (i === site ? " chosen" : "")}
              aria-pressed={i === site}
              onClick={() => {
                choose(i);
                F("All");
              }}
            >
              <i>{b}</i>
              <span>{p}</span>
              <small>
                {added} / {cohort.length} added
              </small>
              <progress value={added} max={cohort.length || 1} />
            </button>
          );
        })}
      </div>
      <h2>{platform}</h2>
      <section className="panel">
        <strong>
          {progress} {unit} verified
        </strong>
        <small>Latest account per student · Manual progress</small>
        {targets[site] > 0 && (
          <small>
            {rows.filter(({ r }) => stats["On target"](r)).length} of{" "}
            {rows.length} at goal · {targets[site]} {unit} per student
          </small>
        )}
        <Launch platform={platform} />
      </section>
      <div className="search">
        <input
          placeholder="Name or register number"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
      </div>
      <FilterBox compact students={S} mentors={M} values={values} change={V} />
      <div className="limits">
        {Object.entries(stats).map(([t, fn]) => (
          <button
            key={t}
            className={status === t ? "selected" : ""}
            onClick={() => F(t)}
          >
            {t} · {rows.filter(({ r }) => fn(r)).length}
          </button>
        ))}
      </div>
      <small>
        Stale means no account update in 30 days. Follow-up includes revisions
        and rejections.
      </small>
      <h2>
        {selected.length} {selected.length === 1 ? "result" : "results"}
        {exportRows && (
          <button onClick={() => exportRows(platform, selected)}>
            Export CSV
          </button>
        )}
      </h2>
      <section>
        {selected.map(({ s, r }) => (
          <div className="entry" key={s.id}>
            <button
              className="studentName"
              onClick={() => profile(s.id, { i: site, status, values, q })}
            >
              {s.full_name}
              <ChevronRight size={16} />
            </button>
            <small>
              {s.register_number} · Year {s.academic_year} / {s.section}
            </small>
            {r ? (
              <>
                <p>
                  {r.title} ·{" "}
                  {r.progress == null
                    ? "Progress not recorded"
                    : r.progress + " " + unit}{" "}
                  · {r.status}
                </p>
                <small>Updated {formatDate(r.updated)}</small>
                <div className="pair">
                  <button onClick={() => inspect(r)}>
                    {student ? "View" : "Review"}
                  </button>
                  <button
                    onClick={() =>
                      open("records", {
                        student: s.id,
                        platform,
                        kind: "Platform account",
                        title: r.title,
                        progress: r.progress || "",
                        status: "Pending",
                      })
                    }
                  >
                    Log progress
                  </button>
                  <Launch name={r.title} platform={platform} />
                </div>
              </>
            ) : (
              <button
                onClick={() =>
                  open("records", {
                    student: s.id,
                    platform,
                    kind: "Platform account",
                  })
                }
              >
                <Plus size={16} />
                Add account
              </button>
            )}
          </div>
        ))}
        {!selected.length && <div className="empty">No matching students</div>}
      </section>
    </>
  );
}
