import { strict as assert } from "node:assert";
import {
  task,
  parseLine,
  occurs,
  list,
  fresh,
  entry,
  mark,
  stats,
  slots,
  streak,
  week,
  migrate,
  plus,
} from "../src/core.ts";
const d = "2026-12-18";
const s = fresh(d, false);
const habit = parseLine("Practice violin every weekday at 6 pm", d);
assert.equal(habit.title, "Practice violin");
assert.equal(habit.at, "18:00");
assert(occurs(habit, d));
assert(!occurs(habit, "2026-12-19"));
assert.equal(week(d)[0], "2026-12-14");
assert.equal(week(d, 0)[0], "2026-12-13");
assert(
  occurs({ ...habit, repeat: "Monthly", start: "2026-01-31" }, "2026-02-28"),
);
assert(occurs({ ...habit, repeat: "Interval", interval: 2 }, "2026-12-20"));
assert.equal(parseLine("Dentist tomorrow 3:45 pm", d).start, "2026-12-19");
s.items.push(habit);
mark(s, d, habit, true);
assert.equal(stats(s, d).pct, 100);
assert.equal(streak(s, "2026-12-21").current, 1);
assert.equal(streak(s, "2026-12-22").current, 0);
s.rest["2026-12-21"] = true;
assert.equal(streak(s, "2026-12-22").current, 1);
const water = task("2026-12-22", 1);
s.items.push(water);
entry(s, "2026-12-22", water.id).value = 7;
assert.equal(stats(s, "2026-12-22").pct, 0);
entry(s, "2026-12-22", water.id).value = 8;
assert.equal(stats(s, "2026-12-22").pct, 50);
entry(s, "2026-12-22", habit.id).skip = "Appointment";
assert.equal(stats(s, "2026-12-22").pct, 100);
assert.equal(stats(s, d).pct, 100);
const checklist = task(d, 13);
s.items.push(checklist);
entry(s, d, checklist.id).steps = [0, 1];
assert.equal(stats(s, d).done, 1);
entry(s, d, checklist.id).steps.push(2);
assert.equal(stats(s, d).done, 2);
s.items.push(parseLine("Call at 6:10 pm", d));
assert(slots(list(s, d)).conflicts.has(habit.id));
const old = {
  version: 3,
  customTimetable: {
    friday: [{ id: "old", title: "Breakfast", startTime: "7:15 AM" }],
  },
  records: {
    [d]: { completedIds: ["old"], customTasks: [], focusMinutes: 33 },
  },
};
const imported = migrate(old);
assert.equal(stats(imported, d).pct, 100);
assert.equal(stats(imported, d).focus, 33);
assert.equal(list(imported, d)[0].at, "07:15");
assert.equal(stats(imported, plus(d, 1)).total, 0);
assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))).items, s.items);
assert.throws(() => migrate({ version: 5, items: [] }));
console.log(
  "Studio recurrence, goals, tracking, conflicts, streaks and backup tests passed.",
);
