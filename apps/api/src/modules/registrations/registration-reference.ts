import { randomBytes } from 'node:crypto';
import { AppException } from '../../common/app-exception';

/**
 * Per-event human reference. Not a secret — it is what a participant quotes to the
 * organiser — so it only needs to be unique, readable and short.
 */

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function encodeReference(bytes: Uint8Array): string {
  let code = '';

  for (const byte of bytes) {
    code += ALPHABET[byte % ALPHABET.length];
  }

  return `EP-${code}`;
}

export function createReference(): string {
  return encodeReference(randomBytes(6));
}

/** The unique constraint is the final authority; this avoids the common collision. */
export async function allocateReference(isTaken: (candidate: string) => Promise<boolean>): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const reference = createReference();
    if (!(await isTaken(reference))) return reference;
  }
  throw AppException.conflict('conflict', 'A registration reference could not be allocated. Try again.');
}
