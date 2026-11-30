"use client";

import { useState } from "react";

type Props = {
  id: string;
  name: string;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  required?: boolean;
  placeholder?: string;
};

/**
 * Staff enter someone else's contact details here. Do not render an autofill target
 * until they explicitly start editing. Submit only React's value via the hidden field,
 * so an unsolicited DOM autofill cannot silently replace a saved contact address.
 */
export function ContactEmailField({ id, name, defaultValue = "", value, onValueChange, required, placeholder = "例: info@example.com" }: Props) {
  const [localValue, setLocalValue] = useState(defaultValue);
  const [editing, setEditing] = useState(false);
  const current = value ?? localValue;
  function change(next: string) { setLocalValue(next); onValueChange?.(next); }
  return (
    <div className="min-w-0 space-y-2">
      <input type="hidden" name={name} value={current} />
      {editing ? (
        <div className="flex items-start gap-2">
          <input id={id} type="email" value={current} required={required} autoFocus
            autoComplete="off" autoCapitalize="none" spellCheck={false} inputMode="email"
            placeholder={placeholder} className="input min-w-0 flex-1"
            aria-describedby={`${id}-hint`} onChange={(event) => change(event.target.value)} />
          {!required && <button type="button" className="btn-secondary shrink-0" onClick={() => change("")}>クリア</button>}
        </div>
      ) : (
        <button id={id} type="button" className="email-entry" onClick={() => setEditing(true)} aria-describedby={`${id}-hint`}>
          <span className="min-w-0 break-all text-left">{current || "未登録"}</span>
          <span className="shrink-0 font-semibold text-brand-700">{current ? "変更する" : "入力する"}</span>
        </button>
      )}
      <p id={`${id}-hint`} className="field-hint">{editing ? "登録する相手のメールアドレスをご確認ください。" : "メールを登録・変更するときは「入力する」「変更する」を押してください。"}</p>
    </div>
  );
}
