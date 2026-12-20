// struq-ui kit: format.selftest.mjs
// Self-test for format.ts (D-142, D-175, D-176). Run: node format.selftest.mjs
// Needs Node 22.18 or newer (type stripping), which imports the erasable TypeScript directly.
import assert from 'node:assert/strict';
import { makeFormat } from './format.ts';

const NB = '\u00a0';
const FROZEN = new Date('2026-12-19T12:00:00Z');
const nl = makeFormat('nl-NL', { now: () => FROZEN });
const en = makeFormat('en-GB', { now: () => FROZEN });
let n = 0;
const eq = (actual, expected, label) => {
  assert.equal(actual, expected, label);
  n += 1;
};

// Numbers
eq(nl.int(1017), '1.017', 'nl int');
eq(en.int(1017), '1,017', 'en int');
eq(nl.decimal(0.42), '0,42', 'nl decimal');
eq(en.decimal(0.42), '0.42', 'en decimal');
eq(nl.pct(0.998), '99,8%', 'nl percent');
eq(en.pct(0.998), '99.8%', 'en percent');
eq(nl.delta(3.2), '+3,2', 'nl delta');
eq(nl.delta(0), '0', 'delta zero has no sign');
assert.match(nl.delta(-1.5), /^[-\u2212]1,5$/, 'nl negative delta from Intl');
n += 1;

// Money: whole euros for figures, cents for invoices (D-175)
eq(nl.money(122500), `\u20ac${NB}122.500`, 'nl money whole');
eq(en.money(122500), '\u20ac122,500', 'en money whole');
eq(nl.money2(1234.5), `\u20ac${NB}1.234,50`, 'nl money cents');
eq(en.money2(1234.5), '\u20ac1,234.50', 'en money cents');

// Large numbers: nothing compact below one million (D-175)
eq(nl.big(999999), '999.999', 'nl just below one million');
eq(nl.big(1200000), '1,2 mln', 'nl million');
eq(en.big(1200000), '1.2M', 'en million');
eq(nl.big(12400), '12.400', 'nl never prints 12,4K');

// Dates: no current year, year otherwise (D-175)
const dec5 = new Date('2026-12-05T13:05:00Z');
eq(nl.date(dec5), '5 dec', 'nl date current year');
eq(en.date(dec5), '5 Dec', 'en date current year');
eq(nl.date(new Date('2025-12-05T13:05:00Z')), '5 dec 2025', 'nl date other year');
eq(nl.when(dec5), 'za 5 dec, 14:05', 'nl weekday date time');
eq(en.when(dec5), 'Sat 5 Dec, 14:05', 'en weekday date time');
eq(nl.time(dec5), '14:05', 'time');

// Relative under 7 days, then a date (D-175)
const ago = (ms) => new Date(FROZEN.getTime() - ms);
eq(nl.since(ago(5 * 60_000)), '5 minuten geleden', 'nl 5 minutes');
eq(en.since(ago(5 * 60_000)), '5 minutes ago', 'en 5 minutes');
eq(nl.since(ago(3 * 3_600_000)), '3 uur geleden', 'nl 3 hours');
eq(nl.since(ago(86_400_000)), 'gisteren', 'nl yesterday');
eq(en.since(ago(86_400_000)), 'yesterday', 'en yesterday');
eq(nl.since(ago(10_000)), 'nu', 'nl now');
eq(nl.since(ago(7 * 86_400_000)), '12 dec', 'nl seven days is a date');
eq(nl.since(ago(6 * 86_400_000)), '6 dagen geleden', 'nl six days stays relative');

// Age units: nl s, min, u, d. en s, min, h, d (D-175)
eq(nl.age(ago(5 * 60_000)), '5 min', 'nl age min');
eq(nl.age(ago(3 * 3_600_000)), '3 u', 'nl age hours');
eq(en.age(ago(3 * 3_600_000)), '3 h', 'en age hours');
eq(nl.age(ago(2 * 86_400_000)), '2 d', 'nl age days');
eq(nl.age(ago(30_000)), '30 s', 'nl age seconds');

