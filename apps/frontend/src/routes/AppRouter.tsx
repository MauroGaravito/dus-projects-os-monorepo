import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { getToken } from "../auth/auth.store";
import { AppLayout } from "../components/AppLayout";
import { BuildWorkspace } from "../pages/BuildWorkspace";
import { LoginPage } from "../pages/LoginPage";
import { ProjectDetail } from "../pages/ProjectDetail";
import { ProjectsList } from "../pages/ProjectsList";

export function AppRouter() {
  const [token, setToken] = useState<string | null>(getToken());

  useEffect(() => {
    const handleTokenChange = () => setToken(getToken());
    window.addEventListener("storage", handleTokenChange);
    window.addEventListener("auth-token-changed", handleTokenChange);
    return () => {
      window.removeEventListener("storage", handleTokenChange);
      window.removeEventListener("auth-token-changed", handleTokenChange);
    };
  }, []);

  if (!token) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/projects" replace />} />
          <Route path="/login" element={<Navigate to="/projects" replace />} />
          <Route path="/projects" element={<ProjectsList />} />
          <Route path="/projects/:id" element={<ProjectDetail />} />
          <Route path="/projects/:id/build" element={<BuildWorkspace />} />
          <Route path="*" element={<Navigate to="/projects" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
