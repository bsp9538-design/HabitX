import { useState } from "react";
import { useApp, go, open, change } from "./store";
import {
  Page,
  Field,
  Tabs,
  Sheet,
  Row,
  Tick,
  Add,
  Save,
  Bar,
  DayNav,
} from "./ui";
import {
  fmt,
  week,
  plus,
  date,
  iso,
  uid,
  task,
  list,
  stats,
  streak,
  diff,
  parseLine,
} from "./core";
import { Notebook, Flower, Tile } from "./art";
import {
  BookOpen,
  Flower2,
  GraduationCap,
  Timer,
  Target,
  Heart,
  Settings,
  Archive,
  HardDrive,
  Code2,
} from "lucide-react";
const modules = [
  ["Journal", BookOpen, "Mood, reflections and intentions"],
  ["Goals", Target, "Projects, milestones and weekly targets"],
  ["Garden", Flower2, "Your collection and rewards", "rewards"],
  ["Study", GraduationCap, "Subjects, grades and attendance", "study"],
  ["Coding", Code2, "Practice log and topics", "study"],
  ["Wellbeing", Heart, "Sleep, movement and water", "health"],
  ["Focus", Timer, "Timer and session history"],
  ["Routines", Archive, "Manage, pause and recover activities"],
  ["Backup", HardDrive, "Backups and calendar files"],
  ["Settings", Settings, "Appearance and preferences"],
];
export function Space() {
  const { s } = useApp(),
    p = s.prefs;
  return (
    <Page
      title="My space"
      kicker={p.name || "Your notebook"}
      action={
        <button
          aria-label="Personalize"
          className="bookButton"
          onClick={() => open("Welcome")}
        >
          <Notebook />
        </button>
      }
    >
      <Row
        title="Personalize"
        desc="Name, colors and sample habits"
        on={() => open("Welcome")}
      />
      {modules
        .filter(([, , , k]) => !k || p[k])
        .map(([title, icon, desc]) => (
          <Row
            key={title}
            title={title}
            icon={icon}
            desc={desc}
            on={() =>
              ["Focus", "Backup"].includes(title) ? open(title) : go(title)
            }
          />
        ))}
    </Page>
  );
}
export function Journal() {
  const { s, d } = useApp(),
    j = s.journal[d] || {},
    [q, Q] = useState("");
  const field = (k, label, args = {}) => (
    <Field
      key={k}
      label={label}
      value={j[k]}
      on={(v) =>
        change((x) => {
          (x.journal[d] ??= {})[k] = v;
        })
      }
      {...args}
    />
  );
  return (
    <Page title="Journal" kicker="A moment to yourself">
      <DayNav />
      {field("intention", "One intention for today", {
        placeholder: "Make time for…",
        maxLength: 120,
      })}
      <h3>How do you feel?</h3>
      <div className="line moods">
        {["Low", "Rough", "Okay", "Good", "Great"].map((v, i) => (
          <button
            key={v}
            aria-pressed={j.mood === i + 1}
            onClick={() =>
              change((x) => {
                (x.journal[d] ??= {}).mood = i + 1;
              })
            }
          >
            <svg
              width="32"
              viewBox="0 0 40 40"
              stroke="#312b38"
              strokeWidth="2.2"
              fill="none"
              strokeLinecap="round"
            >
              <circle
                cx="20"
                cy="20"
                r="18"
                fill={
                  ["#c6bff4", "#b2dafa", "#ffcdb3", "#cce595", "#ffda70"][i]
                }
              />
              <path
                d={"M13 16v2M26 16v2M12 25 Q20 " + (15 + i * 5) + " 28 25"}
              />
            </svg>
            {v}
          </button>
        ))}
      </div>
      <div className="grid">
        {field("sleep", "Hours slept", {
          type: "number",
          min: 0,
          max: 24,
          step: 0.25,
        })}
        {field("energy", "Energy", { options: ["", "Low", "Steady", "High"] })}
      </div>
      {field("note", "What’s on your mind?", { area: true })}
      {field("wins", "A win, however small")}
      {field("grateful", "Something I’m grateful for")}
      {field("lesson", "What will I do differently tomorrow?", { area: true })}
      <p>Saved on this device as you write.</p>
      <Row
        title={j.private ? "Unlock private note" : "Add a private note"}
        desc="Password protected for this date"
        on={() => open("Private")}
      />
      <h3>Past pages</h3>
      <input
        type="search"
        placeholder="Search journal"
        value={q}
        onChange={(e) => Q(e.target.value)}
      />
      {Object.entries(s.journal)
        .filter(([, r]) =>
          Object.values(r).join(" ").toLowerCase().includes(q.toLowerCase()),
        )
        .sort()
        .reverse()
        .map(([day, r]) => (
          <Row
            key={day}
            title={fmt(day, { dateStyle: "medium" })}
            desc={String(
              r.intention || r.note || r.wins || "Daily check-in",
            ).slice(0, 70)}
            on={() => go("Journal", day)}
          />
        ))}
    </Page>
  );
}
export function RecordEditor() {
  const {
      s,
      d,
      modal: { kind, event },
    } = useApp(),
    goal = kind === "Goal",
    subject = kind === "Subject",
    coding = kind === "Problem";
  const collection = goal
    ? "goals"
    : subject
      ? "subjects"
      : coding
        ? "code"
        : "events";
  const [v, V] = useState(
    event || {
      id: uid(),
      date: d,
      start: d,
      title: "",
      target: 3,
      period: "Weekly",
      checks: [],
      steps: [],
      type: "Assignment",
      credits: 3,
      points: 0,
      attendance: {},
      required: 75,
      difficulty: "Easy",
      status: "Solved",
    },
  );
  const f = (k, label, args = {}) => (
    <Field
      label={label}
      value={v[k]}
      on={(a) => V({ ...v, [k]: a })}
      {...args}
    />
  );
  const num = (k, l, max) =>
    f(k, l, { type: "number", min: 1, max, required: true });
  const lines = (k, l) =>
    f(k, l, {
      area: true,
      value: v[k]?.map((r) => r.title).join("\n"),
      on: (text) =>
        V({
          ...v,
          [k]: text
            .split("\n")
            .map(
              (title) =>
                v[k]?.find((r) => r.title === title) || { title, done: false },
            ),
        }),
    });
  function save(e) {
    e.preventDefault();
    if (!v.title.trim()) return;
    change(
      (x) => {
        const a = x[collection],
          i = a.findIndex((z) => z.id === v.id);
        const obj = {
          ...v,
          steps: v.steps?.filter((r) => r.title.trim()) || [],
        };
        if (i === -1) a.push(obj);
        else a[i] = obj;
      },
      kind + " saved",
      true,
    );
  }
  return (
    <Sheet title={(event ? "Edit " : "New ") + kind.toLowerCase()}>
      <form onSubmit={save}>
        {f("title", subject ? "Subject" : "Title", {
          required: true,
          maxLength: 140,
        })}
        {goal ? (
          <>
            {f("period", "Time frame", {
              options: [
                "Daily",
                "Weekly",
                "Monthly",
                "Quarterly",
                "Yearly",
                "Project",
                "Bucket list",
              ],
            })}
            {num("target", "Target check-ins", 10000)}
            {f("task", "Count a completed habit automatically", {
              options: [
                { id: "", title: "Manual check-ins" },
                ...s.items.filter((t) => !t.deleted && !t.stop),
              ],
            })}
            <div className="grid">
              {f("start", "Start", { type: "date", required: true })}
              {f("due", "Deadline", { type: "date", min: v.start })}
            </div>
            {lines("steps", "Milestones, one per line")}
            {f("vision", "Why this matters", { area: true })}
          </>
        ) : subject ? (
          <>
            {f("semester", "Semester")}
            <div className="grid">
              {num("credits", "Credits", 100)}
              {num("required", "Attendance target %", 100)}
              {f("points", "Grade points (0–10)", {
                type: "number",
                min: 0,
                max: 10,
                step: 0.01,
                required: true,
              })}
              {f("marks", "Assessment marks")}
            </div>
            {lines("steps", "Syllabus topics, one per line")}
            {f("revision", "Next revision", { type: "date" })}
          </>
        ) : (
          <>
            {f("date", coding ? "Practice date" : "Due date", {
              type: "date",
              required: true,
            })}
            {coding ? (
              <>
                {f("topic", "Topic")}
                {f("difficulty", "Difficulty", {
                  options: ["Easy", "Medium", "Hard"],
                })}
                {f("status", "Status", {
                  options: ["Solved", "Revisit", "In progress"],
                })}
              </>
            ) : (
              <>
                {f("type", "Type", {
                  options: [
                    "Assignment",
                    "Exam",
                    "Project",
                    "Revision",
                    "Holiday",
                    "Reminder",
                  ],
                })}
                {f("course", "Course or project")}
                {f("notes", "Notes", { area: true })}
              </>
            )}
          </>
        )}
        {event && (
          <button
            type="button"
            className="danger"
            onClick={() =>
              change(
                (x) =>
                  (x[collection] = x[collection].filter((r) => r.id !== v.id)),
                "Removed",
                true,
              )
            }
          >
            Delete
          </button>
        )}
        {event && kind === "Deadline" && (
          <button
            type="button"
            onClick={() =>
              change(
                (x) => {
                  x.events.find((r) => r.id === v.id).done = !v.done;
                },
                v.done ? "Reopened" : "Completed",
                true,
              )
            }
          >
            {v.done ? "Reopen" : "Mark done"}
          </button>
        )}
        <Save />
      </form>
    </Sheet>
  );
}
function Steps({ v, table }) {
  return v.steps?.map((r, i) => (
    <div className="line" key={i}>
      <Tick
        label={r.title}
        done={r.done}
        on={() =>
          change(
            (x) =>
              (x[table].find((t) => t.id === v.id).steps[i].done = !r.done),
          )
        }
      />
      <span className="fill">{r.title}</span>
      {table === "goals" && (
        <button
          onClick={() => open("Edit", { draft: parseLine(r.title, getDate()) })}
        >
          Plan
        </button>
      )}
    </div>
  ));
}
function getDate() {
  return useApp.getState().d;
}
export function Goals() {
  const { s, d } = useApp();
  return (
    <Page
      title="Goals"
      kicker="The bigger picture"
      action={<Add on={() => open("Goal")} />}
    >
      <DayNav />
      {!s.goals.length && (
        <div className="empty">
          <Target size={36} />
          <h3>What are you working toward?</h3>
          <p>
            Start with a weekly goal or turn a bigger project into milestones.
          </p>
          <Add label="Create goal" on={() => open("Goal")} />
        </div>
      )}
      {s.goals.map((g) => {
        const y = date(d).getFullYear(),
          m = date(d).getMonth();
        const starts = {
          Daily: d,
          Weekly: week(d, s.prefs.week)[0],
          Monthly: d.slice(0, 8) + "01",
          Quarterly: iso(new Date(y, Math.floor(m / 3) * 3, 1)),
          Yearly: y + "-01-01",
        };
        const start = [g.start, starts[g.period] || g.start].sort()[1],
          end = g.due && g.due < d ? g.due : d;
        const count = g.task
          ? Object.keys(s.logs).filter(
              (day) =>
                day >= start &&
                day <= end &&
                list(s, day).some(
                  (t) =>
                    (t.id === g.task ||
                      t.series ===
                        (s.items.find((a) => a.id === g.task)?.series ||
                          g.task)) &&
                    t.done,
                ),
            ).length
          : g.checks.filter((day) => day >= start && day <= end).length;
        return (
          <section className="block" key={g.id}>
            <small>
              {g.period}
              {g.due ? " · Due " + fmt(g.due) : ""}
            </small>
            <Row
              title={g.title}
              desc={g.vision}
              on={() => open("Goal", { event: g })}
            />
            <Bar v={(100 * count) / g.target} />
            <div className="line">
              <b>
                {count} of {g.target}
              </b>
              {g.task ? (
                <button onClick={() => go("Today")}>Linked habit</button>
              ) : (
                <button
                  disabled={d < start || d > end}
                  onClick={() =>
                    change((x) => {
                      const a = x.goals.find((t) => t.id === g.id);
                      if (g.period === "Daily" || !a.checks.includes(d))
                        a.checks.push(d);
                      else a.checks = a.checks.filter((r) => r !== d);
                    }, "Check-in updated")
                  }
                >
                  {g.period !== "Daily" && g.checks.includes(d)
                    ? "Undo today"
                    : "Check in"}
                </button>
              )}
            </div>{" "}
            {g.due &&
              g.period !== "Daily" &&
              g.target > count &&
              g.due >= d && (
                <p>
                  {g.target - count} check-ins left · {1 + diff(g.due, d)} days
                  through the deadline
                </p>
              )}
            <Steps v={g} table="goals" />
          </section>
        );
      })}
    </Page>
  );
}
export function Study() {
  const { s, d } = useApp(),
    [term, T] = useState("All"),
    subjects = s.subjects.filter((t) => term === "All" || term === t.semester);
  const credits = subjects.reduce((v, t) => v + t.credits, 0);
  return (
    <Page
      title="Study"
      kicker="Campus notebook"
      action={<Add label="Subject" on={() => open("Subject")} />}
    >
      <DayNav />
      <div className="grid">
        <Field
          label="Semester"
          options={[
            "All",
            ...new Set(s.subjects.map((t) => t.semester).filter(Boolean)),
          ]}
          value={term}
          on={T}
        />
        <div className="metric">
          <small>Weighted GPA</small>
          <h2>
            {credits
              ? (
                  subjects.reduce((v, t) => v + t.credits * t.points, 0) /
                  credits
                ).toFixed(2)
              : "—"}{" "}
            / 10
          </h2>
        </div>
      </div>
      <div className="chips">
        <button onClick={() => open("Deadline")}>+ Assignment or exam</button>
        <button
          onClick={() =>
            open("Edit", {
              draft: { ...task(d, 15), repeat: "Weekly", title: "" },
            })
          }
        >
          + Class
        </button>
      </div>
      {s.events
        .filter((e) => !e.done)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((e) => (
          <Row
            key={e.id}
            title={e.title}
            desc={e.type + " · " + diff(e.date, d) + " days · " + fmt(e.date)}
            on={() => open("Deadline", { event: e })}
          />
        ))}
      {!subjects.length && (
        <p>Add a subject to track attendance, marks and revision dates.</p>
      )}
      {subjects.map((t) => {
        const a = Object.values(t.attendance)
            .flat()
            .filter((v) => v !== "Holiday"),
          n = a.length,
          p = a.filter((v) => v === "Present").length,
          r = t.required / 100;
        const gap =
          p >= n * r
            ? Math.floor(p / r - n + 1e-7) + " classes you can miss"
            : r === 1
              ? "100% no longer reachable"
              : Math.ceil((r * n - p) / (1 - r) - 1e-7) + " classes needed";
        return (
          <section key={t.id} className="block">
            <Row
              title={t.title}
              desc={
                t.credits +
                " credits · " +
                t.points +
                " grade points " +
                (t.marks ? " · " + t.marks : "")
              }
              on={() => open("Subject", { event: t })}
            />
            <h2>
              {n ? Math.round((p / n) * 100) + "%" : "—"}{" "}
              <small>
                {p}/{n} attended
              </small>
            </h2>
            <Bar v={(p / n) * 100} />
            <p>
              {gap} at a {t.required}% target.
            </p>
            <div className="chips">
              {["Present", "Absent", "Holiday"].map((k) => (
                <button
                  key={k}
                  onClick={() =>
                    change((x) => {
                      const sub = x.subjects.find((u) => u.id === t.id);
                      (sub.attendance[d] ??= []).push(k);
                    }, "Attendance logged")
                  }
                >
                  {k}
                </button>
              ))}
            </div>
            {t.attendance[d]?.length > 0 && (
              <button
                onClick={() =>
                  change((x) =>
                    x.subjects.find((u) => u.id === t.id).attendance[d].pop(),
                  )
                }
              >
                {t.attendance[d].join(", ")} · Undo last
              </button>
            )}
            {t.revision && <p>Revision · {fmt(t.revision)}</p>}
            <Steps v={t} table="subjects" />
            <button
              onClick={() =>
                change(
                  (x) =>
                    [1, 3, 7, 14].forEach((i) =>
                      x.events.push({
                        id: uid(),
                        title: "Review " + t.title,
                        date: plus(d, i),
                        type: "Revision",
                      }),
                    ),
                  "Four reviews added",
                )
              }
            >
              Schedule reviews · 1, 3, 7, 14 days
            </button>
          </section>
        );
      })}
    </Page>
  );
}
export function Coding() {
  const { s, today } = useApp(),
    [q, Q] = useState(""),
    solved = s.code.filter((r) => r.status === "Solved");
  const dates = new Set(solved.map((t) => t.date));
  let run = 0;
  let cursor = dates.has(today) ? today : plus(today, -1);
  while (dates.has(cursor)) {
    run++;
    cursor = plus(cursor, -1);
  }
  return (
    <Page
      title="Coding"
      kicker="Practice log"
      action={<Add on={() => open("Problem")} />}
    >
      <h2>
        {solved.length} solved · {run} day streak
      </h2>
      <p>
        {["Easy", "Medium", "Hard"]
          .map((k) => solved.filter((r) => r.difficulty === k).length + " " + k)
          .join(" · ")}
      </p>
      <input
        type="search"
        placeholder="Filter by problem or topic"
        value={q}
        onChange={(e) => Q(e.target.value)}
      />
      {s.code
        .filter((r) =>
          (r.title + " " + r.topic).toLowerCase().includes(q.toLowerCase()),
        )
        .map((r) => (
          <Row
            key={r.id}
            title={r.title}
            desc={[r.topic, r.difficulty, r.status, fmt(r.date)]
              .filter(Boolean)
              .join(" · ")}
            on={() => open("Problem", { event: r })}
          />
        ))}
      <Row
        title="Coding projects"
        desc="Plan your next milestone"
        on={() => go("Goals")}
      />
    </Page>
  );
}
export function Wellbeing() {
  const { s, d } = useApp();
  return (
    <Page title="Wellbeing" kicker="Daily rhythms">
      <DayNav />
      <Row
        title="Sleep, mood & energy"
        desc={
          s.journal[d]?.sleep
            ? s.journal[d].sleep + " hours slept"
            : "Log in your journal"
        }
        on={() => go("Journal")}
      />
      {[1, 0, 4, 6, 7, 11, 12, 13, 16].map((i) => {
        const a = task(d, i),
          t = list(s, d).find((r) => r.title === a.title);
        return (
          <button
            key={i}
            className="line row"
            onClick={() =>
              t ? open("Details", { id: t.id }) : open("Edit", { draft: a })
            }
          >
            <Tile name={a.icon} />
            <span className="fill">{a.title}</span>
            {t ? (t.done ? "Done" : t.value + " " + t.unit) : "+ Add"}
          </button>
        );
      })}
    </Page>
  );
}
export function Garden() {
  const { s, today } = useApp(),
    { completed, best, current } = streak(s, today),
    [month, M] = useState(today.slice(0, 7));
  const days = Object.keys(s.logs)
      .filter((k) => k.startsWith(month) && stats(s, k).hit)
      .sort(),
    xp = completed * 10 + s.sessions.reduce((v, r) => v + r.minutes, 0);
  const palette = ["#ffa98b", "#a8b5ff", "#ffda64", "#ee9bb5", "#fff7ee"];
  return (
    <Page
      title="My garden"
      kicker={"Level " + (1 + Math.floor(xp / 150)) + " · " + xp + " XP"}
    >
      <Field
        label="Garden month"
        type="month"
        value={month}
        on={(v) => v && M(v)}
      />
      <svg
        className="garden"
        viewBox="0 0 350 196"
        stroke="#282638"
        strokeWidth="2"
        strokeLinejoin="round"
      >
        <rect
          width="350"
          height="196"
          rx="20"
          stroke="none"
          fill={
            ["#e4e6ff", "#fde1e7", "#ffefbd", "#ffd7b6"][
              Math.floor((Number(month.slice(-2)) - 1) / 3)
            ]
          }
        />
        <circle cx="284" cy="40" r="24" fill="#ffda66" />
        <path d="M0 102Q83 45 197 104T350 84V196H0Z" fill="#b5d495" />
        {days.map((k, i) => (
          <Flower
            key={k}
            x={22 + (i % 8) * 43}
            y={104 + Math.floor(i / 8) * 26}
            k={0.75 + (i % 3) * 0.14}
            c={palette[(i + (s.garden.palette || 0)) % 5]}
          />
        ))}
        {!days.length && (
          <path
            d="M172 148Q143 148 144 126Q174 123 172 148V166M172 151Q198 150 199 127Q175 124 172 151"
            fill="#58ac79"
          />
        )}
      </svg>
      <h3>{days.length} flowers</h3>
      <p>
        Each day you reach {s.prefs.target}% blooms here. Earn 10 XP per
        activity and 1 XP per focus minute.
      </p>
      {days.length > 0 && (
        <button
          onClick={() =>
            change(
              (x) => (x.garden.palette = ((x.garden.palette || 0) + 1) % 5),
            )
          }
        >
          Change flower colors
        </button>
      )}
      <h3>This week’s challenge</h3>
      <p>Complete one activity on five different days.</p>
      <Bar
        v={
          week(today, s.prefs.week).filter(
            (day) => day <= today && stats(s, day).done,
          ).length * 20
        }
      />
      <h3>Milestones</h3>
      {[
        ["First step", completed, 1],
        ["A full week", best, 7],
        ["Centurion", completed, 100],
        ["Focus hour", xp - completed * 10, 60],
        ["Strong roots", current, 30],
      ].map(([title, n, max]) => (
        <div className="line row" key={title}>
          <Flower2 color={n >= max ? "var(--accent)" : "var(--sub)"} />
          <span className="fill">{title}</span>
          {n >= max ? "Earned" : n + " / " + max}
        </div>
      ))}
    </Page>
  );
}
export function Routines() {
  const { s, today } = useApp(),
    [tab, T] = useState("Active");
  const rows = s.items.filter(
    (t) =>
      !t.stop &&
      (tab === "Trash"
        ? t.deleted
        : !t.deleted &&
          (tab === "Paused"
            ? t.paused
            : !t.paused &&
              (!t.until || t.until >= today) &&
              (t.repeat !== "Once" || t.start >= today))),
  );
  return (
    <Page
      title="Routines"
      kicker="Manage activities"
      action={<Add on={() => open("Quick")} />}
    >
      <Tabs items={["Active", "Paused", "Trash"]} value={tab} on={T} />
      {rows.map((t) => (
        <Row
          key={t.id}
          title={t.title}
          desc={t.repeat + " · " + (t.at || "Anytime")}
          end={tab === "Active" ? null : "Restore"}
          on={() =>
            tab === "Active"
              ? open("Edit", { id: t.id })
              : change((x) => {
                  const obj = x.items.find((r) => r.id === t.id);
                  delete obj.deleted;
                  delete obj.paused;
                }, "Restored")
          }
        />
      ))}
      {!rows.length && <p>Nothing here yet.</p>}
      {tab === "Active" && (
        <button
          className="danger"
          onClick={() => {
            if (confirm("Move all active activities to trash?"))
              change(
                (x) =>
                  x.items.forEach((t) => {
                    if (rows.some((r) => r.id === t.id)) t.deleted = today;
                  }),
                "Routines cleared",
              );
          }}
        >
          Clear active schedule
        </button>
      )}
    </Page>
  );
}
