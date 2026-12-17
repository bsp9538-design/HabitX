import { useEffect, useRef } from "react";
import { ChevronRight, X, ChevronLeft, Check, Plus } from "lucide-react";
import { motion } from "motion/react";
import { fmt, plus } from "./core";
import { close, set, useApp } from "./store";
export function Page({ title, kicker, action, children }) {
  return (
    <>
      <div className="line heading">
        <div>
          <small>{kicker}</small>
          <h1>{title}</h1>
        </div>
        {action}
      </div>
      {children}
    </>
  );
}
export function Sheet({ title, children, back, wide }) {
  const toast = useApp((x) => x.toast);
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    el.scrollTop = 0;
    return () => el.close();
  }, []);
  return (
    <dialog
      className={wide ? "immersive" : ""}
      ref={ref}
      onCancel={close}
      aria-label={title}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <motion.div
        className="sheet"
        initial={{ y: 14, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.19 }}
      >
        <div className="line sheethead">
          {back && (
            <button className="icon" onClick={back} aria-label="Back">
              <ChevronLeft />
            </button>
          )}
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {toast && !toast.undo && <p role="status">{toast.message}</p>}
        {children}
      </motion.div>
    </dialog>
  );
}
export function Field({ label, options, value, on, area, ...props }) {
  const args = {
    value: value ?? "",
    onChange: (e) =>
      on(
        e.target.type === "number" && e.target.value !== ""
          ? Number(e.target.value)
          : e.target.value,
      ),
    ...props,
  };
  return (
    <label className="field">
      {label}
      {options ? (
        <select {...args}>
          {options.map((v) => (
            <option key={v.id ?? v} value={v.id ?? v}>
              {v.title ?? v}
            </option>
          ))}
        </select>
      ) : area ? (
        <textarea rows={3} {...args} />
      ) : (
        <input {...args} />
      )}
    </label>
  );
}
export function Switch({ children, value, on }) {
  return (
    <button
      type="button"
      className="line toggle"
      role="switch"
      aria-checked={!!value}
      onClick={() => on(!value)}
    >
      {children}
      <i />
    </button>
  );
}
export function Tabs({ items, value, on }) {
  return (
    <div className="tabs">
      {items.map((k) => (
        <button
          type="button"
          aria-pressed={value === k}
          key={k}
          onClick={() => on(k)}
        >
          {k}
        </button>
      ))}
    </div>
  );
}
export function Row({ icon: Icon, title, desc, on, end }) {
  return (
    <button className="line row" type="button" onClick={on}>
      {Icon && <Icon size={21} />}
      <span className="fill">
        {title}
        {desc && <sub>{desc}</sub>}
      </span>
      {end || <ChevronRight size={17} />}
    </button>
  );
}
export function Add({ on, label = "Add" }) {
  return (
    <button className="primary" onClick={on}>
      <Plus size={17} />
      {label}
    </button>
  );
}
export function Tick({ done, on, label }) {
  return (
    <button
      type="button"
      className="tick"
      role="checkbox"
      aria-checked={done}
      aria-label={label}
      onClick={on}
    >
      <i>{done && <Check size={18} strokeWidth={3} />}</i>
    </button>
  );
}
export function DayNav({ step = 1, label }) {
  const { d } = useApp();
  return (
    <div className="line daynav">
      <button
        aria-label="Earlier"
        className="icon"
        onClick={() => set({ d: plus(d, -step) })}
      >
        <ChevronLeft />
      </button>
      <label className="pick">
        {label ||
          fmt(d, {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        <input
          aria-label="Select date"
          type="date"
          value={d}
          onClick={(e) => {
            try {
              e.target.showPicker?.();
            } catch {}
          }}
          onChange={(e) => e.target.value && set({ d: e.target.value })}
        />
      </label>
      <button
        aria-label="Later"
        className="icon"
        onClick={() => set({ d: plus(d, step) })}
      >
        <ChevronRight />
      </button>
    </div>
  );
}
export function Bar({ v }) {
  return (
    <div className="bar">
      <i style={{ width: Math.min(100, Math.max(0, v || 0)) + "%" }} />
    </div>
  );
}
export function Save({ children = "Save" }) {
  return (
    <footer>
      <button type="submit" className="primary">
        {children}
      </button>
    </footer>
  );
}
