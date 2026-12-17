import { useState } from "react";
import { useApp, go } from "./store";
import { stats, list, span, plus, fmt, streak, date } from "./core";
import { Page, Tabs, Row, Bar, Field } from "./ui";
import { Download } from "lucide-react";
import { download } from "./files";
const sum = (a, k) => a.reduce((n, r) => n + r[k], 0);
const rate = (a) => Math.round((100 * sum(a, "done")) / (sum(a, "total") || 1));
export function Insights() {
  const { s, today } = useApp(),
    [tab, T] = useState("Week"),
    [selected, D] = useState(today),
    n = { Week: 7, Month: 30, Quarter: 90, Year: 365 }[tab];
  const data = span(plus(today, 1 - n * 2), n * 2).map((d) => stats(s, d)),
    period = data.slice(-n),
    last = data.slice(0, n),
    v = stats(s, selected),
    all = streak(s, today);
  const categories = {},
    habits = {},
    times = {},
    mood = [],
    sleep = [],
    hours = Array(24).fill(0);
  for (const a of period) {
    const j = s.journal[a.d];
    if (j?.mood && a.total) mood.push([j.mood, a.pct]);
    if (j?.sleep && a.total) sleep.push([Number(j.sleep), a.pct]);
    for (const t of list(s, a.d)) {
      if (t.done && t.log.stamp) hours[new Date(t.log.stamp).getHours()]++;
      for (const [group, k] of [
        [categories, t.category],
        [habits, t.title],
        [times, fmt(a.d, { weekday: "long" })],
      ]) {
        if (!Object.hasOwn(group, k))
          Object.defineProperty(group, k, {
            value: { title: k, total: 0, done: 0, skip: 0 },
            enumerable: true,
          });
        const val = group[k];
        if (t.skip) val.skip++;
        else {
          val.total++;
          if (t.done) val.done++;
        }
      }
    }
  }
  const byRate = (g) =>
    Object.values(g)
      .filter((a) => a.total)
      .sort((a, b) => rate([b]) - rate([a]) || b.done - a.done);
  const strongest = byRate(times)[0],
    weak = byRate(habits)
      .filter((r) => r.total > 1 && r.done < r.total)
      .at(-1),
    delta = rate(period) - rate(last);
  function corr(rows) {
    if (rows.length < 5) return "Log five days to compare";
    const avg = (i) => rows.reduce((a, r) => a + r[i], 0) / rows.length;
    const x = avg(0),
      y = avg(1),
      cov = (i, j) =>
        rows.reduce(
          (a, r) => a + (r[i] - (i ? y : x)) * (r[j] - (j ? y : x)),
          0,
        );
    const r = cov(0, 1) / Math.sqrt(cov(0, 0) * cov(1, 1));
    return Number.isFinite(r)
      ? "r = " + r.toFixed(2) + " · " + rows.length + " days"
      : "More variation needed";
  }
  const freeze = period.filter((r) => r.rest);
  function csv() {
    const out = [
      "Date,Completed,Scheduled,Percent,Focus minutes,Rest",
      ...period.map((r) =>
        [r.d, r.done, r.total, r.pct, r.focus, r.rest].join(","),
      ),
    ];
    download(out.join("\r\n"), "HabitX-" + today + ".csv", "text/csv");
  }
  return (
    <Page
      title="Insights"
      kicker={"Last " + n + " days"}
      action={
        <button onClick={csv}>
          <Download size={16} /> CSV
        </button>
      }
    >
      <Tabs items={["Week", "Month", "Quarter", "Year"]} value={tab} on={T} />
      <div className="report">
        <small>Completion</small>
        <h1>{rate(period)}%</h1>
        <p>
          {sum(period, "done")} of {sum(period, "total")} completed
          {sum(last, "total")
            ? " · " + (delta > 0 ? "+" : "") + delta + " points vs prior period"
            : ""}
        </p>
        <div className="chart">
          {Array.from({ length: Math.min(n, 10) }, (_, i) => {
            const a = period.slice(
              i * Math.ceil(n / 10),
              (i + 1) * Math.ceil(n / 10),
            );
            if (!a.length) return null;
            return (
              <button
                key={i}
                title={fmt(a[0].d) + " · " + rate(a) + "%"}
                onClick={() => D(a.at(-1).d)}
              >
                <b>{rate(a)}%</b>
                <i style={{ height: Math.max(3, rate(a)) + "px" }} />
                {n === 7
                  ? fmt(a[0].d, { weekday: "short" })
                  : date(a[0].d).getDate()}
              </button>
            );
          })}
        </div>
      </div>
      <div className="line numbers">
        {[
          [all.current + "d", "Streak"],
          [all.best + "d", "Best"],
          [sum(period, "focus") + "m", "Focus"],
          [period.filter((r) => r.hit).length, "Goals met"],
        ].map(([a, b]) => (
          <div key={b}>
            <h3>{a}</h3>
            <sub>{b}</sub>
          </div>
        ))}
      </div>
      <h3>Review</h3>
      <p>
        {sum(period, "done") && strongest
          ? strongest.title +
            " leads at " +
            rate([strongest]) +
            "% completion. "
          : "Your review grows as you check things off. "}
        {weak
          ? "Try a smaller target for " +
            weak.title +
            " or move it to a different time. "
          : ""}
        {freeze.length ? freeze.length + " rest days." : ""}
      </p>
      <h3>Activity · last 365 days</h3>
      <div className="heat">
        {span(plus(today, -364), 365).map((day) => {
          const a = stats(s, day);
          return (
            <button
              key={day}
              aria-label={day + " " + a.pct + "%"}
              title={day}
              onClick={() => D(day)}
              style={{
                background: a.rest
                  ? "#eda767"
                  : a.pct
                    ? "color-mix(in srgb,var(--accent) " +
                      (24 + a.pct * 0.76) +
                      "%,var(--paper))"
                    : undefined,
              }}
            />
          );
        })}
      </div>
      <Field
        label="Inspect a date"
        type="date"
        value={selected}
        on={(a) => a && D(a)}
      />
      <Row
        title={fmt(selected) + " · " + v.pct + "%"}
        desc={
          v.done + "/" + v.total + " activities · " + v.focus + " min focus"
        }
        on={() => go("Today", selected)}
      />
      {[
        [categories, "Categories"],
        [habits, "Habit consistency"],
      ].map(([group, title]) => (
        <section key={title}>
          <h3>{title}</h3>
          {Object.values(group).map((a) => (
            <div key={a.title} className="reportrow">
              <div className="line">
                <b>{a.title}</b>
                <sub>
                  {a.done}/{a.total} · {a.skip} skipped
                </sub>
              </div>
              <Bar v={rate([a])} />
            </div>
          ))}
        </section>
      ))}
      <h3>Patterns</h3>
      {Math.max(...hours) > 0 && (
        <p>
          Most check-ins around{" "}
          {String(hours.indexOf(Math.max(...hours))).padStart(2, "0")}:00 ·{" "}
          {Math.max(...hours)} recorded.
        </p>
      )}
      <p>Mood and completion · {corr(mood)}</p>
      <p>Sleep and completion · {corr(sleep)}</p>
      <p>
        Correlations describe how two measures varied together. They don’t
        establish a cause.
      </p>
      <button onClick={() => window.print()}>Print report</button>
    </Page>
  );
}
