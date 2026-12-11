import type { Data } from "../core/types";
import { migrate } from "./reducer";

/**
 * Local-first persistence. Everything lives in this browser's IndexedDB
 * (with a localStorage fallback for browsers that block it, e.g. some private modes).
 * Nothing is sent to a server.
 */
const DB = "pickup";
const STORE = "kv";
const KEY = "data";
const LS_KEY = "pickup:data";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("no indexedDB"));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(): Promise<unknown> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, "readonly").objectStore(STORE).get(KEY);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(value: Data): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadData(): Promise<Data> {
  try {
    const v = await idbGet();
    if (v) return migrate(v);
  } catch {
    /* fall through to localStorage */
  }
  try {
    const s = localStorage.getItem(LS_KEY);
    if (s) return migrate(JSON.parse(s));
  } catch {
    /* ignore */
  }
  return migrate(null);
}

export async function saveData(d: Data): Promise<void> {
  try {
    await idbSet(d);
    return;
  } catch {
    /* fall back */
  }
  localStorage.setItem(LS_KEY, JSON.stringify(d));
}

/** Export for backup or moving devices. The API key is never included. */
export function exportJson(d: Data): string {
  return JSON.stringify({ ...d, settings: { ...d.settings, apiKey: "" } }, null, 2);
}

export function importJson(text: string, keep: Data["settings"]): Data {
  const parsed = JSON.parse(text) as unknown;
  const d = migrate(parsed);
  if (!d.threads.length) throw new Error("That file has no Pickup threads in it.");
  return { ...d, settings: { ...d.settings, apiKey: keep.apiKey, model: keep.model, onboarded: true } };
}
