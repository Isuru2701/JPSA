import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuthStore } from "./stores";
import { Layout } from "./components/Layout";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { ResetPasswordPage } from "./pages/ResetPasswordPage";
import { DashboardPage } from "./pages/DashboardPage";
import { PresentAuthoringPage } from "./pages/PresentAuthoringPage";
import { PastAuthoringPage } from "./pages/PastAuthoringPage";
import { FutureAuthoringPage } from "./pages/FutureAuthoringPage";
import { SettingsPage } from "./pages/SettingsPage";
import { LifeNarrativePage } from "./pages/LifeNarrativePage";

/** Shows a minimal full-screen loading state while session status resolves. */
function SessionLoading() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <p className="text-sm text-muted">Checking your session…</p>
    </div>
  );
}

/** Redirects authenticated users away from login and registration screens. */
function PublicRoute({ children }: { children: React.ReactNode }) {
  const ready = useAuthStore((s) => s.ready);
  const user = useAuthStore((s) => s.user);
  if (!ready) return <SessionLoading />;
  if (user) return <Navigate to="/app" replace />;
  return <>{children}</>;
}

/** Guards protected routes until the session is known. */
function PrivateRoute({ children }: { children: React.ReactNode }) {
  const ready = useAuthStore((s) => s.ready);
  const user = useAuthStore((s) => s.user);
  if (!ready) return <SessionLoading />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  const bootstrap = useAuthStore((s) => s.fetchMe);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <RegisterPage />
          </PublicRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicRoute>
            <ForgotPasswordPage />
          </PublicRoute>
        }
      />
      <Route
        path="/reset-password"
        element={
          <PublicRoute>
            <ResetPasswordPage />
          </PublicRoute>
        }
      />
      {/* Legacy top-level programme URLs — preserved so existing bookmarks still resolve. */}
      <Route path="/ocean/*" element={<Navigate to="/app/present" replace />} />
      <Route path="/faults" element={<Navigate to="/app/present" replace />} />
      <Route path="/virtues" element={<Navigate to="/app/present" replace />} />
      <Route
        path="/app"
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="present" element={<PresentAuthoringPage />} />
        <Route path="past" element={<PastAuthoringPage />} />
        <Route path="future" element={<FutureAuthoringPage />} />
        <Route path="narrative" element={<LifeNarrativePage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
