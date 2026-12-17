import { useEffect, useState, useMemo } from "react";
import {
  Sun,
  CalendarDays,
  ChartNoAxesColumn,
  Grid2X2,
  Plus,
  Flame,
  Settings as Gear,
  Timer,
  BookOpen,
  Flower2,
  ChevronLeft,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { useApp, boot, open, go } from "./store";
import { Private } from "./private";
import { Batch } from "./plan";
import { Cloud } from "./cloud";
import { Today, Aside, Planner, Options } from "./home";
import {
  Space,
  RecordEditor,
  Goals,
  Study,
  Coding,
  Wellbeing,
  Garden,
  Journal,
  Routines,
} from "./life";
import { Quick, Detail, Edit } from "./tasks";
import { Insights } from "./insights";
import { clock } from "./clock";
import { Focus } from "./focus";
import { Settings, Backup, Welcome } from "./settings";
import { streak } from "./core";
import "./studio.css";
const pages = {
  Today,
  Planner,
  Insights,
  Space,
  Goals,
  Study,
  Coding,
  Wellbeing,
  Garden,
  Journal,
  Settings,
  Routines,
};
const panels = {
  Private,
  Batch,
  Cloud,
  Quick,
  Edit,
  Details: Detail,
  Options,
  Focus,
  Welcome,
  Goal: RecordEditor,
  Subject: RecordEditor,
  Deadline: RecordEditor,
  Problem: RecordEditor,
  Backup,
};
const nav = {
  Today: Sun,
  Planner: CalendarDays,
  Add: Plus,
  Insights: ChartNoAxesColumn,
  Space: Grid2X2,
};
boot();
function Toast({ toast }) {
  return toast ? (
    <div role="status" className="toast">
      {toast.message}
      {toast.undo && <button onClick={toast.undo}>Undo</button>}
    </div>
  ) : null;
}
function Running({ t }) {
  const [n, N] = useState(Date.now);
  useEffect(() => {
    const h = setInterval(() => N(Date.now()), 1000);
    return () => clearInterval(h);
  }, []);
  return (
    <button className="running" onClick={() => open("Focus")}>
      <Timer size={17} />
      {clock(t, n)} · {t.title}
    </button>
  );
}
export default function App() {
  const { s, d, page, today, toast, modal, warning } = useApp();
  const count = useMemo(() => (s ? streak(s, today).current : 0), [s, today]);
  if (!s) return <div className="empty">Opening HabitX…</div>;
  const p = s.prefs,
    View = pages[page],
    Panel = panels[modal?.kind],
    sub = !nav[page];
  const brand = (
    <button className="brand" onClick={() => go("Today", today)}>
      <img src="./icon.svg" alt="" />
      HabitX
    </button>
  );
  const tools = (
    <div className="line tools">
      <button
        aria-label={count + " day streak"}
        className="streak"
        onClick={() => go("Insights")}
      >
        <Flame fill="#ff9f58" strokeWidth={1.8} size={19} />
        {count}
      </button>
      <button
        className="icon"
        aria-label="Settings"
        onClick={() => go("Settings")}
      >
        <Gear size={21} />
      </button>
    </div>
  );
  const link = ([k, Icon]) =>
    k === "Add" ? (
      <button
        key={k}
        className="plus"
        aria-label="Quick add"
        onClick={() => open("Quick")}
      >
        <Plus size={26} />
      </button>
    ) : (
      <button
        key={k}
        aria-current={page === k || (sub && k === "Space") ? "page" : undefined}
        onClick={() => go(k, k === "Today" ? today : d)}
      >
        <Icon size={21} />
        {k}
      </button>
    );
  return (
    <MotionConfig reducedMotion={p.reduce ? "always" : "user"}>
      <div
        className={
          "studio " +
          (p.compact ? "compact " : "") +
          (p.large ? "large " : "") +
          (p.reduce ? "still" : "")
        }
        data-theme={p.theme}
        style={p.accent ? { "--accent": p.accent } : {}}
      >
        <div className={"shell " + (page === "Today" ? "home" : "inner")}>
          <header>
            {brand}
            {tools}
          </header>
          <nav aria-label="Main">
            <div className="desktop">{brand}</div>
            {Object.entries(nav).map(link)}
            <div className="desktop shortcuts">
              {Object.entries({
                Journal: BookOpen,
                ...(p.rewards ? { Garden: Flower2 } : {}),
                Focus: Timer,
                Settings: Gear,
              }).map(([k, Icon]) => (
                <button
                  key={k}
                  onClick={() => (k === "Focus" ? open(k) : go(k))}
                >
                  <Icon size={19} />
                  {k}
                </button>
              ))}
            </div>
            <button className="desktop primary" onClick={() => open("Quick")}>
              <Plus size={18} />
              Quick add
            </button>
          </nav>
          <motion.main
            key={page}
            initial={{ opacity: 0.6, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            {sub && (
              <button className="back" onClick={() => go("Space")}>
                <ChevronLeft size={17} />
                Space
              </button>
            )}
            {warning && <p role="alert">{warning}</p>}
            <View />
          </motion.main>
          {page === "Today" && (
            <div className="side">
              <div className="desktop">{tools}</div>
              <Aside />
            </div>
          )}
        </div>
        {s.timer && !modal && <Running t={s.timer} />}
        {Panel && <Panel key={modal.kind} />}
        {!modal && <Toast toast={toast} />}
      </div>
    </MotionConfig>
  );
}
