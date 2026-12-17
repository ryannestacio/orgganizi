import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  loginWithEmail,
  registerWithEmail,
  loginWithGoogle,
  getFriendlyAuthError,
} from '../services/authService';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import Icon from '../components/Icon';

export default function Login() {
  const { user, isFirebaseConfigured } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [isRegistering, setIsRegistering] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Se o usuário já estiver logado, redireciona direto para o Dashboard
  if (user) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (isRegistering) {
        await registerWithEmail(name, email, password);
      } else {
        await loginWithEmail(email, password);
      }
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleLogin() {
    setError('');
    setSubmitting(true);

    try {
      await loginWithGoogle();
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  function toggleMode() {
    setIsRegistering((prev) => !prev);
    setError('');
  }

  return (
    <div className="auth-page">
      <div className="auth-theme-corner">
        <button
          type="button"
          className="privacy-toggle-btn"
          onClick={toggleTheme}
          aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
          title={isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
        >
          <Icon name={isDark ? 'fa-sun' : 'fa-moon'} />
          <span>{isDark ? 'Claro' : 'Escuro'}</span>
        </button>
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
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${!isRegistering ? 'active' : ''}`}
              onClick={() => {
                setIsRegistering(false);
                setError('');
              }}
            >
              Entrar na conta
            </button>
            <button
              type="button"
              className={`auth-tab ${isRegistering ? 'active' : ''}`}
              onClick={() => {
                setIsRegistering(true);
                setError('');
              }}
            >
              Criar conta grátis
            </button>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            {isRegistering && (
              <Input
                label="Como podemos te chamar?"
                id="name"
                type="text"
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
              placeholder="seuemail@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              label="Sua senha"
              id="password"
              type="password"
              placeholder="Mínimo de 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />

            <Button
              type="submit"
              variant="primary"
              fullWidth
              disabled={submitting || !isFirebaseConfigured}
            >
              {submitting
                ? 'Aguarde...'
                : isRegistering
                ? 'Criar minha conta'
                : 'Entrar'}
            </Button>
          </form>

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
            <button type="button" className="link-button" onClick={toggleMode}>
              {isRegistering ? 'Fazer login' : 'Cadastre-se agora'}
            </button>
          </p>
        </Card>
      </div>
    </div>
  );
}
