import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { formatCurrency } from '../utils/formatCurrency';
import Icon from './Icon';

// Formata valores de forma compacta para o eixo vertical do gráfico (ex: R$ 2,5k)
function formatCompactCurrency(value) {
  const num = Number(value) || 0;
  if (num >= 1000) {
    return `R$ ${(num / 1000).toFixed(1).replace('.0', '').replace('.', ',')}k`;
  }
  return `R$ ${num}`;
}

export default function MonthlyEvolutionChart({
  sixMonthSeries = [],
  insights = {},
  categoryMap = {},
}) {
  const hasAnyMovement = sixMonthSeries.some(
    (m) => m.income > 0 || m.expense > 0
  );

  const topCategory = insights.topCategoryId
    ? categoryMap[insights.topCategoryId]
    : null;

  // Monta os cartões de Insights Inteligentes em linguagem simples
  function renderExpenseComparisonInsight() {
    const { expenseDiffPercent, expenseDiffValue, previousMonth, currentMonth } =
      insights;

    if (!previousMonth || previousMonth.expense === 0) {
      if (currentMonth?.expense > 0) {
        return {
          tone: 'neutral',
          icon: 'fa-chart-column',
          title: 'Primeiro mês na comparação',
          text: `Você registrou ${formatCurrency(
            currentMonth.expense
          )} em despesas neste mês. No próximo mês compararemos a evolução automaticamente.`,
        };
      }
      return {
        tone: 'neutral',
        icon: 'fa-chart-column',
        title: 'Comparativo com o mês anterior',
        text: 'Registre lançamentos para comparar se suas despesas subiram ou caíram.',
      };
    }

    if (expenseDiffPercent < 0) {
      return {
        tone: 'positive',
        icon: 'fa-arrow-trend-down',
        title: `Suas despesas caíram ${Math.abs(expenseDiffPercent)}%`,
        text: `Você gastou ${formatCurrency(
          Math.abs(expenseDiffValue)
        )} a menos em relação a ${previousMonth.label}. Excelente evolução!`,
      };
    }

    if (expenseDiffPercent > 0) {
      return {
        tone: 'warning',
        icon: 'fa-arrow-trend-up',
        title: `Despesas subiram ${expenseDiffPercent}% vs. ${previousMonth.label}`,
        text: `Aumento de ${formatCurrency(
          expenseDiffValue
        )} em relação ao mês passado (${formatCurrency(previousMonth.expense)}).`,
      };
    }

    return {
      tone: 'neutral',
      icon: 'fa-scale-balanced',
      title: 'Despesas estáveis',
      text: `Seus gastos mantiveram o mesmo patamar de ${previousMonth.label}.`,
    };
  }

  function renderSavingsInsight() {
    const { savingsRate, currentMonth } = insights;

    if (!currentMonth || currentMonth.income === 0) {
      return {
        tone: 'neutral',
        icon: 'fa-piggy-bank',
        title: 'Taxa de economia do mês',
        text: 'Adicione suas receitas do mês para descobrir quantos % da sua renda você está poupando.',
      };
    }

    if (savingsRate > 0) {
      const savedAmount = currentMonth.income - currentMonth.expense;
      return {
        tone: 'positive',
        icon: 'fa-coins',
        title: `Você economizou ${savingsRate}% da sua renda`,
        text: `Sobraram ${formatCurrency(
          savedAmount
        )} das suas receitas deste mês.`,
      };
    }

    if (savingsRate === 0) {
      return {
        tone: 'warning',
        icon: 'fa-triangle-exclamation',
        title: '100% da renda comprometida',
        text: 'Suas despesas empataram exatamente com as receitas deste mês.',
      };
    }

    return {
      tone: 'negative',
      icon: 'fa-circle-exclamation',
      title: `Despesas superaram a renda em ${Math.abs(savingsRate)}%`,
      text: `Faltaram ${formatCurrency(
        Math.abs(currentMonth.balance)
      )} para fechar o mês no azul.`,
    };
  }

  const comparisonCard = renderExpenseComparisonInsight();
  const savingsCard = renderSavingsInsight();

  return (
    <div className="evolution-section">
      {/* Indicadores Inteligentes (Insights do Mês) */}
      <div className="insights-grid">
        <div className={`insight-card insight-${comparisonCard.tone}`}>
          <span className="insight-icon" aria-hidden="true">
            <Icon name={comparisonCard.icon} />
          </span>
          <div className="insight-body">
            <strong className="insight-title">{comparisonCard.title}</strong>
            <p className="insight-text">{comparisonCard.text}</p>
          </div>
        </div>

        <div className={`insight-card insight-${savingsCard.tone}`}>
          <span className="insight-icon" aria-hidden="true">
            <Icon name={savingsCard.icon} />
          </span>
          <div className="insight-body">
            <strong className="insight-title">{savingsCard.title}</strong>
            <p className="insight-text">{savingsCard.text}</p>
          </div>
        </div>

        <div className="insight-card insight-neutral">
          <span
            className="insight-icon"
            style={{ color: topCategory?.color || 'var(--color-accent-primary)' }}
            aria-hidden="true"
          >
            <Icon name={topCategory?.icon || 'fa-tag'} />
          </span>
          <div className="insight-body">
            <strong className="insight-title">
              {topCategory
                ? `Maior gasto: ${topCategory.name} (${insights.topCategoryShare}%)`
                : 'Categoria de maior impacto'}
            </strong>
            <p className="insight-text">
              {topCategory
                ? `Representou ${formatCurrency(
                    insights.topCategoryAmount
                  )} das despesas deste mês.`
                : 'Sem despesas registradas neste mês para destacar.'}
            </p>
          </div>
        </div>
      </div>

      {/* Gráfico de Barras Comparativo dos Últimos 6 Meses */}
      {!hasAnyMovement ? (
        <div className="empty-state">
          <p className="empty-state-title">Sem histórico nos últimos 6 meses</p>
          <p className="empty-state-text">
            Conforme você registrar receitas e despesas ao longo dos meses, este
            gráfico mostrará sua evolução lado a lado.
          </p>
        </div>
      ) : (
        <div className="evolution-chart-wrapper">
          <div className="evolution-legend-bar">
            <span className="evolution-legend-item">
              <span
                className="legend-dot"
                style={{ backgroundColor: 'var(--color-income)' }}
              />
              Receitas
            </span>
            <span className="evolution-legend-item">
              <span
                className="legend-dot"
                style={{ backgroundColor: 'var(--color-expense)' }}
              />
              Despesas
            </span>
          </div>

          <div className="evolution-chart-canvas">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={sixMonthSeries}
                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                barGap={6}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--color-border)"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--color-text-secondary)', fontSize: 13, fontWeight: 600 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={formatCompactCurrency}
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                  width={68}
                />
                <Tooltip
                  cursor={{ fill: 'var(--color-accent-light)' }}
                  formatter={(value, name) => [
                    formatCurrency(value),
                    name === 'income' ? 'Receitas' : 'Despesas',
                  ]}
                  itemStyle={{ fontWeight: 600 }}
                  labelStyle={{
                    fontWeight: 700,
                    color: 'var(--color-text-primary)',
                    marginBottom: 4,
                  }}
                  contentStyle={{
                    backgroundColor: 'var(--color-bg-elevated)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '12px',
                    boxShadow: 'var(--shadow-md)',
                    color: 'var(--color-text-primary)',
                  }}
                />
                <Bar
                  dataKey="income"
                  name="income"
                  fill="var(--color-income)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={38}
                />
                <Bar
                  dataKey="expense"
                  name="expense"
                  fill="var(--color-expense)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={38}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
