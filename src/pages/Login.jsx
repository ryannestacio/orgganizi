import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  loginWithEmail,
  registerWithEmail,
  loginWithGoogle,
  resetPasswordByEmail,
  validateStrongPassword,
  getFriendlyAuthError,
} from '../services/authService';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import Icon from '../components/Icon';
import ThemeSwitch from '../components/ThemeSwitch';

export default function Login() {
  const { user, isFirebaseConfigured } = useAuth();
  const [searchParams] = useSearchParams();
  // mode: 'login' | 'register' | 'reset'
  const [mode, setMode] = useState('login');

  // Se chegar na URL com código de ação do e-mail (?mode=resetPassword&oobCode=...), redireciona para nossa tela personalizada
  const actionMode = searchParams.get('mode');
  const oobCode = searchParams.get('oobCode');
  if (oobCode && (actionMode === 'resetPassword' || actionMode === 'verifyEmail')) {
    return (
      <Navigate
        to={`/acao-conta?mode=${encodeURIComponent(actionMode)}&oobCode=${encodeURIComponent(oobCode)}`}
        replace
      />
    );
  }

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Se o usuário já estiver logado, redireciona direto para o Dashboard
  if (user) {
    return <Navigate to="/" replace />;
  }

  const isRegistering = mode === 'register';
  const isResetting = mode === 'reset';

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    setSuccessMsg('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccessMsg('');

    if (isRegistering) {
      const passwordIssue = validateStrongPassword(password);
      if (passwordIssue) {
        setError(passwordIssue);
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isResetting) {
        await resetPasswordByEmail(email);
        // Mensagem neutra por segurança (evita enumeração de e-mails cadastrados)
        setSuccessMsg(
          'Se este e-mail estiver cadastrado, enviamos um link seguro para redefinir sua senha. Confira também a caixa de spam.'
        );
      } else if (isRegistering) {
        await registerWithEmail(name, email, password);
      } else {
        await loginWithEmail(email, password);
      }
    } catch (err) {
      // No fluxo de recuperação, evita expor se o e-mail existe ou não
      if (isResetting && err?.code === 'auth/user-not-found') {
        setSuccessMsg(
          'Se este e-mail estiver cadastrado, enviamos um link seguro para redefinir sua senha. Confira também a caixa de spam.'
        );
      } else {
        setError(getFriendlyAuthError(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleLogin() {
    setError('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      await loginWithGoogle();
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-theme-corner">
        <ThemeSwitch />
      </div>

      <div className="auth-container">
        <div className="auth-brand">
          <div className="auth-logo-badge">
            <img
              src="/orgganizi-simbolo-branco.svg"
              alt="Logo orgganizi"
              className="logo-img-lg"
            />
          </div>
          <h1 className="auth-title">orgganizi</h1>
          <p className="auth-subtitle">
            Suas finanças pessoais com clareza, simplicidade e tranquilidade.
          </p>
        </div>

        {!isFirebaseConfigured && (
          <div className="alert alert-warning" role="alert">
            <strong>Falta configurar o arquivo .env:</strong> Copie o arquivo{' '}
            <code>.env.example</code> para <code>.env</code> na raiz do projeto e preencha
            com as chaves do seu Firebase para habilitar o login.
          </div>
        )}

        <Card className="auth-card">
          {!isResetting ? (
            <div className="auth-tabs">
              <button
                type="button"
                className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
                onClick={() => switchMode('login')}
              >
                Entrar na conta
              </button>
              <button
                type="button"
                className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
                onClick={() => switchMode('register')}
              >
                Criar conta grátis
              </button>
            </div>
          ) : (
            <div className="auth-reset-header">
              <h2 className="card-title">Recuperar acesso</h2>
              <p className="card-subtitle">
                Informe seu e-mail para receber o link oficial de redefinição de senha.
              </p>
            </div>
          )}

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="alert alert-success" role="status">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            {isRegistering && (
              <Input
                label="Como podemos te chamar?"
                id="name"
                type="text"
                maxLength={60}
                autoComplete="name"
                placeholder="Ex.: Maria Silva"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            )}

            <Input
              label="Seu e-mail"
              id="email"
              type="email"
              autoComplete="email"
              placeholder="seuemail@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            {!isResetting && (
              <div className="form-group">
                <div className="password-label-row">
                  <label htmlFor="password" className="form-label">
                    Sua senha <span className="form-required">*</span>
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      className="forgot-password-link"
                      onClick={() => switchMode('reset')}
                    >
                      Esqueci minha senha
                    </button>
                  )}
                </div>

                <div className="password-input-wrapper">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    className="form-control password-input"
                    placeholder={
                      isRegistering
                        ? 'Mínimo de 8 caracteres (letras e números)'
                        : 'Digite sua senha'
                    }
                    autoComplete={isRegistering ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={isRegistering ? 8 : 6}
                  />
                  <button
                    type="button"
                    className="password-eye-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    <Icon name={showPassword ? 'fa-eye-slash' : 'fa-eye'} />
                  </button>
                </div>

                {isRegistering && (
                  <span className="form-helper">
                    Use pelo menos 8 caracteres combinando letras e números.
                  </span>
                )}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              fullWidth
              disabled={submitting || !isFirebaseConfigured}
            >
              {submitting
                ? 'Aguarde...'
                : isResetting
                ? 'Enviar link de recuperação'
                : isRegistering
                ? 'Criar minha conta'
                : 'Entrar'}
            </Button>
          </form>

          {isResetting ? (
            <p className="auth-switch-text">
              Lembrou sua senha?{' '}
              <button
                type="button"
                className="link-button"
                onClick={() => switchMode('login')}
              >
                Voltar para o login
              </button>
            </p>
          ) : (
            <>
              <div className="auth-divider">
                <span>ou continue com</span>
              </div>

              <Button
                type="button"
                variant="outline"
                fullWidth
                onClick={handleGoogleLogin}
                disabled={submitting || !isFirebaseConfigured}
              >
                <span className="google-icon" aria-hidden="true">
                  <i className="fa-brands fa-google" />
                </span>
                Entrar com o Google
              </Button>

              <p className="auth-switch-text">
                {isRegistering ? 'Já tem uma conta?' : 'Ainda não tem conta?'}{' '}
                <button
                  type="button"
                  className="link-button"
                  onClick={() => switchMode(isRegistering ? 'login' : 'register')}
                >
                  {isRegistering ? 'Fazer login' : 'Cadastre-se agora'}
                </button>
              </p>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
