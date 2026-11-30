"use client";

import { useId, useRef, useState } from "react";
import { todayJst } from "@/lib/date";
import { calendarDays, datePresets } from "@/lib/dateSearch";

type Props = {
  label: string;
  prefix: string;
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
  includeTomorrow?: boolean;
};

export function DateRangeSearch({ label, prefix, from, to, onChange, includeTomorrow = false }: Props) {
  const id = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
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

  function selectDate(value: string) {
    if (target === "from") {
      onChange(value, to && to >= value ? to : "");
      setTarget("to");
    } else {
      onChange(from, value);
      setOpen(false);
      toggleRef.current?.focus();
    }
  }

  return (
    <fieldset className="min-w-0 rounded-lg border border-gray-200 bg-gray-50/50 p-3 space-y-3">
      <legend className="px-1 text-sm font-semibold text-gray-700">{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        <div className="min-w-0">
          <label htmlFor={`${id}-from`} className="mb-1 block text-xs text-gray-600">開始日</label>
          <input id={`${id}-from`} name={`${prefix}_from`} type="date" value={from}
            onChange={(e) => onChange(e.target.value, to)} className="input min-w-0 w-full" />
        </div>
        <div className="min-w-0">
          <label htmlFor={`${id}-to`} className="mb-1 block text-xs text-gray-600">終了日</label>
          <input id={`${id}-to`} name={`${prefix}_to`} type="date" value={to} min={from || undefined}
            onChange={(e) => onChange(from, e.target.value)} className="input min-w-0 w-full" />
        </div>
      </div>
      {from && to && from > to && <p role="alert" className="text-sm text-red-600">終了日は開始日以降を選んでください。</p>}
      <div className="flex flex-wrap gap-2">
        {datePresets(today).filter((preset) => includeTomorrow || preset.label !== "明日").map((preset) => (
          <button key={preset.label} type="button" className={smallButton} title={preset.label === "今週" ? "月曜日〜日曜日" : undefined}
            onClick={() => {
              const current = datePresets(todayJst()).find((item) => item.label === preset.label)!;
              onChange(current.from, current.to);
              setMonth(current.from.slice(0, 7));
              setOpen(false);
            }}>{preset.label}</button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button ref={toggleRef} type="button" className={`${smallButton} text-brand-700`} aria-expanded={open} aria-controls={`${id}-calendar`}
          onClick={() => {
            if (!open) { setMonth((from || to || todayJst()).slice(0, 7)); setTarget("from"); }
            setOpen(!open);
          }}>{open ? "カレンダーを閉じる" : "カレンダーで選ぶ"}</button>
        <button type="button" className="py-2 text-sm text-gray-600 underline underline-offset-2"
          onClick={() => { onChange("", ""); setTarget("from"); }}>
          {label}をクリア
        </button>
      </div>
      {open && (
        <div id={`${id}-calendar`} role="group" aria-label={`${label}のカレンダー`} className="rounded-lg border border-gray-200 bg-white p-2 sm:p-3 space-y-3"
          onKeyDown={(e) => { if (e.key === "Escape") { setOpen(false); toggleRef.current?.focus(); } }}>
          <div className="flex gap-2">
            {(["from", "to"] as const).map((value) => (
              <button key={value} type="button" aria-pressed={target === value}
                className={`flex-1 rounded-md border px-2 py-2 text-sm ${target === value ? "border-brand-600 bg-brand-50 text-brand-700 font-semibold" : "border-gray-200"}`}
                onClick={() => setTarget(value)}>{value === "from" ? "① 開始日を選ぶ" : "② 終了日を選ぶ"}</button>
            ))}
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
          <p className="text-center text-xs text-gray-500" aria-live="polite">{target === "from" ? "開始日を選んでください" : "終了日を選んでください（同じ日も選べます）"}</p>
          <div className="grid grid-cols-7 gap-1 text-center">
            {["日", "月", "火", "水", "木", "金", "土"].map((day) => <span key={day} className="py-1 text-xs text-gray-500">{day}</span>)}
            {calendarDays(displayedMonth).map((date) => {
              const selected = date === from || date === to;
              const inRange = from && to && date > from && date < to;
              return <button key={date} type="button" aria-label={`${date.replace(/-/g, "/")}${date === today ? " 今日" : ""}`}
                aria-pressed={selected} aria-current={date === today ? "date" : undefined}
                disabled={target === "to" && !!from && date < from}
                onClick={() => selectDate(date)}
                className={`min-h-10 rounded-md text-sm focus-visible:outline-2 focus-visible:outline-brand-600 disabled:opacity-30 ${selected ? "bg-brand-600 text-white font-semibold" : inRange ? "bg-brand-50 text-brand-700" : date.slice(0, 7) !== displayedMonth ? "text-gray-400 hover:bg-gray-100" : "text-gray-800 hover:bg-gray-100"} ${date === today && !selected ? "ring-1 ring-inset ring-brand-500" : ""}`}>
                {Number(date.slice(8))}
              </button>;
            })}
          </div>
        </div>
      )}
    </fieldset>
  );
}
