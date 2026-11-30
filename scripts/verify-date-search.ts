// Run with Node.js 24: node scripts/verify-date-search.ts
import assert from "node:assert/strict";
// @ts-expect-error Node's built-in TypeScript runner requires a .ts extension.
import { calendarDays, shiftDate } from "../src/lib/dateSearch.ts";

assert.equal(shiftDate("2024-03-01", -1), "2024-02-29");
assert.equal(shiftDate("2026-12-31", 1), "2027-01-01");
assert.ok(calendarDays("2024-02").includes("2024-02-29"));
assert.ok(!calendarDays("2025-02").includes("2025-02-29"));
const days = calendarDays("2026-12");
assert.equal(days.length, 42);
assert.equal(days[0], "2026-11-29");
assert.equal(days[41], "2027-01-09");
console.log("Date search: month/year boundaries, leap years, calendar padding passed.");
