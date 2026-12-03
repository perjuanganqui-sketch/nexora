"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bot,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Command,
  Gauge,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings2,
  Shield,
  ScrollText,
  UsersRound,
  WalletCards,
  X,
  Bell
} from "lucide-react";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { apiRequest, AuthUser } from "../lib/api";

interface AdminAccess {
  user: AuthUser;
  can: (permission: string) => boolean;
}

const AdminAccessContext = createContext<AdminAccess | null>(null);

export function useAdminAccess() {
  return useContext(AdminAccessContext);
}

const links = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, permission: "admin.access", group: "Workspace" },
  { href: "/admin/providers", label: "Providers", icon: Bot, permission: "providers.read", group: "AI infrastructure" },
  { href: "/admin/models", label: "Models", icon: Activity, permission: "models.read", group: "AI infrastructure" },
  { href: "/admin/routing", label: "Routing", icon: Command, permission: "models.read", group: "AI infrastructure" },
  { href: "/admin/pricing", label: "Pricing", icon: CircleDollarSign, permission: "pricing.read", group: "AI infrastructure" },
  { href: "/admin/health", label: "Health monitor", icon: Gauge, permission: "providers.read", group: "AI infrastructure" },
  { href: "/admin/users", label: "Customers", icon: UsersRound, permission: "users.read", group: "Business" },
  { href: "/admin/api-keys", label: "API keys", icon: KeyRound, permission: "users.read", group: "Business" },
  { href: "/admin/usage", label: "Usage", icon: Activity, permission: "usage.read", group: "Business" },
  { href: "/admin/wallets", label: "Wallets", icon: WalletCards, permission: "wallets.read", group: "Business" },
  { href: "/admin/transactions", label: "Transactions", icon: CircleDollarSign, permission: "transactions.read", group: "Business" },
  { href: "/admin/roles", label: "Admin users", icon: Shield, permission: "admin.roles.manage", group: "System" },
  { href: "/admin/audit-logs", label: "Audit logs", icon: ScrollText, permission: "audit.read", group: "System" },
  { href: "/admin/settings", label: "Settings", icon: Settings2, permission: "settings.read", group: "System" }
];

const groups = ["Workspace", "AI infrastructure", "Business", "System"];

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "N";
}

