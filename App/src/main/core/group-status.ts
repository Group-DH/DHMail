/**
    * @author Group DH Team
    * @see https://group-dh.com
    * @since 10/12/2026
**/

import { app } from 'electron';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { all, json } from './db';
import { bus } from './bus';
import { getSettings } from './settings';
import { isUnlocked } from './lock';
import { eventsBetween } from '../calendar';

const folder = () => join(app.getPath('appData'), 'Group DH');
const file = () => join(folder(), 'mail.json');
let timer: NodeJS.Timeout | null = null;
let wasOpen = false;

function unread(): number {
  const muted = new Set(getSettings().notifyMutedAccounts ?? []);
  const rows = all<{ account_id: number; unseen: number }>("SELECT account_id, unseen FROM folders WHERE special_use = 'inbox'");
  return rows.filter(r => !muted.has(r.account_id)).reduce((sum, r) => sum + Math.max(0, Number(r.unseen) || 0), 0);
}

function upcoming() {
  const now = Date.now();
  const open = isUnlocked();
  return eventsBetween(new Date(now).toISOString(), new Date(now + 86400000).toISOString())
    .filter(e => !e.allDay && Date.parse(e.start) >= now - 60000)
    .slice(0, 20)
    .map(e => ({ id: e.id, title: open ? e.title.slice(0, 80) : '', start: new Date(e.start).toISOString() }));
}

function day(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  return isNaN(d.getTime()) ? value.slice(0, 10) : new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function calendar() {
  const open = isUnlocked();
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const to = new Date(now.getFullYear(), now.getMonth() + 3, 1);
  return eventsBetween(from.toISOString(), to.toISOString())
    .slice(0, 2500)
    .map(e => ({
      id: e.id,
      title: open ? e.title.slice(0, 80) : '',
      start: e.allDay ? day(e.start) : new Date(e.start).toISOString(),
      end: e.allDay ? day(e.end) : new Date(e.end).toISOString(),
      allDay: e.allDay,
      color: /^#[0-9a-f]{6}$/i.test(e.color) ? e.color : ''
    }));
}

function recent() {
  if (!isUnlocked()) return [];
  const muted = new Set(getSettings().notifyMutedAccounts ?? []);
  const since = new Date(Date.now() - 14 * 86400000).toISOString();
  const rows = all<{ account_id: number; folder_id: number; uid: number; subject: string; from_json: string; date: string | null }>("SELECT m.account_id, m.folder_id, m.uid, m.subject, m.from_json, m.date FROM messages m JOIN folders f ON f.id = m.folder_id WHERE f.special_use = 'inbox' AND m.seen = 0 AND m.date >= ? ORDER BY m.date DESC LIMIT 20", since);
  return rows.filter(r => !muted.has(r.account_id)).slice(0, 6).map(r => {
    const from = json<{ name?: string; address?: string }[]>(r.from_json, [])[0];
    return { account: r.account_id, folder: r.folder_id, uid: r.uid, from: (from?.name || from?.address || '').slice(0, 80), subject: String(r.subject ?? '').slice(0, 140), date: r.date };
  });
}

export function writeGroupStatus() {
  wasOpen = isUnlocked();
  try {
    const data = JSON.stringify({ updated: new Date().toISOString(), unread: unread(), events: upcoming(), calendar: calendar(), recent: recent() });
    mkdirSync(folder(), { recursive: true });
    writeFileSync(file() + '.tmp', data, 'utf8');
    renameSync(file() + '.tmp', file());
  } catch {}
}

function soon() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { timer = null; writeGroupStatus(); }, 1500);
}

export function startGroupStatus() {
  bus.on('event', (channel: string) => { if (channel === 'mail:counts' || channel === 'mail:changed' || channel === 'calendar:changed') soon(); });
  setInterval(writeGroupStatus, 60_000).unref();
  setInterval(() => { if (isUnlocked() !== wasOpen) soon(); }, 2000).unref();
  writeGroupStatus();
}