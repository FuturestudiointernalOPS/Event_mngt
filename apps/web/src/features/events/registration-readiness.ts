/**
 * Why a visitor can or cannot register, mirroring what the public routes enforce: the event
 * must be live and not private, have the registration module, and be within its window.
 */
export type CheckKey = 'published' | 'visible' | 'module' | 'window';

export interface ReadinessInput {
  status: string;
  visibility: string;
  enabledModules: string[];
  registrationOpensAt: string | null;
  registrationClosesAt: string | null;
}

export interface Readiness {
  open: boolean;
  checks: Array<{ key: CheckKey; ok: boolean }>;
}

const OFFLINE = ['DRAFT', 'CANCELLED', 'ARCHIVED'];
const CLOSED = ['REGISTRATION_CLOSED', 'COMPLETED', 'CANCELLED', 'ARCHIVED'];

export function registrationReadiness(event: ReadinessInput, now: Date = new Date()): Readiness {
  const time = now.getTime();
  const checks: Readiness['checks'] = [
    { key: 'published', ok: !OFFLINE.includes(event.status) },
    { key: 'visible', ok: event.visibility !== 'PRIVATE' },
    { key: 'module', ok: event.enabledModules.includes('registration') },
    {
      key: 'window',
      ok:
        !CLOSED.includes(event.status) &&
        !(event.registrationOpensAt && time < new Date(event.registrationOpensAt).getTime()) &&
        !(event.registrationClosesAt && time > new Date(event.registrationClosesAt).getTime()),
    },
  ];

  return { open: checks.every((check) => check.ok), checks };
}
