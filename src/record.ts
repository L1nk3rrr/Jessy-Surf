const key = "jessie-surf.best.v1";
let best = 0;
export function record(metres = 0) {
  best = Math.max(best, metres);
  try {
    const saved = Number(localStorage.getItem(key));
    if (Number.isSafeInteger(saved)) best = Math.max(best, saved);
    if (best !== saved) localStorage.setItem(key, String(best));
  } catch {
    // Storage can be disabled. Retain the best distance in this tab.
  }
  return best;
}
