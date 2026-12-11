/** 14-day activity bars. Not a streak: gaps are normal, it just shows when the thread moved. */
export function Spark({ values, big = false, label }: { values: number[]; big?: boolean; label: string }) {
  const max = Math.max(30, ...values);
  return (
    <div className={big ? "big-strip" : "spark"} role="img" aria-label={label}>
      {values.map((v, i) => (
        <i key={i} className={v ? "" : "zero"} style={{ height: v ? `${Math.max(12, (v / max) * 100)}%` : undefined }} />
      ))}
    </div>
  );
}
