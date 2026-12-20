// struq-ui kit: format.ts
// Implements D-142 (one format module, nl-NL default and en-GB), D-175 (relative time under 7 days then a date,
// the year only when it is not the current year, whole euros for figures and cents for invoices, one decimal from
// one million, the user's time zone with Europe/Amsterdam as the default, age units) and D-176 (ids, paths and file
// names truncate in the middle and keep the extension). See references/copy.md section 8.
// Call sites never use toFixed, toLocaleString or hand-built number strings. Erasable TypeScript only, so Node can
// run it directly (format.selftest.mjs).
//
// MONEY UNITS. The plain money functions (money, money2) take EUROS, a number of euros (12.5 is twelve euros fifty).
// The ...Cents functions take whole CENTS (1250 is twelve euros fifty) for a model that stores cents, which is the
// safe way to store money. Never divide by 100 at a call site and then call the euro version: pick the cents function.
// parseAmount goes the other way: what a user typed in, as whole cents. amountInput is its reverse: whole cents as the text a field is
// prefilled with ("180,50").
//
// LOCAL DAYS. "Today", "yesterday" and the hour of day are the user's local day in the format's time zone, counted against the format's
// clock (`now`), never against UTC: a fixture clock of 12:00 UTC is 13:00 in Amsterdam, and a row at 23:30 UTC the evening before is
// already today there. Use daysAgo, isToday, isYesterday, startOfDay, hourOfDay and minuteOfDay instead of slicing an ISO string or
// writing a TODAY_START by hand.

export type FormatLocale = "nl-NL" | "en-GB";
export type AgeUnit = "s" | "m" | "h" | "d";

/**
 * A noun in both numbers: { one: "stuk", other: "stuks" }. The same pair is what FitList and NextList take as `noun`, so a noun is
 * written once and never glued by hand (`${n} stuks` is a defect: "1 stuks").
 */
export type Noun = { one: string; other: string };

export interface FormatOptions {
  /** The user's time zone. Default Europe/Amsterdam (D-175). */
  timeZone?: string;
  /** Injectable clock, so fixtures and tests freeze time. */
  now?: () => Date;
}

const DAY = 86_400_000;

