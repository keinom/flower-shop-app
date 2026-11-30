// Civil-date arithmetic uses UTC so month/week boundaries do not depend on the browser timezone.
export function shiftDate(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function datePresets(today: string) {
  const date = new Date(`${today}T00:00:00Z`);
  const monthStart = `${today.slice(0, 7)}-01`;
  const nextMonth = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1)).toISOString().slice(0, 10);
  const previousEnd = shiftDate(monthStart, -1);
  const monday = shiftDate(today, -((date.getUTCDay() + 6) % 7));
  return [
    { label: "今日", from: today, to: today },
    { label: "明日", from: shiftDate(today, 1), to: shiftDate(today, 1) },
    { label: "今週", from: monday, to: shiftDate(monday, 6) },
    { label: "今月", from: monthStart, to: shiftDate(nextMonth, -1) },
    { label: "先月", from: `${previousEnd.slice(0, 7)}-01`, to: previousEnd },
  ];
}

export function calendarDays(month: string): string[] {
  const first = `${month}-01`;
  const offset = new Date(`${first}T00:00:00Z`).getUTCDay();
  return Array.from({ length: 42 }, (_, index) => shiftDate(first, index - offset));
}