export function AdminShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const permissions = useMemo(() => new Set(user?.permissions ?? []), [user]);
  const visibleLinks = links.filter(({ permission }) => permissions.has(permission));
  const pageLink = links.find(({ href }) => href === pathname) ??
    links.filter(({ href }) => href !== "/admin").find(({ href }) => pathname.startsWith(`${href}/`));
  const searchResults = visibleLinks.filter(({ label, group }) =>
    `${label} ${group}`.toLowerCase().includes(search.trim().toLowerCase())
  ).slice(0, 6);

  useEffect(() => {
    apiRequest<{ user: AuthUser }>("/api/auth/me")
      .then(({ user: currentUser }) => {
        if (!currentUser.permissions?.includes("admin.access")) {
          setError("Akun ini tidak memiliki akses ke Admin Panel.");
          return;
        }
        setUser(currentUser);
      })
      .catch((requestError: Error) => {
        if (requestError.message.toLowerCase().includes("authentication")) {
          router.replace("/auth/login");
          return;
        }
        setError(requestError.message);
      })
      .finally(() => setLoading(false));
  }, [router]);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleSearchShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        requestAnimationFrame(() => searchInputRef.current?.focus());
      }
      if (event.key === "Escape") setSearchOpen(false);
    }
    window.addEventListener("keydown", handleSearchShortcut);
    return () => window.removeEventListener("keydown", handleSearchShortcut);
  }, []);

  async function logout() {
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/auth/login");
    }
  }

  function navigateSearch() {
    if (searchResults[0]) {
      router.push(searchResults[0].href);
      setSearch("");
      setSearchOpen(false);
    }
  }

  if (loading) {
    return (
      <main className="admin-auth-state">
        <div role="status" className="admin-auth-state__message">Verifying administrator access…</div>
      </main>
    );
  }

  if (error || !user) {
    return (
      <main className="admin-auth-state">
        <section className="admin-auth-state__panel">
          <div className="admin-brand-mark">N</div>
          <p className="admin-eyebrow">Nexora control plane</p>
          <h1>Administrator access required</h1>
          <p role="alert">{error || "Sign in with an authorized admin account to continue."}</p>
          <Link href="/auth/login" className="admin-button admin-button--primary">Sign in</Link>
        </section>
      </main>
    );
  }

  const sidebar = (
    <aside className={`admin-sidebar ${collapsed ? "admin-sidebar--collapsed" : ""} ${mobileOpen ? "admin-sidebar--mobile-open" : ""}`}>
      <div className="admin-sidebar__brand-row">
        <Link href="/admin" className="admin-brand" aria-label="Nexora admin overview">
          <span className="admin-brand-mark">N</span>
          {!collapsed && <span><strong>NEXORA</strong><small>CONTROL PLANE</small></span>}
        </Link>
        <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close navigation" className="admin-icon-button admin-sidebar__close"><X size={17} /></button>
      </div>
      <div className="admin-workspace">
        <span className="admin-workspace__dot" />
        {!collapsed && <><span className="admin-workspace__name">Production workspace</span><ChevronDown size={13} /></>}
      </div>
      <nav aria-label="Admin navigation" className="admin-sidebar__nav">
        {groups.map((group) => {
          const groupLinks = visibleLinks.filter((item) => item.group === group);
          if (!groupLinks.length) return null;
          return (
            <section key={group} className="admin-nav-group">
              {!collapsed && <p className="admin-nav-group__label">{group}</p>}
              {groupLinks.map(({ href, label, icon: Icon }) => {
                const active = pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));
                return (
                  <Link key={href} href={href} title={collapsed ? label : undefined} aria-current={active ? "page" : undefined} className={`admin-nav-link ${active ? "is-active" : ""}`}>
                    <Icon size={16} strokeWidth={1.8} />
                    {!collapsed && <span>{label}</span>}
                    {collapsed && <span className="admin-sr-only">{label}</span>}
                  </Link>
                );
              })}
            </section>
          );
        })}
      </nav>
      <div className="admin-sidebar__footer">
        <Link href="/" aria-label="Back to website" title={collapsed ? "Back to website" : undefined} className="admin-nav-link"><ChevronLeft size={16} /><span>Back to website</span></Link>
        <div className="admin-sidebar__user">
          <span className="admin-avatar">{initials(user.username)}</span>
          {!collapsed && <span className="admin-sidebar__user-copy"><strong>{user.username}</strong><small>{user.roleNames?.[0] ?? "Administrator"}</small></span>}
        </div>
        <button type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="admin-sidebar__collapse">
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          {!collapsed && <span>Collapse sidebar</span>}
        </button>
      </div>
    </aside>
  );

  const can = (permission: string) => permissions.has(permission);
  const pageAllowed = !pageLink || can(pageLink.permission);

  return (
    <AdminAccessContext.Provider value={{ user, can }}>
      <div className={`admin-shell ${collapsed ? "admin-shell--collapsed" : ""}`}>
        {sidebar}
        {mobileOpen && <button type="button" aria-label="Close navigation overlay" onClick={() => setMobileOpen(false)} className="admin-mobile-overlay" />}
        <div className="admin-shell__main">
          <header className="admin-topbar">
            <div className="admin-topbar__leading">
              <button type="button" onClick={() => { setCollapsed(false); setMobileOpen(true); }} aria-label="Open navigation" className="admin-icon-button admin-mobile-menu"><Menu size={18} /></button>
              <div className="admin-breadcrumbs"><Link href="/admin">Workspace</Link><span>/</span><strong>{pageLink?.label ?? "Admin"}</strong></div>
            </div>
            <div className="admin-topbar__actions">
              <div className={`admin-global-search ${searchOpen ? "is-open" : ""}`}>
                <Search size={15} aria-hidden="true" />
                <button type="button" className="admin-search-toggle" aria-label="Open admin page search" onClick={() => { setSearchOpen(true); requestAnimationFrame(() => searchInputRef.current?.focus()); }}><Search size={15} /></button>
                <input
                  ref={searchInputRef}
                  aria-label="Search admin pages"
                  placeholder="Search pages"
                  value={search}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(event) => setSearch(event.target.value)}
                  onKeyDown={(event) => { if (event.key === "Enter") navigateSearch(); if (event.key === "Escape") setSearchOpen(false); }}
                />
                <kbd>Ctrl K</kbd>
                {searchOpen && search && (
                  <div className="admin-search-results">
                    {searchResults.length ? searchResults.map((item) => <Link key={item.href} href={item.href} onClick={() => { setSearch(""); setSearchOpen(false); }}><span>{item.label}</span><small>{item.group}</small></Link>) : <p>No matching pages</p>}
                  </div>
                )}
              </div>
              {searchOpen && <button aria-label="Close search results" className="admin-search-dismiss" onClick={() => setSearchOpen(false)} />}
              {can("audit.read") && <Link href="/admin/audit-logs" aria-label="View administrative activity" title="Administrative activity" className="admin-icon-button"><Bell size={16} /></Link>}
              <div className="admin-profile">
                <button type="button" aria-expanded={profileOpen} onClick={() => setProfileOpen((value) => !value)} className="admin-profile__trigger">
                  <span className="admin-avatar">{initials(user.username)}</span>
                  <span className="admin-profile__copy"><strong>{user.username}</strong><small>{user.roleNames?.[0] ?? "Administrator"}</small></span>
                  <ChevronDown size={14} />
                </button>
                {profileOpen && <div className="admin-profile__menu"><Link href="/admin/settings" onClick={() => setProfileOpen(false)}>Account settings</Link><button type="button" onClick={() => void logout()}><LogOut size={14} /> Sign out</button></div>}
              </div>
            </div>
          </header>
          <main className="admin-main">
            <div className="admin-main__content" key={pathname}>
              {pageAllowed ? children : (
                <section className="admin-access-denied">
                  <Shield size={20} />
                  <h1>Permission required</h1>
                  <p>Your administrator role does not have permission to view this section.</p>
                </section>
              )}
            </div>
          </main>
        </div>
      </div>
    </AdminAccessContext.Provider>
  );
}
