/** Parallel pings open this many connections; the pool and the hosted pooler allow more. */
const WARM_CONNECTIONS = 3;
/** Below the pool's idle timeout, so these connections are never closed. */
const EVERY_MS = 4 * 60_000;

/**
 * Opening a connection to the remote database takes more than a second. Opening a few at
 * start-up, and pinging them, spares the first requests of a page that price.
 */
export function keepWarm(ping: () => PromiseLike<unknown>): () => void {
  const round = (): void => {
    for (let i = 0; i < WARM_CONNECTIONS; i += 1) {
      // A failed ping is not an incident: the next real request reports the problem.
      Promise.resolve(ping()).catch(() => undefined);
    }
  };
  round();
  const timer = setInterval(round, EVERY_MS);
  timer.unref();
  return () => clearInterval(timer);
}
