import { formatMonthYear } from '../utils/formatDate';
import Icon from './Icon';

// Navegador simples e elegante entre meses (anterior / próximo + botão "Mês atual")
export default function MonthSwitcher({ year, month, onChange }) {
  const now = new Date();
  const isCurrentMonth =
    now.getFullYear() === year && now.getMonth() === month;

  function handlePrevMonth() {
    const prev = new Date(year, month - 1, 1);
    onChange({ year: prev.getFullYear(), month: prev.getMonth() });
  }

  function handleNextMonth() {
    const next = new Date(year, month + 1, 1);
    onChange({ year: next.getFullYear(), month: next.getMonth() });
  }

  function handleGoToCurrentMonth() {
    onChange({ year: now.getFullYear(), month: now.getMonth() });
  }

  return (
    <div className="month-switcher">
      <button
        type="button"
        className="month-nav-btn"
        onClick={handlePrevMonth}
        aria-label="Mês anterior"
        title="Mês anterior"
      >
        <Icon name="fa-chevron-left" /> Anterior
      </button>

      <div className="month-current-group">
        <span className="month-label">{formatMonthYear(year, month)}</span>
        {!isCurrentMonth && (
          <button
            type="button"
            className="month-today-btn"
            onClick={handleGoToCurrentMonth}
          >
            Voltar para o mês atual
          </button>
        )}
      </div>

      <button
        type="button"
        className="month-nav-btn"
        onClick={handleNextMonth}
        aria-label="Próximo mês"
        title="Próximo mês"
      >
        Próximo <Icon name="fa-chevron-right" />
      </button>
    </div>
  );
}
