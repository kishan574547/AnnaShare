// Auth context — one place that knows "who is signed in and what's their role".
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendPasswordResetEmail,
  type User,
} from "firebase/auth";
import { auth, googleProvider } from "../lib/firebase";
import { api, ApiError } from "../lib/api";

export interface Profile {
  uid: string;
  role: "donor" | "ngo" | "admin";
  name?: string;
  phone?: string;
  address?: string;
}

type Status = "loading" | "signed-out" | "needs-profile" | "ready";

interface AuthState {
  status: Status;
  user: User | null;
  profile: Profile | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<User>;
  loginGoogle: () => Promise<void>;
  createProfile: (role: "donor" | "ngo", details: { name?: string; phone?: string; address?: string }) => Promise<void>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  async function loadProfile() {
    try {
      const p = await api<Profile>("/api/me");
      setProfile(p);
      setStatus("ready");
    } catch (e) {
      if (e instanceof ApiError && e.code === "NO_PROFILE") {
        setProfile(null);
        setStatus("needs-profile");
      } else {
        // Network down etc. — treat as signed-in but profile unknown.
        setProfile(null);
        setStatus("needs-profile");
      }
    }
  }

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) {
        setProfile(null);
        setStatus("signed-out");
      } else {
        setStatus("loading");
        void loadProfile();
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value: AuthState = {
    status,
    user,
    profile,

    async login(email, password) {
      await signInWithEmailAndPassword(auth, email, password);
    },

    async signup(email, password) {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      return cred.user;
    },

    async loginGoogle() {
      await signInWithPopup(auth, googleProvider);
    },

    async createProfile(role, details) {
      const p = await api<Profile>("/api/me", { method: "POST", body: { role, ...details } });
      setProfile(p);
      setStatus("ready");
    },

    async refreshProfile() {
      await loadProfile();
    },

    async logout() {
      await signOut(auth);
    },

    async resetPassword(email) {
      await sendPasswordResetEmail(auth, email);
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
