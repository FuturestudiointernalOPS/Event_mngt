/**
 * Connection pool settings. The database is remote: opening a connection takes about a
 * second, so idle ones are kept for a while instead of the driver's 10 seconds, which
 * made the first click after any pause pay that price again.
 */
export function poolOptions(connectionString: string | undefined) {
  return {
    connectionString,
    // A hosted session pooler caps clients; leave room for migrations and scripts.
    max: 8,
    idleTimeoutMillis: 5 * 60_000,
    // Notices a connection the network silently dropped while it sat idle.
    keepAlive: true,
  };
}
