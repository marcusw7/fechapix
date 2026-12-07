import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppShell } from './components/AppShell';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProposalBuilderPage } from './pages/ProposalBuilderPage';
import { PublicProposalPage } from './pages/PublicProposalPage';
import { PlaybookPage } from './pages/PlaybookPage';
import { SettingsPage } from './pages/SettingsPage';

function ProtectedApp({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center text-sm">
        Carregando FechaPix...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/entrar" replace />;
  }
  return <AppShell>{children}</AppShell>;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/entrar" element={<AuthPage />} />
          <Route path="/p/:slug" element={<PublicProposalPage />} />

          <Route
            path="/app"
            element={
              <ProtectedApp>
                <DashboardPage />
              </ProtectedApp>
            }
          />
          <Route
            path="/app/nova"
            element={
              <ProtectedApp>
                <ProposalBuilderPage />
              </ProtectedApp>
            }
          />
          <Route
            path="/app/editar/:id"
            element={
              <ProtectedApp>
                <ProposalBuilderPage />
              </ProtectedApp>
            }
          />
          <Route
            path="/app/playbook"
            element={
              <ProtectedApp>
                <PlaybookPage />
              </ProtectedApp>
            }
          />
          <Route
            path="/app/configuracoes"
            element={
              <ProtectedApp>
                <SettingsPage />
              </ProtectedApp>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
