/**
    * @author Group DH Team
    * @see https://group-dh.com
    * @since 10/12/2026
**/

import { app } from 'electron';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { all } from './db';
import { bus } from './bus';
import { getSettings } from './settings';
import { isUnlocked } from './lock';
import { eventsBetween } from '../calendar';

const folder = () => join(app.getPath('appData'), 'Group DH');
const file = () => join(folder(), 'mail.json');
const composeFile = () => join(folder(), 'compose.json');
let timer: NodeJS.Timeout | null = null;
let composing = false;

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

export function writeGroupStatus() {
  try {
    const data = JSON.stringify({ updated: new Date().toISOString(), unread: unread(), events: upcoming() });
    mkdirSync(folder(), { recursive: true });
    writeFileSync(file() + '.tmp', data, 'utf8');
    renameSync(file() + '.tmp', file());
  } catch {}
}

export function setComposing(on: boolean) {
  composing = on === true;
  try {
    mkdirSync(folder(), { recursive: true });
    writeFileSync(composeFile() + '.tmp', JSON.stringify({ updated: new Date().toISOString(), pid: process.pid, composing }), 'utf8');
    renameSync(composeFile() + '.tmp', composeFile());
  } catch {}
}

function soon() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { timer = null; writeGroupStatus(); }, 1500);
}

export function startGroupStatus() {
  bus.on('event', (channel: string) => { if (channel === 'mail:counts' || channel === 'calendar:changed') soon(); });
  setInterval(writeGroupStatus, 60_000).unref();
  writeGroupStatus();
  setComposing(false);
  app.on('will-quit', () => setComposing(false));
}