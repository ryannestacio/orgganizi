import { useMemo } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import { formatCurrency } from '../utils/formatCurrency';
import Icon from './Icon';

// Gráfico de pizza elegante das despesas do mês agrupadas por categoria
export default function CategoryChart({ transactions = [], categoryMap = {} }) {
  // Agrupa apenas as despesas ("expense") por categoria e soma seus valores
  const chartData = useMemo(() => {
    const totalsByCat = {};
    let totalExpenses = 0;

    transactions.forEach((tx) => {
      if (tx.type !== 'expense') return;
      const amount = Number(tx.amount) || 0;
      if (amount <= 0) return;

      const catId = tx.categoryId || 'outros';
      totalsByCat[catId] = (totalsByCat[catId] || 0) + amount;
      totalExpenses += amount;
    });

    if (totalExpenses === 0) return [];

    return Object.entries(totalsByCat)
      .map(([catId, value]) => {
        const cat = categoryMap[catId] || {
          name: 'Outros',
          color: '#C88A2B',
          icon: 'fa-box-open',
        };
        const percentage = Math.round((value / totalExpenses) * 100);
        return {
          id: catId,
          name: cat.name,
          icon: cat.icon,
          color: cat.color || '#C88A2B',
          value: Number(value.toFixed(2)),
          percentage,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [transactions, categoryMap]);

  if (chartData.length === 0) {
    return (
      <div className="empty-state">
        <p className="empty-state-title">Sem despesas neste mês</p>
        <p className="empty-state-text">
          Quando você registrar despesas neste mês, o gráfico mostrará para onde seu
          dinheiro está indo por categoria.
        </p>
      </div>
    );
  }

  return (
    <div className="category-chart-wrapper">
      <div className="category-chart-canvas">
        <ResponsiveContainer width="100%" height={240}>
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={58}
              outerRadius={92}
              paddingAngle={3}
            >
              {chartData.map((entry) => (
                <Cell
                  key={entry.id}
                  fill={entry.color}
                  stroke="var(--color-bg-card)"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => formatCurrency(value)}
              itemStyle={{ color: 'var(--color-text-primary)', fontWeight: 600 }}
              labelStyle={{ color: 'var(--color-text-primary)', fontWeight: 700 }}
              contentStyle={{
                backgroundColor: 'var(--color-bg-elevated)',
                border: '1px solid var(--color-border)',
                borderRadius: '10px',
                boxShadow: 'var(--shadow-md)',
                color: 'var(--color-text-primary)',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Lista detalhada ao lado / abaixo do gráfico com percentual e valor em R$ */}
      <div className="category-chart-legend">
        {chartData.map((item) => (
          <div key={item.id} className="legend-row">
            <div className="legend-left">
              <span
                className="legend-dot"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span className="legend-icon" style={{ color: item.color }}>
                <Icon name={item.icon} />
              </span>
              <span className="legend-name">{item.name}</span>
            </div>

            <div className="legend-right">
              <span className="legend-percent">{item.percentage}%</span>
              <strong className="currency-value legend-amount">
                {formatCurrency(item.value)}
              </strong>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