// Money units: the euro functions take euros, the cents functions take cents (the same text for the same amount)
eq(nl.moneyCents(12250000), `\u20ac${NB}122.500`, 'nl moneyCents whole euros');
eq(nl.moneyCents(12250000), nl.money(122500), 'moneyCents matches money');
eq(nl.money2Cents(123450), `\u20ac${NB}1.234,50`, 'nl money2Cents');
eq(nl.money2Cents(123450), nl.money2(1234.5), 'money2Cents matches money2');
eq(en.money2Cents(123450), '\u20ac1,234.50', 'en money2Cents');
eq(nl.money2Cents(5), `\u20ac${NB}0,05`, 'money2Cents keeps single cents');
eq(nl.moneyCents(1250), `\u20ac${NB}13`, 'moneyCents rounds to the euro');

// Amount parser: what a person typed, as cents or null
for (const [input, cents] of [
  ['12,50', 1250], ['12,5', 1250], ['12', 1200], ['0,05', 5], [',50', 50], ['1234', 123400],
  ['\u20ac 1.234,56', 123456], [`\u20ac${NB}1.234,56`, 123456], ['1.234.567,89', 123456789], ['1.234', 123400],
  ['12.5', 1250], ['12.50', 1250], ['EUR 7,00', 700], ['-3,5', -350], ['\u2212\u20ac 3,50', -350], ['+4', 400], ['  9,99  ', 999],
]) eq(nl.parseAmount(input), cents, `nl parseAmount "${input}"`);
for (const bad of ['', ' ', 'abc', '12,505', '1,2,3', '1.23.456', '12,50,10', '\u20ac', '-', '1.2345,6', '12a', '12,', '1.234,5,6'])
  eq(nl.parseAmount(bad), bad === '12,' ? 1200 : null, `nl parseAmount rejects "${bad}"`);
eq(en.parseAmount('\u20ac1,234.56'), 123456, 'en parseAmount');
eq(en.parseAmount('12.50'), 1250, 'en parseAmount decimal');
eq(en.parseAmount('1,234'), 123400, 'en parseAmount thousands');
eq(en.parseAmount('12,34.5'), null, 'en parseAmount misplaced mark');
eq(en.parseAmount('1.234,5'), 123450, 'en parseAmount reads the last mark as the decimal');
// A parsed amount shows back as the same amount
eq(nl.money2Cents(nl.parseAmount('\u20ac 1.234,56')), `\u20ac${NB}1.234,56`, 'parse then format round trips');

// Signed percent for deltas
eq(nl.deltaPct(0.266), '+26,6%', 'nl deltaPct up');
eq(en.deltaPct(0.266), '+26.6%', 'en deltaPct up');
assert.match(nl.deltaPct(-0.0415), /^[-\u2212]4,2%$/, 'nl deltaPct down');
n += 1;
eq(nl.deltaPct(0), '0%', 'deltaPct zero has no sign');

// Row time: today, yesterday, a weekday, then a date. Calendar days in the time zone, not 24 hour blocks.
// FROZEN is Sat 19 Dec 2026 13:00 in Amsterdam.
eq(nl.rowTime(new Date('2026-12-19T11:52:00Z')), '12:52', 'rowTime today');
eq(nl.rowTime(new Date('2026-12-18T11:52:00Z')), 'gisteren 12:52', 'rowTime yesterday');
eq(en.rowTime(new Date('2026-12-18T11:52:00Z')), 'yesterday 12:52', 'en rowTime yesterday');
eq(nl.rowTime(new Date('2026-12-14T11:52:00Z')), 'ma 12:52', 'rowTime weekday');
eq(nl.rowTime(new Date('2026-12-12T11:52:00Z')), '12 dec', 'rowTime seven days back is a date');
eq(nl.rowTime(new Date('2025-12-12T11:52:00Z')), '12 dec 2025', 'rowTime other year keeps the year');
eq(nl.rowTime(new Date('2026-12-20T11:52:00Z')), 'morgen 12:52', 'rowTime tomorrow');
const late = makeFormat('nl-NL', { now: () => new Date('2026-12-19T23:10:00Z') }); // 00:10 on the 20th in Amsterdam
eq(late.rowTime(new Date('2026-12-19T22:50:00Z')), 'gisteren 23:50', 'rowTime counts calendar days, not 24 hours');
eq(late.rowTime(new Date('2026-12-19T23:00:00Z')), '00:00', 'rowTime just after midnight is today');

