import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { SmoothScrollProvider } from './components/SmoothScroll.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { ModulesPage } from './pages/ModulesPage.jsx';
import { ModuleDetailPage } from './pages/ModuleDetailPage.jsx';
import { UseCasesPage } from './pages/UseCasesPage.jsx';
import { UseCaseDetailPage } from './pages/UseCaseDetailPage.jsx';
import { HowItWorksPage } from './pages/HowItWorksPage.jsx';
import { PricingPage } from './pages/PricingPage.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { AppShell } from './components/AppShell.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { StudioPage } from './pages/StudioPage.jsx';
import { SourcesPage } from './pages/SourcesPage.jsx';
import { ClipsPage } from './pages/ClipsPage.jsx';
import { HistoryPage } from './pages/HistoryPage.jsx';
import { WorkspacesPage } from './pages/WorkspacesPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--muted)' }}>
        Loading...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <SmoothScrollProvider>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/modules" element={<ModulesPage />} />
            <Route path="/modules/:slug" element={<ModuleDetailPage />} />
            <Route path="/use-cases" element={<UseCasesPage />} />
            <Route path="/use-cases/:slug" element={<UseCaseDetailPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/signup" element={<AuthPage mode="signup" />} />
            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="studio" element={<StudioPage />} />
              <Route path="sources" element={<SourcesPage />} />
              <Route path="clips" element={<ClipsPage />} />
              <Route path="history" element={<HistoryPage />} />
              <Route path="workspaces" element={<WorkspacesPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </SmoothScrollProvider>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
