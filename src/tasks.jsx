import { useSwipe } from "./gestures";
import { buzz, native } from "./mobile";
import { useState, useRef } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Minus,
  Plus,
  Timer,
  Mic,
  Flag,
  GripVertical,
} from "lucide-react";
import confetti from "canvas-confetti";
import { useApp, get, set, change, open, close, say } from "./store";
import {
  task,
  presets,
  types,
  list,
  entry,
  mark,
  stats,
  uid,
  plus,
  fmt,
  parseLine,
  mins,
  hhmm,
  slots,
  time,
  span,
} from "./core";
import { Sheet, Field, Save, Switch, Tick, Row, Bar } from "./ui";
import { Tile } from "./art";
import { icons } from "./icons";
const units = ["", "glasses", "min", "times", "", "", "kg", "pages", "₹", ""];
const numeric = (t) => [1, 2, 3, 6, 7, 8].includes(types.indexOf(t.type));
function blocked(t) {
  const { s, d } = get(),
    prior =
      t.after && list(s, d).find((r) => r.id === t.after && !r.done && !r.skip);
  if (prior) {
    say("First complete " + prior.title);
    return true;
  }
  return false;
}
function complete(t, amount) {
  const { s, d } = get();
  if (!t.done && blocked(t)) return;
  if (
    t.type === "Before time" &&
    !t.done &&
    d === get().today &&
    hhmm(new Date().getHours() * 60 + new Date().getMinutes()) > t.at
  )
    return say("The cutoff has passed. Edit the time or skip today.");
  if (
    (t.type === "Measurement" && amount == null) ||
    (t.type === "Checklist" && !t.done)
  ) {
    open("Details", { id: t.id });
    return;
  }
  const before = stats(s, d);
  change((x) => {
    const l = entry(x, d, t.id);
    delete l.skip;
    if (amount != null) {
      l.value = Math.max(0, amount);
      l.stamp = new Date().toISOString();
    } else mark(x, d, t, !t.done);
  });
  if (s.prefs.buzz) buzz();
  if (
    !before.hit &&
    stats(get().s, d).hit &&
    s.prefs.celebrate &&
    !s.prefs.reduce &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    confetti({
      particleCount: 60,
      spread: 76,
      colors: ["#6661e4", "#ffb468", "#9dcb90"],
      zIndex: 55,
    });
}
export function Item({ t, conflict, reorder }) {
  const { s, d } = useApp(),
    hold = useRef();
  const details = () => open("Details", { id: t.id }),
    edit = () => open("Edit", { id: t.id });
  const rows = list(s, d),
    pos = rows.findIndex((x) => x.id === t.id);
  function move(from, to) {
    if (to < 0 || to >= rows.length || from < 0 || from === to) return;
    rows.splice(to, 0, rows.splice(from, 1)[0]);
    change((x) =>
      rows.forEach((r, i) => {
        entry(x, d, r.id).order = i;
      }),
    );
  }
  return (
    <div
      className={"line habit " + (t.done || t.skip ? "muted" : "")}
      draggable={reorder}
      onDragStart={(e) => e.dataTransfer.setData("text/plain", String(pos))}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const n = Number(e.dataTransfer.getData("text/plain"));
        if (Number.isInteger(n) && n < rows.length) move(n, pos);
      }}
      {...useSwipe(edit, () => complete(t))}
    >
      <button
        className="line fill title"
        onClick={details}
        onPointerDown={() => {
          hold.current = setTimeout(details, 550);
        }}
        onPointerUp={() => clearTimeout(hold.current)}
        onPointerCancel={() => clearTimeout(hold.current)}
        onPointerLeave={() => clearTimeout(hold.current)}
      >
        <Tile name={t.icon} color={t.color} />
        <span className="fill">
          <b>{t.title}</b>
          {t.priority && <Flag size={13} fill="currentColor" />}
          <sub>
            {t.skip || (
              <>
                {time(t.at, s.prefs.military)}
                {numeric(t) &&
                  "  ·  " +
                    (t.type === "Measurement"
                      ? (t.log.value ?? "—")
                      : t.value + " / " + t.target) +
                    " " +
                    t.unit}
                {t.type === "Checklist" &&
                  "  ·  " +
                    (t.log.steps?.length || 0) +
                    "/" +
                    t.steps.length +
                    " steps"}
                {conflict && " · Overlap"}
              </>
            )}
          </sub>
        </span>
      </button>
      {reorder ? (
        <>
          <GripVertical size={15} />
          <button
            className="icon"
            disabled={!pos}
            onClick={() => move(pos, pos - 1)}
            aria-label="Move up"
          >
            <ArrowUp />
          </button>
          <button
            className="icon"
            disabled={pos === rows.length - 1}
            onClick={() => move(pos, pos + 1)}
            aria-label="Move down"
          >
            <ArrowDown />
          </button>
        </>
      ) : t.skip ? (
        <button onClick={() => change((x) => delete entry(x, d, t.id).skip)}>
          Restore
        </button>
      ) : numeric(t) && !t.done ? (
        <button
          className="icon increment"
          aria-label={"Log " + t.title}
          onClick={() =>
            t.type === "Measurement" ? details() : complete(t, t.value + t.step)
          }
        >
          <Plus size={21} />
        </button>
      ) : (
        <Tick
          done={t.done}
          on={() => complete(t)}
          label={"Complete " + t.title}
        />
      )}
    </div>
  );
}
export function Quick() {
  const { d } = useApp(),
    [line, L] = useState(""),
    [listening, H] = useState(false);
  const Speech =
    !native && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const draft = (raw) => open("Edit", { draft: parseLine(raw, d) });
  function voice() {
    try {
      const speech = new Speech();
      speech.onresult = (e) => L(e.results[0][0].transcript);
      speech.onend = () => H(false);
      speech.onerror = () => say("Voice input unavailable");
      speech.start();
      H(true);
    } catch {
      say("Could not start voice input");
    }
  }
  return (
    <Sheet title="Add something">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (line.trim()) draft(line.trim());
        }}
      >
        <div className="line">
          <input
            aria-label="Quick entry"
            placeholder="Gym every weekday at 6 pm"
            value={line}
            onChange={(e) => L(e.target.value)}
          />
          {Speech && (
            <button
              className="icon"
              type="button"
              onClick={voice}
              aria-label="Voice entry"
            >
              {listening ? "…" : <Mic />}
            </button>
          )}
        </div>
        {line.trim() && (
          <button className="primary full">
            Review task <ChevronRight size={16} />
          </button>
        )}
      </form>
      <div className="grid quick">
        {["Habit", "Task", "Goal", "Deadline", "Journal", "Focus"].map(
          (v, i) => (
            <button
              key={v}
              onClick={() =>
                i < 2
                  ? open("Edit", {
                      draft: {
                        ...parseLine("", d),
                        repeat: i ? "Once" : "Daily",
                      },
                    })
                  : i === 4
                    ? set({ page: "Journal", modal: null })
                    : open(v)
              }
            >
              <Plus size={16} />
              {v}
            </button>
          ),
        )}
      </div>
      <Row
        title="Plan a list"
        desc={
          location.protocol === "file:"
            ? "Fit several tasks into free time"
            : "Scan a timetable or fill free time"
        }
        on={() => open("Batch")}
      />
      <h3>Ready to try</h3>
      {presets.map(([title, icon], i) => (
        <button
          key={title}
          className="line row"
          onClick={() => open("Edit", { draft: task(d, i) })}
        >
          <Tile name={icon} />
          {title}
          <ChevronRight size={16} />
        </button>
      ))}
    </Sheet>
  );
}
function rawTask(t) {
  return Object.fromEntries(
    Object.entries(t).filter(
      ([key]) => !["done", "log", "value", "order", "skip"].includes(key),
    ),
  );
}
export function Edit() {
  const {
      s,
      d,
      today,
      modal: { id, draft },
    } = useApp(),
    old = s.items.find((t) => t.id === id);
  const [t, T] = useState(() => ({ ...(old || draft || parseLine("", d)) })),
    [scope, S] = useState("Series"),
    [cat, C] = useState(false);
  const patch = (o) => T({ ...t, ...o }),
    f = (k, label, props = {}) => (
      <Field
        label={label}
        value={t[k]}
        on={(v) => patch({ [k]: v })}
        {...props}
      />
    );
  const recurring = t.repeat !== "Once",
    others = s.items.filter((x) => x.id !== id && !x.deleted && !x.stop);
  function submit(e) {
    e.preventDefault();
    if (
      t.priority &&
      !old?.priority &&
      list(s, t.start).filter((a) => a.priority).length >= 3
    )
      return say("Pick up to three priorities for this day.");
    if (
      !t.title.trim() ||
      (t.repeat === "Weekly" && !t.days.length) ||
      (t.type === "Checklist" && !t.steps.some((x) => x.trim()))
    )
      return say("Enter a title and select days or checklist steps.");
    if (t.until && t.start > t.until)
      return say("End date must follow start date");
    if (old?.stop && scope === "Series")
      return say("This schedule is archived. Choose Only this date.");
    if (t.after) {
      let a = t.after;
      const seen = new Set([t.id]);
      while (a) {
        if (seen.has(a))
          return say("That would create a circular prerequisite.");
        seen.add(a);
        a = s.items.find((r) => r.id === a)?.after;
      }
    }
    const obj = {
      ...t,
      title: t.title.trim(),
      steps: t.steps.map((x) => x.trim()).filter(Boolean),
      sample: false,
      series: t.series || t.id,
      target: numeric(t) ? Number(t.target) : 1,
    };
    change(
      (x) => {
        if (!x.categories.includes(t.category)) x.categories.push(t.category);
        const prior = x.items.find((i) => i.id === id);
        if (prior && scope === "Only this date") {
          const nextId = uid();
          entry(x, d, id).skip = "Replaced";
          x.items.push({
            ...obj,
            start: d,
            repeat: "Once",
            id: nextId,
            until: undefined,
            stop: undefined,
          });
          x.logs[d][nextId] = { ...x.logs[d][id], skip: undefined };
        } else if (prior && old.repeat !== "Once" && old.start < today) {
          prior.stop = today;
          const next = {
            ...obj,
            id: uid(),
            start: obj.start < today ? today : obj.start,
          };
          x.items.push(next);
          for (const [day, logs] of Object.entries(x.logs))
            if (day >= today && logs[id]) {
              logs[next.id] = logs[id];
              delete logs[id];
            }
          x.items.forEach((a) => {
            if (a.after === id) a.after = next.id;
          });
          x.goals.forEach((g) => {
            if (g.task === id) g.task = next.id;
          });
        } else if (prior) Object.assign(prior, obj);
        else x.items.push(obj);
      },
      old ? "Changes saved" : "Added " + obj.title,
      true,
    );
  }
  return (
    <Sheet
      title={old ? "Edit routine" : "New " + (recurring ? "habit" : "task")}
    >
      <form onSubmit={submit}>
        {f("title", "Name", {
          placeholder: "What do you want to do?",
          required: true,
          maxLength: 120,
        })}
        <div className="chips">
          {Object.keys(icons).map((k) => (
            <button
              type="button"
              key={k}
              aria-label={k}
              aria-pressed={t.icon === k}
              onClick={() => patch({ icon: k, category: k, color: null })}
            >
              <Tile name={k} />
            </button>
          ))}
        </div>
        <div className="grid">
          {f("type", "Track by", {
            options: types,
            on: (v) => {
              const i = types.indexOf(v);
              patch({
                type: v,
                unit: units[i],
                target: i === 2 ? 25 : 1,
                step: i === 2 ? 5 : 1,
              });
            },
          })}
          {cat
            ? f("category", "New category", { required: true })
            : f("category", "Category", {
                options: [
                  ...new Set([
                    t.category,
                    "Personal",
                    ...Object.keys(icons),
                    ...s.categories,
                  ]),
                  "+ New",
                ],
                on: (v) => {
                  if (v === "+ New") {
                    C(true);
                    patch({ category: "" });
                  } else patch({ category: v });
                },
              })}
        </div>
        {numeric(t) && (
          <div className="grid">
            {t.type !== "Measurement" &&
              f("target", "Daily target", {
                type: "number",
                min: 0.01,
                step: "any",
                required: true,
              })}
            {f("unit", "Unit", { required: true })}
            {t.type !== "Measurement" &&
              f("step", "Quick increment", {
                type: "number",
                min: 0.01,
                step: "any",
                required: true,
              })}
            {t.type !== "Measurement" &&
              f("min", "Minimum goal", {
                type: "number",
                min: 0,
                max: t.target,
                step: "any",
              })}
          </div>
        )}
        {old && old.repeat !== "Once" && (
          <Field
            label="Apply changes to"
            options={["Series", "Only this date"]}
            value={scope}
            on={S}
          />
        )}
        {scope === "Series" && (
          <>
            {f("repeat", "Repeat", {
              options: ["Once", "Daily", "Weekly", "Monthly", "Interval"],
            })}
            {t.repeat === "Weekly" && (
              <div className="seven">
                {["S", "M", "T", "W", "T", "F", "S"].map((v, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={t.days.includes(i)}
                    onClick={() =>
                      patch({
                        days: t.days.includes(i)
                          ? t.days.filter((n) => n !== i)
                          : [...t.days, i],
                      })
                    }
                  >
                    {v}
                  </button>
                ))}
              </div>
            )}
            {t.repeat === "Interval" &&
              f("interval", "Every N days", {
                type: "number",
                min: 2,
                required: true,
              })}
            <div className="grid">
              {f("start", recurring ? "Starts" : "Date", {
                type: "date",
                required: true,
              })}
              {recurring
                ? f("until", "Ends (optional)", { type: "date" })
                : f("due", "Due date", { type: "date" })}
            </div>
          </>
        )}
        <div className="grid">
          {f("at", t.type === "Before time" ? "Deadline" : "Time", {
            type: "time",
            required: t.type === "Before time",
          })}
          {f("length", "Block (min)", {
            type: "number",
            min: 1,
            max: 1440,
            required: true,
          })}
        </div>
        {t.at &&
          slots([
            ...list(s, t.start).filter((r) => r.id !== id),
            t,
          ]).conflicts.has(t.id) && (
            <p>Overlaps another activity on {fmt(t.start)}.</p>
          )}
        <Switch value={t.priority} on={(v) => patch({ priority: v })}>
          Pin as a priority
        </Switch>
        <details open={t.type === "Checklist" || undefined}>
          <summary>Steps, notes &amp; reminders</summary>
          <Field
            label="Steps, one per line"
            area
            value={t.steps.join("\n")}
            on={(v) => patch({ steps: v.split("\n") })}
          />
          {f("notes", "Notes", { area: true })}
          {f("after", "Complete after", {
            options: [{ id: "", title: "No prerequisite" }, ...others],
          })}
          {f("remind", "Alert minutes before (optional)", {
            type: "number",
            min: 0,
            max: 1440,
          })}
          {f("color", "Icon background", {
            type: "color",
            value: t.color || icons[t.icon]?.[1],
          })}
        </details>
        <Save>
          {old ? "Save changes" : recurring ? "Add habit" : "Add task"}
        </Save>
      </form>
    </Sheet>
  );
}
export function Detail() {
  const {
      s,
      d,
      modal: { id },
    } = useApp(),
    t = list(s, d).find((x) => x.id === id);
  const [value, V] = useState(t?.log.value ?? ""),
    [when, W] = useState(plus(d, 1)),
    [reason, R] = useState("Taking a break");
  if (!t)
    return (
      <Sheet title="Activity moved">
        <button onClick={close}>Done</button>
      </Sheet>
    );
  const edit = () => open("Edit", { id }),
    copy = (move) =>
      change(
        (x) => {
          if (move) entry(x, d, id).skip = "Moved to " + fmt(when);
          const newer = {
            ...rawTask(t),
            id: uid(),
            start: when,
            repeat: "Once",
            until: undefined,
            stop: undefined,
            deleted: undefined,
            series: t.series || id,
            sample: false,
          };
          x.items.push(newer);
          if (move)
            Object.assign(entry(x, when, newer.id), {
              value: t.value,
              steps: t.log.steps,
            });
        },
        move ? "Moved to " + fmt(when) : "Copy added",
        true,
      );
  const history = span(plus(d, -27), 28).map((day) =>
    list(s, day).find((r) => (r.series || r.id) === (t.series || id)),
  );
  const current = history.filter((r) => r && !r.skip).reverse();
  if (current[0] === history[27] && !current[0]?.done) current.shift();
  return (
    <Sheet title={t.title}>
      <div className="line">
        <Tile name={t.icon} color={t.color} />
        <span className="fill">
          {t.category} · {t.repeat}
          <sub>
            {fmt(d)} · {time(t.at, s.prefs.military)} · {t.length} min
          </sub>
        </span>
        <button onClick={edit}>Edit</button>
      </div>
      {t.type === "Before time" && (
        <p>
          Check in by {time(t.at, s.prefs.military)}. Late entries won’t count.
        </p>
      )}
      {t.notes && <p className="pre">{t.notes}</p>}
      {t.type === "Avoidance" && (
        <p>Check off at the end of the day if you avoided this habit.</p>
      )}
      {numeric(t) && (
        <>
          <h3>
            {t.value} {t.type !== "Measurement" && "of " + t.target} {t.unit}
          </h3>
          {t.type !== "Measurement" && <Bar v={(100 * t.value) / t.target} />}
          {!!t.min && (
            <p>
              Minimum {t.min} {t.unit}
              {t.value >= t.min ? " reached" : ""}
            </p>
          )}
          <form
            className="line"
            onSubmit={(e) => {
              e.preventDefault();
              complete(t, +value);
              close();
            }}
          >
            <input
              type="number"
              min="0"
              step="any"
              required
              aria-label="Amount"
              placeholder="Amount"
              value={value}
              onChange={(e) => V(e.target.value)}
            />
            <button>Log</button>
          </form>
          {t.type !== "Measurement" && (
            <div className="line">
              <button
                onClick={() => {
                  complete(t, t.value - t.step);
                  V(Math.max(0, t.value - t.step));
                }}
              >
                <Minus size={16} />
                {t.step}
              </button>
              <button
                onClick={() => {
                  complete(t, t.value + t.step);
                  V(t.value + t.step);
                }}
              >
                <Plus size={16} />
                {t.step}
              </button>
            </div>
          )}
        </>
      )}
      {t.steps.map((v, i) => (
        <div className="line" key={i}>
          <Tick
            label={v}
            done={!!t.log.steps?.includes(i)}
            on={() => {
              if (!blocked(t))
                change((x) => {
                  const l = entry(x, d, id),
                    a = l.steps || [];
                  l.steps = a.includes(i)
                    ? a.filter((n) => n !== i)
                    : [...a, i];
                  delete l.skip;
                });
            }}
          />
          {v}
        </div>
      ))}
      <div className="line">
        <button
          className="primary fill"
          onClick={() => {
            if (!blocked(t)) open("Focus", { task: t });
          }}
        >
          <Timer size={17} />
          Focus
        </button>
        {!["Checklist", "Measurement"].includes(t.type) && (
          <button
            onClick={() => {
              complete(t);
              close();
            }}
          >
            {t.done ? "Undo check" : "Complete"}
          </button>
        )}
      </div>
      <h3>Last 28 days</h3>
      <div className="history">
        {history.map((v, i) => (
          <i key={i} data-state={!v ? "none" : v.done ? "hit" : "miss"} />
        ))}
      </div>
      <p>
        {history.filter((r) => r?.done).length} completed ·{" "}
        {current.findIndex((r) => !r.done) === -1
          ? current.length
          : current.findIndex((r) => !r.done)}{" "}
        in a row
      </p>
      <details>
        <summary>Move, copy, skip or snooze</summary>
        <Field type="date" value={when} on={W} label="Destination" />
        <div className="line">
          <button disabled={!when || when === d} onClick={() => copy(true)}>
            Move
          </button>
          <button disabled={!when} onClick={() => copy(false)}>
            Duplicate
          </button>
          <button
            onClick={() =>
              change(
                (x) => {
                  const n = new Date();
                  entry(x, d, id).at = hhmm(
                    Math.max(
                      t.at ? mins(t.at) : 0,
                      n.getHours() * 60 + n.getMinutes(),
                    ) + 15,
                  );
                },
                "Time updated",
                true,
              )
            }
          >
            +15 min
          </button>
        </div>
        <Field label="Skip reason" value={reason} on={R} />
        <button
          onClick={() =>
            change(
              (x) => {
                entry(x, d, id).skip = reason || "Skipped";
              },
              "Skipped",
              true,
            )
          }
        >
          Skip this date
        </button>
      </details>
      <div className="line">
        <button
          onClick={() =>
            change(
              (x) => {
                x.items.find((r) => r.id === id).paused = get().today;
              },
              "Paused in Space",
              true,
            )
          }
        >
          Pause
        </button>
        <button
          className="danger"
          onClick={() =>
            change(
              (x) => {
                x.items.find((r) => r.id === id).deleted = d;
              },
              "Moved to trash",
              true,
            )
          }
        >
          Delete {t.repeat === "Once" ? "task" : "from this date"}
        </button>
      </div>
    </Sheet>
  );
}
