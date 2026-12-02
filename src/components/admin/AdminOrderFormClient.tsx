"use client";

import { ContactEmailField } from "@/components/ui/ContactEmailField";

import { AutoGrowTextarea } from "@/components/ui/AutoGrowTextarea";

import { useState, useRef, useEffect, useActionState } from "react";
import Link from "next/link";
import { ORDER_PURPOSES } from "@/lib/constants";
import { DeliveryTimeInput } from "@/components/ui/DeliveryTimeInput";
import { OrderTypeSelector } from "@/components/ui/OrderTypeSelector";
import { createAdminOrder, type CreateAdminOrderState } from "@/app/admin/orders/new/actions";
import { OrderEntryDetails } from "./OrderEntryDetails";
import { OrderItemsInput } from "@/components/admin/OrderItemsInput";
import { OrderTotalBar } from "@/components/admin/OrderTotalBar";
import { ShippingFeeSelector } from "@/components/admin/ShippingFeeSelector";
import { PostalCodeInput } from "@/components/ui/PostalCodeInput";
import { preventEnterSubmit } from "@/lib/formKeyboard";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { DuplicateCustomerWarning } from "@/components/admin/DuplicateCustomerWarning";
import type { DuplicateCustomer } from "@/lib/customerDuplicates";
import { useIdempotencyKey } from "@/lib/useIdempotencyKey";
import { useGuardedSubmit } from "@/lib/useGuardedSubmit";
import { DeliverySuggestionInput, type DeliverySuggestion } from "@/components/admin/DeliverySuggestionInput";

const INITIAL_STATE: CreateAdminOrderState = {};

interface Customer {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  postal_code: string | null;
  address: string | null;
}

/** 過去注文コピー時にフォームへプリセットする値（日付系は引き継がない） */
export interface AdminOrderCopyDefaults {
  order_type: import("@/types").OrderType;
  delivery_name: string;
  print_sender_name: string | null;
  delivery_postal_code: string | null;
  delivery_address: string | null;
  delivery_phone: string | null;
  delivery_email: string | null;
  delivery_time_start: string | null;
  delivery_time_end: string | null;
  purpose: string | null;
  message_card: string | null;
  remarks: string | null;
  items: {
    product_name: string;
    description: string | null;
    quantity: number;
    unit_price: number;
  }[];
  shipping?: { carrier: import("@/lib/shipping").Carrier; size: number; feeTaxInc: number; cool?: boolean };
}

interface Props {
  customers: Customer[];
  today: string;
  taxRate: number;
  presetCustomerId?: string;
  copyDefaults?: AdminOrderCopyDefaults;
  /** フォーム表示ごとにサーバーで発行した冪等キー（二重送信対策） */
  idempotencyKey: string;
}

