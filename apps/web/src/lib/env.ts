import { resolveApiUrl } from './api-url';

/**
 * The API origin only. Endpoint paths come from `@event-platform/shared` so a route
 * rename cannot desynchronise the two sides.
 */
export const env = {
  apiUrl: resolveApiUrl(import.meta.env.VITE_API_URL, window.location),
} as const;
