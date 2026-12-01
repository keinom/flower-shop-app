import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { DailyDatePicker } from "@/components/admin/DailyDatePicker";
import { DailyViewToggle } from "@/components/admin/DailyViewToggle";
import { DailyOrderList, type DailyOrder } from "@/components/admin/DailyOrderList";
import { shiftDate } from "@/lib/dateSearch";

interface DailyPageProps {
  searchParams: Promise<{ date?: string; view?: string }>;
}

function getTodayJST(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });
}

export default async function DailyPage({ searchParams }: DailyPageProps) {
  const sp      = await searchParams;
  const today    = getTodayJST();
  const baseDate = sp.date ?? today;
  const view     = sp.view === "2" ? "2" : "1";
  const date2    = shiftDate(baseDate, 1);
  const prevDate = shiftDate(baseDate, -1);
  const nextDate = shiftDate(baseDate,  1);

  const supabase = await createClient();

  const datesToFetch = view === "2" ? [baseDate, date2] : [baseDate];
  const SELECT_FIELDS = "id, status, order_type, product_name, quantity, delivery_name, delivery_address, delivery_phone, delivery_date, delivery_time_start, delivery_time_end, shipping_date, shipping_deadline, total_amount, customers(id, name)";

  // 非発送注文は delivery_date、発送注文は shipping_date でフィルタ
  const [{ data: nonShipping }, { data: shipping }] = await Promise.all([
    supabase.from("orders").select(SELECT_FIELDS)
      .in("delivery_date", datesToFetch)
      .neq("order_type", "発送")
      .not("status", "eq", "キャンセル").not("status", "eq", "履歴")
      .order("delivery_time_start", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true }),
    supabase.from("orders").select(SELECT_FIELDS)
      .in("shipping_date", datesToFetch)
      .eq("order_type", "発送")
      .not("status", "eq", "キャンセル").not("status", "eq", "履歴")
      .order("shipping_deadline", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true }),
  ]);

  const orders1 = [
    ...(nonShipping ?? []).filter((o: any) => o.delivery_date === baseDate),
    ...(shipping   ?? []).filter((o: any) => o.shipping_date  === baseDate),
  ] as unknown as DailyOrder[];
  const orders2 = view === "2"
    ? [
        ...(nonShipping ?? []).filter((o: any) => o.delivery_date === date2),
        ...(shipping   ?? []).filter((o: any) => o.shipping_date  === date2),
      ] as unknown as DailyOrder[]
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">日報</h1>
          <p className="mt-1 text-sm text-gray-600">時間・お届け先・商品をまとめて確認できます。</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DailyViewToggle currentView={view} currentDate={baseDate} />
          <Link href={`/print/daily?date=${baseDate}`} target="_blank" rel="noopener noreferrer" aria-label="選択した日の日報を印刷用で開く" className="btn-secondary">印刷用 ↗</Link>
        </div>
      </div>
      <div className="card grid grid-cols-2 gap-2 p-3 sm:grid-cols-[auto_1fr_auto] sm:items-center">
        <Link href={`/admin/daily?date=${prevDate}&view=${view}`} className="btn-secondary row-start-2 sm:row-start-1">← 前日</Link>
        <div className="col-span-2 row-start-1 flex min-w-0 flex-wrap items-center justify-center gap-2 sm:col-span-1 sm:col-start-2">
          <DailyDatePicker key={baseDate} currentDate={baseDate} view={view} todayDate={today} />
          {baseDate !== today && <Link href={`/admin/daily?view=${view}`} className="inline-flex min-h-11 items-center px-3 text-sm font-semibold text-brand-700 hover:underline">今日に戻る</Link>}
        </div>
        <Link href={`/admin/daily?date=${nextDate}&view=${view}`} className="btn-secondary col-start-2 row-start-2 sm:col-start-3 sm:row-start-1">翌日 →</Link>
      </div>
      <div className={view === "2" ? "grid grid-cols-1 gap-5 xl:grid-cols-2 items-start" : ""}>
        <DailyOrderList date={baseDate} today={today} orders={orders1} />
        {view === "2" && <DailyOrderList date={date2} today={today} orders={orders2} />}
      </div>
    </div>
  );
}
