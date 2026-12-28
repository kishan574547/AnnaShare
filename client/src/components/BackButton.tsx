import { useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "../auth/AuthContext";

// Fallback destination when the page was opened directly (no in-app history).
function fallbackFor(pathname: string, role?: string): string {
  if (pathname.startsWith("/app/admin")) return "/app/admin/impact";
  if (pathname.startsWith("/app/posts/new")) return "/app";
  if (pathname.startsWith("/app/posts/")) return role === "ngo" ? "/app/available" : "/app";
  if (pathname.startsWith("/app/available") || pathname.startsWith("/app/claims") || pathname.startsWith("/app/ngo"))
    return "/app";
  if (pathname.startsWith("/app/history")) return "/app";
  return role ? "/app" : "/";
}

export default function BackButton({ className = "" }: { className?: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile } = useAuth();

  const goBack = () => {
    // location.key === "default" means direct load / new tab — no in-app history.
    if (location.key !== "default") {
      navigate(-1);
    } else {
      navigate(fallbackFor(location.pathname, profile?.role));
    }
  };

  return (
    <button
      onClick={goBack}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-ink-soft transition hover:bg-leaf/5 hover:text-leaf ${className}`}
      aria-label="Go back"
    >
      <ArrowLeft className="h-4 w-4" /> Back
    </button>
  );
}
