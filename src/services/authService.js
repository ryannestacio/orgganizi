import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import { ensureDefaultCategories } from './categoryService';

// Traduz códigos de erro do Firebase Auth para mensagens claras em português
export function getFriendlyAuthError(error) {
  const code = error?.code || '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou senha incorretos. Confira os dados e tente novamente.';
    case 'auth/email-already-in-use':
      return 'Este e-mail já está cadastrado. Tente entrar com sua senha.';
    case 'auth/weak-password':
      return 'A senha precisa ter pelo menos 6 caracteres.';
    case 'auth/invalid-email':
      return 'Digite um endereço de e-mail válido.';
    case 'auth/popup-closed-by-user':
      return 'A janela de login com Google foi fechada antes de concluir.';
    case 'auth/operation-not-allowed':
      return 'Este método de login ainda não foi ativado no Firebase Console (Authentication > Sign-in method).';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.';
    case 'auth/network-request-failed':
      return 'Sem conexão com a internet. Verifique sua rede.';
    default:
      return error?.message || 'Não foi possível concluir a autenticação. Tente novamente.';
  }
}

// Cadastro com e-mail, senha e nome opcional, já criando as categorias padrão
export async function registerWithEmail(name, email, password) {
  if (!auth) {
    throw new Error('Configure o arquivo .env com as chaves do Firebase antes de continuar.');
  }

  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);

  if (name && name.trim()) {
    await updateProfile(credential.user, { displayName: name.trim() });
  }

  // Semeia as 8 categorias padrão em segundo plano (sem travar o login se o Firestore ainda estiver conectando)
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

// Encerra a sessão do usuário
export async function logoutUser() {
  if (!auth) return;
  await signOut(auth);
}
