"use client";

import { ContactEmailField } from "@/components/ui/ContactEmailField";

import { AutoGrowTextarea } from "@/components/ui/AutoGrowTextarea";

import { useActionState, useState } from "react";
import Link from "next/link";
import { createCustomer, type CreateCustomerState } from "@/app/admin/customers/actions";
import { PostalCodeAutoFill } from "@/components/ui/PostalCodeAutoFill";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { DuplicateCustomerWarning } from "@/components/admin/DuplicateCustomerWarning";
import { useIdempotencyKey } from "@/lib/useIdempotencyKey";
import { useGuardedSubmit } from "@/lib/useGuardedSubmit";

const INITIAL_STATE: CreateCustomerState = {};

/**
 * 顧客登録フォーム。
 * エラー・重複警告は state で返るため、入力内容は消えない。
 * 二重送信対策: 送信中の無効化 + 冪等キー（hidden）+ 重複警告（それでも登録する）。
 */
export function CustomerCreateForm({ idempotencyKey }: { idempotencyKey: string }) {
  const [createAccount, setCreateAccount] = useState(false);
  const frozenKey = useIdempotencyKey(idempotencyKey);
  const [state, formAction, isPending] = useActionState(createCustomer, INITIAL_STATE);
  const { formRef, onSubmit, submit } = useGuardedSubmit(formAction, isPending);

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={onSubmit}
      autoComplete="off"
      className="customer-form space-y-6"
    >
      <input type="hidden" name="idempotency_key" value={frozenKey} />
      {/* 基本情報 */}
      <section className="card p-5 sm:p-7 space-y-5">
        <h2 className="text-sm font-semibold text-gray-700 border-b pb-2">基本情報</h2>

        <div>
          <label htmlFor="name" className="label">
            顧客名 <span className="text-red-500">*</span>
          </label>
          <AutoGrowTextarea
            id="name"
            name="name"
            required
            placeholder="例: 株式会社○○ / 田中 花子&#10;組織で複数行表示したい場合は改行で区切ってください"
            className="input"
            rows={3}
          />
          <p className="text-xs text-gray-400 mt-1">
            組織顧客で納品書を複数行表示したい場合は、改行（Enter）で区切れます。
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="phone" className="label">電話番号</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              placeholder="例: 03-1234-5678"
              className="input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="email" className="label">メールアドレス</label>
            <ContactEmailField id="email" name="email" />
          </div>
        </div>

        <PostalCodeAutoFill
          postalCodeName="postal_code"
          addressName="address"
          addressPlaceholder="例: 東京都千代田区1-1-1 ○○ビル3F"
        />

        <div>
          <label htmlFor="notes" className="label">備考</label>
          <textarea
            id="notes"
            name="notes"
            rows={4}
            placeholder="例: 毎月1回定期注文あり、担当者: 鈴木様"
            className="input resize-y"
          />
        </div>
      </section>

      {/* ログインアカウント発行 */}
      <section className="card p-5 sm:p-7 space-y-5">
        <h2 className="text-sm font-semibold text-gray-700 border-b pb-2">
          ログインアカウント
        </h2>
        <p className="text-xs text-gray-500">
          顧客が自分でログインして注文履歴を確認・注文登録できるようにする場合は発行してください。
          後から詳細画面でも発行できます。
        </p>

        <label className="flex items-center gap-3 cursor-pointer rounded-lg bg-brand-50 border border-brand-100 p-4">
          <input
            type="checkbox"
            name="create_account"
            id="create_account"
            checked={createAccount}
            onChange={(event) => setCreateAccount(event.target.checked)}
            className="w-5 h-5 text-brand-600 rounded"
          />
          <span className="text-sm text-gray-700">今すぐログインアカウントを発行する</span>
        </label>

        {/* 発行する場合だけ資格情報の入力欄を表示する。 */}
        {createAccount && <div className="space-y-4 border-t border-gray-100 pt-5">
          <div>
            <label htmlFor="account_email" className="label">
              ログイン用メールアドレス
            </label>
            <ContactEmailField id="account_email" name="account_email" required />
          </div>
          <div>
            <label htmlFor="account_password" className="label">
              初期パスワード <span className="text-gray-400 text-xs font-normal">（8文字以上）</span>
            </label>
            <input
              id="account_password"
              name="account_password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              placeholder="8文字以上で設定"
              className="input"
            />
            <p className="text-xs text-gray-400 mt-1">
              初期パスワードは顧客に直接お知らせください
            </p>
          </div>
        </div>}
      </section>

      {state.error && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
          {state.error}
        </div>
      )}
      {state.duplicates && state.duplicates.length > 0 && (
        <DuplicateCustomerWarning
          duplicates={state.duplicates}
          pending={isPending}
          onProceed={() => submit({ confirm_duplicate: "1" })}
        />
      )}
      <div className="form-actions">
        <SubmitButton pending={isPending} pendingText="登録中...">
          登録する
        </SubmitButton>
        <Link href="/admin/customers" className="btn-secondary">
          キャンセル
        </Link>
      </div>
    </form>
  );
}
