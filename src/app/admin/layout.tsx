import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/lib/supabase/server";
import { logout } from "@/app/login/actions";
import { NavItem } from "@/components/admin/NavItem";
import { MobileNav } from "@/components/admin/MobileNav";
import { MailBadgeProvider } from "@/components/admin/MailBadgeProvider";
import { getUnhandledMailCount } from "@/lib/mailBadge";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 未対応メール件数は認証と並列で取得（失敗時は null → バッジ非表示。レイアウトは落とさない）
  const [{ user, profile }, unhandledMailCount] = await Promise.all([
    getCurrentUserProfile(),
    getUnhandledMailCount(),
  ]);

  if (!user) redirect("/login");

  if (profile?.role !== "admin" && profile?.role !== "employee") redirect("/customer");

  const isAdmin      = profile?.role === "admin";
  const displayName  = profile?.display_name ?? user.email ?? "";

  return (
    <MailBadgeProvider initialCount={unhandledMailCount}>
    <div className="app-shell min-h-screen flex flex-col">
      <a href="#main-content" className="skip-link">本文へ移動</a>
      {/* ── トップナビゲーション ── */}
      <header
        className="flex-shrink-0 text-white"
        style={{
          background: "linear-gradient(135deg, #1a3d2e 0%, #1f4e3b 50%, #255f47 100%)",
          boxShadow: "0 2px 12px rgba(0,0,0,0.25)",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <div className="px-4 sm:px-8">
          <div className="flex items-center justify-between" style={{ height: "4rem" }}>

            {/* 左: ハンバーガー（モバイル） + ロゴ + システム名 */}
            <div className="flex items-center gap-3">
              {/* モバイルメニュー */}
              <MobileNav
                isAdmin={isAdmin}
                displayName={displayName}
              />

              {/* ロゴ */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="花長"
                style={{
                  height: "32px",
                  width: "auto",
                  filter: "brightness(0) invert(1)",
                  opacity: 0.95,
                }}
              />
              {/* 縦区切り線 */}
              <div
                className="hidden sm:block"
                style={{ width: "1px", height: "26px", background: "rgba(255,255,255,0.25)" }}
              />
              {/* システム名 */}
              <div className="hidden sm:block">
                <p className="text-xs font-medium tracking-widest"
                   style={{ color: "rgba(255,255,255,0.55)", letterSpacing: "0.18em" }}>
                  ORDER MANAGEMENT
                </p>
                <p className="text-sm font-semibold tracking-wide"
                   style={{ color: "rgba(255,255,255,0.9)", letterSpacing: "0.05em" }}>
                  注文管理システム
                </p>
              </div>
              {/* モバイル: システム名（短縮） */}
              <p className="sm:hidden text-sm font-semibold"
                 style={{ color: "rgba(255,255,255,0.9)" }}>
                注文管理システム
              </p>
            </div>

            {/* 右: ユーザー情報 + ログアウト */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-xs font-semibold" style={{ color: "rgba(255,255,255,0.9)" }}>
                  {displayName}
                </span>
                <span className="text-xs" style={{ color: "rgba(255,255,255,0.45)" }}>
                  {isAdmin ? "管理者" : "従業員"}
                </span>
              </div>
              <div
                style={{ width: "1px", height: "24px", background: "rgba(255,255,255,0.2)" }}
                className="hidden sm:block"
              />
              <form action={logout}>
                <button
                  type="submit"
                  className="text-xs font-medium px-3 py-1.5 rounded-md transition-all hover:bg-white/10"
                  style={{
                    color: "rgba(255,255,255,0.7)",
                    border: "1px solid rgba(255,255,255,0.2)",
                    background: "rgba(255,255,255,0.05)",
                  }}
                >
                  ログアウト
                </button>
              </form>
            </div>

          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* ── サイドバー（タブレット以上のみ表示） ── */}
        <nav
          aria-label="管理メニュー"
          className="hidden md:flex w-56 flex-shrink-0 flex-col"
          style={{
            background: "#fafaf9",
            borderRight: "1px solid #e5e7eb",
          }}
        >
          <div className="py-3 flex-1">
            <div className="px-3 mb-1">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-2 py-1">
                メニュー
              </p>
            </div>
            <NavItem href="/admin"           label="ダッシュボード" icon="📊" exact />
            <NavItem href="/admin/daily"     label="日報"           icon="📅" />
            <NavItem href="/admin/customers" label="顧客検索"       icon="👥" />
            <NavItem href="/admin/orders"    label="注文検索"       icon="📋" />
            <NavItem href="/admin/mail"      label="受信メール"     icon="✉️" mailBadge />
            <NavItem href="/admin/recurring" label="定期注文"       icon="🔄" />
            <NavItem href="/admin/invoices"  label="請求書"         icon="📄" />
            <NavItem href="/admin/fuda"      label="立て札"         icon="🌸" />
            <NavItem href="/admin/print"     label="帳票印刷"       icon="🖨️" />
            <div className="mx-4 my-3 border-t border-gray-200" />
            <div className="px-3 mb-1">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-2 py-1">
                シフト
              </p>
            </div>
            <NavItem href="/admin/shifts/my" label="シフト希望" icon="🗓️" />
            {isAdmin && (
              <NavItem href="/admin/shifts" label="シフト管理" icon="📆" />
            )}
            {isAdmin && (
              <>
                <div className="mx-4 my-3 border-t border-gray-200" />
                <div className="px-3 mb-1">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-2 py-1">
                    設定
                  </p>
                </div>
                <NavItem href="/admin/users"    label="ユーザー管理" icon="🔑" />
                <NavItem href="/admin/settings" label="設定"         icon="⚙️" />
              </>
            )}
          </div>
        </nav>

        {/* ── メインコンテンツ ── */}
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1" style={{ background: "#f5f4f2" }}>
          <div className="app-content max-w-7xl mx-auto px-4 py-5 sm:px-7 sm:py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
    </MailBadgeProvider>
  );
}
