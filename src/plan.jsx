import { useState } from "react";
import { Sheet, Field, Save } from "./ui";
import { useApp, change, say } from "./store";
import { fmt, parseLine, slots, list, mins, hhmm, span } from "./core";

async function scan(image) {
  const path = new URL("./scan/", document.baseURI).href;
  if (!window.Tesseract)
    await new Promise((ok, no) => {
      const tag = document.createElement("script");
      tag.onload = ok;
      tag.onerror = no;
      tag.src = path + "reader.js";
      document.head.append(tag);
    });
  const worker = await window.Tesseract.createWorker("eng", 1, {
    workerPath: path + "worker.js",
    langPath: path,
    corePath: path + "engine.wasm.js",
    workerBlobURL: false,
  });
  try {
    const result = await worker.recognize(image);
    return result.data.text;
  } finally {
    await worker.terminate();
  }
}
export function Batch() {
  const { s, d } = useApp(),
    [raw, R] = useState(""),
    [start, S] = useState(d),
    [length, L] = useState(30),
    [days, D] = useState(1),
    [busy, B] = useState(""),
    [from, F] = useState("08:00"),
    [weekdays, W] = useState(false);
  const entries = raw
    .split("\n")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 100);
  const drafts = [],
    failed = [];
  if (start && length > 0 && days >= 1 && from) {
    const available = span(start, Math.min(90, days)).filter(
      (day) => !weekdays || ![0, 6].includes(new Date(day + "T12:00").getDay()),
    );
    for (const line of entries) {
      let found = false;
      for (const day of available) {
        const t = parseLine(line, day),
          free = slots(
            [...list(s, day), ...drafts.filter((a) => a.start === day)],
            mins(from),
            1320,
          ).open;
        const a = free.find(([a, b]) =>
          t.at ? mins(t.at) >= a && mins(t.at) + length <= b : b - a >= length,
        );
        if (!a) continue;
        drafts.push({
          ...t,
          repeat: "Once",
          length,
          at: t.at || hhmm(a[0]),
          start: day,
        });
        found = true;
        break;
      }
      if (!found) failed.push(line);
    }
  }
  async function read(file) {
    if (!file) return;
    B("Reading image on this device…");
    try {
      R(await scan(file));
    } catch {
      say("Image scan failed. Paste the lines below.");
    } finally {
      B("");
    }
  }
  async function suggest() {
    const text = prompt(
      "Describe a goal to turn into small actions. This uses the browser’s local model, if available.",
    );
    if (!text) return;
    let session;
    try {
      B("Preparing suggestions…");
      session = await window.LanguageModel.create();
      const output = await session.prompt(
        "List up to seven concrete 30 minute actions, one per line, no other text, to work toward this goal: " +
          text,
      );
      R(output);
    } catch {
      say("Local model unavailable. Enter a list manually.");
    } finally {
      session?.destroy();
      B("");
    }
  }
  return (
    <Sheet title="Plan a list">
      <p>
        Paste one task per line. Add a time like “Lab 2 pm” to keep a specific
        start. Untimed tasks fill available gaps through 10 pm.
      </p>
      {location.protocol !== "file:" && (
        <label className="field">
          Scan a printed timetable or list
          <input
            disabled={!!busy}
            type="file"
            accept="image/*"
            onChange={(e) => {
              read(e.target.files[0]);
              e.target.value = "";
            }}
          />
        </label>
      )}
      {window.LanguageModel && (
        <button onClick={suggest}>Break down a goal with local AI</button>
      )}
      {busy && <p role="status">{busy}</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (drafts.length)
            change(
              (x) => x.items.push(...drafts),
              "Planned " + drafts.length + " tasks",
              true,
            );
        }}
      >
        <Field
          label="Review lines before scheduling (up to 100)"
          area
          value={raw}
          on={R}
          placeholder={"Read chapter 4\nPractice problems\nStudy group 5 pm"}
        />
        <div className="grid">
          <Field label="Start date" type="date" required value={start} on={S} />
          <Field
            type="time"
            label="Earliest time"
            value={from}
            on={F}
            required
          />
          <Field
            label="Minutes each"
            type="number"
            min={1}
            max={600}
            value={length}
            on={L}
            required
          />
          <Field
            label="Days available"
            type="number"
            min={1}
            max={90}
            value={days}
            on={D}
            required
          />
        </div>
        <button
          type="button"
          aria-pressed={weekdays}
          onClick={() => W(!weekdays)}
        >
          Weekdays only
        </button>
        {drafts.map((t) => (
          <div className="line row" key={t.id}>
            {t.title}
            <sub>
              {fmt(t.start)} · {t.at}
            </sub>
          </div>
        ))}
        {!!failed.length && (
          <p>
            Couldn’t fit {failed.join(", ")}. Increase the number of days or
            change the times.
          </p>
        )}
        {!!drafts.length && (
          <Save>
            Add {drafts.length} {drafts.length === 1 ? "task" : "tasks"}
          </Save>
        )}
      </form>
    </Sheet>
  );
}
