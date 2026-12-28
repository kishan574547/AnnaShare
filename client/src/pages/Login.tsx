import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { Mail, Eye, EyeOff, LogIn } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import AuthSplit from "../components/AuthSplit";
import { Button, Input, Alert } from "../components/ui";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l-.02.15 3.5 2.7.24.02c2.2-2 3.5-5 3.5-8.8z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.8-2.9c-1 .7-2.4 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5l-.14.01-3.6 2.8-.05.13C3.4 21.3 7.4 24 12 24z" />
      <path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-.01-.16-3.7-2.9-.12.06C.4 8.3 0 10.1 0 12s.4 3.7 1.2 5.4l4-3z" />
      <path fill="#EA4335" d="M12 4.6c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.2 15.2 0 12 0 7.4 0 3.4 2.7 1.2 6.6l4 3c1-2.9 3.7-5 6.8-5z" />
    </svg>
  );
}

export default function Login() {
  const { login, loginGoogle, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email, password);
      navigate("/app");
    } catch {
      setError("Wrong email or password. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setError(null);
    setBusy(true);
    try {
      await loginGoogle();
      navigate("/app");
    } catch {
      setError("Google sign-in failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function forgot() {
    setError(null);
    setInfo(null);
    if (!email) return setError("Enter your email first, then tap Forgot password.");
    try {
      await resetPassword(email);
      setInfo("Password reset email sent — check your inbox.");
    } catch {
      setError("Could not send reset email. Try again later.");
    }
  }

  return (
    <AuthSplit heading="Welcome back" subheading="Log in to share or collect surplus food.">
      <form onSubmit={submit} className="space-y-4">
        <Input
          label="Email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <div className="relative">
          <Input
            label="Password"
            type={showPw ? "text" : "password"}
            required
            autoComplete="current-password"
            placeholder="Your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="pr-11"
          />
          <button
            type="button"
            onClick={() => setShowPw((s) => !s)}
            className="absolute bottom-3.5 right-3.5 text-ink-soft/60 transition hover:text-leaf"
            aria-label={showPw ? "Hide password" : "Show password"}
          >
            {showPw ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </div>

        {error && <Alert tone="error">{error}</Alert>}
        {info && <Alert tone="success">{info}</Alert>}

        <Button type="submit" disabled={busy} className="w-full py-3">
          {busy ? "Logging in…" : (<><LogIn className="h-4 w-4" /> Log in</>)}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-ink-soft">
        <span className="h-px flex-1 bg-leaf/10" /> or <span className="h-px flex-1 bg-leaf/10" />
      </div>

      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={google}
        disabled={busy}
        className="flex w-full items-center justify-center gap-3 rounded-xl border-2 border-leaf/15 bg-white px-5 py-3 font-display font-bold text-ink transition hover:border-fresh/40 hover:bg-fresh/5 disabled:opacity-50"
      >
        <GoogleIcon /> Continue with Google
      </motion.button>

      <div className="mt-5 flex items-center justify-between text-sm">
        <button onClick={forgot} className="font-semibold text-fresh transition hover:text-leaf">
          Forgot password?
        </button>
        <Link to="/signup" className="font-semibold text-fresh transition hover:text-leaf">
          Create account
        </Link>
      </div>
      <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-ink-soft/70">
        <Mail className="h-3.5 w-3.5" /> We never store your password — Firebase Auth handles it.
      </p>
    </AuthSplit>
  );
}
