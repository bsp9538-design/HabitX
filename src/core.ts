import { addDays, formatDateToISO, parseISODate } from "./utils/dateUtils.js";
import { nativeTime } from "./utils/timeUtils.js";
import { DAY_KEYS } from "./data/timetable.js";
export const iso = formatDateToISO,
  date = parseISODate,
  plus = addDays;
export const uid = () =>
  crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now();
export const fmt = (
  d: string,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
) => date(d).toLocaleDateString("en-US", options);
export const span = (start: string, n: number) =>
  Array.from({ length: n }, (_, i) => plus(start, i));
export const week = (d: string, start = 1) =>
  span(plus(d, -((date(d).getDay() + 7 - start) % 7)), 7);
export const diff = (a: string, b: string) =>
  Math.round((+date(a) - +date(b)) / 86400000);
export const nowDay = (hr = 0) => {
  const n = new Date();
  return plus(iso(n), n.getHours() < hr ? -1 : 0);
};
export const mins = (t: string) =>
  t ? Number(t.split(":")[0]) * 60 + Number(t.split(":")[1]) : 1440;
export const hhmm = (n: number) =>
  [Math.floor(n / 60) % 24, n % 60]
    .map((i) => String(i).padStart(2, "0"))
    .join(":");
export const time = (t: string, military = false) =>
  !t
    ? "Anytime"
    : military
      ? t
      : (+t.slice(0, 2) % 12 || 12) +
        t.slice(2) +
        (t < "12:00" ? " am" : " pm");
