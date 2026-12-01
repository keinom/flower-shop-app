"use client";

import { createContext, useCallback, useContext, useTransition } from "react";
import type { ButtonHTMLAttributes, FormEvent, ReactNode } from "react";
import { useRouter } from "next/navigation";

const SearchPendingContext = createContext(false);

/** Keep feedback tied to the route transition, including a repeat of the same search. */
export function useSearchNavigation() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const navigate = useCallback((href: string) => {
    if (pending) return;
    startTransition(() => {
      if (href === window.location.pathname + window.location.search) router.refresh();
      else router.push(href);
    });
  }, [router, pending]);
  return { pending, navigate };
}

export function SearchButton({
  pending: pendingProp, children = "検索", className = "btn-primary", disabled,
  type = "submit", ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { pending?: boolean }) {
  const contextPending = useContext(SearchPendingContext);
  const pending = pendingProp ?? contextPending;
  return <>
    <button {...props} type={type} disabled={pending || disabled} aria-busy={pending || undefined}
      className={`${className} inline-flex min-w-[7.5rem] shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-60`}>
      {pending ? <><span aria-hidden="true" className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" />検索中…</> : children}
    </button>
    <span className="sr-only" role="status">{pending ? "検索中です。しばらくお待ちください。" : ""}</span>
  </>;
}

/** GET form fallback remains available before hydration. */
export function SearchForm({ action, className, children }: { action: string; className?: string; children: ReactNode }) {
  const { pending, navigate } = useSearchNavigation();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const params = new URLSearchParams();
    for (const [name, value] of new FormData(event.currentTarget)) {
      if (typeof value === "string") params.append(name, value);
    }
    navigate(`${action}?${params.toString()}`);
  }
  return <SearchPendingContext.Provider value={pending}>
    <form action={action} method="get" onSubmit={submit} className={className}>
      {children}
    </form>
  </SearchPendingContext.Provider>;
}
