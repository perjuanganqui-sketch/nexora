"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity, ArrowLeft, BookOpen, Boxes, ChevronLeft, ChevronRight,
  CreditCard, KeyRound, LayoutDashboard, LogOut, Menu, Settings2, X
} from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { apiRequest, AuthUser } from "../lib/api";

const DashboardUserContext = createContext<AuthUser | null>(null);

export function useDashboardUser() {
  return useContext(DashboardUserContext);
}

const links = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/api-keys", label: "API Keys", icon: KeyRound },
  { href: "/models", label: "Models", icon: Boxes },
  { href: "/dashboard/usage", label: "Usage & Analytics", icon: Activity },
  { href: "/dashboard/billing", label: "Billing & Credits", icon: CreditCard },
  { href: "/docs", label: "Documentation", icon: BookOpen },
  { href: "/dashboard/account", label: "Settings", icon: Settings2 }
];

export function DashboardShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    apiRequest<{ user: AuthUser }>("/api/auth/me")
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch(() => router.replace("/auth/login"))
      .finally(() => setLoading(false));
  }, [router]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  async function logout() {
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/auth/login");
    }
  }

  if (loading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-soft">
          <div className="mx-auto h-9 w-9 animate-pulse rounded-xl bg-brand-50" />
          <p role="status" className="mt-4 text-sm text-slate-500">{loading ? "Checking your session…" : "Redirecting to sign in…"}</p>
        </div>
      </main>
    );
  }

  const sidebar = (
    <aside className={`flex h-full flex-col border-r border-slate-200 bg-slate-950 px-3 py-5 ${collapsed ? "lg:w-[82px]" : "lg:w-[258px]"} ${mobileOpen ? "fixed inset-y-0 left-0 z-50 w-[288px] shadow-2xl lg:sticky lg:top-0 lg:h-screen lg:shadow-none" : "hidden lg:sticky lg:top-0 lg:flex lg:h-screen"}`}>
      <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between px-2"}`}>
        {collapsed ? <BrandLogo iconOnly /> : <BrandLogo />}
        <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close dashboard navigation" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden">
          <X size={18} />
        </button>
      </div>
      {!collapsed && (
        <div className="mt-7 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="truncate text-sm font-semibold text-slate-900">{user.username}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">{user.email}</p>
        </div>
      )}
      <nav aria-label="Dashboard navigation" className="mt-7 flex-1 space-y-1">
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
          return (
            <Link
              key={href}
              href={href}
              title={collapsed ? label : undefined}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${collapsed ? "justify-center" : ""} ${active ? "bg-brand-50 text-brand-700 ring-1 ring-brand-100" : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"}`}
            >
              <Icon size={17} className="shrink-0" />
              <span className={collapsed ? "sr-only" : ""}>{label}</span>
            </Link>
          );
        })}
      </nav>
      <Link href="/" className={`mb-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 ${collapsed ? "justify-center" : ""}`}>
        <ArrowLeft size={17} className="shrink-0" />
        <span className={collapsed ? "sr-only" : ""}>Back to website</span>
      </Link>
      <button onClick={logout} title={collapsed ? "Sign out" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 ${collapsed ? "justify-center" : ""}`}>
        <LogOut size={17} className="shrink-0" />
        <span className={collapsed ? "sr-only" : ""}>Sign out</span>
      </button>
      <button type="button" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="mt-4 hidden items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:flex">
        {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
      </button>
    </aside>
  );

  return (
    <DashboardUserContext.Provider value={user}>
      <div className={`min-h-screen bg-slate-50 ${collapsed ? "lg:grid lg:grid-cols-[82px_1fr]" : "lg:grid lg:grid-cols-[258px_1fr]"}`}>
        {sidebar}
        {mobileOpen && <button type="button" aria-label="Close navigation overlay" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-40 bg-black/60 lg:hidden" />}
        <div className="min-w-0">
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-xl sm:px-7">
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open dashboard navigation" className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden">
                <Menu size={18} />
              </button>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">Developer workspace</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">{links.find(({ href }) => href === pathname)?.label ?? "Nexora"}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="hidden max-w-[220px] truncate text-sm text-slate-500 sm:block">{user.email}</span>
              <Link href="/dashboard/account" aria-label="Account settings" className="flex h-9 w-9 items-center justify-center rounded-full border border-blue-400/20 bg-blue-500/10 text-xs font-bold text-blue-300">
                {user.username.slice(0, 1).toUpperCase()}
              </Link>
            </div>
          </header>
          <main className="mx-auto min-h-[calc(100vh-61px)] max-w-7xl px-5 py-7 sm:px-8 sm:py-9">{children}</main>
        </div>
      </div>
    </DashboardUserContext.Provider>
  );
}
