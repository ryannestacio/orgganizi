import { useTheme } from '../context/ThemeContext';
import Icon from './Icon';

// Interruptor visual (Sol / Lua) de tamanho fixo, sem texto, para manter o AppBar sempre alinhado
export default function ThemeSwitch() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
      title={isDark ? 'Modo escuro ativo' : 'Modo claro ativo'}
      className={`theme-switch ${isDark ? 'is-dark' : 'is-light'}`}
      onClick={toggleTheme}
    >
      <span className="theme-switch-track">
        <span className="theme-switch-icon sun">
          <Icon name="fa-sun" />
        </span>
        <span className="theme-switch-icon moon">
          <Icon name="fa-moon" />
        </span>
        <span className="theme-switch-thumb" />
      </span>
    </button>
  );
}
