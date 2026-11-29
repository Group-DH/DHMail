/**
    * @author Group DH Team
    * @see https://group-dh.com
    * @since 29/11/2026
**/

process.env.TZ = 'Europe/Brussels';
const test = require('node:test');
const assert = require('node:assert');
const { graphWhen, graphTimeZone, isUtcZone } = require('../dist/main/main/calendar/timezone.js');
const { buildIcs, parseIcs } = require('../dist/main/main/calendar/ics.js');
const { needsZoneRepair } = require('../dist/main/main/calendar/microsoft.js');

test('Outlook gets Belgian wall-clock time in the Windows zone, winter and summer', () => {
  assert.strictEqual(graphTimeZone(), 'Romance Standard Time');
  assert.deepStrictEqual(graphWhen('2026-12-03T09:00:00.000Z', false), { dateTime: '2026-12-03T10:00:00', timeZone: 'Romance Standard Time' });
  assert.deepStrictEqual(graphWhen('2026-07-03T09:00:00.000Z', false), { dateTime: '2026-07-03T11:00:00', timeZone: 'Romance Standard Time' });
  assert.deepStrictEqual(graphWhen('2026-12-03', true), { dateTime: '2026-12-03T00:00:00', timeZone: 'Romance Standard Time' });
});

test('the CalDAV copy is written in the local zone and reads back as the same moment', () => {
  const input = { calendarId: 1, title: 'Tandarts', description: '', location: '', start: '2026-07-03T09:00:00.000Z', end: '2026-07-03T10:00:00.000Z', allDay: false };
  const out = buildIcs(input, 'tz-1');
  assert.match(out, /DTSTART;TZID=Europe\/Brussels:20260703T110000/);
  assert.strictEqual(parseIcs(out, new Date('2026-07-01'), new Date('2026-07-05')).events[0].start, '2026-07-03T09:00:00.000Z');
  assert.match(buildIcs(input, 'tz-1', 0, { organizer: 'a@b.be', method: 'REQUEST' }), /DTSTART:20260703T090000Z/);
});

test('only own UTC-zoned single events without guests are moved to the local zone', () => {
  const e = { id: 'x', type: 'singleInstance', isOrganizer: true, attendees: [], originalStartTimeZone: 'UTC', start: { dateTime: '2026-12-03T09:00:00.0000000' }, end: { dateTime: '2026-12-03T10:00:00.0000000' } };
  assert.ok(isUtcZone('UTC') && isUtcZone('tzone://Microsoft/Utc') && !isUtcZone('Romance Standard Time'));
  assert.strictEqual(needsZoneRepair(e), true);
  assert.strictEqual(needsZoneRepair({ ...e, originalStartTimeZone: 'Romance Standard Time' }), false);
  assert.strictEqual(needsZoneRepair({ ...e, attendees: [{ emailAddress: { address: 'a@b.be' } }] }), false);
  assert.strictEqual(needsZoneRepair({ ...e, isOrganizer: false }), false);
  assert.strictEqual(needsZoneRepair({ ...e, type: 'occurrence' }), false);
});