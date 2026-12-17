import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  checkPasswordResetCode,
  completePasswordReset,
  completeEmailVerification,
  validateStrongPassword,
  getFriendlyAuthError,
} from '../services/authService';
import Card from '../components/Card';
import Button from '../components/Button';
import Icon from '../components/Icon';
import ThemeSwitch from '../components/ThemeSwitch';

// Página própria do orgganizi para Redefinição de Senha e Confirmação de E-mail
export default function AuthAction() {
  const [searchParams] = useSearchParams();
  const actionMode = searchParams.get('mode') || '';
  const oobCode = searchParams.get('oobCode') || '';

  const [verifyingCode, setVerifyingCode] = useState(true);
  const [accountEmail, setAccountEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    let active = true;

    async function verifyLink() {
      if (!oobCode) {
        setError('Link de segurança incompleto ou inválido. Solicite um novo link.');
        setVerifyingCode(false);
        return;
      }

      try {
        if (actionMode === 'resetPassword') {
          const email = await checkPasswordResetCode(oobCode);
          if (active) setAccountEmail(email);
        } else if (actionMode === 'verifyEmail') {
          await completeEmailVerification(oobCode);
          if (active) setCompleted(true);
        } else {
          if (active) {
            setError('Ação de segurança não reconhecida.');
          }
        }
      } catch (err) {
        if (active) {
          setError(getFriendlyAuthError(err));
        }
      } finally {
        if (active) setVerifyingCode(false);
      }
    }

    verifyLink();
    return () => {
      active = false;
    };
  }, [actionMode, oobCode]);

  async function handleSaveNewPassword(event) {
    event.preventDefault();
    setError('');

    const issue = validateStrongPassword(newPassword);
    if (issue) {
      setError(issue);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('As duas senhas digitadas não coincidem.');
      return;
    }

    setSubmitting(true);
    try {
      await completePasswordReset(oobCode, newPassword);
      setCompleted(true);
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
          <p className="auth-subtitle">Segurança da sua conta</p>
        </div>

        <Card className="auth-card">
          {verifyingCode ? (
            <div className="empty-state" style={{ padding: '1.5rem 0.5rem' }}>
              <div className="loading-spinner" />
              <p className="empty-state-text">Validando seu link de segurança...</p>
            </div>
          ) : completed ? (
            <div className="empty-state" style={{ padding: '1rem 0.5rem' }}>
              <span
                style={{
                  fontSize: '2.2rem',
                  color: 'var(--color-income)',
                }}
              >
                <Icon name="fa-circle-check" />
              </span>
              <h2 className="card-title">
                {actionMode === 'verifyEmail'
                  ? 'E-mail confirmado com sucesso!'
                  : 'Nova senha salva com sucesso!'}
              </h2>
              <p className="empty-state-text">
                {actionMode === 'verifyEmail'
                  ? 'Seu endereço de e-mail foi verificado e sua conta está protegida.'
                  : 'Agora você já pode entrar na sua conta usando a nova senha.'}
              </p>
              <Link to="/login" style={{ width: '100%' }}>
                <Button variant="primary" fullWidth>
                  Ir para o Login
                </Button>
              </Link>
            </div>
          ) : error && !accountEmail ? (
            <div className="empty-state" style={{ padding: '1rem 0.5rem' }}>
              <span
                style={{
                  fontSize: '2.1rem',
                  color: 'var(--color-expense)',
                }}
              >
                <Icon name="fa-circle-exclamation" />
              </span>
              <h2 className="card-title">Link expirado ou já utilizado</h2>
              <p className="empty-state-text">{error}</p>
              <Link to="/login" style={{ width: '100%' }}>
                <Button variant="primary" fullWidth>
                  Solicitar novo link no Login
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSaveNewPassword} className="auth-form">
              <div className="auth-reset-header" style={{ marginBottom: '0.4rem' }}>
                <h2 className="card-title">Criar nova senha</h2>
                <p className="card-subtitle">
                  Definindo nova senha para <strong>{accountEmail}</strong>
                </p>
              </div>

              {error && (
                <div className="alert alert-error" role="alert">
                  {error}
                </div>
              )}

              <div className="form-group">
                <label htmlFor="new-password" className="form-label">
                  Nova senha <span className="form-required">*</span>
                </label>
                <div className="password-input-wrapper">
                  <input
                    id="new-password"
                    type={showPassword ? 'text' : 'password'}
                    className="form-control password-input"
                    placeholder="Mínimo de 8 caracteres (letras e números)"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                    autoFocus
                  />
                  <button
                    type="button"
                    className="password-eye-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    <Icon name={showPassword ? 'fa-eye-slash' : 'fa-eye'} />
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="confirm-password" className="form-label">
                  Confirmar nova senha <span className="form-required">*</span>
                </label>
                <input
                  id="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  placeholder="Repita a nova senha"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                />
              </div>

              <Button type="submit" variant="primary" fullWidth disabled={submitting}>
                {submitting ? 'Salvando...' : 'Salvar nova senha'}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
