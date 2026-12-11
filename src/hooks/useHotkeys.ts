import { useEffect, useRef } from "react";

const typing = () => {
  const el = document.activeElement as HTMLElement | null;
  return !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
};

/** Single-key shortcuts that never fire while typing or while a dialog is open. */
export function useHotkeys(map: Record<string, () => void>, enabled = true) {
  const ref = useRef(map);
  ref.current = map;
  useEffect(() => {
    if (!enabled) return;
    const on = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing() || document.querySelector("dialog[open]")) return;
      const f = ref.current[e.key.toLowerCase()];
      if (f) {
        e.preventDefault();
        f();
      }
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, [enabled]);
}
