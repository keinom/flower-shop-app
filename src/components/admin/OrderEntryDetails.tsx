"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

/** Keep controls mounted so collapsing a section never drops its submitted values. */
export function OrderEntryDetails({ title, description, initialOpen = false, children }: {
  title: string; description?: string; initialOpen?: boolean; children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(initialOpen);
  const [filled, setFilled] = useState(initialOpen);
  function updateFilled() {
    const fields = ref.current?.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input[name], select[name], textarea[name]");
    setFilled(Array.from(fields ?? []).some(field =>
      field instanceof HTMLInputElement && (field.type === "checkbox" || field.type === "radio")
        ? field.checked : field.value.trim() !== ""
    ));
  }
  // Also reflect values filled programmatically from the selected customer.
  useEffect(updateFilled);
  return <details ref={ref} open={open} className="rounded-xl border border-gray-200 bg-white"
    onChangeCapture={updateFilled} onToggle={event => { setOpen(event.currentTarget.open); updateFilled(); }}>
    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 hover:bg-gray-50 [&::-webkit-details-marker]:hidden">
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-gray-800">{title}</span>
        {description && <span className="mt-1 block text-xs leading-relaxed text-gray-500">{description}</span>}
      </span>
      <span className="flex shrink-0 items-center gap-2 text-sm text-brand-700">
        {!open && filled && <span className="text-xs">入力あり</span>}
        <span aria-hidden="true">{open ? "−" : "＋"}</span>
      </span>
    </summary>
    <div className="space-y-4 border-t border-gray-100 p-4">{children}</div>
  </details>;
}
