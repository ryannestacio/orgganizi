import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../services/firebase';
import { ensureDefaultCategories } from '../services/categoryService';
import { logoutUser } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Se o Firebase ainda não estiver configurado no .env, encerra o carregamento
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return undefined;
    }

    // Escuta mudanças no estado de autenticação do usuário
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        // Libera a interface imediatamente sem esperar o Firestore responder
        setLoading(false);

        // Cria as 8 categorias padrão em segundo plano (background)
        ensureDefaultCategories(currentUser.uid).catch((err) => {
          console.warn('Aviso ao verificar categorias padrão no Firestore:', err);
        });
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const value = {
    user,
    loading,
    isFirebaseConfigured,
    logout: logoutUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook prático para acessar o usuário logado em qualquer página ou componente
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider');
  }
  return context;
}
