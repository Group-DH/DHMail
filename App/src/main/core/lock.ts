/**
    * @author Group DH Team
    * @see https://group-dh.com
    * @since 16/11/2026
**/

import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { LockStatus, UnlockResult } from '../../shared/types';
import { getSecret, setSecret } from './secrets';

const OWNER = 'app:pin';
const VALID = /^\d{4,8}$/;
let unlocked = false;
let failures = 0;
let blockedUntil = 0;
let loaded = false;
const ATTEMPTS = 'app:pin:attempts';
function load() { if (loaded) return; loaded = true; const [f, b] = (getSecret(ATTEMPTS) ?? '').split(':').map(Number); failures = Number.isFinite(f) && f > 0 ? f : 0; blockedUntil = Number.isFinite(b) ? Math.min(b, Date.now() + 15 * 60_000) : 0; }
function remember() { setSecret(ATTEMPTS, `${failures}:${blockedUntil}`); }

const hash = (pin: string, salt: Buffer) => scryptSync(pin, salt, 32, { N: 16384, r: 8, p: 1 });
function stored(): { salt: Buffer; hash: Buffer; length: number } | null {
  const raw = getSecret(OWNER);
  if (!raw) return null;
  const [length, salt, h] = raw.split(':');
  return salt && h ? { length: Number(length), salt: Buffer.from(salt, 'hex'), hash: Buffer.from(h, 'hex') } : null;
}
function save(pin: string) { const salt = randomBytes(16); setSecret(OWNER, `${pin.length}:${salt.toString('hex')}:${hash(pin, salt).toString('hex')}`); }
function matches(pin: string) { const s = stored(); if (!s || !VALID.test(pin)) return false; const h = hash(pin, s.salt); return h.length === s.hash.length && timingSafeEqual(h, s.hash); }
const retryAfter = () => { load(); return Math.max(0, blockedUntil - Date.now()); };

export const isUnlocked = () => unlocked;
export const lockWindow = () => { unlocked = false; };
export function lockStatus(): LockStatus { const s = stored(); return { hasPin: !!s, length: s?.length ?? null, retryAfter: retryAfter() }; }
export function setupPin(pin: string): UnlockResult {
  if (stored()) throw Object.assign(new Error('A PIN is already set'), { status: 409 });
  if (!VALID.test(pin)) throw Object.assign(new Error('The PIN must be 4 to 8 digits'), { status: 400 });
  save(pin); unlocked = true; failures = 0; blockedUntil = 0; remember();
  return { ok: true, retryAfter: 0 };
}
export function unlock(pin: string): UnlockResult {
  if (retryAfter() > 0) return { ok: false, retryAfter: retryAfter() };
  if (matches(String(pin ?? ''))) { unlocked = true; if (failures || blockedUntil) { failures = 0; blockedUntil = 0; remember(); } return { ok: true, retryAfter: 0 }; }
  failures++;
  if (failures >= 5) blockedUntil = Date.now() + Math.min(15 * 60_000, 30_000 * 2 ** (failures - 5));
  remember();
  return { ok: false, retryAfter: retryAfter() };
}
export function changePin(current: string, next: string): UnlockResult {
  const check = unlock(current);
  if (!check.ok) return check;
  if (!VALID.test(next)) throw Object.assign(new Error('The PIN must be 4 to 8 digits'), { status: 400 });
  save(next);
  return { ok: true, retryAfter: 0 };
}