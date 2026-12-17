import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Navigate,
} from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { useCategories } from './hooks/useCategories';
import { createTransaction } from './services/transactionService';
import { resendVerificationEmail } from './services/authService';
import Login from './pages/Login';
import AuthAction from './pages/AuthAction';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Categories from './pages/Categories';
import Button from './components/Button';
import Modal from './components/Modal';
import Icon from './components/Icon';
import ThemeSwitch from './components/ThemeSwitch';

// Componente que protege rotas privadas, exibe AppBar com tema claro/escuro e privacidade, barra inferior mobile e modal rápido
function ProtectedLayout({ children }) {
  const { user, loading, logout } = useAuth();
  const { categories } = useCategories();
  const [quickModalOpen, setQuickModalOpen] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [verificationDismissed, setVerificationDismissed] = useState(false);

  // Modo Privacidade (Olhinho): salva preferência no navegador para ocultar valores (R$ ••••)
  const [privacyMode, setPrivacyMode] = useState(() => {
    try {
      return localStorage.getItem('orgganizi_privacy_mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('orgganizi_privacy_mode', String(privacyMode));
    } catch {
      // ignora erro de storage privado
    }
  }, [privacyMode]);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="auth-logo-badge">
          <img
            src="/orgganizi-simbolo-branco.svg"
            alt="Logo orgganizi"
            className="logo-img-lg"
          />
        </div>
        <div className="loading-spinner" />
        <p>Carregando suas informações no orgganizi...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const firstName =
    user.displayName?.split(' ')[0] || user.email?.split('@')[0] || 'Minha Conta';

  async function handleQuickSaveTransaction(formData) {
    await createTransaction(user.uid, formData);
  }

  async function handleResendVerification() {
    try {
      await resendVerificationEmail(user);
      setVerificationSent(true);
    } catch (err) {
      console.warn('Erro ao reenviar verificação:', err);
    }
  }

  const isPasswordProvider = user.providerData?.some(
    (p) => p.providerId === 'password'
  );
  const showVerifyBanner =
    isPasswordProvider && !user.emailVerified && !verificationDismissed;

  return (
    <div className={`app-shell ${privacyMode ? 'privacy-mode' : ''}`}>
      <header className="top-navbar">
        <div className="top-navbar-inner">
          <div className="brand-group">
            <span className="brand-badge">
              <img
                src="/orgganizi-simbolo-branco.svg"
                alt="Logo orgganizi"
                className="logo-img-sm"
              />
            </span>
            <span className="brand-name">orgganizi</span>
          </div>

          {/* Navegação principal no Desktop (no celular fica na barra inferior fixa) */}
          <nav className="nav-links desktop-only-nav" aria-label="Menu principal">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon name="fa-chart-pie" className="nav-item-icon" /> Visão Geral
            </NavLink>
            <NavLink
              to="/lancamentos"
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon name="fa-receipt" className="nav-item-icon" /> Lançamentos
            </NavLink>
            <NavLink
              to="/categorias"
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon name="fa-tags" className="nav-item-icon" /> Categorias
            </NavLink>
          </nav>

          <div className="user-actions">
            {/* Interruptor fixo Sol / Lua sem texto */}
            <ThemeSwitch />

            {/* Botão de Modo Privacidade (Olhinho) com tamanho fixo para não desalinhar o AppBar */}
            <button
              type="button"
              className={`appbar-icon-btn ${privacyMode ? 'active' : ''}`}
              onClick={() => setPrivacyMode((prev) => !prev)}
              aria-label={privacyMode ? 'Mostrar valores' : 'Ocultar valores'}
              title={
                privacyMode
                  ? 'Modo Privacidade ativo (clique para mostrar os valores)'
                  : 'Ocultar valores em R$ na tela'
              }
            >
              <Icon name={privacyMode ? 'fa-eye-slash' : 'fa-eye'} />
            </button>

            <span className="user-greeting" title={user.email || ''}>
              {firstName}
            </span>

            <button
              type="button"
              className="appbar-logout-btn"
              onClick={logout}
              title="Sair da conta"
              aria-label="Sair da conta"
            >
              <Icon name="fa-right-from-bracket" />
              <span className="logout-text">Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">
        {showVerifyBanner && (
          <div className="verify-email-banner" role="status">
            <div className="verify-email-text">
              <Icon name="fa-envelope-circle-check" />
              <span>
                {verificationSent
                  ? 'Link de confirmação reenviado! Verifique sua caixa de entrada e spam.'
                  : 'Confirme seu endereço de e-mail pelo link que enviamos para proteger sua conta.'}
              </span>
            </div>
            <div className="verify-email-actions">
              {!verificationSent && (
                <button
                  type="button"
                  className="link-button"
                  onClick={handleResendVerification}
                >
                  Reenviar e-mail
                </button>
              )}
              <button
                type="button"
                className="verify-dismiss-btn"
                onClick={() => setVerificationDismissed(true)}
                aria-label="Fechar aviso"
              >
                <Icon name="fa-xmark" />
              </button>
            </div>
          </div>
        )}
        {children}
      </main>

      {/* Botão flutuante "+" no Desktop */}
      <button
        type="button"
        className="fab-button desktop-fab"
        onClick={() => setQuickModalOpen(true)}
        aria-label="Adicionar novo lançamento"
        title="Adicionar novo lançamento"
      >
        <Icon name="fa-plus" />
      </button>

      {/* Barra de Navegação Inferior Fixa no Celular (Bottom Tab Bar estilo App Nativo) */}
      <nav className="bottom-tab-bar" aria-label="Navegação inferior">
        <NavLink
          to="/"
          end
          className={({ isActive }) => `bottom-tab-item ${isActive ? 'active' : ''}`}
        >
          <span className="bottom-tab-icon" aria-hidden="true">
            <Icon name="fa-chart-pie" />
          </span>
          <span className="bottom-tab-label">Início</span>
        </NavLink>

        <NavLink
          to="/lancamentos"
          className={({ isActive }) => `bottom-tab-item ${isActive ? 'active' : ''}`}
        >
          <span className="bottom-tab-icon" aria-hidden="true">
            <Icon name="fa-receipt" />
          </span>
          <span className="bottom-tab-label">Extrato</span>
        </NavLink>

        {/* Botão Central Destacado "+" na barra inferior */}
        <div className="bottom-tab-center-wrapper">
          <button
            type="button"
            className="bottom-tab-add-btn"
            onClick={() => setQuickModalOpen(true)}
            aria-label="Novo lançamento"
          >
            <Icon name="fa-plus" />
          </button>
          <span className="bottom-tab-label add-label">Novo</span>
        </div>

        <NavLink
          to="/categorias"
          className={({ isActive }) => `bottom-tab-item ${isActive ? 'active' : ''}`}
        >
          <span className="bottom-tab-icon" aria-hidden="true">
            <Icon name="fa-tags" />
          </span>
          <span className="bottom-tab-label">Categorias</span>
        </NavLink>

        <button
          type="button"
          className={`bottom-tab-item ${privacyMode ? 'active' : ''}`}
          onClick={() => setPrivacyMode((prev) => !prev)}
        >
          <span className="bottom-tab-icon" aria-hidden="true">
            <Icon name={privacyMode ? 'fa-eye-slash' : 'fa-eye'} />
          </span>
          <span className="bottom-tab-label">
            {privacyMode ? 'Mostrar' : 'Ocultar'}
          </span>
        </button>
      </nav>

      <Modal
        isOpen={quickModalOpen}
        onClose={() => setQuickModalOpen(false)}
        categories={categories}
        onSaveTransaction={handleQuickSaveTransaction}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/acao-conta" element={<AuthAction />} />
            <Route
              path="/"
              element={
                <ProtectedLayout>
                  <Dashboard />
                </ProtectedLayout>
              }
            />
            <Route
              path="/lancamentos"
              element={
                <ProtectedLayout>
                  <Transactions />
                </ProtectedLayout>
              }
            />
            <Route
              path="/categorias"
              element={
                <ProtectedLayout>
                  <Categories />
                </ProtectedLayout>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
