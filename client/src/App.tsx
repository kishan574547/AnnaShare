import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Login from "./pages/Login";
import SignUp from "./pages/SignUp";
import Dashboard from "./pages/Dashboard";
import NgoVerify from "./pages/NgoVerify";
import NewPost from "./pages/NewPost";
import PostDetail from "./pages/PostDetail";
import History from "./pages/History";
import Available from "./pages/Available";
import MyClaims from "./pages/MyClaims";
import AdminNgOs from "./pages/AdminNgOs";
import AdminPosts from "./pages/AdminPosts";
import AdminImpact from "./pages/AdminImpact";
import type { Role } from "./types-shared";

function PageLoader() {
  return (
    <Layout>
      <p className="py-10 text-center text-stone-500">Loading…</p>
    </Layout>
  );
}

// Sends signed-out users to /login and users without a profile to /signup.
function RequireAuth({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === "loading") return <PageLoader />;
  if (status === "signed-out") return <Navigate to="/login" state={{ from: location }} replace />;
  if (status === "needs-profile") return <Navigate to="/signup" replace />;
  return <>{children}</>;
}

function RequireRole({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { profile } = useAuth();
  if (!profile) return <PageLoader />;
  if (!roles.includes(profile.role)) {
    return (
      <Layout>
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center">
          <h1 className="text-xl font-bold">Not allowed</h1>
          <p className="mt-2 text-stone-600">This page is for a different role.</p>
          <a href="/app" className="mt-4 inline-block text-green-700 underline">
            Go to dashboard
          </a>
        </div>
      </Layout>
    );
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout><Home /></Layout>} />
      <Route path="/login" element={<Layout><Login /></Layout>} />
      <Route path="/signup" element={<Layout><SignUp /></Layout>} />

      <Route path="/app" element={<RequireAuth><Dashboard /></RequireAuth>} />
      <Route path="/app/history" element={<RequireAuth><History /></RequireAuth>} />
      <Route path="/app/posts/new" element={<RequireAuth><RequireRole roles={["donor"]}><NewPost /></RequireRole></RequireAuth>} />
      <Route path="/app/posts/:id" element={<RequireAuth><PostDetail /></RequireAuth>} />
      <Route path="/app/available" element={<RequireAuth><RequireRole roles={["ngo", "admin"]}><Available /></RequireRole></RequireAuth>} />
      <Route path="/app/claims" element={<RequireAuth><RequireRole roles={["ngo"]}><MyClaims /></RequireRole></RequireAuth>} />
      <Route path="/app/ngo/verify" element={<RequireAuth><RequireRole roles={["ngo"]}><NgoVerify /></RequireRole></RequireAuth>} />
      <Route path="/app/admin/ngos" element={<RequireAuth><RequireRole roles={["admin"]}><AdminNgOs /></RequireRole></RequireAuth>} />
      <Route path="/app/admin/posts" element={<RequireAuth><RequireRole roles={["admin"]}><AdminPosts /></RequireRole></RequireAuth>} />
      <Route path="/app/admin/impact" element={<RequireAuth><RequireRole roles={["admin"]}><AdminImpact /></RequireRole></RequireAuth>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
