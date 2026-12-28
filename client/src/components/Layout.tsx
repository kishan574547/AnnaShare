import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function Layout({ children }: { children: React.ReactNode }) {
  const { status, profile, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link to="/" className="text-lg font-bold text-green-700">
            AnnaShare
          </Link>
          <nav className="flex items-center gap-3 text-sm">
            {status === "ready" && profile ? (
              <>
                <Link to="/app" className="text-stone-600 hover:text-green-700">
                  Dashboard
                </Link>
                <button
                  onClick={async () => {
                    await logout();
                    navigate("/");
                  }}
                  className="rounded-md border border-stone-300 px-3 py-1.5 hover:bg-stone-100"
                >
                  Log out
                </button>
              </>
            ) : status === "signed-out" ? (
              <Link
                to="/login"
                className="rounded-md bg-green-600 px-3 py-1.5 font-medium text-white hover:bg-green-700"
              >
                Log in
              </Link>
            ) : null}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
