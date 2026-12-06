import { useEffect, useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import BrandMark from "../components/common/BrandMark";
import {
  Activity,
  BarChart3,
  Bell,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FileSearch,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  User,
  X,
} from "lucide-react";

const NAV_ITEMS = {
  customer: [
    { to: "/dashboard/customer", icon: LayoutDashboard, label: "Dashboard" },
    { to: "/dashboard/customer/transactions", icon: CreditCard, label: "Transactions" },
    { to: "/dashboard/customer/disputes", icon: ClipboardList, label: "Disputes" },
    { to: "/dashboard/customer/notifications", icon: Bell, label: "Notifications" },
  ],
  analyst: [
    { to: "/dashboard/analyst", icon: LayoutDashboard, label: "Dashboard" },
    { to: "/dashboard/analyst/cases", icon: FileSearch, label: "Cases" },
    { to: "/dashboard/analyst/alerts", icon: Bell, label: "Alerts" },
    { to: "/dashboard/analyst/disputes", icon: ClipboardList, label: "Customer Disputes" },
  ],
  manager: [
    { to: "/dashboard/manager", icon: LayoutDashboard, label: "Dashboard" },
    { to: "/dashboard/manager/cases", icon: FileSearch, label: "All Cases" },
    { to: "/dashboard/manager/analytics", icon: BarChart3, label: "Analytics" },
  ],
  admin: [
    { to: "/dashboard/admin", icon: LayoutDashboard, label: "Dashboard" },
    { to: "/dashboard/admin/users", icon: User, label: "Users" },
    { to: "/dashboard/admin/rules", icon: Settings, label: "Fraud Rules" },
    { to: "/dashboard/admin/audit", icon: ClipboardList, label: "Audit Log" },
  ],
  auditor: [
    { to: "/dashboard/auditor", icon: LayoutDashboard, label: "Dashboard" },
    { to: "/dashboard/auditor/transactions", icon: CreditCard, label: "Transactions" },
    { to: "/dashboard/auditor/cases", icon: FileSearch, label: "Cases" },
    { to: "/dashboard/auditor/audit-trail", icon: ClipboardList, label: "Audit Trail" },
  ],
};

const ROLE_LABELS = {
  customer: "Customer",
  analyst: "Fraud Analyst",
  manager: "Fraud Manager",
  admin: "Administrator",
  auditor: "Auditor",
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const navItems = NAV_ITEMS[user?.role] || [];
  const [sidebarOpen, setSidebarOpen] = useState(
    () => window.matchMedia("(min-width: 1024px)").matches
  );

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const syncSidebarToViewport = (event) => setSidebarOpen(event.matches);

    desktopQuery.addEventListener("change", syncSidebarToViewport);
    return () => desktopQuery.removeEventListener("change", syncSidebarToViewport);
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [sidebarOpen]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleNavigation = () => {
    if (window.matchMedia("(max-width: 1023px)").matches) {
      setSidebarOpen(false);
    }
  };

  const initials = [user?.first_name?.[0], user?.last_name?.[0]]
    .filter(Boolean)
    .join("")
    .toUpperCase() || "U";

  return (
    <div className="theme-shell dashboard-shell flex min-h-screen bg-[#050505] text-white">
      <aside
        id="primary-sidebar"
        aria-hidden={!sidebarOpen}
        inert={!sidebarOpen}
        className={`dashboard-sidebar fixed inset-y-0 left-0 z-40 flex w-72 flex-col overflow-y-auto bg-black text-white shadow-2xl shadow-black/40 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:shadow-none ${
          sidebarOpen ? "is-open" : "is-closed"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <div className="flex min-w-0 items-center gap-3">
            <BrandMark />
            <div className="min-w-0">
              <p className="truncate text-[17px] font-semibold tracking-[-0.03em] text-white">
                FraudGuard
              </p>
              <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-white">
                Risk operations
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            aria-expanded={sidebarOpen}
            className="ml-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9de2bd]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 pb-2 pt-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Workspace
          </p>
        </div>
        <nav aria-label="Primary navigation" className="flex-1 space-y-1 px-3 py-2">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === `/dashboard/${user?.role}`}
              onClick={handleNavigation}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9de2bd] ${
                  isActive
                    ? "bg-[#1b2710] text-white"
                    : "text-slate-300 hover:bg-white/[0.07] hover:text-white"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
                  <span className="flex-1">{label}</span>
                  {isActive && <span className="h-1.5 w-1.5 rounded-full bg-[#a3e635]" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mx-4 mb-4 rounded-xl border border-white/10 bg-white/[0.04] p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#a3e635]/60 bg-[#111] text-xs font-semibold tracking-wide text-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">
                {user?.first_name} {user?.last_name}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-400">
                {ROLE_LABELS[user?.role]}
              </p>
            </div>
            <Activity className="h-4 w-4 shrink-0 text-[#a3e635]" />
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center gap-2 rounded-lg border-t border-white/10 px-1 pt-3 text-left text-xs font-medium text-slate-300 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9de2bd]"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar overlay"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-[#0b171b]/55 backdrop-blur-[2px] lg:hidden"
        />
      )}

      <main className="dashboard-main min-w-0 flex-1 overflow-x-hidden">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-white/10 bg-[#111611]/95 px-4 backdrop-blur sm:px-6">
          {!sidebarOpen && (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              aria-controls="primary-sidebar"
              aria-expanded={sidebarOpen}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-white transition hover:border-[#a3e635] hover:bg-[#1b2710] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a3e635]"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <div className="flex min-w-0 items-center gap-2 text-xs">
            <span className="font-semibold uppercase tracking-[0.12em] text-slate-500">
              FraudGuard
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            <span className="truncate text-slate-700">{ROLE_LABELS[user?.role]}</span>
          </div>
        </header>
        <div className="p-4 sm:p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
