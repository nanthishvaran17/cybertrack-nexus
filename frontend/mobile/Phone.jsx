import React, { useState, useEffect, useRef } from "react";
import {
  Download,
  FileSpreadsheet,
  Share2,
  Search,
  RefreshCw,
} from "lucide-react";

export function Gestures({ disabled, menu, refresh }) {
  const handlers = useRef({});
  handlers.current = { menu, refresh, disabled };
  const [pull, set] = useState(0);
  useEffect(() => {
    let start = null,
      axis = "",
      amount = 0;
    function cancel() {
      start = null;
      axis = "";
      amount = 0;
      set(0);
    }
    function down(e) {
      cancel();
      if (
        handlers.current.disabled ||
        e.touches.length !== 1 ||
        e.target.closest("input,textarea,select,[contenteditable],.sheet,nav")
      )
        return;
      const t = e.touches[0];
      start = { x: t.clientX, y: t.clientY, top: window.scrollY <= 0 };
    }
    function move(e) {
      if (!start) return;
      if (e.touches.length !== 1 || handlers.current.disabled) return cancel();
      const x = e.touches[0].clientX - start.x,
        y = e.touches[0].clientY - start.y;
      if (!axis) {
        if (Math.max(Math.abs(x), Math.abs(y)) < 9) return;
        if (start.x < 42 && x > Math.abs(y) * 1.7) axis = "menu";
        else if (start.top && y > Math.abs(x) * 1.6) axis = "refresh";
        else return cancel();
      }
      if (e.cancelable) e.preventDefault();
      amount = axis === "menu" ? x : y;
      if (axis === "refresh") set(Math.max(0, Math.min(120, y)));
    }
    function up() {
      const fn =
        axis &&
        amount >= 80 &&
        !handlers.current.disabled &&
        handlers.current[axis];
      cancel();
      if (fn) fn();
    }
    const events = {
      touchstart: down,
      touchmove: move,
      touchend: up,
      touchcancel: cancel,
    };
    Object.entries(events).forEach(([k, v]) =>
      document.addEventListener(k, v, { passive: k !== "touchmove" }),
    );
    return () =>
      Object.entries(events).forEach(([k, v]) =>
        document.removeEventListener(k, v),
      );
  }, []);
  return pull > 0 ? (
    <div className="pull" style={{ top: Math.min(75, pull * 0.7) }}>
      <RefreshCw
        size={17}
        style={{ transform: "rotate(" + pull * 3 + "deg)" }}
      />
      {pull >= 80 ? "Release to refresh" : "Pull to refresh"}
    </div>
  ) : null;
}

export function StudentReport({ students, profile = false }) {
  const [q, search] = useState(""),
    [id, pick] = useState("");
  const items = students.filter((s) =>
    (s.full_name + " " + s.register_number)
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  const person =
    students.length === 1 ? students[0] : items.find((s) => s.id === id);
  const [busy, setBusy] = useState(false);
  if (!window.Phone?.report || !students.length) return null;
  function run(action) {
    if (!person || busy) return;
    setBusy(true);
    try {
      window.Phone.report(person.id, action);
    } finally {
      setTimeout(() => setBusy(false), 1200);
    }
  }
  return (
    <section className="studentReport">
      <div className="reportCaption">
        <span>Student report</span>
        <b>PRIVATE</b>
      </div>
      {!profile && students.length > 1 && (
        <>
          <label className="reportSearch">
            <Search size={17} />
            <input
              aria-label="Find student for report"
              placeholder="Name or register number"
              value={q}
              onChange={(e) => {
                search(e.target.value);
                pick("");
              }}
            />
          </label>
          <select
            aria-label="Report student"
            value={id}
            onChange={(e) => pick(e.target.value)}
          >
            <option value="">
              {items.length
                ? "Choose student (" + items.length + ")"
                : "No matching student"}
            </option>
            {items.map((s) => (
              <option key={s.id} value={s.id}>
                {s.register_number} · {s.full_name}
              </option>
            ))}
          </select>
        </>
      )}
      {person && (
        <small>
          {person.full_name} · {person.register_number}
        </small>
      )}
      <div className="reportButtons">
        {[
          [Download, "pdf", "Save PDF"],
          [FileSpreadsheet, "csv", "CSV"],
          [Share2, "share", "Share PDF"],
        ].map(([Icon, key, title]) => (
          <button key={key} disabled={busy || !person} onClick={() => run(key)}>
            <Icon size={18} />
            {title}
          </button>
        ))}
      </div>
      <small>Progress and decisions only. Notes are excluded.</small>
    </section>
  );
}
