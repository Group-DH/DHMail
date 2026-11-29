/**
    * @author Group DH Team
    * @see https://group-dh.com
    * @since 29/11/2026
**/

/** this computer's time zone, e.g. Europe/Brussels */
export const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Brussels';
const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** wall-clock time in this computer's time zone, e.g. 2026-11-12T08:00:00 */
export const wall = (d: Date) => `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
/** iCalendar local time (with TZID), e.g. 20261112T080000 */
export const icsLocal = (d: Date) => wall(d).replace(/[-:]/g, '');

// Outlook works with Windows time zone names. Graph also accepts IANA names, but Outlook's own name is what
// Outlook desktop, web and mobile all show without surprises.
const WINDOWS: Record<string, string> = {
  'Europe/Brussels': 'Romance Standard Time', 'Europe/Paris': 'Romance Standard Time', 'Europe/Madrid': 'Romance Standard Time', 'Europe/Copenhagen': 'Romance Standard Time',
  'Europe/Amsterdam': 'W. Europe Standard Time', 'Europe/Berlin': 'W. Europe Standard Time', 'Europe/Luxembourg': 'W. Europe Standard Time', 'Europe/Rome': 'W. Europe Standard Time', 'Europe/Vienna': 'W. Europe Standard Time', 'Europe/Zurich': 'W. Europe Standard Time', 'Europe/Stockholm': 'W. Europe Standard Time', 'Europe/Oslo': 'W. Europe Standard Time', 'Europe/Monaco': 'W. Europe Standard Time', 'Europe/Malta': 'W. Europe Standard Time', 'Europe/Andorra': 'W. Europe Standard Time',
  'Europe/Prague': 'Central Europe Standard Time', 'Europe/Budapest': 'Central Europe Standard Time', 'Europe/Bratislava': 'Central Europe Standard Time', 'Europe/Ljubljana': 'Central Europe Standard Time', 'Europe/Belgrade': 'Central Europe Standard Time',
  'Europe/Warsaw': 'Central European Standard Time', 'Europe/Zagreb': 'Central European Standard Time', 'Europe/Sarajevo': 'Central European Standard Time', 'Europe/Skopje': 'Central European Standard Time',
  'Europe/London': 'GMT Standard Time', 'Europe/Dublin': 'GMT Standard Time', 'Europe/Lisbon': 'GMT Standard Time',
  'Europe/Athens': 'GTB Standard Time', 'Europe/Bucharest': 'GTB Standard Time',
  'Europe/Helsinki': 'FLE Standard Time', 'Europe/Kyiv': 'FLE Standard Time', 'Europe/Kiev': 'FLE Standard Time', 'Europe/Riga': 'FLE Standard Time', 'Europe/Sofia': 'FLE Standard Time', 'Europe/Tallinn': 'FLE Standard Time', 'Europe/Vilnius': 'FLE Standard Time',
  'Europe/Istanbul': 'Turkey Standard Time', 'Europe/Moscow': 'Russian Standard Time',
  'America/New_York': 'Eastern Standard Time', 'America/Chicago': 'Central Standard Time', 'America/Denver': 'Mountain Standard Time', 'America/Phoenix': 'US Mountain Standard Time', 'America/Los_Angeles': 'Pacific Standard Time',
  'Asia/Tokyo': 'Tokyo Standard Time', 'Asia/Shanghai': 'China Standard Time', 'Asia/Kolkata': 'India Standard Time', 'Asia/Dubai': 'Arabian Standard Time', 'Australia/Sydney': 'AUS Eastern Standard Time',
  UTC: 'UTC', 'Etc/UTC': 'UTC',
};
/** the time zone to give Outlook (Microsoft Graph) for new and changed events */
export const graphTimeZone = (tz = TZ) => WINDOWS[tz] ?? tz;
/** events stored in the UTC zone: Outlook on the phone shows those an hour off (it labels them Reykjavik / Monrovia) */
export const isUtcZone = (tz: unknown) => /^(utc|etc\/utc|etc\/gmt|gmt|tzone:\/\/microsoft\/utc|coordinated universal time|\(utc\) coordinated universal time)$/i.test(String(tz ?? '').trim());
/** Graph start/end for an event: all-day events at midnight, timed events as wall-clock time, both in this computer's time zone */
export const graphWhen = (iso: string, allDay: boolean) => ({ dateTime: allDay ? iso.slice(0, 10) + 'T00:00:00' : wall(new Date(iso)), timeZone: graphTimeZone() });
