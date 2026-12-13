import queryCache from "./queryClient";

const STORAGE_KEY = "activeSession";

const listeners = new Set();
let current = null;

function read() {
  if (current !== null) return current;
  try {
    current = localStorage.getItem(STORAGE_KEY) || "";
  } catch {
    current = "";
  }
  return current;
}

export function getActiveSession() {
  return read();
}

export function setActiveSession(value, { invalidate = true } = {}) {
  const next = String(value || "").trim();
  if (next === read()) return;
  current = next;
  try {
    if (next) localStorage.setItem(STORAGE_KEY, next);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore storage errors */
  }
  listeners.forEach((listener) => listener());
  if (invalidate) queryCache.invalidate("*");
}

export function subscribeActiveSession(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export { STORAGE_KEY };
