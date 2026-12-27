/** Runs something again and again while the app is open. Returns how to stop. */
export function keepTime(run: () => void, everyMs: number): () => void {
  const id = setInterval(run, everyMs);
  return () => clearInterval(id);
}
