"use client";

import { useId, useRef, useState } from "react";
import { todayJst } from "@/lib/date";
import { calendarDays } from "@/lib/dateSearch";

type Props = {
  label: string;
  prefix: string;
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
};

export function DateRangeSearch({ label, prefix, from, to, onChange }: Props) {
  const id = useId();
  const fromRef = useRef<HTMLButtonElement>(null);
  const toRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState("");
  const [target, setTarget] = useState<"from" | "to">("from");
  // Evaluate at interaction time: a page left open overnight should still select today's date.
  const today = todayJst();
  const displayedMonth = month || (from || to || today).slice(0, 7);
  const year = Number(displayedMonth.slice(0, 4));
  const monthNumber = Number(displayedMonth.slice(5, 7));
  const years = Array.from(new Set([...Array.from({ length: 121 }, (_, i) => Number(today.slice(0, 4)) - 100 + i), year])).sort((a, b) => a - b);
  const smallButton = "rounded-md border border-gray-300 bg-white px-3 py-2 text-sm hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-brand-600";

  function moveMonth(delta: number) {
    setMonth(new Date(Date.UTC(year, monthNumber - 1 + delta, 1)).toISOString().slice(0, 7));
  }

  function closeCalendar() {
    setOpen(false);
    (target === "from" ? fromRef : toRef).current?.focus();
  }

  function openCalendar(value: "from" | "to") {
    setTarget(value);
    const anchor = (value === "from" ? from : to) || from || to;
    setMonth((/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(anchor) ? anchor : todayJst()).slice(0, 7));
    setOpen(true);
  }

  function selectDate(value: string) {
    if (target === "from") {
      onChange(value, to && to >= value ? to : "");
    } else {
      onChange(from, value);
    }
    closeCalendar();
  }

  return (
    <fieldset className="min-w-0 rounded-lg border border-gray-200 bg-gray-50/50 p-3 space-y-3">
      <legend className="px-1 text-sm font-semibold text-gray-700">{label}</legend>
      <input name={`${prefix}_from`} type="hidden" value={from} />
      <input name={`${prefix}_to`} type="hidden" value={to} />
      <div className="grid grid-cols-2 gap-2">
        {(["from", "to"] as const).map((value) => {
          const date = value === "from" ? from : to;
          const fieldLabel = value === "from" ? "開始日" : "終了日";
          return (
            <div key={value} className="min-w-0">
              <label htmlFor={`${id}-${value}`} className="mb-1 block text-xs text-gray-600">{fieldLabel}</label>
              <button id={`${id}-${value}`} ref={value === "from" ? fromRef : toRef}
                type="button" aria-label={`${label}の${fieldLabel}: ${date ? date.replace(/-/g, "/") : "カレンダーで選ぶ"}`}
                aria-expanded={open && target === value} aria-controls={`${id}-calendar`}
                onClick={() => openCalendar(value)}
                className={`flex min-h-12 w-full items-center justify-between gap-1 rounded-md border bg-white px-2 py-3 text-left text-sm text-brand-700 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600 ${open && target === value ? "border-brand-600 ring-1 ring-brand-600" : "border-gray-300"}`}>
                <span>{date ? date.replace(/-/g, "/") : "カレンダーで選ぶ"}</span>
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5 shrink-0">
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M16 3v4M8 3v4M3 11h18" />
                </svg>
              </button>
            </div>
          );
        })}
      </div>
      <div className="flex justify-end">
        <button type="button" className="py-2 text-sm text-gray-600 underline underline-offset-2"
          onClick={() => { onChange("", ""); setOpen(false); }}>
          {label}をクリア
        </button>
      </div>
      {open && (
        <div id={`${id}-calendar`} role="group" aria-label={`${label}のカレンダー`} className="rounded-lg border border-gray-200 bg-white p-2 sm:p-3 space-y-3"
          onKeyDown={(e) => { if (e.key === "Escape") closeCalendar(); }}>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-brand-700" aria-live="polite">{target === "from" ? "開始日を選んでください" : "終了日を選んでください"}</p>
            <button type="button" onClick={closeCalendar} className={smallButton}>閉じる</button>
          </div>
          <div className="flex items-center justify-between gap-1">
            <button type="button" aria-label="前の月" onClick={() => moveMonth(-1)} className={smallButton}>‹</button>
            <div className="flex items-center gap-1">
              <select aria-label={`${label}の年`} className="rounded border border-gray-300 py-2 text-sm" value={year}
                onChange={(e) => setMonth(`${e.target.value}-${String(monthNumber).padStart(2, "0")}`)}>
                {years.map((value) => <option key={value} value={value}>{value}年</option>)}
              </select>
              <select aria-label={`${label}の月`} className="rounded border border-gray-300 py-2 text-sm" value={monthNumber}
                onChange={(e) => setMonth(`${year}-${e.target.value.padStart(2, "0")}`)}>
                {Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}月</option>)}
              </select>
            </div>
            <button type="button" aria-label="次の月" onClick={() => moveMonth(1)} className={smallButton}>›</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {["日", "月", "火", "水", "木", "金", "土"].map((day) => <span key={day} className="py-1 text-xs text-gray-500">{day}</span>)}
            {calendarDays(displayedMonth).map((date) => {
              const selected = date === from || date === to;
              const inRange = from && to && date > from && date < to;
              return <button key={date} type="button" aria-label={`${date.replace(/-/g, "/")}${date === today ? " 今日" : ""}`}
                aria-pressed={selected} aria-current={date === today ? "date" : undefined}
                disabled={target === "to" && !!from && date < from}
                onClick={() => selectDate(date)}
                className={`min-h-11 rounded-md text-base focus-visible:outline-2 focus-visible:outline-brand-600 disabled:opacity-30 ${selected ? "bg-brand-600 text-white font-semibold" : inRange ? "bg-brand-50 text-brand-700" : date.slice(0, 7) !== displayedMonth ? "text-gray-400 hover:bg-gray-100" : "text-gray-800 hover:bg-gray-100"} ${date === today && !selected ? "ring-1 ring-inset ring-brand-500" : ""}`}>
                {Number(date.slice(8))}
              </button>;
            })}
          </div>
        </div>
      )}
    </fieldset>
  );
}
