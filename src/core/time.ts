export function ago(ts: number, now = Date.now()): string {
  if (!ts) return "not yet";
  const m = (now - ts) / 6e4;
  if (m < 1) return "just now";
  if (m < 60) return `${Math.round(m)} min ago`;
  const h = m / 60;
  if (h < 24) return `${Math.round(h)} h ago`;
  const d = h / 24;
  return d < 2 ? "yesterday" : `${Math.round(d)} days ago`;
}

export const when = (ts: number, now = Date.now()): string =>
  new Date(ts).toLocaleString(
    [],
    now - ts > 6 * 864e5
      ? { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }
      : { weekday: "short", hour: "2-digit", minute: "2-digit" },
  );

export const shortDay = (ts: number): string => new Date(ts).toLocaleDateString([], { weekday: "short", day: "numeric" });

export const mmss = (sec: number): string => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