export const types = [
  "Check off",
  "Quantity",
  "Duration",
  "Counter",
  "Avoidance",
  "Checklist",
  "Measurement",
  "Reading",
  "Savings",
  "Before time",
];
export const presets = [
  ["Morning stretch", "Move", "07:00", "Duration", 10, "min", 5],
  ["Drink water", "Water", "08:00", "Quantity", 8, "glasses", 1],
  ["Read a book", "Read", "09:30", "Reading", 20, "pages", 5],
  ["Deep work", "Work", "11:00", "Duration", 50, "min", 25],
  ["Take a walk", "Walk", "17:00", "Check off"],
  ["Evening journal", "Write", "21:00", "Check off"],
  ["Sleep", "Rest", "22:30", "Duration", 8, "hours", 1],
  ["Meditate", "Calm", "08:30", "Duration", 10, "min", 5],
  ["Practice coding", "Code", "16:00", "Counter", 3, "problems", 1],
  ["Save money", "Money", "", "Savings", 100, "₹", 10],
  ["No scrolling", "Calm", "", "Avoidance"],
  ["Track weight", "Move", "", "Measurement", 1, "kg", 1],
  ["Lights out", "Rest", "23:00", "Before time"],
  ["Workout", "Move", "18:00", "Checklist", 1, "", 1],
  ["Breakfast", "Food", "08:00", "Check off"],
  ["Study session", "Study", "14:00", "Duration", 45, "min", 15],
  ["Screen-free time", "Calm", "19:00", "Duration", 30, "min", 10],
] as const;
export type Task = {
  id: string;
  title: string;
  icon: string;
  start: string;
  repeat: string;
  days: number[];
  at: string;
  type: string;
  target: number;
  step: number;
  unit: string;
  steps: string[];
  until?: string;
  stop?: string;
  priority?: boolean;
  length: number;
  interval?: number;
  category: string;
  series?: string;
  after?: string;
  remind?: number;
  notes?: string;
  deleted?: string;
  paused?: string | boolean;
  color?: string;
  min?: number;
  due?: string;
};
export function task(d: string, i = 0): Task {
  const [title, icon, at, type, target = 1, unit = "", step = 1] = presets[i];
  return {
    id: uid(),
    title,
    icon,
    category: icon,
    start: d,
    repeat: "Daily",
    days: [date(d).getDay()],
    at,
    type,
    target,
    unit,
    step,
    steps: i === 13 ? ["Warm up", "Workout", "Cool down"] : [],
    length: type === "Duration" && unit === "min" ? target : 20,
  };
}
export type Entry = {
  value?: number;
  skip?: string;
  steps?: number[];
  at?: string;
  stamp?: string;
  order?: number;
};
export type Model = {
  version: number;
  saved: number;
  items: Task[];
  logs: Record<string, Record<string, Entry>>;
  journal: Record<string, any>;
  rest: Record<string, boolean>;
  goals: any[];
  subjects: any[];
  sessions: any[];
  events: any[];
  prefs: Record<string, any>;
  categories: string[];
  timer?: any;
  code: any[];
  garden: any;
  plans: any[];
};
export function fresh(d = nowDay(), seed = true): Model {
  return {
    version: 5,
    saved: 0,
    items: seed
      ? presets.slice(0, 6).map((_, i) => ({ ...task(d, i), sample: true }))
      : [],
    logs: {},
    rest: {},
    goals: [],
    subjects: [],
    journal: {},
    sessions: [],
    events: [],
    code: [],
    plans: [],
    categories: [],
    garden: {},
    prefs: {
      theme: "Paper",
      target: 80,
      week: 1,
      reset: 0,
      celebrate: true,
      buzz: true,
      illustration: true,
      rewards: true,
      study: true,
      health: true,
      groups: true,
      starter: seed,
    },
  };
}
export function occurs(t: Task, d: string) {
  if (
    d < t.start ||
    (t.until && d > t.until) ||
    (t.stop && d >= t.stop) ||
    (t.deleted && d >= t.deleted) ||
    (t.paused && d >= (typeof t.paused === "string" ? t.paused : nowDay()))
  )
    return false;
  if (t.repeat === "Once") return d === t.start;
  if (t.repeat === "Weekly") return t.days.includes(date(d).getDay());
  if (t.repeat === "Interval")
    return diff(d, t.start) % (t.interval || 2) === 0;
  if (t.repeat === "Monthly")
    return (
      date(d).getDate() ===
      Math.min(
        date(t.start).getDate(),
        new Date(date(d).getFullYear(), date(d).getMonth() + 1, 0).getDate(),
      )
    );
  return true;
}
export function list(s: Model, d: string) {
  return s.items
    .filter(
      (t) =>
        occurs(t, d) && !["Replaced"].includes(s.logs[d]?.[t.id]?.skip || ""),
    )
    .map((t) => {
      const log = s.logs[d]?.[t.id] || {},
        value = log.value || 0,
        at = log.at ?? t.at;
      const done =
        t.type === "Before time"
          ? value > 0 &&
            !!log.stamp &&
            hhmm(
              new Date(log.stamp).getHours() * 60 +
                new Date(log.stamp).getMinutes(),
            ) <= at
          : t.type === "Measurement"
            ? log.value != null
            : t.type === "Checklist"
              ? !!t.steps.length &&
                t.steps.every((_, i) => log.steps?.includes(i))
              : value >= t.target;
      return {
        ...t,
        at,
        log,
        value,
        done,
        skip: log.skip,
        order: log.order ?? mins(at),
      };
    })
    .sort((a, b) => a.order - b.order);
}
export const rest = (s: Model, d: string) =>
  !!s.rest[d] || !!(s.prefs.away && d >= s.prefs.away && d <= s.prefs.until);
export function stats(s: Model, d: string) {
  const rows = list(s, d).filter((r) => !r.skip),
    total = rows.length,
    done = rows.filter((r) => r.done).length,
    pct = total ? Math.round((100 * done) / total) : 0;
  return {
    d,
    total,
    done,
    pct,
    hit: total > 0 && pct >= s.prefs.target,
    rest: rest(s, d),
    focus: s.sessions
      .filter((x) => x.date === d)
      .reduce((a, b) => a + b.minutes, 0),
  };
}
export function streak(s: Model, today: string) {
  const dates = Object.keys(s.logs)
    .filter((d) => d <= today)
    .sort();
  let current = 0,
    best = 0,
    completed = 0;
  if (dates.length)
    for (const d of span(
      dates[0],
      Math.min(36525, 1 + diff(today, dates[0])),
    )) {
      const v = stats(s, d);
      completed += v.done;
      if (v.hit) best = Math.max(best, ++current);
      else if (v.total && !v.rest && d < today) current = 0;
    }
  return { current, best, completed };
}
export const entry = (s: Model, d: string, id: string) =>
  ((s.logs[d] ??= {})[id] ??= {});
