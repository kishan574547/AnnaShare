import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Eye, EyeOff, ArrowRight, ArrowLeft, Check, Store, HandHeart } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import AuthSplit from "../components/AuthSplit";
import { Button, Input, Alert } from "../components/ui";
import { BoxArt, HandsArt } from "../components/Illustrations";

type RoleChoice = "donor" | "ngo" | null;
type Step = "account" | "role" | "profile";

const stepVariants = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -24 },
};

function RoleCard({
  selected,
  onClick,
  icon: Icon,
  art,
  title,
  body,
}: {
  selected: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  art: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -6, rotateX: 4 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      className={`relative rounded-3xl border-2 p-5 text-left transition-colors ${
        selected ? "border-turmeric bg-turmeric/5" : "border-leaf/10 bg-white hover:border-fresh/40"
      }`}
      style={{ transformStyle: "preserve-3d" }}
    >
      {selected && (
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-turmeric text-leaf-deep"
        >
          <Check className="h-4 w-4" strokeWidth={3} />
        </motion.span>
      )}
      <div className="w-28">{art}</div>
      <div className="mt-2 flex items-center gap-2 font-display text-lg font-bold text-ink">
        <Icon className="h-5 w-5 text-fresh" /> {title}
      </div>
      <p className="mt-1 text-xs leading-relaxed text-ink-soft">{body}</p>
    </motion.button>
  );
}

export default function SignUp() {
  const { signup, loginGoogle, createProfile, status, profile } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [step, setStep] = useState<Step>("account");
  const [role, setRole] = useState<RoleChoice>(
    params.get("role") === "ngo" ? "ngo" : params.get("role") === "donor" ? "donor" : null
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Already signed in but no profile (e.g. came via Google) → skip to role step.
  const effectiveStep: Step = status === "needs-profile" ? "role" : step;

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
    setBusy(true);
    try {
      await loginGoogle();
    } catch {
      setError("Google sign-up failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function pickRole(r: Exclude<RoleChoice, null>) {
    setRole(r);
    setStep("profile");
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

  const stepTitle =
    effectiveStep === "account" ? "Create your account" :
    effectiveStep === "role" ? "Who are you joining as?" :
    "Almost done — your profile";
  const stepSub =
    effectiveStep === "account" ? "Free for donors and verified NGOs." :
    effectiveStep === "role" ? "Pick the role that fits you." :
    role === "ngo" ? "Tell us about your organisation." : "Tell donors where to find you.";

  return (
    <AuthSplit heading={stepTitle} subheading={stepSub}>
      {/* Step indicator */}
      <div className="mb-6 flex items-center gap-2">
        {(["account", "role", "profile"] as Step[]).map((s, i) => {
          const order = ["account", "role", "profile"];
          const active = order.indexOf(effectiveStep) >= i;
          return (
            <div key={s} className="flex flex-1 items-center gap-2">
              <span
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  active ? "bg-fresh" : "bg-leaf/10"
                }`}
              />
            </div>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {effectiveStep === "account" && (
          <motion.div key="account" {...stepVariants} transition={{ duration: 0.22 }}>
            <form onSubmit={submitAccount} className="space-y-4">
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
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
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
              <Button type="submit" disabled={busy} className="w-full py-3">
                {busy ? "Creating…" : <>Continue <ArrowRight className="h-4 w-4" /></>}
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
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
                <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l-.02.15 3.5 2.7.24.02c2.2-2 3.5-5 3.5-8.8z" />
                <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.8-2.9c-1 .7-2.4 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5l-.14.01-3.6 2.8-.05.13C3.4 21.3 7.4 24 12 24z" />
                <path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-.01-.16-3.7-2.9-.12.06C.4 8.3 0 10.1 0 12s.4 3.7 1.2 5.4l4-3z" />
                <path fill="#EA4335" d="M12 4.6c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.2 15.2 0 12 0 7.4 0 3.4 2.7 1.2 6.6l4 3c1-2.9 3.7-5 6.8-5z" />
              </svg>
              Continue with Google
            </motion.button>
            <p className="mt-4 text-center text-sm text-ink-soft">
              Already have an account?{" "}
              <Link to="/login" className="font-semibold text-fresh hover:text-leaf">Log in</Link>
            </p>
          </motion.div>
        )}

        {effectiveStep === "role" && (
          <motion.div key="role" {...stepVariants} transition={{ duration: 0.22 }}>
            <div className="grid grid-cols-1 gap-4 [perspective:900px] sm:grid-cols-2">
              <RoleCard
                selected={role === "donor"}
                onClick={() => pickRole("donor")}
                icon={Store}
                art={<BoxArt className="w-full" />}
                title="Donor"
                body="Hostel, hall or restaurant with surplus food to share."
              />
              <RoleCard
                selected={role === "ngo"}
                onClick={() => pickRole("ngo")}
                icon={HandHeart}
                art={<HandsArt className="w-full" />}
                title="NGO"
                body="Shelter or organisation that collects and distributes food."
              />
            </div>
            <button
              onClick={() => setStep("account")}
              className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-soft hover:text-leaf"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
          </motion.div>
        )}

        {effectiveStep === "profile" && role && (
          <motion.div key="profile" {...stepVariants} transition={{ duration: 0.22 }}>
            <form onSubmit={submitProfile} className="space-y-4">
              <div className="flex items-center gap-2 rounded-xl bg-fresh/5 px-4 py-2.5 text-sm font-semibold text-fresh">
                {role === "donor" ? <Store className="h-4 w-4" /> : <HandHeart className="h-4 w-4" />}
                Joining as {role === "donor" ? "Donor" : "NGO"}
              </div>
              <Input
                label="Full name"
                required
                autoComplete="name"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Input
                label="Phone number"
                type="tel"
                autoComplete="tel"
                placeholder="+91 …"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              {role === "donor" && (
                <Input
                  label="Address (pickup area)"
                  placeholder="Street, area, city"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              )}
              {role === "ngo" && (
                <Alert tone="info">
                  After sign-up you'll submit organisation details for admin verification
                  before you can claim food.
                </Alert>
              )}
              {error && <Alert tone="error">{error}</Alert>}
              <div className="flex gap-3">
                <Button type="button" variant="outline" onClick={() => setStep("role")}>
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
                <Button type="submit" disabled={busy} className="flex-1 py-3">
                  {busy ? "Saving…" : <>Finish sign-up <ArrowRight className="h-4 w-4" /></>}
                </Button>
              </div>
            </form>
            {profile && (
              <p className="mt-3 text-center text-xs text-ink-soft/70">Signed in as {profile.role}.</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </AuthSplit>
  );
}
