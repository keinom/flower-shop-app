"use client";

import { useEffect, useRef, type TextareaHTMLAttributes } from "react";

/** Names/addresses may span several lines; preserve line breaks and grow with the content. */
export function AutoGrowTextarea({ rows = 3, onChange, style, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  function resize() {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, 360)}px`;
  }
  useEffect(() => { resize(); }, [props.value, props.defaultValue]);
  return <textarea {...props} ref={ref} rows={rows} style={{ ...style, resize: "vertical" }}
    onChange={(event) => { resize(); onChange?.(event); }} />;
}
