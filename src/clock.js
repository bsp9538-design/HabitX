export function clock(t, n = Date.now()) {
  const sec = Math.max(0, Math.ceil((t.end ? t.end - n : t.left) / 1000)),
    v = t.mode === "Count up" ? Math.max(0, t.total / 1000 - sec) : sec;
  return (
    String(Math.floor(v / 60)).padStart(2, "0") +
    ":" +
    String(v % 60).padStart(2, "0")
  );
}
