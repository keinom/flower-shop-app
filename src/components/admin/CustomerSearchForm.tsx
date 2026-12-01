"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useRef, useState } from "react";

import { SearchButton, useSearchNavigation } from "@/components/ui/SearchFeedback";
import { DateRangeSearch } from "./DateRangeSearch";

export function CustomerSearchForm() {
  const params = useSearchParams();
  // URL changes (including browser back) must also refresh uncontrolled fields.
  return <SearchFields key={params.toString()} />;
}

function SearchFields() {
  const router = useRouter();
  const params = useSearchParams();
  const { pending, navigate } = useSearchNavigation();
  const formRef = useRef<HTMLFormElement>(null);
  const [dates, setDates] = useState<Record<string, string>>(() => ({
    created_from: params.get("created_from") ?? "",
    created_to: params.get("created_to") ?? "",
  }));

  const handleSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (pending) return;
      const fd = new FormData(e.currentTarget);
      const sp = new URLSearchParams();
      sp.set("searched", "1");
      for (const [key, value] of fd.entries()) {
        const v = String(value).trim();
        if (v) sp.set(key, v);
      }
      navigate(`/admin/customers?${sp.toString()}`);
    },
    [navigate, pending]
  );

  const handleReset = useCallback(() => {
    for (const field of Array.from(formRef.current?.elements ?? [])) {
      if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) field.value = "";
    }
    setDates({});
    router.push("/admin/customers");
  }, [router]);

  const get = (key: string) => params.get(key) ?? "";

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="card px-5 py-5 space-y-4"
    >
      {/* ─── 行1: 顧客名・電話番号 ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="label" htmlFor="name">顧客名</label>
          <input
            id="name"
            name="name"
            type="text"
            defaultValue={get("name")}
            placeholder="例: 田中"
            className="input"
          />
        </div>
        <div className="space-y-1.5">
          <label className="label" htmlFor="phone">電話番号</label>
          <input
            id="phone"
            name="phone"
            type="text"
            defaultValue={get("phone")}
            placeholder="例: 090-1234"
            className="input"
          />
        </div>
      </div>

      {/* ─── 行2: メール・キーワード ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="label" htmlFor="email">メールアドレス</label>
          <input
            id="email"
            name="email"
            type="text"
            defaultValue={get("email")}
            placeholder="例: tanaka@example.com"
            className="input"
          />
        </div>
        <div className="space-y-1.5">
          <label className="label" htmlFor="q">
            キーワード
            <span className="text-gray-400 text-xs font-normal ml-1">（住所など）</span>
          </label>
          <input
            id="q"
            name="q"
            type="text"
            defaultValue={get("q")}
            placeholder="住所・その他で検索"
            className="input"
          />
        </div>
      </div>

      {/* ─── 行3: アカウント・登録日 ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="label" htmlFor="has_account">ログインアカウント</label>
          <select
            id="has_account"
            name="has_account"
            defaultValue={get("has_account")}
            className="input"
          >
            <option value="">すべて</option>
            <option value="issued">発行済み</option>
            <option value="none">未発行</option>
          </select>
        </div>
        <DateRangeSearch label="登録日" prefix="created" from={dates.created_from ?? ""} to={dates.created_to ?? ""}
          onChange={(from, to) => setDates({ created_from: from, created_to: to })} />
      </div>
      <p className="text-xs text-gray-500">日付は片方だけでも検索できます。変更後は「検索する」を押してください。</p>

      {/* ─── ボタン ─── */}
      <div className="flex items-center justify-end gap-3 pt-1">
        <button
          type="button"
          onClick={handleReset}
          disabled={pending}
          className="btn-ghost text-sm"
        >
          条件をリセット
        </button>
        <SearchButton pending={pending}>🔍 検索する</SearchButton>
      </div>
    </form>
  );
}
