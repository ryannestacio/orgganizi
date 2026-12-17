import { initializeApp } from 'firebase/app';
import {
  initializeAppCheck,
  ReCaptchaV3Provider,
} from 'firebase/app-check';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Configuração do Firebase lida das variáveis de ambiente (.env)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Chave opcional do Firebase App Check (reCAPTCHA v3) para blindar Firestore e Auth contra bots
const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

// Verifica se as variáveis de ambiente foram preenchidas para ajudar no diagnóstico inicial
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.apiKey !== 'sua_api_key_aqui' &&
    firebaseConfig.projectId
);

// Inicializa o Firebase apenas se as chaves do .env estiverem configuradas
let app = null;
let appCheck = null;
let auth = null;
let googleProvider = null;
let db = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);

  // Ativa o Firebase App Check automaticamente assim que a VITE_RECAPTCHA_SITE_KEY for preenchida no .env
  if (recaptchaSiteKey && typeof window !== 'undefined') {
    if (import.meta.env.DEV) {
      // Em ambiente local (localhost), permite token de debug do Firebase App Check
      window.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }
    try {
      appCheck = initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(recaptchaSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
    } catch (err) {
      console.warn('Aviso ao inicializar Firebase App Check:', err);
    }
  }

  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  db = getFirestore(app);
}

export { appCheck, auth, googleProvider, db };
export default app;
