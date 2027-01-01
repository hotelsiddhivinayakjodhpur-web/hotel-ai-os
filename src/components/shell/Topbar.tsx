import { logoutAction } from "@/app/login/actions";
import { LiveClock } from "./LiveClock";
import { MobileNav } from "./Sidebar";

export function Topbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/85 backdrop-blur">
      <div className="flex h-16 items-center justify-between gap-4 px-4 md:px-6">
        <h1 className="truncate text-sm font-semibold text-text">Hotel Siddhi Vinayak</h1>
        <div className="flex shrink-0 items-center gap-4">
          <div className="hidden sm:block"><LiveClock /></div>
          <form action={logoutAction}>
            <button className="rounded-lg border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:text-text">Logout</button>
          </form>
        </div>
      </div>
      <MobileNav />
    </header>
  );
}
