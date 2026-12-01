import Link from "next/link";
import { OrderTypeBadge } from "@/components/ui/OrderTypeBadge";
import { InlineStatusSelect } from "./InlineStatusSelect";
import { ORDER_STATUS_UI } from "@/lib/orderStatusUi";
import { ORDER_TYPES } from "@/lib/constants";
import type { OrderStatus, OrderType } from "@/types";

export type DailyOrder = {
  id: string;
  status: string;
  product_name: string | null;
  quantity: number;
  delivery_name: string;
  delivery_address: string | null;
  delivery_phone: string | null;
  order_type: string | null;
  delivery_date: string | null;
  delivery_time_start: string | null;
  delivery_time_end: string | null;
  shipping_date: string | null;
  shipping_deadline: string | null;
  total_amount: number | null;
  customers: { id: string; name: string } | null;
};

function timeRange(start: string | null, end: string | null) {
  if (!start && !end) return "時間未定";
  return `${start?.slice(0, 5) ?? ""}〜${end?.slice(0, 5) ?? ""}`;
}

function dateLabel(date: string) {
  return new Date(`${date}T00:00:00+09:00`).toLocaleDateString("ja-JP", {
    timeZone: "Asia/Tokyo", month: "long", day: "numeric", weekday: "short",
  });
}

/** Screen-only summary. The separate /print/daily document keeps its full detail. */
export function DailyOrderList({ date, today, orders }: { date: string; today: string; orders: DailyOrder[] }) {
  const groups = [
    { title: "配達", orders: orders.filter(o => o.order_type === "配達") },
    { title: "来店", orders: orders.filter(o => o.order_type === "来店") },
    { title: "発送", orders: orders.filter(o => o.order_type === "発送") },
    { title: "その他", orders: orders.filter(o => !ORDER_TYPES.includes(o.order_type as OrderType)) },
    { title: "生け込み", orders: orders.filter(o => o.order_type === "生け込み") },
  ];
  return (
    <section className="min-w-0 space-y-3" aria-label={`${dateLabel(date)}の注文`}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 className="text-base font-bold text-gray-900">
          {dateLabel(date)}
          {date === today && <span className="ml-2 rounded bg-brand-100 px-2 py-1 text-xs text-brand-800">今日</span>}
        </h2>
        <p className="text-sm text-gray-600">予定 <strong className="text-xl text-brand-800">{orders.length}</strong> 件</p>
      </div>
      {orders.length === 0 && <div className="card p-8 text-center text-base text-gray-600">この日の予定はありません</div>}
      {groups.filter(group => group.orders.length > 0).map(group => (
        <div key={group.title} className="card">
          <h3 className="flex items-center justify-between gap-3 rounded-t-xl border-b border-gray-100 bg-gray-50 px-4 py-3 text-sm font-semibold text-gray-700">
            {group.title}<span>{group.orders.length}件</span>
          </h3>
          <ul className="divide-y divide-gray-100">
            {group.orders.map(order => <DailyOrderRow key={order.id} order={order} />)}
          </ul>
        </div>
      ))}
    </section>
  );
}

function DailyOrderRow({ order }: { order: DailyOrder }) {
  const shipping = order.order_type === "発送";
  const ikebana = order.order_type === "生け込み";
  const address = order.delivery_address?.trim();
  const mapUrl = address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : null;
  const destination = order.delivery_name?.trim() || order.customers?.name || "お届け先未設定";
  const differentCustomer = order.customers && order.customers.name.trim() !== destination;
  return (
    <li className="p-4 sm:px-5 hover:bg-gray-50/60">
      <article className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 sm:grid-cols-[8rem_minmax(0,1fr)_auto]" aria-label={`${destination}の注文`}>
        <div className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-1 sm:col-span-1 sm:block sm:space-y-2">
          <p className={`text-base font-bold tabular-nums ${shipping ? "text-violet-800" : "text-gray-900"}`}>
            {shipping ? (order.shipping_deadline ? `${order.shipping_deadline.slice(0, 5)} 発送締切` : "発送時間未定") : timeRange(order.delivery_time_start, order.delivery_time_end)}
          </p>
          {ORDER_TYPES.includes(order.order_type as OrderType) && <OrderTypeBadge type={order.order_type as OrderType} size="sm" />}
        </div>
        <div className="min-w-0 space-y-1">
          <h4 className="break-words whitespace-pre-line text-base font-semibold leading-relaxed text-gray-900">{destination}</h4>
          {!ikebana && <p className="break-words text-sm leading-relaxed text-gray-700">
            {order.product_name || "商品名未入力"}<span className="ml-2 whitespace-nowrap font-medium">× {order.quantity}</span>
          </p>}
          {differentCustomer && <p className="break-words text-sm text-gray-600">注文元：<Link href={`/admin/customers/${order.customers!.id}`} className="text-brand-700 hover:underline">{order.customers!.name}</Link></p>}
          {shipping && order.delivery_date && <p className="text-sm text-gray-600">到着予定：{dateLabel(order.delivery_date)}</p>}
        </div>
        <div className="flex flex-col items-end gap-2">
          <Link href={`/admin/orders/${order.id}`} aria-label={`${destination}の注文詳細`} className="inline-flex min-h-11 items-center rounded-lg border border-gray-200 bg-white px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50">詳細 →</Link>
          {!ikebana && mapUrl && <a href={mapUrl} target="_blank" rel="noopener noreferrer" aria-label={`${destination}の住所をGoogleマップで開く（別タブ）`} className="inline-flex min-h-11 items-center rounded-lg border border-brand-200 bg-brand-50 px-3 text-sm font-semibold text-brand-800 hover:bg-brand-100">地図 ↗</a>}
          {ORDER_STATUS_UI.admin && <InlineStatusSelect orderId={order.id} currentStatus={order.status as OrderStatus} />}
        </div>
        {!ikebana && <details className="group col-span-2 min-w-0 sm:col-span-2 sm:col-start-2">
          <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 rounded text-sm text-gray-600 hover:text-brand-700 [&::-webkit-details-marker]:hidden">
            <span aria-hidden="true" className="group-open:hidden">＋</span><span aria-hidden="true" className="hidden group-open:inline">−</span>住所・連絡先・金額
          </summary>
          <dl className="mt-1 space-y-3 rounded-lg bg-gray-50 p-3 text-sm leading-relaxed">
            <div><dt className="font-medium text-gray-600">住所</dt><dd className="whitespace-pre-line text-gray-900">{mapUrl ? <a href={mapUrl} target="_blank" rel="noopener noreferrer" aria-label={`${address}をGoogleマップで開く（別タブ）`} className="inline-flex min-h-11 items-center break-words text-brand-700 underline underline-offset-4 hover:text-brand-900">{address} ↗</a> : "未登録"}</dd></div>
            <div><dt className="font-medium text-gray-600">電話番号</dt><dd className="text-gray-900">{order.delivery_phone || "未登録"}</dd></div>
            <div><dt className="font-medium text-gray-600">金額</dt><dd className="font-semibold text-gray-900">{order.total_amount == null ? "未入力" : `¥${order.total_amount.toLocaleString("ja-JP")}`}</dd></div>
          </dl>
        </details>}
      </article>
    </li>
  );
}
