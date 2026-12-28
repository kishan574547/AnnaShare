import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function Login() {
  const { login, loginGoogle, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
      setError("Wrong email or password.");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setError(null);
    try {
      await loginGoogle();
      navigate("/app");
    } catch {
      setError("Google sign-in failed. Try again.");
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
      setError("Could not send reset email.");
    }
  }

  return (
    <div className="mx-auto max-w-sm rounded-xl border border-stone-200 bg-white p-6">
      <h1 className="text-xl font-bold">Log in</h1>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <input
          type="email" required placeholder="Email" value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-md border border-stone-300 px-3 py-2"
        />
        <input
          type="password" required placeholder="Password" minLength={6} value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-md border border-stone-300 px-3 py-2"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        {info && <p className="text-sm text-green-700">{info}</p>}
        <button
          disabled={busy}
          className="w-full rounded-md bg-green-600 py-2 font-medium text-white hover:bg-green-700 disabled:opacity-50"
        >
          {busy ? "Logging in…" : "Log in"}
        </button>
      </form>
      <button
        onClick={google}
        className="mt-3 w-full rounded-md border border-stone-300 py-2 font-medium hover:bg-stone-50"
      >
        Continue with Google
      </button>
      <div className="mt-3 flex justify-between text-sm">
        <button onClick={forgot} className="text-green-700 hover:underline">
          Forgot password?
        </button>
        <Link to="/signup" className="text-green-700 hover:underline">
          Create account
        </Link>
      </div>
    </div>
  );
}
