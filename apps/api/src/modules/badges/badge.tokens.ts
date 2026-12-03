import { generateOpaqueToken, hashOpaqueToken } from '../../common/utils/tokens';

/**
 * Badge tokens, as pure functions (WP-13).
 *
 * The raw token leaves the server once; only its SHA-256 hash is stored. The input is
 * high-entropy random data, so SHA-256 is the right hash (no slow KDF needed).
 */

// The QR format lives in the shared contracts so the API and every client agree on it.
export { BADGE_QR_PREFIX, badgeQrPayload } from '@event-platform/shared';
import { BADGE_QR_PREFIX } from '@event-platform/shared';

export interface BadgeToken {
  token: string;
  tokenHash: string;
}

export function createBadgeToken(): BadgeToken {
  const token = generateOpaqueToken();

  return { token, tokenHash: hashOpaqueToken(token) };
}

export function tokenFromQrPayload(payload: string): string | null {
  if (!payload.startsWith(BADGE_QR_PREFIX)) {
    return null;
  }

  const token = payload.slice(BADGE_QR_PREFIX.length);

  return token.length > 0 ? token : null;
}

export function hashBadgeToken(token: string): string {
  return hashOpaqueToken(token);
}

/**
 * The reference printed under the QR code (`EP-7WMZ3W`), which is what staff can actually type
 * at the door. It is not a secret: only check-in staff, who may also search by name, use it.
 * Typed loosely: any case, with or without the dash.
 */
export function referenceFromTypedCode(code: string): string | null {
  const match = /^EP[- ]?([A-Z0-9]{6})$/i.exec(code.trim());

  return match ? `EP-${match[1]!.toUpperCase()}` : null;
}
