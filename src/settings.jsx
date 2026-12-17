import { native, allowAlerts } from "./mobile";
import { linked } from "./cloud";
import { useEffect, useState } from "react";
import {
  useApp,
  open,
  set,
  install,
  change,
  prefs,
  say,
  snapshot,
  data,
  replace,
} from "./store";
import { Page, Field, Save, Sheet, Switch, Row } from "./ui";
import { nowDay, migrate, fresh, fmt } from "./core";
import {
  calendar,
  exportCalendar,
  download,
  lock,
  unlock,
  encode,
  decode,
} from "./files";
import { Cat } from "./art";
const themes = ["Paper", "Midnight", "Matcha", "Peach", "Ocean", "AMOLED"];
export function Welcome() {
  const { s } = useApp(),
    [name, N] = useState(s.prefs.name || ""),
    [theme, T] = useState(s.prefs.theme),
    [keep, K] = useState(true);
  return (
    <Sheet title="Your notebook">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          change(
            (x) => {
              Object.assign(x.prefs, {
                name: name.trim(),
                theme,
                starter: false,
              });
              if (!keep)
                x.items = x.items.filter(
                  (t) =>
                    !t.sample || Object.values(x.logs).some((l) => l[t.id]),
                );
            },
            "Preferences saved",
            true,
          );
        }}
      >
        <Cat />
        <Field
          label="What should we call you?"
          value={name}
          on={N}
          maxLength={18}
          placeholder="First name (optional)"
        />
        <Field label="Color palette" options={themes} value={theme} on={T} />
        {s.items.some((t) => t.sample) && (
          <Switch value={keep} on={K}>
            Keep unused sample habits
          </Switch>
        )}
        <p>
          Tap a circle to finish, or a plus to log an amount. Swipe right to
          check off and left to edit.
        </p>
        <Save>Make it mine</Save>
      </form>
    </Sheet>
  );
}
export function Settings() {
  const { s } = useApp(),
    p = s.prefs;
  const sw = (k, title) => (
    <Switch key={k} value={p[k]} on={(v) => prefs({ [k]: v })}>
      {title}
    </Switch>
  );
  async function notify(v) {
    if (!v) return prefs({ notify: false });
    try {
      if (await allowAlerts()) return prefs({ notify: true });
    } catch {}
    say("Notifications unavailable. Check browser permissions.");
  }
  return (
    <Page title="Settings" kicker="Preferences">
      <Row
        title={p.name || "Your profile"}
        desc="Name and starter routine"
        on={() => open("Welcome")}
      />
      <h3>Appearance</h3>
      <div className="themes">
        {themes.map((k) => (
          <button
            key={k}
            data-theme={k}
            aria-pressed={k === p.theme}
            onClick={() => prefs({ theme: k, accent: "" })}
          >
            <i />
            {k}
          </button>
        ))}
      </div>
      <Field
        label="Custom accent"
        type="color"
        value={p.accent || "#5653bf"}
        on={(accent) => prefs({ accent })}
      />
      {Object.entries({
        collapse: "Collapse finished activities",
        compact: "Compact list",
        large: "Larger text",
        reduce: "Reduce motion",
        illustration: "Companion illustration",
        groups: "Group routines by time",
        celebrate: "Celebrations",
        buzz: "Haptic feedback",
        rewards: "Garden and rewards",
        study: "Student tools",
        health: "Wellbeing tools",
        military: "24-hour clock",
        carry: "Carry unfinished one-time tasks forward",
      }).map(([k, v]) => sw(k, v))}
      <details>
        <summary>Home screen sections</summary>
        {sw("hideTimer", "Hide focus widget")}
        {sw("hideEvents", "Hide upcoming deadlines")}
        {sw("hideIntention", "Hide daily intention")}
      </details>
      <h3>Planning</h3>
      <div className="grid">
        <Field
          label="Week starts"
          options={["Monday", "Sunday"]}
          value={p.week ? "Monday" : "Sunday"}
          on={(v) => prefs({ week: v === "Monday" ? 1 : 0 })}
        />
        <Field
          label="Reset day at"
          options={[0, 1, 2, 3, 4, 5, 6].map((i) => i + ":00")}
          value={p.reset + ":00"}
          on={(v) => {
            const reset = parseInt(v);
            prefs({ reset });
            set({ d: nowDay(reset), today: nowDay(reset) });
          }}
        />
        <Field
          label="Streak target (%)"
          options={[50, 60, 70, 75, 80, 90, 100]}
          value={p.target}
          on={(v) => prefs({ target: +v })}
        />
        <Field
          label="Focus goal (min)"
          options={[15, 30, 45, 60, 90, 120, 180, 240]}
          value={p.focus || 60}
          on={(v) => prefs({ focus: +v })}
        />
      </div>
      <h3>Vacation</h3>
      <p>These dates protect your streak.</p>
      <div className="grid">
        <Field
          type="date"
          label="From"
          value={p.away}
          on={(away) => prefs({ away })}
        />
        <Field
          type="date"
          label="Through"
          min={p.away}
          value={p.until}
          on={(until) => prefs({ until })}
        />
      </div>
      <h3>Reminders</h3>
      <Switch value={p.notify} on={notify}>
        Device notifications
      </Switch>
      {sw("evening", "Evening check-in at 8 pm")}
      <p>
        Choose a lead time in each habit.{" "}
        {native
          ? "Up to 60 reminders are scheduled within the next two weeks."
          : "Web reminders need the app to be running and permission to send alerts."}
      </p>
      {linked && <Row title="Cloud transfer" on={() => open("Cloud")} />}
      {!native && location.protocol !== "file:" && (
        <Row title="Install HabitX" on={install} />
      )}
      <Row title="Backups and transfer" on={() => open("Backup")} />
      <button
        className="danger"
        onClick={async () => {
          if (
            prompt(
              "Type RESET to clear your current notebook. Local restore points will remain.",
            ) === "RESET"
          ) {
            try {
              await snapshot(s);
            } catch {}
            replace(fresh(nowDay(), false));
          }
        }}
      >
        Reset notebook
      </button>
    </Page>
  );
}
export function Backup() {
  const { s, d, modal } = useApp(),
    [pass, P] = useState(""),
    [code, C] = useState(modal.code || ""),
    [history, H] = useState([]);
  useEffect(() => {
    data("history")
      .then((v) => H(v || []))
      .catch(() => {});
    if (location.hash.startsWith("#sync="))
      window.history.replaceState(
        null,
        "",
        location.pathname + location.search,
      );
  }, []);
  const safe = (fn) => async () => {
    try {
      await fn();
    } catch (e) {
      say(e.message?.slice(0, 100) || "Could not read data");
    }
  };
  async function restore(r) {
    const x = migrate(r.locked ? await unlock(r, pass) : r);
    if (
      confirm("Replace this notebook with " + x.items.length + " activities?")
    ) {
      try {
        await snapshot(s);
      } catch {}
      replace(x);
      say("Notebook restored");
    }
  }
  async function load(file) {
    if (!file) return;
    const text = await file.text();
    if (/\.ics$/i.test(file.name)) {
      const taken = new Set([...s.items, ...s.events].map((t) => t.id)),
        items = calendar(text, d).filter(
          (t) => !taken.has(t.id) && !taken.has(t.sourceId) && taken.add(t.id),
        );
      if (!items.length) return say("No new activities found");
      if (confirm("Add " + items.length + " calendar activities?"))
        change((x) => x.items.push(...items), "Calendar imported", true);
    } else await restore(JSON.parse(text));
  }
  return (
    <Sheet title="Backup & transfer">
      <p>
        Your notebook lives on this device. Export a copy before switching
        browsers. Backups include private journal entries.
      </p>
      <Field
        label="Optional backup password"
        value={pass}
        on={P}
        type="password"
        autoComplete="new-password"
      />
      <button
        className="primary full"
        onClick={safe(async () => {
          if (pass && pass.length < 8)
            return say("Choose at least 8 characters");
          download(
            JSON.stringify(pass ? await lock(s, pass) : s),
            "HabitX-" + d + ".json",
          );
        })}
      >
        {pass ? "Export encrypted JSON" : "Export JSON"}
      </button>
      <label className="field">
        Import HabitX JSON or calendar
        <input
          type="file"
          accept=".json,.ics"
          onChange={(e) => {
            const file = e.target.files[0];
            e.target.value = "";
            safe(() => load(file))();
          }}
        />
      </label>
      <p>
        Calendar import expands repeating events for up to one year. Calendar
        export covers 90 days from {fmt(d)}.
      </p>
      <button onClick={() => exportCalendar(s, d)}>
        Export calendar (.ics)
      </button>
      <details>
        <summary>Transfer by code</summary>
        <p>
          Anyone with this code can read your data unless you set a backup
          password.
        </p>
        <button
          onClick={safe(async () => {
            const v = encode(pass ? await lock(s, pass) : s);
            C(v);
            await navigator.clipboard.writeText(v);
            say("Code copied");
          })}
        >
          Copy transfer code
        </button>
        <Field
          area
          label="Paste code or legacy sync link"
          value={code}
          on={C}
        />
        <button
          disabled={!code}
          onClick={safe(() =>
            restore(
              JSON.parse(
                decode(decodeURIComponent(code.trim().split("#sync=").at(-1))),
              ),
            ),
          )}
        >
          Review import
        </button>
      </details>
      <h3>Local restore points</h3>
      <button
        onClick={safe(async () => {
          await snapshot(s);
          H(await data("history"));
        })}
      >
        Save snapshot
      </button>
      {history.map((a, i) => (
        <Row
          key={i}
          title={new Date(a.at).toLocaleString()}
          desc="Restore snapshot"
          on={safe(() => restore(a.s))}
        />
      ))}
      {history.length > 0 && (
        <button
          className="danger"
          onClick={safe(async () => {
            if (confirm("Remove all local restore points?")) {
              await data("history", []);
              H([]);
            }
          })}
        >
          Clear snapshots
        </button>
      )}
    </Sheet>
  );
}
