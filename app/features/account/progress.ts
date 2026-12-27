// What the ghosts remember about the player (`memory`: a short note per ghost), saved in this browser and, when signed in, copied to
// the account. It lives in ghostgame:v1, the same key as before: older saves also hold numbers of the removed games and bond levels.
// Those are left as they are (never read, never sent).
import { getJson, KEYS, type Progress, setJson } from "~/lib/storage";

export type { Progress };

export function load(): Progress {
  const p = getJson<Partial<Progress>>(KEYS.progress);
  return p && typeof p === "object" ? { ...p, memory: p.memory || {} } : { memory: {} };
}

const listeners: ((p: Progress) => void)[] = [];
/** Call `fn` after every save (the account code uses it to copy the notes to the server). */
export function onChange(fn: (p: Progress) => void) {
  listeners.push(fn);
}

export function saveProgress(p: Progress) {
  setJson(KEYS.progress, p); // private mode: it still works this visit
  for (const fn of listeners) fn(p);
}

/** Combine this browser's notes with the account's: the note this device wrote wins. */
export const merge = (local: Progress, remote: Partial<Progress>): Progress => ({ ...local, memory: { ...(remote.memory || {}), ...local.memory } });

/** Save after a merge, without calling the listeners. */
export const replace = (p: Progress) => setJson(KEYS.progress, p);
