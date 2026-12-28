import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

type RoleChoice = "donor" | "ngo" | null;

export default function SignUp() {
  const { signup, loginGoogle, createProfile, status, profile } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [step, setStep] = useState<"account" | "role">("account");
  const [role, setRole] = useState<RoleChoice>(
    params.get("role") === "ngo" ? "ngo" : params.get("role") === "donor" ? "donor" : null
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Already signed in but no profile (e.g. came via Google) → skip to role step.
  const effectiveStep = status === "needs-profile" ? "role" : step;

  async function submitAccount(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signup(email, password);
      setStep("role");
    } catch {
      setError("Could not create account — email may already be in use.");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setError(null);
    try {
      await loginGoogle(); // lands on role step via status === 'needs-profile'
    } catch {
      setError("Google sign-up failed. Try again.");
    }
  }

  async function submitProfile(e: FormEvent) {
    e.preventDefault();
    if (!role) return setError("Pick Donor or NGO first.");
    setError(null);
    setBusy(true);
    try {
      await createProfile(role, {
        name: name || undefined,
        phone: phone || undefined,
        address: role === "donor" ? address || undefined : undefined,
      });
      navigate("/app");
    } catch {
      setError("Could not save profile. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (effectiveStep === "account") {
    return (
      <div className="mx-auto max-w-sm rounded-xl border border-stone-200 bg-white p-6">
        <h1 className="text-xl font-bold">Create account</h1>
        <form onSubmit={submitAccount} className="mt-4 space-y-3">
          <input type="email" required placeholder="Email" value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-stone-300 px-3 py-2" />
          <input type="password" required placeholder="Password (min 6 chars)" minLength={6} value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-stone-300 px-3 py-2" />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button disabled={busy}
            className="w-full rounded-md bg-green-600 py-2 font-medium text-white hover:bg-green-700 disabled:opacity-50">
            {busy ? "Creating…" : "Continue"}
          </button>
        </form>
        <button onClick={google}
          className="mt-3 w-full rounded-md border border-stone-300 py-2 font-medium hover:bg-stone-50">
          Continue with Google
        </button>
        <p className="mt-3 text-center text-sm">
          Already have an account?{" "}
          <Link to="/login" className="text-green-700 hover:underline">Log in</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md rounded-xl border border-stone-200 bg-white p-6">
      <h1 className="text-xl font-bold">Who are you joining as?</h1>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {(
          [
            ["donor", "Donor", "Hostel, hall or restaurant with surplus food"],
            ["ngo", "NGO", "Shelter or organisation that collects and distributes food"],
          ] as const
        ).map(([value, title, body]) => (
          <button
            key={value}
            onClick={() => setRole(value)}
            className={`rounded-xl border-2 p-4 text-left transition ${
              role === value
                ? "border-green-600 bg-green-50"
                : "border-stone-200 hover:border-green-300"
            }`}
          >
            <div className="font-semibold">{title}</div>
            <div className="mt-1 text-xs text-stone-600">{body}</div>
          </button>
        ))}
      </div>

      <form onSubmit={submitProfile} className="mt-4 space-y-3">
        <input required placeholder="Full name" value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-md border border-stone-300 px-3 py-2" />
        <input type="tel" placeholder="Phone number" value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full rounded-md border border-stone-300 px-3 py-2" />
        {role === "donor" && (
          <input placeholder="Address (pickup area)" value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-md border border-stone-300 px-3 py-2" />
        )}
        {role === "ngo" && (
          <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">
            After signing up you'll submit your organisation details for admin
            verification before you can claim food.
          </p>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={busy || !role}
          className="w-full rounded-md bg-green-600 py-2 font-medium text-white hover:bg-green-700 disabled:opacity-50">
          {busy ? "Saving…" : "Finish sign-up"}
        </button>
      </form>
      {profile && (
        <p className="mt-2 text-xs text-stone-500">Signed in as {profile.role}.</p>
      )}
    </div>
  );
}
