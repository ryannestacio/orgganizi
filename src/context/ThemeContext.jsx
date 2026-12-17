import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);
const STORAGE_KEY = 'orgganizi_theme_preference';

// Detecta se o sistema operacional / celular está em modo escuro
function getSystemTheme() {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }
  return 'light';
}

export function ThemeProvider({ children }) {
  // Preferência salva pelo usuário ('light' | 'dark' | null = segue o sistema)
  const [userPreference, setUserPreference] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
      return null;
    } catch {
      return null;
    }
  });

  const [systemTheme, setSystemTheme] = useState(getSystemTheme);

  // Escuta em tempo real caso o usuário mude o tema do celular/computador (ex: modo noturno automático)
  useEffect(() => {
    if (!window.matchMedia) return undefined;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    function handleChange(event) {
      setSystemTheme(event.matches ? 'dark' : 'light');
    }

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  // Tema efetivo: escolha manual do usuário ou automático do aparelho
  const theme = userPreference || systemTheme;
  const isDark = theme === 'dark';

  // Aplica o atributo data-theme="dark" | "light" na raiz HTML e atualiza a cor da barra do celular
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;

    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', isDark ? '#17120E' : '#C88A2B');
    }
  }, [theme, isDark]);

  // Alterna manualmente entre claro e escuro no AppBar
  function toggleTheme() {
    const nextTheme = isDark ? 'light' : 'dark';
    setUserPreference(nextTheme);
    try {
      localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // ignora erro de storage privado
    }
  }

  // Permite voltar a seguir o sistema operacional, se necessário
  function resetToSystemTheme() {
    setUserPreference(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignora erro
    }
  }

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark,
        isFollowingSystem: userPreference === null,
        toggleTheme,
        resetToSystemTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme deve ser usado dentro de um ThemeProvider');
  }
  return context;
}
