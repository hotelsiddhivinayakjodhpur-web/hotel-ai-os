"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActive, NAV } from "./nav";

export function Sidebar() {
  const pathname = usePathname() ?? "/";
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-panel/60 md:flex">
      <div className="flex h-16 items-center border-b border-border px-5">
        <div className="leading-tight">
          <div className="text-sm font-semibold text-text">Siddhi Vinayak</div>
          <div className="text-[11px] text-muted">Hotel dashboard</div>
        </div>
      </div>
      <nav aria-label="मुख्य menu" className="flex-1 space-y-1 p-3">
        {NAV.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${active ? "bg-brand/15 text-text" : "text-muted hover:bg-border/40 hover:text-text"}`}
            >
              <span aria-hidden className={`w-5 text-center text-base ${active ? "text-brand" : ""}`}>{item.icon}</span>
              <span className="flex-1">
                <span className="block font-medium">{item.label}</span>
                <span className="block text-[11px] text-muted">{item.description}</span>
              </span>
            </Link>
          );
        })}
      </nav>
      <div className="flex gap-3 border-t border-border p-4 text-[11px] text-muted">
        <Link href="/privacy" className="hover:text-text">Privacy</Link>
        <Link href="/terms" className="hover:text-text">Terms</Link>
      </div>
    </aside>
  );
}

/** Phone menu: the sidebar is hidden on small screens. */
export function MobileNav() {
  const pathname = usePathname() ?? "/";
  return (
    <nav aria-label="Mobile menu" className="flex gap-2 overflow-x-auto border-t border-border/60 px-4 py-2 md:hidden">
      {NAV.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium ${active ? "border-brand/50 bg-brand/15 text-text" : "border-border text-muted"}`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
