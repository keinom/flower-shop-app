import { SubmitButton } from "./SubmitButton";

/** Used inside the logout action form so feedback lasts until navigation completes. */
export function LogoutButton() {
  return (
    <SubmitButton
      aria-live="polite"
      style={{ opacity: 1 }}
      className="inline-flex min-h-11 min-w-32 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-white/30 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
      pendingText={<>
        <span aria-hidden="true" className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" />
        ログアウト中…
      </>}
    >
      ログアウト
    </SubmitButton>
  );
}
