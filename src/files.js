import ICAL from "ical.js";
import { iso, plus, span, list, parseLine, hhmm } from "./core";
export function download(text, name, type = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function exportCalendar(s, d) {
  const cal = new ICAL.Component("vcalendar");
  cal.updatePropertyWithValue("version", "2.0");
  cal.updatePropertyWithValue("prodid", "-//HabitX//Planner//EN");
  for (const day of span(d, 90)) {
    const rows = list(s, day)
      .filter((t) => !t.skip)
      .concat(s.events.filter((e) => e.date === day));
    for (const t of rows) {
      const component = new ICAL.Component("vevent"),
        event = new ICAL.Event(component);
      event.uid = t.id + "-" + day + "@habitx";
      event.summary = t.title;
      const start = ICAL.Time.fromString(t.at ? day + "T" + t.at + ":00" : day);
      event.startDate = start;
      const end = start.clone();
      end.adjust(t.at ? 0 : 1, 0, t.at ? t.length : 0, 0);
      event.endDate = end;
      cal.addSubcomponent(component);
    }
  }
  download(cal.toString(), "HabitX.ics", "text/calendar");
}
export function calendar(raw, d) {
  const root = new ICAL.Component(ICAL.parse(raw)),
    out = [],
    events = root.getAllSubcomponents("vevent");
  for (const v of events) {
    const ev = new ICAL.Event(v),
      iter = ev.iterator();
    for (let i = 0; i < 5000 && out.length < 1500; i++) {
      const n = iter.next();
      if (!n) break;
      const dt = n.toJSDate(),
        day = iso(dt);
      if (ev.isRecurring() && day > plus(d, 365)) break;
      if (ev.isRecurring() && day < d) continue;
      const id = "ical-" + ev.uid + "-" + dt.getTime();
      out.push({
        ...parseLine("", day),
        title: ev.summary || "Event",
        id,
        sourceId: String(ev.uid).replace(/-\d{4}-\d{2}-\d{2}@habitx$/, ""),
        at: n.isDate ? "" : hhmm(dt.getHours() * 60 + dt.getMinutes()),
        length: Math.min(
          1440,
          Math.max(1, Math.round(ev.duration.toSeconds() / 60) || 30),
        ),
        category: "Calendar",
      });
      if (!ev.isRecurring()) break;
    }
  }
  return out;
}
const enc = new TextEncoder(),
  dec = new TextDecoder();
export const base = (b) =>
  btoa(Array.from(new Uint8Array(b), (v) => String.fromCharCode(v)).join(""));
const bytes = (b) => Uint8Array.from(atob(b), (v) => v.charCodeAt(0));
export const encode = (s) => base(enc.encode(JSON.stringify(s))),
  decode = (b) => dec.decode(bytes(b));
async function key(pass, salt) {
  const k = await crypto.subtle.importKey(
    "raw",
    enc.encode(pass),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", iterations: 600000, salt },
    k,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function lock(s, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const payload = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await key(pass, salt),
    enc.encode(JSON.stringify(s)),
  );
  return { salt: base(salt), iv: base(iv), locked: base(payload) };
}
export async function unlock(s, pass) {
  const raw = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes(s.iv) },
    await key(pass, bytes(s.salt)),
    bytes(s.locked),
  );
  return JSON.parse(dec.decode(raw));
}
