import { useSwipe } from "./gestures";
import { useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Ellipsis,
  ArrowUpRight,
  Sun,
  Sunset,
  Moon,
  Timer,
  Plus,
  Flag,
  Check,
  ArrowRight,
  ChevronDown,
  PenLine,
} from "lucide-react";
import { useApp, change, go, set, open, say } from "./store";
import {
  list,
  stats,
  fmt,
  week,
  mins,
  hhmm,
  slots,
  entry,
  plus,
  span,
  date,
  iso,
  time,
  parseLine,
  uid,
} from "./core";
import { DayNav, Sheet, Field, Tabs, Row, Page, Add, Bar } from "./ui";
import { Item } from "./tasks";
import { Cat } from "./art";
export function WeekStrip() {
  const { s, d, today } = useApp();
  const jump = (n) => set({ d: plus(d, n) });
  return (
    <div
      className="strip"
      {...useSwipe(
        () => jump(7),
        () => jump(-7),
      )}
    >
      <button
        className="icon"
        onClick={() => jump(-7)}
        aria-label="Previous week"
      >
        <ChevronLeft size={17} />
      </button>
      {week(d, s.prefs.week).map((day) => (
        <button
          key={day}
          aria-current={today === day ? "date" : undefined}
          aria-pressed={day === d}
          onClick={() => set({ d: day })}
        >
          <span>{fmt(day, { weekday: "short" })}</span>
          <b>{date(day).getDate()}</b>
          <i data-done={stats(s, day).hit} />
        </button>
      ))}
      <button className="icon" onClick={() => jump(7)} aria-label="Next week">
        <ChevronRight size={17} />
      </button>
    </div>
  );
}
export function Today() {
  const { s, d, today, now } = useApp(),
    [filter, F] = useState(false),
    [status, S] = useState("All"),
    [q, Q] = useState(""),
    [category, C] = useState("All"),
    [reorder, R] = useState(() => !!useApp.getState().reordering);
  const n = new Date(now),
    hour = n.getHours(),
    rows = list(s, d),
    progress = stats(s, d),
    { conflicts } = slots(rows);
  const filtered = rows.filter(
    (t) =>
      (category === "All" || t.category === category) &&
      (status === "All" ||
        (status === "Done" && t.done) ||
        (status === "Open" && !t.done) ||
        (status === "Pinned" && t.priority)) &&
      (t.title + " " + t.notes).toLowerCase().includes(q.toLowerCase()),
  );
  const collapse = s.prefs.collapse && !filter && !reorder;
  const split =
    s.prefs.groups && !reorder && !rows.some((t) => t.log.order != null);
  const group = (t) =>
    !split
      ? 0
      : t.priority &&
          filtered
            .filter((a) => a.priority)
            .slice(0, 3)
            .includes(t)
        ? 4
        : !t.at
          ? 3
          : t.at < "12:00"
            ? 0
            : t.at < "17:00"
              ? 1
              : 2;
  const swipeDay = (n) => set({ d: plus(d, n) });
  function clear() {
    S("All");
    Q("");
    C("All");
    F(false);
  }
  return (
    <>
      <div
        className="hero"
        {...useSwipe(
          () => swipeDay(1),
          () => swipeDay(-1),
        )}
      >
        <div className="intro">
          <button className="date" onClick={() => go("Planner")}>
            <CalendarDays size={15} />
            {fmt(d, { weekday: "short", month: "long", day: "numeric" })}
            <ChevronDown size={14} />
          </button>
          <h1 className={d !== today || s.prefs.name ? "greeting" : ""}>
            {d === today
              ? s.prefs.name
                ? (hour < 12
                    ? "Morning, "
                    : hour < 17
                      ? "Hello, "
                      : "Evening, ") + s.prefs.name
                : "My day"
              : fmt(d, { weekday: "long" })}
            <em>.</em>
          </h1>
          <button className="progress" onClick={() => go("Insights")}>
            <span>
              {progress.rest
                ? "Rest day"
                : progress.hit
                  ? "Goal reached"
                  : progress.done + " of " + progress.total + " done"}
            </span>
            <b>{progress.pct}%</b>
            <Bar v={progress.pct} />
          </button>
        </div>
        {s.prefs.illustration && <Cat night={hour >= 19 || hour < 6} />}
      </div>
      <WeekStrip />
      <div className="line routine">
        <h2 className="fill">{reorder ? "Reorder" : "My routine"}</h2>
        {d !== today && (
          <button onClick={() => set({ d: today })}>Today</button>
        )}
        {reorder ? (
          <button
            onClick={() => {
              R(false);
              set({ reordering: false });
            }}
          >
            Done
          </button>
        ) : (
          <>
            <button
              aria-label="Search and filter"
              className="icon"
              aria-pressed={filter}
              onClick={() => (filter ? clear() : F(true))}
            >
              <SlidersHorizontal size={19} />
            </button>
            <button
              aria-label="Day options"
              className="icon"
              onClick={() =>
                open("Options", {
                  sort: () => {
                    clear();
                    R(true);
                  },
                })
              }
            >
              <Ellipsis />
            </button>
          </>
        )}
        <button className="desktop primary" onClick={() => open("Quick")}>
          <Plus size={17} />
          Add
        </button>
      </div>
      {filter && (
        <>
          <input
            type="search"
            placeholder="Find an activity"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
          <Tabs
            items={["All", "Open", "Done", "Pinned"]}
            value={status}
            on={S}
          />
          <Field
            options={["All", ...new Set(rows.map((t) => t.category))]}
            label="Category"
            value={category}
            on={C}
          />
        </>
      )}
      {!filtered.length && (
        <div className="empty">
          {filter ? (
            <button onClick={clear}>Clear filters</button>
          ) : (
            <>
              <h3>A little room to breathe.</h3>
              <Add label="Plan something" on={() => open("Quick")} />
            </>
          )}
        </div>
      )}
      {[4, 0, 1, 2, 3].map((i) => {
        const groupRows = filtered.filter(
          (t) => group(t) === i && (!collapse || !t.done),
        );
        if (!groupRows.length) return null;
        const Icon = [Sun, Sunset, Moon, CalendarDays, Flag][i];
        return (
          <section key={i} className="cluster">
            {split && (
              <div className="line label">
                <Icon size={17} />
                {
                  ["Morning", "Afternoon", "Evening", "Anytime", "Priorities"][
                    i
                  ]
                }
                <i />
                {groupRows.filter((t) => t.done).length}/{groupRows.length}
              </div>
            )}
            {groupRows.map((t) => (
              <Item
                t={t}
                key={t.id}
                conflict={conflicts.has(t.id)}
                reorder={reorder}
              />
            ))}
          </section>
        );
      })}
      {collapse && filtered.some((t) => t.done) && (
        <details>
          <summary>Completed · {progress.done}</summary>
          {filtered
            .filter((t) => t.done)
            .map((t) => (
              <Item t={t} key={t.id} />
            ))}
        </details>
      )}
      <button className="dashed" onClick={() => open("Quick")}>
        <Plus size={17} />
        Add to {d === today ? "today" : fmt(d)}
      </button>
      {s.prefs.starter && (
        <button className="line welcome" onClick={() => open("Welcome")}>
          <PenLine size={20} />
          <span className="fill">
            Make it yours<sub>Personalize or clear these sample habits</sub>
          </span>
          <ArrowUpRight size={20} />
        </button>
      )}
    </>
  );
}
export function Aside() {
  const { s, d, today, now } = useApp(),
    n = new Date(now),
    minute = n.getHours() * 60 + n.getMinutes();
  const focus = stats(s, d).focus,
    rows = list(s, d)
      .filter((t) => !t.done && !t.skip && t.at)
      .sort((a, b) => mins(a.at) - mins(b.at));
  const next = rows.find((t) => d !== today || mins(t.at) + t.length > minute);
  return (
    <aside>
      {!s.prefs.hideIntention && (
        <button className="paper" onClick={() => go("Journal")}>
          <span className="line">
            <small>Daily intention</small>
            <PenLine size={16} />
          </span>
          <strong>
            {s.journal[d]?.intention || "What matters most today?"}
          </strong>
        </button>
      )}
      {next && (
        <button
          className="upnext"
          onClick={() => open("Details", { id: next.id })}
        >
          <small>
            {d === today && mins(next.at) <= minute
              ? "Happening now"
              : "Up next"}
          </small>
          <h3>{next.title}</h3>
          <sub>
            {time(next.at, s.prefs.military)} · {next.length} min
          </sub>
          <ArrowUpRight />
        </button>
      )}
      {!s.prefs.hideTimer && (
        <div className="focusBox">
          <div className="line">
            <Timer />
            <b className="fill">Focus time</b>
            {focus} min
          </div>
          <Bar v={(focus / (s.prefs.focus || 60)) * 100} />
          <button
            className="full"
            onClick={() => open("Focus", { task: next })}
          >
            {s.timer ? "Return to timer" : "Start a session"}
            <ArrowRight size={16} />
          </button>
        </div>
      )}
      {!s.prefs.hideEvents && (
        <>
          <h3>Coming up</h3>
          <Events short />
        </>
      )}
    </aside>
  );
}
export function Options() {
  const { s, d, modal } = useApp();
  const [dest, D] = useState(plus(d, 1));
  return (
    <Sheet title={fmt(d, { weekday: "long", month: "short", day: "numeric" })}>
      <Row
        title="Reorder activities"
        on={() => {
          modal.sort();
          set({ modal: null });
        }}
      />
      <Row
        title="Sort by time"
        on={() =>
          change(
            (x) =>
              Object.values(x.logs[d] || {}).forEach((l) => delete l.order),
            "Sorted",
            true,
          )
        }
      />
      <Row
        title={s.rest[d] ? "End rest day" : "Take a rest day"}
        desc="Keep your streak intact"
        on={() =>
          change(
            (x) => {
              x.rest[d] = !s.rest[d];
            },
            "Rest day updated",
            true,
          )
        }
      />
      <Row title="Review all routines" on={() => go("Routines")} />
      <Row
        title="Reset this day"
        desc="Clear checkmarks, skips and counts"
        on={() => {
          if (confirm("Reset this day’s progress?"))
            change((x) => delete x.logs[d], "Progress reset", true);
        }}
      />
      <Field label="Copy activities to" value={dest} on={D} type="date" />
      <button
        disabled={!dest || dest === d}
        onClick={() =>
          change(
            (x) => {
              for (const r of list(s, d)) {
                const t = x.items.find((i) => i.id === r.id);
                x.items.push({
                  ...t,
                  id: uid(),
                  start: dest,
                  repeat: "Once",
                  until: undefined,
                  stop: undefined,
                  deleted: undefined,
                  at: r.at,
                  sample: false,
                });
              }
            },
            "Copied as one-time tasks",
            true,
          )
        }
      >
        Copy day
      </button>
    </Sheet>
  );
}
export function Events({ short = false }) {
  const { s, d } = useApp();
  const events = [
    ...s.events,
    ...s.items
      .filter((t) => t.due && !t.deleted && !t.stop)
      .map((t) => ({
        title: t.title,
        id: t.id,
        date: t.due,
        task: t,
        done: list(s, t.start).find((r) => r.id === t.id)?.done,
      })),
  ]
    .filter((e) => !short || !e.done)
    .sort(
      (a, b) =>
        Number(!!a.done) - Number(!!b.done) || a.date.localeCompare(b.date),
    );
  return (
    <>
      {events.slice(0, short ? 3 : undefined).map((e) => (
        <Row
          key={e.id}
          title={e.title}
          desc={
            (e.done ? "Done · " : e.date < d ? "Overdue · " : "") +
            fmt(e.date) +
            " · " +
            (e.type || "Task")
          }
          on={() =>
            e.task ? go("Today", e.task.start) : open("Deadline", { event: e })
          }
        />
      ))}
      <button className="dashed" onClick={() => open("Deadline")}>
        <Plus size={16} />
        Add deadline
      </button>
    </>
  );
}
export function Planner() {
  const { s, d, today } = useApp(),
    [tab, T] = useState("Month"),
    rows = list(s, d),
    { open: free, conflicts } = slots(rows);
  const first = d.slice(0, 8) + "01",
    month = (n) =>
      set({
        d: iso(new Date(date(d).getFullYear(), date(d).getMonth() + n, 1)),
      });
  const move = (n) =>
    tab === "Month"
      ? month(n)
      : set({ d: plus(d, n * (tab === "Week" ? 7 : 1)) });
  function fit() {
    let cursor = 7 * 60;
    const edits = [];
    for (const t of [...rows]
      .filter((t) => !t.skip && t.at)
      .sort((a, b) => mins(a.at) - mins(b.at))) {
      if (mins(t.at) < cursor && !t.done) {
        if (cursor + t.length > 1440) return say("Not enough time left.");
        edits.push([t, hhmm(cursor)]);
      }
      cursor = Math.max(mins(t.at), cursor) + t.length;
    }
    if (!edits.length) return say("No movable overlaps.");
    if (
      confirm(
        "Move these activities for " +
          fmt(d) +
          "?\n" +
          edits.map(([t, a]) => t.title + " → " + a).join("\n"),
      )
    )
      change(
        (x) => edits.forEach(([t, a]) => (entry(x, d, t.id).at = a)),
        "Rescheduled",
      );
  }
  const swipePlan = useSwipe(
    () => move(1),
    () => move(-1),
  );
  return (
    <Page
      title="Planner"
      kicker="Your calendar"
      action={<Add on={() => open("Quick")} />}
    >
      <Tabs items={["Month", "Week", "Timeline", "Due"]} value={tab} on={T} />
      {tab === "Due" ? (
        <Events />
      ) : (
        <>
          <div {...swipePlan}>
            {tab === "Month" ? (
              <>
                <div className="line">
                  <button
                    className="icon"
                    onClick={() => month(-1)}
                    aria-label="Previous month"
                  >
                    <ChevronLeft />
                  </button>
                  <h3>{fmt(d, { month: "long", year: "numeric" })}</h3>
                  <button
                    className="icon"
                    onClick={() => month(1)}
                    aria-label="Next month"
                  >
                    <ChevronRight />
                  </button>
                </div>
                <div className="seven month">
                  {week(first, s.prefs.week).map((day) => (
                    <small key={day}>{fmt(day, { weekday: "short" })}</small>
                  ))}
                  {span(week(first, s.prefs.week)[0], 42).map((day) => (
                    <button
                      key={day}
                      className={
                        day.slice(0, 7) !== first.slice(0, 7) ? "faint" : ""
                      }
                      aria-pressed={d === day}
                      aria-current={today === day ? "date" : undefined}
                      onClick={() => set({ d: day })}
                    >
                      {date(day).getDate()}
                      <i
                        data-due={s.events.some(
                          (e) => e.date === day && !e.done,
                        )}
                        data-busy={list(s, day).length > 0}
                      />
                    </button>
                  ))}
                </div>
              </>
            ) : tab === "Week" ? (
              week(d, s.prefs.week).map((day) => {
                const v = stats(s, day);
                return (
                  <button
                    className="line weekrow"
                    key={day}
                    aria-pressed={d === day}
                    onClick={() => set({ d: day })}
                  >
                    <b>{fmt(day, { weekday: "short", day: "numeric" })}</b>
                    <Bar v={v.pct} />
                    {v.rest ? "Rest" : v.done + "/" + v.total}
                  </button>
                );
              })
            ) : null}
          </div>
          <DayNav />
          <div className="line">
            <button onClick={() => set({ d: today })}>Today</button>
            <button onClick={() => go("Today", d)}>
              Open checklist <ArrowRight size={16} />
            </button>
          </div>
          {!!conflicts.size && (
            <button className="full" onClick={fit}>
              Review {conflicts.size} overlapping blocks
            </button>
          )}
          {s.events
            .filter((e) => e.date === d)
            .map((e) => (
              <Row
                key={e.id}
                title={e.title}
                desc={e.type}
                on={() => open("Deadline", { event: e })}
              />
            ))}
          {[...rows]
            .sort((a, b) => mins(a.at) - mins(b.at))
            .map((t) => (
              <button
                key={t.id}
                className="line timeline"
                onClick={() => open("Details", { id: t.id })}
              >
                <span>{time(t.at, s.prefs.military)}</span>
                <i />
                <b className="fill">
                  {t.title}
                  <sub>
                    {t.skip || t.length + " min"}
                    {conflicts.has(t.id) && " · Overlap"}
                  </sub>
                </b>
                {t.done ? <Check /> : <ChevronRight size={16} />}
              </button>
            ))}
          <h3>Free time</h3>
          <div className="chips">
            {free
              .filter(([a, b]) => b - a >= 15)
              .map(([a, b]) => (
                <button
                  key={a}
                  onClick={() =>
                    open("Edit", {
                      draft: {
                        ...parseLine("", d),
                        at: hhmm(a),
                        length: Math.min(30, b - a),
                      },
                    })
                  }
                >
                  {hhmm(a)} – {hhmm(b)} <Plus size={14} />
                </button>
              ))}
          </div>
          <Row
            title="Copy or reorder this day"
            on={() =>
              open("Options", {
                sort: () => {
                  go("Today", d);
                  set({ reordering: true });
                },
              })
            }
          />
          <Row title="Plan a list" on={() => open("Batch")} />
          <Row title="Calendar import & export" on={() => open("Backup")} />
        </>
      )}
    </Page>
  );
}