export function AdminOrderFormClient({ customers, today, taxRate, presetCustomerId, copyDefaults, idempotencyKey }: Props) {
  const frozenKey = useIdempotencyKey(idempotencyKey);
  // ── 顧客モード ──
  const preset = presetCustomerId
    ? (customers.find((c) => c.id === presetCustomerId) ?? null)
    : null;

  // デフォルトは検索モード（既存顧客検索）。サジェストから「新規登録」を選ぶと "new" に切り替わる
  const [mode, setMode] = useState<"new" | "existing">("existing");

  // ── 新規顧客フィールド（反映ボタン用にcontrolled）──
  const [newName, setNewName]             = useState("");
  const [newPhone, setNewPhone]           = useState("");
  const [newEmail, setNewEmail]           = useState("");
  const [newPostalCode, setNewPostalCode] = useState("");
  const [newAddress, setNewAddress]       = useState("");

  // ── 既存顧客検索 ──
  const [searchQuery, setSearchQuery]           = useState(preset?.name ?? "");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(preset);
  const [showSuggestions, setShowSuggestions]   = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // ── お届け先フィールド（controlledで反映ボタンに対応）──
  const [deliveryName, setDeliveryName]             = useState(copyDefaults?.delivery_name ?? "");
  const [deliveryPostalCode, setDeliveryPostalCode] = useState(copyDefaults?.delivery_postal_code ?? "");
  const [deliveryAddress, setDeliveryAddress]       = useState(copyDefaults?.delivery_address ?? "");
  const [deliveryPhone, setDeliveryPhone]           = useState(copyDefaults?.delivery_phone ?? "");
  const [deliveryEmail, setDeliveryEmail]           = useState(copyDefaults?.delivery_email ?? "");
  const [printSenderName, setPrintSenderName]       = useState(copyDefaults?.print_sender_name ?? "");

  // ── 注文種別 ──
  const [orderType, setOrderType] = useState<import("@/types").OrderType>(copyDefaults?.order_type ?? "配達");

  // ── 合計金額 ──
  const [itemsTotal, setItemsTotal] = useState(0);
  const [shippingFee, setShippingFee] = useState(0);

  // ── Server Action 状態（エラー時にフォーム入力を保持するため useActionState を使用）──
  // 入力を消さず・二重に送らずに送信する（重複警告の「それでも登録する」は confirm_duplicate=1 で再送信）
  const [state, formAction, isPending] = useActionState(createAdminOrder, INITIAL_STATE);
  const { formRef, onSubmit, submit } = useGuardedSubmit(formAction, isPending);

  // 重複警告から既存顧客に切り替える（注文の入力内容はそのまま）
  function switchToExistingCustomer(d: DuplicateCustomer) {
    const found = customers.find((c) => c.id === d.id);
    selectCustomer(
      found ?? {
        id: d.id,
        name: d.name,
        phone: d.phone,
        email: d.email,
        postal_code: d.postal_code,
        address: d.address,
      }
    );
  }

  // サジェスト外クリックで閉じる
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // 顧客リストのフィルタリング
  const filteredCustomers = customers.filter((c) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      (c.phone && c.phone.includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q))
    );
  }).slice(0, 8);

  function selectCustomer(customer: Customer) {
    setSelectedCustomer(customer);
    setMode("existing");
    setSearchQuery(customer.name);
    setShowSuggestions(false);
  }

  function switchToNewCustomer() {
    // 検索キーワードを新規顧客名にプリセット
    setNewName(searchQuery.trim());
    setSelectedCustomer(null);
    setMode("new");
    setShowSuggestions(false);
  }

  function clearCustomerSelection() {
    setSelectedCustomer(null);
    setSearchQuery("");
    setMode("existing");
  }

  function backToSearch() {
    setMode("existing");
    setSearchQuery(newName);
    setNewName("");
    setNewPhone("");
    setNewEmail("");
    setNewPostalCode("");
    setNewAddress("");
  }

  // お届け先情報に顧客情報を反映
  function reflectCustomerInfo() {
    if (mode === "existing" && selectedCustomer) {
      setDeliveryName(selectedCustomer.name);
      setDeliveryPostalCode(selectedCustomer.postal_code ?? "");
      setDeliveryAddress(selectedCustomer.address ?? "");
      setDeliveryPhone(selectedCustomer.phone ?? "");
      setDeliveryEmail(selectedCustomer.email ?? "");
    } else if (mode === "new") {
      setDeliveryName(newName);
      setDeliveryPostalCode(newPostalCode);
      setDeliveryAddress(newAddress);
      setDeliveryPhone(newPhone);
      setDeliveryEmail(newEmail);
    }
  }

  const canReflect =
    (mode === "existing" && selectedCustomer !== null) ||
    (mode === "new" && newName.trim() !== "");

  // 過去のお届け先 / 顧客 サジェスト選択時の自動入力
  function handleDeliverySuggestionSelect(s: DeliverySuggestion) {
    if (s.postal_code) setDeliveryPostalCode(s.postal_code);
    if (s.address)     setDeliveryAddress(s.address);
    if (s.phone)       setDeliveryPhone(s.phone);
    if (s.email)       setDeliveryEmail(s.email);
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={onSubmit}
      onInvalidCapture={(event) => {
        let details = (event.target as HTMLElement).closest("details");
        while (details) {
          details.open = true;
          details = details.parentElement?.closest("details") ?? null;
        }
      }}
      className="space-y-5"
      onKeyDown={preventEnterSubmit}
    >
      <input type="hidden" name="idempotency_key" value={frozenKey} />
      {state.error && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
          {state.error}
        </div>
      )}

      <input type="hidden" name="customer_type" value={mode} />

      <section className="card p-4 sm:p-5 space-y-6" aria-labelledby="basic-order-heading">
        <div>
          <h2 id="basic-order-heading" className="text-base font-bold text-gray-900">基本情報</h2>
          <p className="mt-1 text-sm text-gray-600">このエリアの入力で注文を作成できます。<span className="text-red-500">*</span> は必須です。</p>
        </div>
        <div className="space-y-2">
          <p className="label">注文種別 <span className="text-red-500">*</span></p>
          <OrderTypeSelector compact defaultValue={copyDefaults?.order_type ?? "配達"} onChange={setOrderType} />
        </div>
      <div className="grid gap-6 md:grid-cols-2">
      <section className="space-y-3">
        <div className="border-b pb-2">
          <h3 className="text-sm font-semibold text-gray-700">
            1. 顧客（注文主） <span className="text-red-500">*</span>
            {mode === "existing" && selectedCustomer && (
              <span className="ml-2 text-xs font-normal text-gray-400">既存顧客</span>
            )}
            {mode === "new" && (
              <span className="ml-2 text-xs font-normal text-emerald-600">新規顧客</span>
            )}
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            既存の顧客を選ぶか、新しい顧客名を入力してください。
          </p>
        </div>

        {/* Server Action に渡す hidden inputs */}
        <input
          type="hidden"
          name="customer_id"
          value={selectedCustomer?.id ?? ""}
        />

        {/* ── 新規顧客フォーム ── */}
        {mode === "new" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2">
              <p className="text-xs text-emerald-700 font-medium">
                ✨ 新規顧客として登録します
              </p>
              <button
                type="button"
                onClick={backToSearch}
                className="text-xs text-gray-600 hover:text-gray-900 underline decoration-dotted"
              >
                ← 顧客検索に戻る
              </button>
            </div>
            <div>
              <label className="label" htmlFor="new_customer_name">
                顧客名 <span className="text-red-500">*</span>
              </label>
              <AutoGrowTextarea
                id="new_customer_name"
                name="new_customer_name"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="例：株式会社〇〇"
                className="input"
              />
            </div>
          </div>
        )}

        {/* ── 顧客検索（既存モード・未選択）── */}
        {mode === "existing" && !selectedCustomer && (
          <div ref={searchContainerRef} className="relative">
            <label className="label" htmlFor="customer_search">
              顧客を検索 <span className="text-red-500">*</span>
            </label>
            <input
              id="customer_search"
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="顧客名・電話番号・メールアドレスで検索 / または新規顧客名を入力"
              className="input"
              autoComplete="off"
            />

            {showSuggestions && (
              <ul className="absolute z-20 w-full bg-white border border-gray-200 rounded-md shadow-lg mt-1 max-h-72 overflow-y-auto">
                {filteredCustomers.length > 0 ? (
                  filteredCustomers.map((c) => (
                    <li
                      key={c.id}
                      className="border-b border-gray-50"
                    >
                      <button type="button" onClick={() => selectCustomer(c)} className="w-full min-h-11 px-3 py-2.5 text-left hover:bg-brand-50">
                      <div className="font-medium text-gray-900 text-sm">{c.name}</div>
                      {(c.phone || c.email) && (
                        <div className="text-xs text-gray-400 mt-0.5">
                          {[c.phone, c.email].filter(Boolean).join(" / ")}
                        </div>
                      )}
                      </button>
                    </li>
                  ))
                ) : (
                  searchQuery.trim() === "" && (
                    <li className="px-3 py-2.5 text-sm text-gray-400">
                      顧客名・電話番号・メールで検索できます
                    </li>
                  )
                )}
                {searchQuery.trim() && (
                  <li
                    className="border-t border-emerald-200"
                  >
                    <button type="button" onClick={switchToNewCustomer} className="w-full min-h-11 px-3 py-2.5 text-left bg-emerald-50/40 hover:bg-emerald-50">
                    <div className="text-sm font-medium text-emerald-700">
                      ✨「{searchQuery.trim()}」を新規顧客として登録
                    </div>
                    <div className="text-xs text-emerald-600/80 mt-0.5">
                      名前だけで登録できます。連絡先は後から追加できます
                    </div>
                    </button>
                  </li>
                )}
              </ul>
            )}
            <p className="text-xs text-gray-400 mt-2">
              該当する顧客がいなければ、入力したキーワードで新規顧客として登録できます。
            </p>
          </div>
        )}

        {/* ── 選択済み顧客プレビュー ── */}
        {mode === "existing" && selectedCustomer && (
          <div className="bg-brand-50 border border-brand-100 rounded-md p-3 text-sm flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0 space-y-1.5">
              <p className="font-medium text-brand-800">{selectedCustomer.name}</p>
              <details className="text-xs text-gray-500"><summary className="cursor-pointer py-1">登録済みの連絡先</summary>              <div className="text-xs text-gray-500 space-y-1">
                {selectedCustomer.phone && <p>📞 {selectedCustomer.phone}</p>}
                {selectedCustomer.email && <p>✉ {selectedCustomer.email}</p>}
                {(selectedCustomer.postal_code || selectedCustomer.address) && (
                  <p>📍 {selectedCustomer.postal_code ? `〒${selectedCustomer.postal_code} ` : ""}{selectedCustomer.address}</p>
                )}
              </div></details>
            </div>
            <button
              type="button"
              onClick={clearCustomerSelection}
              className="text-xs text-gray-500 hover:text-red-600 whitespace-nowrap shrink-0 px-2 py-1 rounded hover:bg-white"
            >
              ✕ 別の顧客を選ぶ
            </button>
          </div>
        )}

      </section>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
          <h3 className="text-sm font-semibold text-gray-700">2. お届け先 <span className="text-red-500">*</span></h3>
          <button
            type="button"
            onClick={reflectCustomerInfo}
            disabled={!canReflect}
            className="text-xs text-brand-600 hover:text-brand-800 font-medium border border-brand-200 rounded px-2.5 py-1 bg-brand-50 hover:bg-brand-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            顧客と同じ内容を入力
          </button>
        </div>

        <div>
          <label htmlFor="delivery_name" className="label">
            お届け先名 <span className="text-red-500">*</span>
          </label>
          <DeliverySuggestionInput
            id="delivery_name"
            name="delivery_name"
            required
            value={deliveryName}
            onChange={setDeliveryName}
            onSelectSuggestion={handleDeliverySuggestionSelect}
          />
        </div>

      </section>
      </div>
      <section className="space-y-3" aria-labelledby="order-items-heading" aria-describedby="order-items-help">
        <h3 id="order-items-heading" className="text-sm font-semibold text-gray-700 border-b pb-2">
          3. 商品情報 <span className="text-red-500">*</span>
        </h3>
        <p id="order-items-help" className="text-sm leading-relaxed text-gray-600">
          1件以上入力してください。商品名・説明・単価（1円以上）のいずれかが必要です。
        </p>
        <OrderItemsInput compact taxRate={taxRate} defaultItems={copyDefaults?.items} onTotalChange={setItemsTotal} />
      </section>
      </section>

      <section className="space-y-3" aria-labelledby="extra-order-heading">
        <div className="px-1">
          <h2 id="extra-order-heading" className="text-base font-bold text-gray-900">追加情報</h2>
          <p className="mt-1 text-sm text-gray-600">分かっている内容を記録してください。必要な欄だけ開けます。</p>
        </div>
        <OrderEntryDetails title="お届け日時" description="日報に表示するには、お届け日（発送は発送日）を入力" initialOpen={Boolean(copyDefaults?.delivery_time_start || copyDefaults?.delivery_time_end)}>
        {/* 発送注文: 発送日・締め切り時刻 */}
        {orderType === "発送" && (
          <div className="border border-violet-200 rounded-lg p-4 bg-violet-50 space-y-3">
            <p className="text-sm font-semibold text-violet-800">📦 発送管理</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="shipping_date" className="label">
                  発送日
                  <span className="text-gray-500 text-xs font-normal ml-1">（日報で管理する日付）</span>
                </label>
                <input
                  id="shipping_date"
                  name="shipping_date"
                  type="date"
                  min={today}
                  className="input"
                />
              </div>
              <div>
                <label htmlFor="shipping_deadline" className="label">
                  発送締め切り時刻
                  <span className="text-gray-400 text-xs font-normal ml-1">（任意）</span>
                </label>
                <input
                  id="shipping_deadline"
                  name="shipping_deadline"
                  type="time"
                  className="input"
                />
              </div>
            </div>
          </div>
        )}

        <div>
          <label htmlFor="delivery_date" className="label">
            {orderType === "発送" ? "到着日（お届け希望日）" : "お届け希望日"}
          </label>
          <input
            id="delivery_date"
            name="delivery_date"
            type="date"
            min={today}
            className="input"
          />
        </div>
        {orderType !== "発送" && (
          <div>
            <p className="label">
              希望時間帯
              <span className="text-gray-400 text-xs font-normal ml-1">（任意）</span>
            </p>
            <DeliveryTimeInput
              defaultStart={copyDefaults?.delivery_time_start}
              defaultEnd={copyDefaults?.delivery_time_end}
            />
          </div>
        )}
        </OrderEntryDetails>
        <OrderEntryDetails title="お届け先の住所・連絡先" description="郵便番号・住所・電話・メール" initialOpen={Boolean(copyDefaults?.delivery_address || copyDefaults?.delivery_postal_code || copyDefaults?.delivery_phone || copyDefaults?.delivery_email)}>
        <div>
          <label htmlFor="delivery_postal_code" className="label">郵便番号</label>
          <PostalCodeInput
            id="delivery_postal_code"
            name="delivery_postal_code"
            value={deliveryPostalCode}
            onChange={setDeliveryPostalCode}
            onAddressFound={(addr) => setDeliveryAddress(addr)}
          />
        </div>

        <div>
          <label htmlFor="delivery_address" className="label">
            お届け先住所
          </label>
          <AutoGrowTextarea rows={2}
            id="delivery_address"
            name="delivery_address"

            value={deliveryAddress}
            onChange={(e) => setDeliveryAddress(e.target.value)}
            placeholder="例: 東京都千代田区1-1-1 ○○ビル1F"
            className="input"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="delivery_phone" className="label">電話番号</label>
            <input
              id="delivery_phone"
              name="delivery_phone"
              type="tel"
              value={deliveryPhone}
              onChange={(e) => setDeliveryPhone(e.target.value)}
              placeholder="03-0000-0000"
              className="input"
            />
          </div>
          <div>
            <label htmlFor="delivery_email" className="label">メールアドレス</label>
            <input
              id="delivery_email"
              name="delivery_email"
              type="email" autoComplete="off" autoCapitalize="none" spellCheck={false}
              value={deliveryEmail}
              onChange={(e) => setDeliveryEmail(e.target.value)}
              placeholder="example@example.com"
              className="input"
            />
          </div>
        </div>

        </OrderEntryDetails>
        {mode === "new" && <OrderEntryDetails title="新規顧客の連絡先" description="顧客台帳に登録する住所・電話・メール・備考">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="new_customer_phone">電話番号</label>
                <input
                  id="new_customer_phone"
                  name="new_customer_phone"
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="03-0000-0000"
                  className="input"
                />
              </div>
              <div>
                <label className="label" htmlFor="new_customer_email">メールアドレス</label>
                <ContactEmailField id="new_customer_email" name="new_customer_email" value={newEmail} onValueChange={setNewEmail} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="new_customer_postal_code">郵便番号</label>
              <PostalCodeInput
                id="new_customer_postal_code"
                name="new_customer_postal_code"
                value={newPostalCode}
                onChange={setNewPostalCode}
                onAddressFound={(addr) => setNewAddress(addr)}
              />
            </div>
            <div>
              <label className="label" htmlFor="new_customer_address">住所</label>
              <AutoGrowTextarea rows={2}
                id="new_customer_address"
                name="new_customer_address"

                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                placeholder="東京都〇〇区1-1-1"
                className="input"
              />
            </div>
            <div>
              <label className="label" htmlFor="new_customer_notes">備考</label>
              <input
                id="new_customer_notes"
                name="new_customer_notes"
                type="text"
                placeholder="担当者名、特記事項など"
                className="input"
              />
            </div>
        </OrderEntryDetails>}
        <OrderEntryDetails title="用途・メッセージ・備考" description="制作やお届けのために残す情報" initialOpen={Boolean(copyDefaults?.purpose || copyDefaults?.message_card || copyDefaults?.remarks)}>
        <div>
          <label htmlFor="purpose" className="label">用途</label>
          <select id="purpose" name="purpose" className="input" defaultValue={copyDefaults?.purpose ?? ""}>
            <option value="">選択してください（任意）</option>
            {ORDER_PURPOSES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="message_card" className="label">
            カード内容
            <span className="text-gray-400 text-xs font-normal ml-1">（任意）</span>
          </label>
          <textarea
            id="message_card"
            name="message_card"
            rows={3}
            defaultValue={copyDefaults?.message_card ?? ""}
            placeholder={"例: 開店おめでとうございます。\nご多幸をお祈り申し上げます。"}
            className="input resize-none"
          />
        </div>
        <div>
          <label htmlFor="remarks" className="label">
            備考・ご要望
            <span className="text-gray-400 text-xs font-normal ml-1">（任意）</span>
          </label>
          <textarea
            id="remarks"
            name="remarks"
            rows={3}
            defaultValue={copyDefaults?.remarks ?? ""}
            placeholder="例: 白系でまとめてください / 午前中配達希望"
            className="input resize-none"
          />
        </div>
        </OrderEntryDetails>
        <OrderEntryDetails title="印刷用の送り主名" description="ギフト納品書の名前を変える場合" initialOpen={Boolean(copyDefaults?.print_sender_name)}>
        {/* 印刷用 送り主名（任意）: ギフト納品書の贈り主欄を上書き */}
        <div>
          <label htmlFor="print_sender_name" className="label">
            印刷用 送り主名 <span className="text-gray-400 text-xs font-normal ml-1">（任意・ギフト納品書のみ）</span>
          </label>
          <AutoGrowTextarea
            id="print_sender_name"
            name="print_sender_name"
            value={printSenderName}
            onChange={(e) => setPrintSenderName(e.target.value)}
            placeholder="ギフト納品書の「贈り主」欄に印字する名前を上書きする場合のみ入力"
            className="input"
            rows={3}
          />
          <p className="text-xs text-gray-400 mt-1">
            空欄の場合は上の顧客名がそのまま「贈り主」として印字されます。顧客紐付けには影響しません。改行（Enter）で複数行も可。
          </p>
        </div>
        </OrderEntryDetails>
      <ShippingFeeSelector
        deliveryAddress={deliveryAddress}
        onFeeChange={setShippingFee}
        defaultShipping={copyDefaults?.shipping}
      />

      </section>

      {/* ── 新規顧客の重複警告（顧客も注文も作成していない）── */}
      {mode === "new" && state.duplicates && state.duplicates.length > 0 && (
        <DuplicateCustomerWarning
          duplicates={state.duplicates}
          pending={isPending}
          onProceed={() => submit({ confirm_duplicate: "1" })}
          proceedLabel="それでも新規顧客として登録する"
          onUseExisting={switchToExistingCustomer}
        />
      )}

      {/* ── 送信 ── */}
      <div className="form-actions">
        <OrderTotalBar itemsTotal={itemsTotal} shippingFee={shippingFee} />
        <SubmitButton pending={isPending} pendingText="作成中..." className="btn-primary px-8">
          注文を作成する
        </SubmitButton>
        <Link href="/admin/orders" className="btn-secondary">キャンセル</Link>
      </div>
    </form>
  );
}
