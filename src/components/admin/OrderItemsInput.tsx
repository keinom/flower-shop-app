"use client";

import { OrderEntryDetails } from "./OrderEntryDetails";
import { useState, useEffect, useId } from "react";

interface OrderItem {
  product_name: string;
  description: string;
  quantity: number;
  unit_price: string; // 文字列で管理（空欄許容）
}

interface DefaultItem {
  product_name: string;
  description: string | null;
  quantity: number;
  unit_price: number;
}

interface Props {
  requireProductName?: boolean;
  productNamePresets?: readonly string[];
  compact?: boolean;
  taxRate: number;
  defaultItems?: DefaultItem[];
  onTotalChange?: (totalInclTax: number) => void;
}

const EMPTY_ITEM: OrderItem = {
  product_name: "",
  description: "",
  quantity: 1,
  unit_price: "",
};

function toFormItem(item: DefaultItem): OrderItem {
  return {
    product_name: item.product_name,
    description: item.description ?? "",
    quantity: item.quantity,
    unit_price: String(item.unit_price),
  };
}

export function OrderItemsInput({ taxRate, defaultItems, onTotalChange, compact = false, requireProductName = false, productNamePresets = [] }: Props) {
  const fieldId = useId();
  const [showNameErrors, setShowNameErrors] = useState(false);
  const [items, setItems] = useState<OrderItem[]>(
    defaultItems && defaultItems.length > 0
      ? defaultItems.map(toFormItem)
      : [{ ...EMPTY_ITEM }]
  );

  function addItem() {
    setItems((prev) => [...prev, { ...EMPTY_ITEM }]);
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function updateItem(
    index: number,
    field: keyof OrderItem,
    value: string | number
  ) {
    setItems((prev) =>
      prev.map((item, i) => (i !== index ? item : { ...item, [field]: value }))
    );
  }

  // 税計算ユーティリティ
  function getPrice(item: OrderItem) {
    return parseInt(item.unit_price, 10) || 0;
  }
  function subtotalExcl(item: OrderItem) {
    return item.quantity * getPrice(item);
  }
  function subtotalIncl(item: OrderItem) {
    const excl = subtotalExcl(item);
    return excl + Math.round(excl * taxRate / 100);
  }

  const grandExcl  = items.reduce((sum, item) => sum + subtotalExcl(item), 0);
  const grandTax   = Math.round(grandExcl * taxRate / 100);
  const grandIncl  = grandExcl + grandTax;

  useEffect(() => {
    if (onTotalChange) onTotalChange(grandIncl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grandIncl]);

  return (
    <div className="space-y-3">
      {/* 商品リスト */}
      {items.map((item, index) => {
        const excl = subtotalExcl(item);
        const incl = subtotalIncl(item);
        const hasPrice = item.unit_price !== "" && getPrice(item) > 0;
        const nameId = `${fieldId}-product-${index}`;
        const nameMissing = requireProductName && showNameErrors && !item.product_name.trim();

        const descriptionField = (
            <div>
              <label className="label">
                内容・アレンジの説明
                <span className="text-gray-400 text-xs font-normal ml-1">（任意）</span>
              </label>
              <input
                type="text"
                name="item_description"
                aria-label={`商品 ${index + 1} の内容・アレンジの説明`}
                value={item.description}
                onChange={(e) => updateItem(index, "description", e.target.value)}
                placeholder="例: 白バラ中心のラウンドブーケ、リボン付き"
                className="input"
              />
            </div>
        );

        return (
          <div
            key={index}
            className="border border-gray-200 rounded-lg p-4 space-y-3 bg-gray-50/60"
          >
            {/* 行ヘッダー */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                商品 {index + 1}
              </span>
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeItem(index)}
                  className="text-xs text-red-400 hover:text-red-600 transition-colors"
                >
                  削除
                </button>
              )}
            </div>

            {/* 注文時点の税率をサーバーへ送信 */}
            <input type="hidden" name="item_tax_rate" value={taxRate} />

            {/* 商品名 */}
            <div>
              <label className="label" htmlFor={nameId}>
                商品名 {requireProductName ? <span className="text-red-500">*</span> : <span className="text-gray-400 text-xs font-normal ml-1">（任意）</span>}
              </label>
              <input
                id={nameId}
                type="text"
                name="item_product_name"
                aria-label={`商品 ${index + 1} の商品名`}
                required={requireProductName}
                pattern={requireProductName ? ".*\\S.*" : undefined}
                onInvalid={() => setShowNameErrors(true)}
                aria-invalid={nameMissing || undefined}
                aria-describedby={nameMissing ? `${nameId}-error` : undefined}
                value={item.product_name}
                onChange={(e) => updateItem(index, "product_name", e.target.value)}
                placeholder="例: スタンド花（2段）、花束"
                className={`input ${nameMissing ? "border-red-500" : ""}`}
              />
              {nameMissing && <p id={`${nameId}-error`} role="alert" className="mt-1 text-sm text-red-600">商品名を選択または入力してください。</p>}
              {productNamePresets.length > 0 && (
                <div className="mt-2 space-y-2">
                  <p className="text-xs text-gray-500">よく使う商品名から選べます。選んだ後も自由に変更できます。</p>
                  <div className="flex flex-wrap gap-2" role="group" aria-label={`商品 ${index + 1} の商品名候補`}>
                    {productNamePresets.map(name => (
                      <button key={name} type="button" aria-pressed={item.product_name === name}
                        onClick={() => updateItem(index, "product_name", name)}
                        className={`min-h-9 rounded-lg border px-2.5 py-1.5 text-sm transition-colors ${item.product_name === name ? "border-brand-500 bg-brand-50 font-medium text-brand-800" : "border-gray-300 bg-white text-gray-700 hover:border-brand-400 hover:bg-brand-50"}`}>
                        {name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {compact ? (
              <OrderEntryDetails title="内容・アレンジの説明" initialOpen={Boolean(item.description)}>
                {descriptionField}
              </OrderEntryDetails>
            ) : descriptionField}

            {/* 数量 / 単価 / 小計 */}
            <div className={`grid gap-3 ${compact ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-3"}`}>
              <div>
                <label className="label">
                  数量 <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  name="item_quantity"
                aria-label={`商品 ${index + 1} の数量`}
                  value={item.quantity}
                  onChange={(e) => updateItem(index, "quantity", parseInt(e.target.value, 10) || 1)}
                  min={1}
                  required
                  className="input"
                />
              </div>
              <div>
                <label className="label">
                  単価（税抜・円） {!compact && <span className="text-gray-400 text-xs font-normal ml-1">（任意）</span>}
                </label>
                <input
                  type="number"
                  name="item_unit_price"
                aria-label={`商品 ${index + 1} の単価`}
                  value={item.unit_price}
                  onChange={(e) => updateItem(index, "unit_price", e.target.value)}
                  min={0}
                  placeholder="後で入力可"
                  className="input"
                />
              </div>
              {!compact && <div>
                <p className="label text-gray-400">小計（税込）</p>
                <p className="py-2 px-3 text-sm font-semibold text-gray-700 bg-white border border-gray-200 rounded-md">
                  {hasPrice
                    ? `¥${incl.toLocaleString("ja-JP")}`
                    : <span className="text-gray-400 font-normal text-xs">未入力</span>
                  }
                </p>
                {hasPrice && excl !== incl && (
                  <p className="text-xs text-gray-400 mt-0.5 text-right">
                    税抜 ¥{excl.toLocaleString("ja-JP")}
                  </p>
                )}
              </div>}
            </div>
          </div>
        );
      })}

      {/* 商品追加ボタン */}
      <button
        type="button"
        onClick={addItem}
        className="w-full py-2.5 border-2 border-dashed border-gray-300 rounded-lg text-sm text-gray-500 hover:border-brand-400 hover:text-brand-600 transition-colors"
      >
        ＋ 商品を追加する
      </button>

      {/* 金額サマリー */}
      {!compact && <div className="rounded-lg border border-brand-200 overflow-hidden">
        <div className="flex justify-between items-center px-4 py-2.5 text-sm bg-white">
          <span className="text-gray-600">小計（税抜）</span>
          <span className="text-gray-700">¥{grandExcl.toLocaleString("ja-JP")}</span>
        </div>
        <div className="flex justify-between items-center px-4 py-2.5 text-sm bg-white border-t border-brand-100">
          <span className="text-gray-600">消費税（{taxRate}%）</span>
          <span className="text-gray-700">¥{grandTax.toLocaleString("ja-JP")}</span>
        </div>
        <div className="flex justify-between items-center px-4 py-3 bg-brand-50 border-t border-brand-200">
          <span className="text-sm font-semibold text-gray-700">合計（税込）</span>
          <span className="text-lg font-bold text-brand-700">
            ¥{grandIncl.toLocaleString("ja-JP")}
          </span>
        </div>
      </div>}
    </div>
  );
}
