/**
 * Runs something again and again, also in a tab nobody is looking at. Returns how to stop.
 *
 * A browser lets a hidden tab use its own timers only once a minute, so a worker keeps the time there. If
 * a worker is not allowed, an ordinary timer has to do.
 */
export function keepTime(run: () => void, everyMs: number): () => void {
  let stop = () => {};
  const plain = () => {
    const id = setInterval(run, everyMs);
    stop = () => clearInterval(id);
  };
  try {
    const url = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${everyMs})`], { type: 'text/javascript' }));
    const worker = new Worker(url);
    stop = () => {
      worker.terminate();
      URL.revokeObjectURL(url);
    };
    worker.onmessage = run;
    worker.onerror = () => {
      stop();
      plain();
    };
  } catch {
    plain();
  }
  return () => stop();
}
