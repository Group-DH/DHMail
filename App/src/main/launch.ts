/**
    * @author Group DH Team
    * @see https://group-dh.com
    * @since 11/12/2026
**/

import { LaunchTarget } from '../shared/types';

let pending: LaunchTarget | null = null;

export function readLaunch(argv: string[]): boolean {
  for (const arg of argv) {
    const mail = /^--open-mail=(\d{1,9}):(\d{1,9}):(\d{1,12})$/.exec(arg);
    if (mail) { pending = { kind: 'mail', ref: { accountId: Number(mail[1]), folderId: Number(mail[2]), uid: Number(mail[3]) } }; return true; }
    const day = /^--open-calendar=(\d{4}-\d{2}-\d{2})(?::(\d{1,12}))?$/.exec(arg);
    if (day && !isNaN(Date.parse(day[1]))) { pending = { kind: 'calendar', date: day[1], eventId: day[2] ? Number(day[2]) : null }; return true; }
  }
  return false;
}

export function takeLaunch(): LaunchTarget | null {
  const target = pending;
  pending = null;
  return target;
}