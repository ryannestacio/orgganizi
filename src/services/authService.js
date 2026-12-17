import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
  verifyPasswordResetCode,
  confirmPasswordReset,
  applyActionCode,
} from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import { ensureDefaultCategories } from './categoryService';

// Traduz códigos de erro do Firebase Auth para mensagens claras e seguras em português
// (sem revelar se um e-mail específico existe ou não no banco — proteção contra enumeração)
export function getFriendlyAuthError(error) {
  const code = error?.code || '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou senha incorretos. Confira os dados e tente novamente.';
    case 'auth/email-already-in-use':
      return 'Este e-mail já está cadastrado. Tente entrar com sua senha ou recuperá-la.';
    case 'auth/weak-password':
      return 'Escolha uma senha mais forte (mínimo de 8 caracteres com letras e números).';
    case 'auth/invalid-email':
      return 'Digite um endereço de e-mail válido.';
    case 'auth/missing-email':
      return 'Informe seu endereço de e-mail para continuar.';
    case 'auth/popup-closed-by-user':
      return 'A janela de login com Google foi fechada antes de concluir.';
    case 'auth/operation-not-allowed':
      return 'Este método de login ainda não foi ativado no Firebase Console (Authentication > Sign-in method).';
    case 'auth/invalid-action-code':
    case 'auth/expired-action-code':
      return 'Este link de segurança expirou ou já foi utilizado. Solicite um novo link.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Por segurança, aguarde alguns minutos e tente novamente.';
    case 'auth/network-request-failed':
      return 'Sem conexão com a internet. Verifique sua rede.';
    default:
      return error?.message || 'Não foi possível concluir a autenticação. Tente novamente.';
  }
}

// Valida política de senha forte no cadastro (mínimo 8 caracteres, com pelo menos 1 letra e 1 número)
export function validateStrongPassword(password) {
  if (!password || password.length < 8) {
    return 'A senha deve ter pelo menos 8 caracteres.';
  }
  if (!/[A-Za-zÀ-ÿ]/.test(password) || !/\d/.test(password)) {
    return 'A senha deve conter pelo menos uma letra e um número.';
  }
  return '';
}

// Cadastro com e-mail, senha forte, envio de verificação de e-mail e categorias padrão
export async function registerWithEmail(name, email, password) {
  if (!auth) {
    throw new Error('Configure o arquivo .env com as chaves do Firebase antes de continuar.');
  }

  const passwordIssue = validateStrongPassword(password);
  if (passwordIssue) {
    throw new Error(passwordIssue);
  }

  const cleanName = (name || '').trim().slice(0, 60);
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);

  if (cleanName) {
    await updateProfile(credential.user, { displayName: cleanName });
  }

  // Envia e-mail oficial de verificação apontando de volta para o próprio orgganizi
  auth.languageCode = 'pt-BR';
  const actionCodeSettings = {
    url: `${window.location.origin}/login`,
    handleCodeInApp: false,
  };
  sendEmailVerification(credential.user, actionCodeSettings).catch((err) =>
    console.warn('Aviso ao enviar e-mail de verificação:', err)
  );

  // Semeia as 8 categorias padrão em segundo plano
  ensureDefaultCategories(credential.user.uid).catch((err) =>
    console.warn('Aviso ao criar categorias iniciais:', err)
  );

  return credential.user;
}

// Login com e-mail e senha
export async function loginWithEmail(email, password) {
  if (!auth) {
    throw new Error('Configure o arquivo .env com as chaves do Firebase antes de continuar.');
  }

  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  ensureDefaultCategories(credential.user.uid).catch((err) =>
    console.warn('Aviso ao verificar categorias iniciais:', err)
  );
  return credential.user;
}

// Envia link de redefinição de senha por e-mail ("Esqueci minha senha")
export async function resetPasswordByEmail(email) {
  if (!auth) {
    throw new Error('Configure o arquivo .env com as chaves do Firebase antes de continuar.');
  }

  const trimmedEmail = (email || '').trim();
  if (!trimmedEmail) {
    const err = new Error('Informe seu e-mail.');
    err.code = 'auth/missing-email';
    throw err;
  }

  auth.languageCode = 'pt-BR';
  const actionCodeSettings = {
    url: `${window.location.origin}/login`,
    handleCodeInApp: false,
  };
  await sendPasswordResetEmail(auth, trimmedEmail, actionCodeSettings);
}

// Reenvia link de verificação de e-mail para o usuário autenticado
export async function resendVerificationEmail(user) {
  if (!auth || !user) return;
  auth.languageCode = 'pt-BR';
  const actionCodeSettings = {
    url: `${window.location.origin}/login`,
    handleCodeInApp: false,
  };
  await sendEmailVerification(user, actionCodeSettings);
}

// Login com conta do Google
export async function loginWithGoogle() {
  if (!auth || !googleProvider) {
    throw new Error('Configure o arquivo .env com as chaves do Firebase antes de continuar.');
  }

  const credential = await signInWithPopup(auth, googleProvider);
  ensureDefaultCategories(credential.user.uid).catch((err) =>
    console.warn('Aviso ao verificar categorias iniciais:', err)
  );
  return credential.user;
}

// Valida o código (oobCode) enviado por e-mail e retorna o e-mail da conta
export async function checkPasswordResetCode(oobCode) {
  if (!auth) throw new Error('Firebase não configurado.');
  return verifyPasswordResetCode(auth, oobCode);
}

// Salva a nova senha escolhida pelo usuário usando o código do e-mail
export async function completePasswordReset(oobCode, newPassword) {
  if (!auth) throw new Error('Firebase não configurado.');
  const passwordIssue = validateStrongPassword(newPassword);
  if (passwordIssue) {
    throw new Error(passwordIssue);
  }
  await confirmPasswordReset(auth, oobCode, newPassword);
}

// Confirma verificação de endereço de e-mail usando o código (oobCode)
export async function completeEmailVerification(oobCode) {
  if (!auth) throw new Error('Firebase não configurado.');
  await applyActionCode(auth, oobCode);
}

// Encerra a sessão do usuário
export async function logoutUser() {
  if (!auth) return;
  await signOut(auth);
}
