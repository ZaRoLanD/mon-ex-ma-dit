import { createHash } from 'node:crypto';

export const COOKIE_NAME = 'memd_visitor';
export function fingerprint(session: string): string {
  return createHash('sha256').update(session).digest('hex');
}