// since and age use the same whole-unit steps, rounded down
eq(nl.since(ago(3599 * 1000)), '59 minuten geleden', 'since never says 60 minutes');
eq(nl.age(ago(3599 * 1000)), '59 min', 'age 59 minutes');
eq(nl.since(ago(86399 * 1000)), '23 uur geleden', 'since never says 24 hours');
eq(nl.age(ago(86399 * 1000)), '23 u', 'age 23 hours');
eq(nl.since(ago(50 * 1000)), '1 minuut geleden', 'since 50 seconds is one minute');

// Sizes, rate, duration
eq(nl.bytes(5.4e9), '5,4 GB', 'nl bytes');
eq(en.bytes(5.4e9), '5.4 GB', 'en bytes');
eq(nl.rate(3.1e6), '3,1 MB/s', 'nl rate keeps the literal MB/s');
eq(nl.duration(2), '2 dagen', 'nl duration');
eq(en.duration(2), '2 days', 'en duration');

// Middle truncation keeps the extension (D-176)
eq(nl.middle('kort.csv', 20), 'kort.csv', 'middle leaves short strings alone');
const long = nl.middle('kwartaalrapport-klanten-2026.xlsx', 20);
assert.ok(long.length <= 20, `middle length ${long.length}`);
assert.ok(long.endsWith('.xlsx'), 'middle keeps the extension');
assert.ok(long.includes('\u2026'), 'middle has an ellipsis');
n += 3;
assert.ok(nl.middle('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 14, false).length <= 14, 'middle without extension');
n += 1;

// Unknown has one wording
eq(nl.unknown, 'Geen meting', 'nl unknown');
eq(en.unknown, 'No reading', 'en unknown');

// Counted nouns: the right number, the count written as int writes it
const STUK = { one: 'stuk', other: 'stuks' };
eq(nl.counted(1, STUK), '1 stuk', 'nl counted one');
eq(nl.counted(2, STUK), '2 stuks', 'nl counted two');
eq(nl.counted(0, STUK), '0 stuks', 'nl counted zero is plural');
eq(nl.counted(1250, STUK), '1.250 stuks', 'nl counted groups the count');
eq(nl.nounFor(1, STUK), 'stuk', 'nl nounFor one');
eq(nl.nounFor(11, STUK), 'stuks', 'nl nounFor eleven');
eq(en.counted(1, { one: 'item', other: 'items' }), '1 item', 'en counted one');
eq(en.counted(1250, { one: 'item', other: 'items' }), '1,250 items', 'en counted groups the count');

// Local days: today, yesterday and the hour are the user's day, counted against the clock of the format (the frozen clock is
// 12:00 UTC, which is 13:00 in Amsterdam)
eq(nl.daysAgo(new Date('2026-12-18T23:30:00Z')), 0, 'a row at 23:30 UTC the evening before is already today in Amsterdam');
eq(nl.isToday(new Date('2026-12-18T23:30:00Z')), true, 'isToday across the UTC midnight');
eq(nl.isToday(new Date('2026-12-19T22:59:00Z')), true, 'isToday up to the local midnight');
eq(nl.isToday(new Date('2026-12-19T23:00:00Z')), false, 'the local midnight starts tomorrow');
eq(nl.isYesterday(new Date('2026-12-18T22:30:00Z')), true, 'isYesterday at 23:30 local');
eq(nl.isYesterday(new Date('2026-12-18T23:30:00Z')), false, 'today is not yesterday');
eq(nl.daysAgo(new Date('2026-12-20T00:00:00Z')), -1, 'tomorrow is -1');
eq(nl.startOfDay().toISOString(), '2026-12-18T23:00:00.000Z', 'startOfDay is the local midnight, an hour before UTC midnight in winter');
eq(nl.startOfDay(new Date('2026-12-18T23:30:00Z')).toISOString(), '2026-12-18T23:00:00.000Z', 'startOfDay of a row after the local midnight');
const summer = makeFormat('nl-NL', { now: () => new Date('2026-07-01T12:00:00Z') });
eq(summer.startOfDay().toISOString(), '2026-06-30T22:00:00.000Z', 'startOfDay in summer time');
eq(summer.hourOfDay(), 14, 'hourOfDay in summer time');
const spring = makeFormat('nl-NL', { now: () => new Date('2026-03-29T12:00:00Z') });
eq(spring.startOfDay().toISOString(), '2026-03-28T23:00:00.000Z', 'startOfDay on the day the clocks go forward begins in winter time');
eq(spring.startOfDay(new Date('2026-03-30T12:00:00Z')).toISOString(), '2026-03-29T22:00:00.000Z', 'the day after begins in summer time (the day was 23 hours)');
const autumn = makeFormat('nl-NL', { now: () => new Date('2026-10-25T12:00:00Z') });
eq(autumn.startOfDay().toISOString(), '2026-10-24T22:00:00.000Z', 'startOfDay on the day the clocks go back');
eq(nl.hourOfDay(), 13, 'hourOfDay of now');
eq(nl.hourOfDay(new Date('2026-12-18T23:30:00Z')), 0, 'hourOfDay after the local midnight');
eq(nl.minuteOfDay(), 13 * 60, 'minuteOfDay of now');
eq(nl.minuteOfDay(new Date('2026-12-19T12:45:00Z')), 13 * 60 + 45, 'minuteOfDay');
eq(nl.dayKey(new Date('2026-12-18T23:30:00Z')), '2026-12-19', 'dayKey is the local day');
const utc = makeFormat('en-GB', { now: () => FROZEN, timeZone: 'UTC' });
eq(utc.hourOfDay(), 12, 'hourOfDay in UTC');
eq(utc.startOfDay().toISOString(), '2026-12-19T00:00:00.000Z', 'startOfDay in UTC');

// amountInput is the reverse of parseAmount: the text a field is prefilled with
eq(nl.amountInput(18050), '180,50', 'nl amountInput');
eq(en.amountInput(18050), '180.50', 'en amountInput');
eq(nl.amountInput(5), '0,05', 'amountInput pads the cents');
eq(nl.amountInput(100), '1,00', 'amountInput keeps both decimals');
eq(nl.amountInput(0), '0,00', 'amountInput zero');
eq(nl.amountInput(-350), '-3,50', 'amountInput negative');
eq(nl.amountInput(123456), '1234,56', 'amountInput has no thousands separator');
for (const cents of [0, 1, 5, 99, 100, 18050, 123456, 1234567, -1, -350, -123456]) {
  eq(nl.parseAmount(nl.amountInput(cents)), cents, `nl amountInput round-trips ${cents}`);
  eq(en.parseAmount(en.amountInput(cents)), cents, `en amountInput round-trips ${cents}`);
}

// No dash characters may leak into a formatted string
const dashes = /[\u2013\u2014\u2015]/;
for (const s of [nl.when(dec5), nl.since(ago(86_400_000)), nl.money(1), en.when(dec5), nl.delta(-2), nl.rowTime(ago(86_400_000)), nl.moneyCents(-1250)]) {
  assert.ok(!dashes.test(s), `dash in "${s}"`);
  n += 1;
}

console.log(`format.selftest: ${n} assertions passed`);
