import React, { useState } from "react";
import {
  Cloud,
  Box,
  Network,
  Globe2,
  ArrowUpRight,
  Plus,
  ChartNoAxesCombined,
  ChevronRight,
  Target,
  Download,
  CheckCircle2,
  Clock,
  ArrowRight,
} from "lucide-react";
import { sites, tracked, fresh } from "./Workspace";
import { formatDate } from "../src/lib/utils";
const icons = [Cloud, Box, Globe2, Network];
export function Logo({ i }) {
  const I = icons[i];
  return (
    <i className={"mark t" + i}>
      <I size={20} />
    </i>
  );
}
const date = (x) => (x?.updated ? formatDate(x.updated) : "No update");
export function indexAccounts(records) {
  const map = new Map();
  for (const r of records) {
    if (r.kind !== "Platform account" || !tracked.includes(r.platform))
      continue;
    const k = r.student + "|" + r.platform;
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(r);
  }
  for (const a of map.values())
    a.sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated));
  return (id, p) => map.get(id + "|" + p) || [];
}
const verified = (r) => r?.status === "Verified";
function Ring({ value, total }) {
  const percent = total ? Math.round((100 * value) / total) : 0;
  return (
    <div className="dial">
      <svg viewBox="0 0 110 110" aria-hidden="true">
        <circle
          cx="55"
          cy="55"
          r="46"
          fill="none"
          stroke="#ffffff29"
          strokeWidth="8"
        />
        <circle
          cx="55"
          cy="55"
          r="46"
          strokeWidth="8"
          fill="none"
          stroke="#85f4d6"
          pathLength="100"
          strokeDasharray={percent + " 100"}
          strokeLinecap="round"
          transform="rotate(-90 55 55)"
        />
      </svg>
      <div>
        <strong>{percent}%</strong>Verified
      </div>
    </div>
  );
}
export function Overview({
  S,
  accounts,
  go,
  student,
  manager,
  years,
  targets,
  view,
}) {
  const counts = tracked.map(
    (p) => S.filter((s) => verified(accounts(s.id, p)[0])).length,
  );
  const total = counts.reduce((a, b) => a + b, 0);
  return (
    <>
      <section className="summary">
        <button
          className="headline"
          onClick={() =>
            student && S[0] ? go("Profile", "All", S[0].id) : go("Students")
          }
        >
          <div>
            <div className="overline">CSE · CYBER SECURITY</div>
            <strong className={student ? "myname" : ""}>
              {student ? S[0]?.full_name : S.length}
            </strong>
            <span>
              {student
                ? "My profile"
                : manager
                  ? "Students enrolled"
                  : "Assigned students"}{" "}
              <ArrowUpRight size={16} />
            </span>
          </div>
          <Ring value={total} total={S.length * 4} />
        </button>
        {student ? (
          <div className="studentline">{total} of 4 accounts verified</div>
        ) : (
          <footer>
            {years.map((y) => (
              <button key={y} onClick={() => go("Students", y)}>
                Year {y}
                <strong>{S.filter((s) => s.academic_year === y).length}</strong>
              </button>
            ))}
          </footer>
        )}
      </section>
      <h2 className="platformHeading">
        Platform coverage
        <button onClick={() => go("Platforms")}>
          View all <ChevronRight size={15} />
        </button>
      </h2>
      <div className="coverage">
        {sites.map(([p, , unit], i) => {
          const latest = S.map((s) => accounts(s.id, p)[0]);
          const completed = latest
            .filter(verified)
            .reduce((n, r) => n + Number(r.progress || 0), 0);
          return (
            <button key={p} className={"t" + i} onClick={() => view(i)}>
              <Logo i={i} />
              <span>
                {p}
                <small>
                  {completed} {unit}
                </small>
              </span>
              <b>
                {counts[i]}
                <small> / {S.length}</small>
              </b>
              <div className="track">
                <div
                  style={{ width: (100 * counts[i]) / (S.length || 1) + "%" }}
                />
              </div>
            </button>
          );
        })}
      </div>
      <small className="hint">
        {S.length
          ? total + " of " + S.length * 4 + " student accounts verified."
          : "Import a roster or add a student to start tracking."}
      </small>
    </>
  );
}
export function StudentTracking({ s, accounts, targets, open, inspect }) {
  return (
    <>
      <h2>Platform progress</h2>
      <section className="studentProgress">
        {sites.map(([p, , unit], i) => {
          const entries = accounts(s.id, p),
            current = entries[0],
            goal = targets[i];
          const history = entries.filter(
            (r) => verified(r) && r.progress != null,
          );
          const last = history[0],
            prior = history[1],
            delta = prior
              ? Number(last.progress) - Number(prior.progress)
              : null;
          return (
            <div key={p} className={"progressBlock t" + i}>
              <div className="flex">
                <Logo i={i} />
                <div>
                  <strong>{p}</strong>
                  <small>{current ? current.title : "No account"}</small>
                </div>
                <button
                  aria-label={"Log " + p}
                  onClick={() =>
                    open("records", {
                      student: s.id,
                      kind: "Platform account",
                      platform: p,
                      title: current?.title || "",
                      progress: current?.progress || "",
                      status: "Pending",
                    })
                  }
                >
                  <Plus size={17} />
                  {current ? "Update" : "Add"}
                </button>
              </div>
              {current && (
                <>
                  <div className="flex numbers">
                    <span>
                      {current.progress ?? "—"}
                      {goal ? " / " + goal : ""} {unit}
                    </span>
                    <button
                      className="openStatus"
                      onClick={() => inspect(current)}
                    >
                      {current.status}
                      <ChevronRight size={14} />
                    </button>
                  </div>
                  {goal > 0 && (
                    <div className="track">
                      <div
                        style={{
                          width:
                            Math.min(
                              100,
                              (100 * Number(current.progress || 0)) / goal,
                            ) + "%",
                        }}
                      />
                    </div>
                  )}
                  <small>
                    {date(current)}
                    {delta != null
                      ? " · Verified change " + (delta > 0 ? "+" : "") + delta
                      : ""}
                  </small>
                  {entries.length > 1 && (
                    <details>
                      <summary>History · {entries.length} entries</summary>
                      {entries.map((r) => (
                        <button key={r.id} onClick={() => inspect(r)}>
                          {date(r)}
                          <span>
                            {r.progress ?? "—"} · {r.status}
                          </span>
                        </button>
                      ))}
                    </details>
                  )}
                </>
              )}
            </div>
          );
        })}
      </section>
      <small className="hint">
        Update keeps earlier entries. Verified change compares the two most
        recent approved totals.
      </small>
    </>
  );
}
export function Goals({ targets, save }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(Array.from(new FormData(e.target).values()).map(Number));
      }}
    >
      <p>
        Set a cumulative goal per student. Use 0 to turn a goal off. Only
        verified progress counts in reports.
      </p>
      {sites.map(([p, , unit], i) => (
        <label key={p}>
          {p} · {unit}
          <input
            type="number"
            name={"goal" + i}
            min="0"
            max="1000000"
            required
            inputMode="numeric"
            defaultValue={targets[i]}
          />
        </label>
      ))}
      <button className="primary wide">
        <Target size={18} />
        Save goals
      </button>
    </form>
  );
}
export function Insights({
  S,
  R,
  accounts,
  targets,
  open,
  manager,
  csv,
  view,
  go,
}) {
  const [range, setRange] = useState(7);
  const [yr, setYr] = useState("All");
  const list = S.filter((s) => yr === "All" || s.academic_year === yr);
  const ids = new Set(list.map((s) => s.id));
  const recent = R.filter((r) => ids.has(r.student) && fresh(r, range));
  const bars = Array.from({ length: range === 7 ? 7 : 6 }, (_, i) => {
    const step = range === 7 ? 1 : 5;
    return recent.filter(
      (r) => fresh(r, range - i * step) && !fresh(r, range - (i + 1) * step),
    ).length;
  });
  const max = Math.max(1, ...bars);
  function download() {
    const cols = [
      "Register",
      "Student",
      "Year",
      "Section",
      ...sites.flatMap(([p, , u]) => [
        p + " " + u,
        p + " status",
        p + " target",
        p + " updated",
      ]),
    ];
    const rows = list.map((s) =>
      Object.fromEntries(
        [
          s.register_number,
          s.full_name,
          s.academic_year,
          s.section,
          ...tracked.flatMap((p, i) => {
            const r = accounts(s.id, p)[0];
            return [
              r?.progress ?? "",
              r?.status || "No account",
              String(targets[i] || ""),
              r?.updated || "",
            ];
          }),
        ].map((v, i) => [cols[i], v]),
      ),
    );
    csv("four-platform-report", cols, rows);
  }
  return (
    <>
      <div className="filters pair">
        <label>
          Report year
          <select value={yr} onChange={(e) => setYr(e.target.value)}>
            {["All", "1", "2", "3", "4"].map((v) => (
              <option key={v} value={v}>
                {v === "All" ? "All years" : "Year " + v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Activity window
          <select
            value={range}
            onChange={(e) => setRange(Number(e.target.value))}
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
          </select>
        </label>
      </div>
      <section className="activity">
        <div className="overline">RECORDS UPDATED</div>
        <div className="big">{recent.length}</div>
        <span>
          {new Set(recent.map((r) => r.student)).size} of {list.length} students
          with updates
        </span>
        <div className="trend">
          {bars.map((v, i) => (
            <div key={i}>
              <b>{v}</b>
              <div style={{ height: Math.max(3, (v / max) * 58) }} />
            </div>
          ))}
        </div>
        <div className="flex">
          <span>{range} days ago</span>
          <span>{range === 7 ? "Daily" : "5-day intervals"}</span>
          <span>Now</span>
        </div>
      </section>
      <h2>
        Learning goals
        {manager && (
          <button onClick={() => open("Learning goals")}>
            <Target size={16} />
            Set goals
          </button>
        )}
      </h2>
      <section>
        {sites.map(([p, , unit], i) => {
          const latest = list.map((s) => accounts(s.id, p)[0]),
            goal = targets[i],
            ok = latest.filter(
              (r) =>
                verified(r) && r.progress != null && Number(r.progress) >= goal,
            ).length;
          return (
            <div className={"goal t" + i} key={p}>
              <div className="flex">
                <Logo i={i} />
                <span>
                  {p}
                  <small>{goal ? goal + " " + unit : "No goal set"}</small>
                </span>
                <strong>{goal ? ok + " / " + list.length : "—"}</strong>
              </div>
              {goal > 0 && (
                <div className="track">
                  <div
                    style={{ width: (100 * ok) / (list.length || 1) + "%" }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </section>
      <small className="hint">
        Goals use the latest account entry for each student. Only verified
        totals qualify.
      </small>
      {manager && (
        <button className="primary wide" onClick={download}>
          <Download size={17} />
          Export four-platform CSV
        </button>
      )}
      <h2>Needs attention</h2>
      <section>
        {sites.map(([p], i) => {
          const current = list.map((s) => accounts(s.id, p)[0]);
          const n = current.filter((r) => !r).length;
          return (
            <button
              key={p}
              className="attention"
              onClick={() => view(i, "No account", yr)}
            >
              <span>{p}</span>
              <strong>{n} missing</strong>
              <ChevronRight size={16} />
            </button>
          );
        })}
      </section>
    </>
  );
}
