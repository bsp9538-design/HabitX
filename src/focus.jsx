import { clock } from "./clock";
import { useEffect, useState } from "react";
import { useApp, change, finishTimer, close } from "./store";
import { Sheet, Field, Tabs, Switch } from "./ui";
import { uid, fmt } from "./core";
let ctx;
function sound(mode) {
  ctx?.close();
  ctx = null;
  if (mode === "Quiet") return;
  ctx = new AudioContext();
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate),
    a = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < a.length; i++) {
    const n = Math.random() * 2 - 1;
    last = last * 0.985 + n * 0.015;
    a[i] =
      mode === "Rain"
        ? n * 0.048
        : last *
          (mode === "Waves"
            ? 0.7 + 0.5 * Math.sin(((i / ctx.sampleRate) * Math.PI) / 2)
            : 0.85);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.connect(ctx.destination);
  src.start();
}
export function Focus() {
  const { s, d, modal } = useApp(),
    t = s.timer,
    row = modal.task;
  const [immersive, I] = useState(false);
  const [mode, M] = useState(modal.breakOffer ? "Break" : "Focus"),
    [min, V] = useState(
      modal.breakOffer ? 5 : Math.min(row?.length || 25, 240),
    ),
    [subject, S] = useState(""),
    [auto, A] = useState(true),
    [ambient, B] = useState("Quiet"),
    [now, redraw] = useState(Date.now);
  useEffect(() => {
    const h = setInterval(() => redraw(Date.now()), 350);
    return () => {
      clearInterval(h);
      sound("Quiet");
    };
  }, []);
  useEffect(() => {
    if (!t?.end) {
      sound("Quiet");
    }
  }, [t?.end]);
  function start() {
    const total = (mode === "Count up" ? 1440 : min) * 60000;
    change(
      (x) =>
        (x.timer = {
          id: uid(),
          title: mode === "Break" ? "Break" : row?.title || "Open focus",
          task: row?.id,
          mode,
          auto,
          break: mode === "Break",
          interruptions: 0,
          subject,
          d,
          total,
          left: total,
          end: Date.now() + total,
        }),
    );
  }
  return (
    <Sheet wide={immersive && !!t} title={t?.title || row?.title || "Focus"}>
      {!t && s.sessions.length > 0 && (
        <button
          className="full"
          onClick={() => {
            M("Break");
            V(s.sessions.length % 4 === 0 ? 15 : 5);
          }}
        >
          Take a {s.sessions.length % 4 === 0 ? 15 : 5} minute break
        </button>
      )}
      {!t && (
        <>
          <Tabs
            items={["Focus", "Break", "Count up"]}
            value={mode}
            on={(v) => {
              M(v);
              V(v === "Break" ? 5 : 25);
            }}
          />
          {mode !== "Count up" && (
            <>
              <div className="chips">
                {(mode === "Break" ? [5, 10, 15] : [15, 25, 45, 60, 90]).map(
                  (i) => (
                    <button
                      key={i}
                      aria-pressed={i === min}
                      onClick={() => V(i)}
                    >
                      {i}m
                    </button>
                  ),
                )}
              </div>
              <Field
                type="number"
                label="Custom minutes"
                min={1}
                max={240}
                value={min}
                on={V}
              />
            </>
          )}
          {mode !== "Break" && (
            <>
              <Field
                label="Session label or subject"
                value={subject}
                on={S}
                list="subjects"
              />
              <datalist id="subjects">
                {s.subjects.map((v) => (
                  <option key={v.id}>{v.title}</option>
                ))}
              </datalist>
              {row?.type === "Check off" && (
                <Switch value={auto} on={A}>
                  Check off when logged
                </Switch>
              )}
            </>
          )}
        </>
      )}
      <div
        className="clock"
        style={{
          "--p": t
            ? 100 *
                (1 - (t.end ? Math.max(0, t.end - now) : t.left) / t.total) +
              "%"
            : "0%",
        }}
      >
        <b>
          {t
            ? clock(t, now)
            : mode === "Count up"
              ? "00:00"
              : String(min || 0).padStart(2, "0") + ":00"}
        </b>
      </div>
      {t ? (
        <>
          <div className="line">
            <button
              className="primary fill"
              onClick={() => {
                B("Quiet");
                change((x) => {
                  if (t.end) {
                    x.timer.left = Math.max(0, t.end - now);
                    delete x.timer.end;
                  } else x.timer.end = Date.now() + t.left;
                });
              }}
            >
              {t.end ? "Pause" : "Resume"}
            </button>
            <button
              onClick={() => {
                finishTimer(true);
                close();
              }}
            >
              {t.break ? "End break" : "Log & finish"}
            </button>
          </div>
          <button className="full" onClick={() => I(!immersive)}>
            {immersive ? "Exit full screen" : "Full screen"}
          </button>
          {!immersive && <p>Sessions under 30 seconds are discarded.</p>}
          {t.end && (
            <Field
              label="Ambient sound while this panel is open"
              options={["Quiet", "Rain", "Waves", "Brown noise"]}
              value={ambient}
              on={(v) => {
                B(v);
                sound(v);
              }}
            />
          )}
          <div className="line">
            <button onClick={() => change((x) => x.timer.interruptions++)}>
              Distractions · {t.interruptions} +
            </button>
            <button
              onClick={() => change((x) => delete x.timer, "Session discarded")}
            >
              Discard
            </button>
          </div>
        </>
      ) : (
        <button
          className="primary full"
          disabled={!(min >= 1 && min <= 240 && Number.isInteger(min))}
          onClick={start}
        >
          Start {mode.toLowerCase()}
        </button>
      )}
      <section hidden={immersive && !!t}>
        <h3>Recent sessions</h3>
        {s.sessions
          .slice(-6)
          .reverse()
          .map((v) => (
            <div className="line row" key={v.id}>
              <span className="fill">
                {v.subject || v.title}
                <sub>
                  {fmt(v.date)} · {v.interruptions || 0} distractions
                </sub>
              </span>
              {v.minutes} min
            </div>
          ))}
      </section>
    </Sheet>
  );
}