export function mark(s: Model, d: string, t: Task, done: boolean) {
  const l = entry(s, d, t.id);
  delete l.skip;
  l.value = done ? t.target : undefined;
  l.steps = done ? t.steps.map((_, i) => i) : [];
  l.stamp = done ? new Date().toISOString() : undefined;
}
export function slots(rows: ReturnType<typeof list>, from = 420, to = 1320) {
  let cursor = from;
  const open: number[][] = [],
    conflicts = new Set<string>();
  const timed = rows
    .filter((t) => t.at && !t.skip)
    .sort((a, b) => mins(a.at) - mins(b.at));
  for (const t of timed) {
    const start = mins(t.at),
      end = start + t.length;
    if (start > cursor && cursor < to) open.push([cursor, Math.min(to, start)]);
    cursor = Math.max(cursor, end);
    for (const u of timed)
      if (t !== u && start < mins(u.at) + u.length && end > mins(u.at))
        conflicts.add(t.id);
  }
  if (cursor < to) open.push([cursor, to]);
  return { open, conflicts };
}
export function parseLine(raw: string, d: string): Task {
  const t = task(d),
    m = raw.match(
      /\b(?:at\s+)?(\d{1,2})(?::(\d\d))?\s*(am|pm)\b|\b(?:at\s+)?(\d{1,2}):(\d\d)\b/i,
    );
  const at = m ? nativeTime(m[0].replace(/^at\s+/i, "")) : "";
  const start = /\btomorrow\b/i.test(raw) ? plus(d, 1) : d;
  const title = (at ? raw.replace(m![0], "") : raw)
    .replace(
      /\b(every weekday|weekdays|every day|daily|today|tomorrow)\b/gi,
      "",
    )
    .trim();
  return {
    ...t,
    title: title || raw,
    icon: "Write",
    category: "Personal",
    type: "Check off",
    target: 1,
    step: 1,
    unit: "",
    length: 30,
    start,
    at,
    repeat: /weekday/i.test(raw)
      ? "Weekly"
      : /daily|every day/i.test(raw)
        ? "Daily"
        : "Once",
    days: [1, 2, 3, 4, 5],
  };
}
export function migrate(raw: any): Model {
  if (raw.version === 5) {
    for (const key of [
      "items",
      "goals",
      "subjects",
      "sessions",
      "events",
      "plans",
      "code",
      "categories",
    ])
      if (!Array.isArray(raw[key])) throw Error("Incomplete backup");
    for (const t of raw.items)
      if (
        !t.id ||
        typeof t.title !== "string" ||
        !Array.isArray(t.steps) ||
        !Array.isArray(t.days) ||
        !t.start
      )
        throw Error("Invalid routine");
    if (!raw.prefs || !raw.logs || !raw.journal || !raw.rest || !raw.garden)
      throw Error("Missing data");
    const validDate = (k: string) =>
      /^\d{4}-\d{2}-\d{2}$/.test(k) && iso(date(k)) === k;
    if (
      !Object.keys(raw.logs).every(validDate) ||
      !Object.keys(raw.journal).every(validDate)
    )
      throw Error("Invalid dates");
    if (
      raw.events.some((r: any) => !validDate(r.date)) ||
      raw.items.some(
        (r: any) =>
          !validDate(r.start) ||
          !types.includes(r.type) ||
          typeof r.category !== "string" ||
          !r.steps.every((step: any) => typeof step === "string"),
      )
    )
      throw Error("Invalid activity");
    for (const group of [raw.goals, raw.subjects, raw.code, raw.events])
      if (!group.every((r: any) => r && typeof r.title === "string"))
        throw Error("Missing title");
    if (
      !raw.goals.every(
        (r: any) => Array.isArray(r.steps) && Array.isArray(r.checks),
      ) ||
      !raw.subjects.every((r: any) => r.attendance && Array.isArray(r.steps))
    )
      throw Error("Invalid tracker");
    if (!Number.isInteger(raw.prefs.week) || ![0, 1].includes(raw.prefs.week))
      throw Error("Invalid calendar preferences");
    return raw;
  }
  if (
    !raw.records ||
    Array.isArray(raw.records) ||
    typeof raw.records !== "object"
  )
    throw Error("Not a HabitX backup");
  const d = nowDay(),
    s = fresh(d, false),
    tt = raw.customTimetable || {},
    first = Object.keys(raw.records).sort()[0] || d;
  s.prefs.target = raw.streakThreshold || 80;
  const cats = raw.customCategories || [];
  s.categories = cats.map((c: any) => c.label);
  function old(t: any, start: string, day?: number, until?: string) {
    const at = nativeTime(t.startTime || t.time),
      end = nativeTime(t.endTime);
    const icon =
      (
        {
          fitness: "Move",
          coding: "Code",
          sleep: "Rest",
          food: "Food",
          college: "Study",
          study: "Read",
        } as any
      )[t.category] || "Write";
    const id = uid();
    s.items.push({
      ...task(start),
      title: t.title,
      at,
      id,
      icon,
      category:
        cats.find((x: any) => x.id === t.category)?.label ||
        t.category ||
        "Personal",
      series: t.groupId || t.id,
      repeat: day == null ? "Once" : "Weekly",
      days: day == null ? [] : [day],
      until,
      notes: t.notes || "",
      steps: (t.subtasks || []).map((x: any) => x.title),
      type: "Check off",
      target: 1,
      unit: "",
      step: 1,
      length: at && end ? Math.max(1, mins(end) - mins(at)) : 15,
    });
    return { id, old: t.id, steps: t.subtasks || [] };
  }
  const map: any[] = [];
  DAY_KEYS.forEach((key, i) => {
    let start = tt.startedOn || [first, d].sort()[0];
    for (const ver of tt.previousDays?.[key] || []) {
      for (const t of ver.tasks)
        map.push(old(t, start, i, plus(ver.until, -1)));
      start = ver.until;
    }
    for (const t of tt[key] || []) map.push(old(t, start, i));
  });
  for (const [day, rec] of Object.entries<any>(raw.records)) {
    if (!/^\d{4}-\d\d-\d\d$/.test(day)) throw Error("Invalid date");
    const custom = (rec.customTasks || []).map((t: any) => old(t, day));
    for (const x of [...map, ...custom]) {
      const checked = rec.completedIds?.includes(x.old),
        steps = x.steps.flatMap((u: any, i: number) =>
          rec.completedSubtasks?.includes(x.old + "::" + u.id) ? [i] : [],
        );
      if (checked || steps.length) s.logs[day] ??= {};
      if (checked || steps.length)
        s.logs[day][x.id] = { value: checked ? 1 : 0, steps };
    }
    if (rec.focusMinutes)
      s.sessions.push({
        id: uid(),
        date: day,
        title: "Imported focus",
        minutes: rec.focusMinutes,
      });
    if (rec.isRestDay) s.rest[day] = true;
  }
  s.goals = (raw.weeklyGoals || []).map((g: any) => ({
    ...g,
    period: "Weekly",
    target: g.targetPerWeek || 1,
    start: first,
    checks: Object.keys(raw.records).filter((k) =>
      raw.records[k].completedGoalIds?.includes(g.id),
    ),
    steps: [],
  }));
  s.events = (raw.deadlines || []).map((e: any) => ({
    ...e,
    date: e.dueDate,
    done: e.completed,
  }));
  return migrate(s);
}
