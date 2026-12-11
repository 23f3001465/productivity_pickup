import { useEffect, useState } from "react";

export type Route = "now" | "threads" | "progress" | "settings";
const ROUTES: Route[] = ["now", "threads", "progress", "settings"];

const read = (): Route => {
  const h = location.hash.replace("#", "") as Route;
  return ROUTES.includes(h) ? h : "now";
};

/** Tiny hash router: bookmarkable views, works from any static host. */
export function useRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(read);
  useEffect(() => {
    const on = () => {
      setRoute(read());
      window.scrollTo({ top: 0 });
    };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return [route, (r) => (location.hash = r)];
}
