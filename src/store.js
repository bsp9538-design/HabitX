import { reschedule, native } from "./mobile";
import { create } from "zustand";
import { fresh, migrate, uid, nowDay, list, entry, mark, iso } from "./core";
const key = "habitx-studio-v5";
let db, timeout, notice;
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
};
async function connect() {
  db = await new Promise((ok, fail) => {
    const req = indexedDB.open(key, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("data");
    req.onsuccess = () => ok(req.result);
    req.onerror = fail;
  });
}
export function data(k, value) {
  return new Promise((ok, fail) => {
    const tx = db.transaction(
      "data",
      value === undefined ? "readonly" : "readwrite",
    );
    const table = tx.objectStore("data");
    const r = value === undefined ? table.get(k) : table.put(value, k);
    tx.oncomplete = () => ok(r.result);
    tx.onabort = fail;
  });
}
export const useApp = create(() => ({
  s: null,
  page: "Today",
  d: nowDay(),
  today: nowDay(),
  modal: null,
  toast: null,
  now: Date.now(),
}));
export const set = useApp.setState,
  get = useApp.getState,
  open = (kind, props = {}) => set({ modal: { kind, ...props } }),
  close = () => set({ modal: null });
export function go(page, d = get().d) {
  set({ page, d, modal: null, toast: null, reordering: false });
  window.scrollTo(0, 0);
}
export function say(message, undo = null) {
  clearTimeout(timeout);
  set({ toast: { message, undo } });
  timeout = setTimeout(() => set({ toast: null }), undo ? 5500 : 2600);
}
export async function snapshot(s) {
  if (!db) throw Error("Snapshots need IndexedDB. Use a JSON backup instead.");
  const snaps = (await data("history")) || [];
  await data("history", [{ at: Date.now(), s }, ...snaps].slice(0, 9));
}
function save(s) {
  let mirror = false;
  s.saved = Date.now();
  reschedule(s);
  try {
    localStorage.setItem(key, JSON.stringify(s));
    mirror = true;
  } catch {
    try {
      localStorage.removeItem(key);
    } catch {}
  }
  const warn = () => {
    if (!mirror)
      set({
        warning:
          "Your changes could not be stored. Export a backup before closing.",
      });
  };
  if (db) data("current", s).catch(warn);
  else warn();
}
export function replace(s) {
  save(s);
  set({
    s,
    today: nowDay(s.prefs.reset),
    d: nowDay(s.prefs.reset),
    modal: null,
    page: "Today",
  });
  window.scrollTo(0, 0);
}
export function change(fn, msg, finish = false) {
  const prev = get().s,
    s = structuredClone(prev);
  fn(s);
  save(s);
  set({ s, ...(finish ? { modal: null } : {}) });
  if (msg)
    say(msg, () => {
      if (get().s !== s)
        return say("More changes were made. Use a snapshot to restore.");
      const old = structuredClone(prev);
      save(old);
      set({ s: old, toast: null });
    });
}
export const prefs = (patch) => change((s) => Object.assign(s.prefs, patch));
export function tick() {
  const { s, today, d } = get();
  if (!s) return;
  const day = nowDay(s.prefs.reset),
    n = new Date();
  if (day !== today) {
    if (db) snapshot(s).catch(() => {});
    carry(day);
    set({ today: day, d: d === today ? day : d });
  }
  if (s.timer?.end && Date.now() >= s.timer.end) finishTimer(false);
  if (
    !native &&
    s.prefs.notify &&
    window.Notification?.permission === "granted"
  ) {
    const minute = n.getHours() * 60 + n.getMinutes();
    for (const t of list(s, day)) {
      if (!t.at || t.done || t.skip || t.remind == null || t.remind === "")
        continue;
      const m =
        Number(t.at.slice(0, 2)) * 60 +
        Number(t.at.slice(3)) -
        Number(t.remind);
      if (minute === m) notify(t.id, t.title + " · " + t.at);
    }
    if (
      minute === 1200 &&
      s.prefs.evening &&
      list(s, day).some((t) => !t.done && !t.skip)
    )
      notify("evening", "You have a few things left on your list.");
  }
  set({ now: +n });
}
const sent = new Set();
async function notify(id, title) {
  const k = iso() + id;
  if (sent.has(k)) return;
  sent.add(k);
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg?.active) await reg.showNotification(title, { icon: "./icon.svg" });
    else new Notification(title);
  } catch {
    say(title);
  }
}
export function finishTimer(early) {
  const t = get().s.timer;
  if (!t) return;
  const elapsed =
    t.total - (early ? (t.end ? Math.max(0, t.end - Date.now()) : t.left) : 0);
  const minutes = Math.round(elapsed / 60000);
  change((s) => {
    if (minutes > 0 && !t.break) {
      s.sessions.push({
        id: uid(),
        title: t.title,
        date: t.d,
        minutes,
        interruptions: t.interruptions,
        subject: t.subject,
        task: t.task,
        stamp: Date.now(),
      });
      const row = list(s, t.d).find((r) => r.id === t.task);
      if (row && row.type === "Duration" && row.unit === "min")
        entry(s, t.d, row.id).value = row.value + minutes;
      else if (row && t.auto && row.type === "Check off")
        mark(s, t.d, row, true);
    }
    delete s.timer;
  });
  if (!early) {
    if (!t.break && !get().modal) open("Focus", { breakOffer: true });
    if (get().s.prefs.buzz) navigator.vibrate?.([50, 60, 50]);
    if (!native && get().s.prefs.notify) notify(t.id, "Timer finished");
  }
  say(
    t.break
      ? "Break ended"
      : minutes
        ? minutes + " min logged"
        : "Session stopped",
  );
}
function carry(day) {
  const { s } = get();
  if (
    s.prefs.carry &&
    !s.items.every(
      (t) => t.repeat !== "Once" || t.start >= day || t.stop || t.deleted,
    )
  )
    change((x) => {
      for (const t of [...x.items]) {
        if (
          t.repeat !== "Once" ||
          t.start >= day ||
          t.stop ||
          t.deleted ||
          t.paused
        )
          continue;
        const row = list(x, t.start).find((r) => r.id === t.id);
        if (row && !row.done && !row.skip) {
          entry(x, t.start, t.id).skip = "Carried forward";
          const copy = { ...t, id: uid(), start: day, until: undefined };
          x.items.push(copy);
          Object.assign(entry(x, day, copy.id), {
            steps: row.log.steps,
            value: row.value,
          });
        }
      }
    });
}
export async function boot() {
  let stored = read(key);
  try {
    await connect();
    const current = await data("current");
    if (current && (!stored || current.saved > stored.saved)) stored = current;
  } catch {
    db = null;
  }
  if (
    !stored &&
    (read("habitix_records_v1") || read("habitix_custom_timetable_v1"))
  ) {
    try {
      stored = migrate({
        records: read("habitix_records_v1") || {},
        customTimetable: read("habitix_custom_timetable_v1"),
        weeklyGoals: read("habitix_weekly_goals_v1"),
        deadlines: read("habitix_deadlines_v1"),
        customCategories: read("habitix_custom_categories_v1"),
        streakThreshold: read("habitix_streak_threshold_v1"),
      });
      say("Imported your previous HabitX schedule");
    } catch {
      set({
        warning:
          "Previous data was left untouched. Import a backup in Settings.",
      });
    }
  }
  const s = stored || fresh(),
    d = nowDay(s.prefs.reset);
  set({ s, today: d, d });
  if (!stored || !stored.saved) save(s);
  if (db)
    try {
      const history = await data("history");
      if (!history?.length || iso(new Date(history[0].at)) !== iso())
        await snapshot(s);
    } catch {}
  carry(d);
  reschedule(s);
  tick();
  setInterval(() => {
    if (get().s.timer?.end <= Date.now()) tick();
  }, 500);
  setInterval(tick, 15000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) tick();
  });
  window.addEventListener("storage", (e) => {
    if (e.key === key && e.newValue) {
      const next = JSON.parse(e.newValue);
      if (next.saved >= get().s.saved) set({ s: next });
    }
  });
  if (location.hash.startsWith("#sync="))
    open("Backup", { code: location.hash.slice(6) });
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    notice = e;
    set({ installable: true });
  });
}
export async function install() {
  if (notice) {
    await notice.prompt();
    notice = null;
    set({ installable: false });
  } else
    say("Open the hosted app in your browser and choose Add to Home Screen.");
}
