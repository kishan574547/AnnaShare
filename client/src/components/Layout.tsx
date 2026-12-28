import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  PlusCircle,
  History,
  Store,
  HandHeart,
  ClipboardCheck,
  ShieldCheck,
  ListChecks,
  BarChart3,
  LogOut,
  Leaf,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import BackButton from "./BackButton";
import type { Role } from "../types-shared";

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV: Record<Role, NavItem[]> = {
  donor: [
    { to: "/app", label: "Dashboard", icon: LayoutDashboard },
    { to: "/app/posts/new", label: "New post", icon: PlusCircle },
    { to: "/app/history", label: "History", icon: History },
  ],
  ngo: [
    { to: "/app", label: "Dashboard", icon: LayoutDashboard },
    { to: "/app/available", label: "Available food", icon: Store },
    { to: "/app/claims", label: "My claims", icon: HandHeart },
    { to: "/app/ngo/verify", label: "Verification", icon: ClipboardCheck },
  ],
  admin: [
    { to: "/app", label: "Dashboard", icon: LayoutDashboard },
    { to: "/app/admin/ngos", label: "NGO approvals", icon: ShieldCheck },
    { to: "/app/admin/posts", label: "All posts", icon: ListChecks },
    { to: "/app/admin/impact", label: "Impact", icon: BarChart3 },
  ],
};

function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2 font-display text-xl font-bold">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-turmeric text-leaf-deep">
        <Leaf className="h-5 w-5" />
      </span>
      <span className={light ? "text-cream" : "text-leaf"}>AnnaShare</span>
    </Link>
  );
}

function SignOutButton({ className = "" }: { className?: string }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  return (
    <button
      onClick={async () => {
        await logout();
        navigate("/");
      }}
      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-ink-soft transition hover:bg-leaf/5 hover:text-leaf ${className}`}
    >
      <LogOut className="h-4 w-4" /> Log out
    </button>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const { status, profile } = useAuth();
  const { pathname } = useLocation();
  const isApp = pathname.startsWith("/app") && status === "ready" && profile;

  // Public pages: simple top bar. On the home page it floats over the dark hero.
  const isHome = pathname === "/";
  if (!isApp) {
    return (
      <div className="flex min-h-screen flex-col bg-cream text-ink">
        <header
          className={
            isHome
              ? "absolute inset-x-0 top-0 z-40"
              : "sticky top-0 z-40 border-b border-leaf/10 bg-cream/90 backdrop-blur"
          }
        >
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
            <Logo light={isHome} />
            <nav className="flex items-center gap-2 text-sm">
              {status === "ready" ? (
                <Link
                  to="/app"
                  className={
                    isHome
                      ? "rounded-lg bg-turmeric px-4 py-2 font-semibold text-leaf-deep transition hover:bg-amber-400"
                      : "rounded-lg bg-leaf px-4 py-2 font-semibold text-cream transition hover:bg-leaf-dark"
                  }
                >
                  Dashboard
                </Link>
              ) : status === "signed-out" ? (
                <>
                  <Link
                    to="/login"
                    className={`rounded-lg px-3 py-2 font-medium ${
                      isHome ? "text-emerald-100/80 hover:text-cream" : "text-ink-soft hover:text-leaf"
                    }`}
                  >
                    Log in
                  </Link>
                  <Link
                    to="/signup"
                    className={
                      isHome
                        ? "rounded-lg bg-turmeric px-4 py-2 font-semibold text-leaf-deep transition hover:bg-amber-400"
                        : "rounded-lg bg-leaf px-4 py-2 font-semibold text-cream transition hover:bg-leaf-dark"
                    }
                  >
                    Get started
                  </Link>
                </>
              ) : null}
            </nav>
          </div>
        </header>
        <main className={isHome ? "flex-1" : "mx-auto w-full max-w-6xl flex-1 px-4 py-8"}>
          {children}
        </main>
        <footer className="border-t border-leaf/10 py-6 text-center text-sm text-ink-soft">
          AnnaShare — surplus food, shared before it spoils.
        </footer>
      </div>
    );
  }

  // App pages: sidebar on desktop, bottom tabs on phones.
  const items = NAV[profile!.role];
  const mobileItems = items.slice(0, 4);
  return (
    <div className="min-h-screen bg-cream text-ink">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-leaf/10 bg-white md:flex">
        <div className="px-5 pb-4 pt-6">
          <Logo />
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/app"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? "bg-fresh/10 text-leaf" : "text-ink-soft hover:bg-cream hover:text-leaf"
                }`
              }
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-leaf/10 p-3">
          <SignOutButton />
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-leaf/10 bg-cream/90 px-4 backdrop-blur md:hidden">
        <Logo />
        <SignOutButton className="px-2 py-1.5 text-xs" />
      </header>

      <main className="px-4 pb-24 pt-6 md:ml-60 md:px-8 md:pb-10 md:pt-8">
        <div className="mx-auto max-w-5xl">
          {/* Back button on every app page except the main dashboard */}
          {pathname !== "/app" && (
            <div className="mb-3 -ml-2">
              <BackButton />
            </div>
          )}
          {children}
        </div>
      </main>

      {/* Mobile bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-leaf/10 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {mobileItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/app"}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
                isActive ? "text-leaf" : "text-ink-soft"
              }`
            }
          >
            <item.icon className="h-5 w-5" />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
