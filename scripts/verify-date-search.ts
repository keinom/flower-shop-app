// Run with Node.js 24: node scripts/verify-date-search.ts
import assert from "node:assert/strict";
// @ts-expect-error Node's built-in TypeScript runner requires a .ts extension.
import { calendarDays, datePresets, shiftDate } from "../src/lib/dateSearch.ts";

function preset(today: string, label: string) {
  const result = datePresets(today).find((value: { label: string }) => value.label === label);
  assert.ok(result);
  return [result.from, result.to];
}

assert.deepEqual(preset("2026-11-30", "今週"), ["2026-11-30", "2026-12-06"]);
assert.deepEqual(preset("2026-12-06", "今週"), ["2026-11-30", "2026-12-06"]);
assert.deepEqual(preset("2026-12-31", "明日"), ["2027-01-01", "2027-01-01"]);
assert.deepEqual(preset("2026-01-01", "先月"), ["2025-12-01", "2025-12-31"]);
assert.deepEqual(preset("2024-02-15", "今月"), ["2024-02-01", "2024-02-29"]);
assert.deepEqual(preset("2025-02-15", "今月"), ["2025-02-01", "2025-02-28"]);
assert.deepEqual(preset("2026-11-30", "今日"), ["2026-11-30", "2026-11-30"]);
assert.equal(shiftDate("2024-03-01", -1), "2024-02-29");
const days = calendarDays("2026-12");
assert.equal(days.length, 42);
assert.equal(days[0], "2026-11-29");
assert.equal(days[41], "2027-01-09");
console.log("Date search: month/year boundaries, leap years, Monday–Sunday weeks, calendar padding passed.");