export function makeFormat(locale: FormatLocale = "nl-NL", options: FormatOptions = {}) {
  const timeZone = options.timeZone ?? "Europe/Amsterdam";
  const now = options.now ?? (() => new Date());
  const nl = locale === "nl-NL";

  const int = new Intl.NumberFormat(locale);
  const dec1 = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const dec2 = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const money0 = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const money2 = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
  const pct = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const delta1 = new Intl.NumberFormat(locale, { signDisplay: "exceptZero", maximumFractionDigits: 1 });
  const deltaPct1 = new Intl.NumberFormat(locale, { style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 1 });
  const size1 = (unit: string) => new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "short", maximumFractionDigits: 1 });
  const sizeUnits = { kilobyte: size1("kilobyte"), megabyte: size1("megabyte"), gigabyte: size1("gigabyte"), byte: size1("byte") };
  const rel = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "long" });
  const ageUnits: Record<AgeUnit, string> = nl ? { s: "s", m: "min", h: "u", d: "d" } : { s: "s", m: "min", h: "h", d: "d" };
  const mln = nl ? " mln" : "M";
  const plural = new Intl.PluralRules(locale);
  /** The noun for n in the locale's plural rule. In Dutch and English only exactly one is singular: zero is "stuks". */
  const nounFor = (n: number, noun: Noun): string => (plural.select(n) === "one" ? noun.one : noun.other);

  const dateParts = (withYear: boolean) =>
    new Intl.DateTimeFormat(locale, { timeZone, day: "numeric", month: "short", ...(withYear ? { year: "numeric" as const } : {}) });
  const dateNoYear = dateParts(false);
  const dateYear = dateParts(true);
  const yearIn = new Intl.DateTimeFormat("en-GB", { timeZone, year: "numeric" });
  const timeFmt = new Intl.DateTimeFormat(locale, { timeZone, hour: "2-digit", minute: "2-digit", hour12: false });
  const weekdayFmt = new Intl.DateTimeFormat(locale, { timeZone, weekday: "short" });

  const dayParts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });

  const year = (d: Date) => yearIn.format(d);

  /** The calendar day in the user's time zone as a whole number, so two dates compare by day and not by 24 hours. */
  const dayNumber = (d: Date): number => {
    const [y, m, day] = dayParts.format(d).split("-").map(Number);
    return Date.UTC(y, m - 1, day) / DAY;
  };

  /** Whole calendar days from `d` to now: 0 today, 1 yesterday, -1 tomorrow. */
  const calendarDays = (d: Date): number => dayNumber(now()) - dayNumber(d);

  const wallParts = new Intl.DateTimeFormat("en-GB", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  /** The wall clock of an instant in the user's time zone, read as if it were UTC: the difference to the instant is the zone's offset. */
  const wall = (t: number): { ms: number; hour: number; minute: number } => {
    const p: Record<string, number> = {};
    for (const part of wallParts.formatToParts(new Date(t))) if (part.type !== "literal") p[part.type] = Number(part.value);
    return { ms: Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second), hour: p.hour, minute: p.minute };
  };

  /** The instant the user's calendar day of `d` (default now) began, 00:00 in the time zone (a day with a clock change is 23 or 25 hours long). */
  const startOfDay = (d: Date = now()): Date => {
    const local = dayNumber(d) * DAY; // that day's midnight, read as if it were UTC
    let t = local - (wall(local).ms - local);
    t = local - (wall(t).ms - t); // once more: the offset at the answer may differ from the offset at the guess on a clock-change day
    return new Date(t);
  };

  /** A date without the current year ("5 dec"), with the year when it is not the current one ("5 dec 2025"). */
  const date = (d: Date): string => (year(d) === year(now()) ? dateNoYear.format(d) : dateYear.format(d));

  /** "za 5 dec, 14:05" or "Sat 5 Dec, 14:05". Assembled from parts so both locales read the same shape. */
  const when = (d: Date): string => `${weekdayFmt.format(d)} ${dateNoYear.format(d)}, ${timeFmt.format(d)}`;

  /** Whole number of seconds from now (positive in the past). */
  const ageSeconds = (d: Date): number => Math.round((now().getTime() - d.getTime()) / 1000);

  /**
   * Relative time in a sentence or a freshness line: "5 minuten geleden", "gisteren", then a date from 7 days ("5 dec"). D-175.
   * It uses the same whole-unit steps as `age` (rounded down, so 59 minutes never reads "60 minuten"): a sentence says
   * "5 minuten geleden" where an age cell says "5 min". The timestamp of a row is `rowTime`, not this.
   */
  const since = (d: Date): string => {
    const s = ageSeconds(d);
    const abs = Math.abs(s);
    const sign = s >= 0 ? -1 : 1; // RelativeTimeFormat: negative is the past
    if (abs >= 7 * 86400) return date(d);
    if (abs < 45) return rel.format(0, "second");
    if (abs < 3600) return rel.format(sign * Math.max(1, Math.floor(abs / 60)), "minute");
    if (abs < 86400) return rel.format(sign * Math.floor(abs / 3600), "hour");
    return rel.format(sign * Math.floor(abs / 86400), "day");
  };

  /**
   * The time of a row, the one form for every "when" column and feed line (copy.md section 8): "12:52" today,
   * "gisteren 12:52", then a weekday and the time ("ma 12:52") for the rest of the week, then the date ("5 dec", with the
   * year when it is not the current one). It counts calendar days in the user's time zone, so 00:10 is "gisteren" for a
   * row from 23:50. A future time reads the same way ("morgen 12:52").
   */
  const rowTime = (d: Date): string => {
    const days = calendarDays(d);
    const t = timeFmt.format(d);
    if (days === 0) return t;
    if (days === 1) return `${nl ? "gisteren" : "yesterday"} ${t}`;
    if (days === -1) return `${nl ? "morgen" : "tomorrow"} ${t}`;
    if (Math.abs(days) < 7) return `${weekdayFmt.format(d)} ${t}`;
    return date(d);
  };

  /** Compact elapsed time for an age cell: "45 s", "5 min", "3 u", "2 d" (D-175). Never uppercase units. Same steps as `since`. */
  const age = (d: Date | number): string => {
    const seconds = typeof d === "number" ? Math.round(d / 1000) : Math.max(0, ageSeconds(d));
    const abs = Math.abs(seconds);
    if (abs < 60) return `${abs} ${ageUnits.s}`;
    if (abs < 3600) return `${Math.floor(abs / 60)} ${ageUnits.m}`;
    if (abs < 86400) return `${Math.floor(abs / 3600)} ${ageUnits.h}`;
    return `${Math.floor(abs / 86400)} ${ageUnits.d}`;
  };

  /** One million or more: "1,2 mln" (nl) or "1.2M" (en). Never notation: "compact", which prints "12,4K" in nl. */
  const big = (n: number): string => (Math.abs(n) >= 1_000_000 ? dec1.format(n / 1_000_000) + mln : int.format(n));

  /**
   * What a person typed as an amount, as whole cents, or null when it is not an amount. Reads the way the locale writes
   * money: "12,50", "€ 1.234,56", "1234", "-3,5" in nl-NL; "12.50", "€1,234.56" in en-GB. A lone separator with one or two
   * digits after it is the decimal ("12.5" and "12,5" both read as 12,50, because people paste both); with exactly three
   * digits it is a thousands separator, and only when it is the locale's own ("1.234" is 1234 in nl, "1,234" in en).
   * A third decimal, letters, two decimal marks or a misplaced thousands mark give null. The currency sign, "EUR" and
   * spaces are ignored. Never parse money with parseFloat or Number.
   */
  const parseAmount = (input: string): number | null => {
    let s = input.replace(/[\u00a0\u202f\s]/g, "").replace(/^(?:eur|euro)/i, "").replace(/(?:eur|euro)$/i, "").replace(/\u20ac/g, "");
    let negative = false;
    if (/^[-\u2212+]/.test(s)) {
      negative = s[0] !== "+";
      s = s.slice(1);
    }
    if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
    const ownGroup = nl ? "." : ",";
    const lastDot = s.lastIndexOf(".");
    const lastComma = s.lastIndexOf(",");
    let decimalMark: string | null = null;
    let groupMark: string | null = null;
    if (lastDot >= 0 && lastComma >= 0) {
      decimalMark = lastDot > lastComma ? "." : ",";
      groupMark = decimalMark === "." ? "," : ".";
    } else if (lastDot >= 0 || lastComma >= 0) {
      const mark = lastDot >= 0 ? "." : ",";
      const count = s.split(mark).length - 1;
      const after = s.length - 1 - s.lastIndexOf(mark);
      if (count > 1) groupMark = mark;
      else if (after === 3) {
        if (mark !== ownGroup) return null;
        groupMark = mark;
      } else decimalMark = mark;
    }
    let whole = s;
    let fraction = "";
    if (decimalMark !== null) {
      const at = s.lastIndexOf(decimalMark);
      whole = s.slice(0, at);
      fraction = s.slice(at + 1);
    }
    if (groupMark !== null) {
      const grouped = whole.split(groupMark);
      if (!grouped.every((part, i) => (i === 0 ? /^\d{1,3}$/.test(part) : /^\d{3}$/.test(part)))) return null;
      whole = grouped.join("");
    }
    if (!/^\d*$/.test(whole) || !/^\d{0,2}$/.test(fraction) || (whole === "" && fraction === "")) return null;
    const cents = Number(whole || "0") * 100 + Number(fraction.padEnd(2, "0"));
    if (!Number.isSafeInteger(cents)) return null;
    return negative ? -cents : cents;
  };

  const bytes = (n: number): string => {
    const abs = Math.abs(n);
    if (abs >= 1e9) return sizeUnits.gigabyte.format(n / 1e9);
    if (abs >= 1e6) return sizeUnits.megabyte.format(n / 1e6);
    if (abs >= 1e3) return sizeUnits.kilobyte.format(n / 1e3);
    return sizeUnits.byte.format(n);
  };

  /**
   * Middle truncation for ids, paths and file names, keeping the extension (D-176). CSS cannot do this, so the
   * string is shortened here and the full value stays in the accessible name. Labels truncate at the end in CSS.
   */
  const middle = (s: string, max: number, keepExt = true): string => {
    if (s.length <= max) return s;
    const ext = keepExt ? (/\.[A-Za-z0-9]{1,6}$/.exec(s)?.[0] ?? "") : "";
    const base = s.slice(0, s.length - ext.length);
    const room = max - ext.length - 1;
    if (room < 2) return `${s.slice(0, Math.max(1, max - 1))}\u2026`;
    const head = Math.ceil(room * 0.6);
    const tail = room - head;
    return `${base.slice(0, head)}\u2026${tail > 0 ? base.slice(base.length - tail) : ""}${ext}`;
  };

  return {
    locale,
    timeZone,
    /** The noun in the right number for a count: nounFor(1, { one: "stuk", other: "stuks" }) gives "stuk", nounFor(0, ...) gives "stuks". */
    nounFor,
    /** A count with its noun in the right number, the count as `int` writes it: counted(1, STUK) gives "1 stuk", counted(1250, STUK) gives "1.250 stuks". Every "N things" in the UI goes through this or a `noun` prop. */
    counted: (n: number, noun: Noun): string => `${int.format(n)} ${nounFor(n, noun)}`,
    /** Whole calendar days from `d` to now in the user's time zone: 0 today, 1 yesterday, -1 tomorrow. */
    daysAgo: calendarDays,
    /** Whether `d` falls on the user's calendar day of now. */
    isToday: (d: Date) => calendarDays(d) === 0,
    /** Whether `d` falls on the calendar day before now's. */
    isYesterday: (d: Date) => calendarDays(d) === 1,
    /** The instant the user's calendar day of `d` (default now) began: the "TODAY_START" of a screen that counts today's rows. */
    startOfDay,
    /** The hour of day, 0 to 23, in the user's time zone (a bucket for an hourly chart). Default: now. */
    hourOfDay: (d: Date = now()) => wall(d.getTime()).hour,
    /** Minutes since midnight, 0 to 1439, in the user's time zone. Default: now. */
    minuteOfDay: (d: Date = now()) => {
      const w = wall(d.getTime());
      return w.hour * 60 + w.minute;
    },
    /** The calendar day as "yyyy-mm-dd" in the user's time zone: a key to group rows by day. */
    dayKey: (d: Date) => dayParts.format(d),
    /** 1.017 (nl) or 1,017 (en). */
    int: (n: number) => int.format(n),
    /** 0,42 (nl) or 0.42 (en). */
    decimal: (n: number) => dec2.format(n),
    /** From one million "1,2 mln" or "1.2M", below it the full number. */
    big,
    /** Whole EUROS for figures and totals. Takes euros (12.5 is twelve euros fifty): "€ 122.500" (nl), "€122,500" (en). */
    money: (euros: number) => money0.format(euros),
    /** EUROS with cents for line items and invoices. Takes euros: "€ 1.234,50". */
    money2: (euros: number) => money2.format(euros),
    /** Whole euros from a model that stores CENTS: moneyCents(12250000) gives "€ 122.500". Rounds to the euro. */
    moneyCents: (cents: number) => money0.format(Math.round(cents) / 100),
    /** Euros with cents from CENTS, for line items and invoices: money2Cents(123450) gives "€ 1.234,50". */
    money2Cents: (cents: number) => money2.format(Math.round(cents) / 100),
    /** What a user typed as an amount ("12,50", "€ 1.234,56"), as whole cents, or null when it is not an amount. */
    parseAmount,
    /** Whole cents as the text to prefill an amount field with, the reverse of parseAmount: 18050 gives "180,50" (nl) or "180.50" (en). No sign of currency, no thousands separator, always two decimals. */
    amountInput: (cents: number): string => {
      const abs = Math.abs(Math.round(cents));
      const text = `${Math.floor(abs / 100)}${nl ? "," : "."}${String(abs % 100).padStart(2, "0")}`;
      return cents < 0 && abs > 0 ? `-${text}` : text;
    },
    /** A fraction as a percent with one decimal: 0.998 gives "99,8%". */
    pct: (fraction: number) => pct.format(fraction),
    /** A signed percent for a change, from a fraction: deltaPct(0.266) gives "+26,6%", no sign on zero. */
    deltaPct: (fraction: number) => deltaPct1.format(fraction),
    /** Signed delta, no sign on zero: "+3,2". */
    delta: (n: number) => delta1.format(n),
    /** "5 dec", with the year only when it is not the current one. */
    date,
    /** "za 5 dec, 14:05". */
    when,
    /** "14:05". */
    time: (d: Date) => timeFmt.format(d),
    /** The time of a row: "12:52" today, "gisteren 12:52", "ma 12:52" within the week, then "5 dec". */
    rowTime,
    /** Relative time in a sentence: "5 minuten geleden", "gisteren", then a date from 7 days. */
    since,
    /** Compact elapsed time for an age cell: "5 min", "3 u", "2 d". */
    age,
    /** Duration in sentences: "2 dagen". */
    duration: (days: number) => new Intl.NumberFormat(locale, { style: "unit", unit: "day", unitDisplay: "long" }).format(days),
    /** "5,4 GB" from a byte count (decimal units). */
    bytes,
    /** "3,1 MB/s": the number format plus the literal unit, because Intl prints "MB/sec" in nl. */
    rate: (bytesPerSecond: number) => `${dec1.format(bytesPerSecond / 1e6)} MB/s`,
    middle,
    /** The unknown word, one wording everywhere (D-015). */
    unknown: nl ? "Geen meting" : "No reading",
    /** Whole days between two dates, for age tones (D-154). */
    days: (a: Date, b: Date) => Math.floor(Math.abs(a.getTime() - b.getTime()) / DAY),
  };
}

export type Format = ReturnType<typeof makeFormat>;
