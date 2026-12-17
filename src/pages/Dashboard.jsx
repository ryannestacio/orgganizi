import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTransactions } from '../hooks/useTransactions';
import { useCategories } from '../hooks/useCategories';
import { formatCurrency } from '../utils/formatCurrency';
import { formatDate, formatMonthYear } from '../utils/formatDate';
import { exportTransactionsToCsv } from '../utils/exportCsv';
import MonthSwitcher from '../components/MonthSwitcher';
import Card from '../components/Card';
import Button from '../components/Button';
import CategoryChart from '../components/CategoryChart';
import MonthlyEvolutionChart from '../components/MonthlyEvolutionChart';
import TransactionItem from '../components/TransactionItem';
import Modal from '../components/Modal';
import Icon from '../components/Icon';

export default function Dashboard() {
  const now = new Date();
  const [period, setPeriod] = useState({
    year: now.getFullYear(),
    month: now.getMonth(),
  });

  // Estado para abrir o modal de criar/editar lançamento direto do Dashboard
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);

  const {
    monthlyTransactions,
    summary,
    sixMonthSeries,
    insights,
    alerts,
    loading,
    addTransaction,
    editTransaction,
    toggleTransactionStatus,
    removeTransaction,
  } = useTransactions(period);

  const { categories, categoryMap } = useCategories();

  // Mostra os 6 lançamentos mais recentes do mês selecionado
  const recentTransactions = monthlyTransactions.slice(0, 6);

  function handleOpenCreate() {
    setEditingTx(null);
    setModalOpen(true);
  }

  function handleOpenEdit(tx) {
    setEditingTx(tx);
    setModalOpen(true);
  }

  async function handleSaveTransaction(formData) {
    if (editingTx) {
      await editTransaction(editingTx.id, formData);
    } else {
      await addTransaction(formData);
    }
  }

  function formatDueHint(diffDays) {
    if (diffDays < 0) {
      const days = Math.abs(diffDays);
      return `Atrasado há ${days} ${days === 1 ? 'dia' : 'dias'}`;
    }
    if (diffDays === 0) return 'Vence hoje!';
    if (diffDays === 1) return 'Vence amanhã';
    return `Vence em ${diffDays} dias`;
  }

  return (
    <div className="page-stack">
      {/* Navegação entre meses no topo do Dashboard */}
      <MonthSwitcher
        year={period.year}
        month={period.month}
        onChange={setPeriod}
      />

      {/* Painel de Alertas de Vencimento: Contas em Atraso e Contas a Vencer nos próximos 7 dias */}
      {alerts.totalAlerts > 0 && (
        <section className="alerts-panel" aria-label="Alertas de vencimento">
          {alerts.overdue.length > 0 && (
            <div className="due-alert-box due-alert-overdue">
              <header className="due-alert-header">
                <div className="due-alert-title-group">
                  <span className="due-alert-icon text-expense">
                    <Icon name="fa-triangle-exclamation" />
                  </span>
                  <div>
                    <h2 className="due-alert-title">
                      Contas em atraso ({alerts.overdue.length})
                    </h2>
                    <p className="due-alert-subtitle">
                      Lançamentos pendentes com vencimento anterior a hoje
                    </p>
                  </div>
                </div>
              </header>

              <div className="due-alert-list">
                {alerts.overdue.map((item) => {
                  const cat = categoryMap[item.categoryId];
                  const isIncome = item.type === 'income';
                  return (
                    <div key={item.id} className="due-alert-item">
                      <div className="due-alert-item-left">
                        <span
                          className="due-alert-cat-icon"
                          style={{ color: cat?.color || 'var(--color-accent-primary)' }}
                        >
                          <Icon name={cat?.icon || 'fa-box-open'} />
                        </span>
                        <div>
                          <strong>{item.description}</strong>
                          <div className="due-alert-meta">
                            <span className="text-overdue-strong">
                              {formatDueHint(item.diffDays)}
                            </span>
                            <span>•</span>
                            <span>Venceu em {formatDate(item.jsDate)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="due-alert-item-right">
                        <span
                          className={`currency-value ${
                            isIncome ? 'text-income' : 'text-expense'
                          }`}
                        >
                          {isIncome ? '+ ' : '- '}
                          {formatCurrency(item.amount)}
                        </span>
                        <button
                          type="button"
                          className="settle-btn settle-btn-pending"
                          onClick={() => toggleTransactionStatus(item)}
                        >
                          <Icon name="fa-check" />{' '}
                          {isIncome ? 'Marcar recebido' : 'Dar baixa'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {alerts.dueSoon.length > 0 && (
            <div className="due-alert-box due-alert-soon">
              <header className="due-alert-header">
                <div className="due-alert-title-group">
                  <span
                    className="due-alert-icon"
                    style={{ color: 'var(--color-accent-primary)' }}
                  >
                    <Icon name="fa-clock" />
                  </span>
                  <div>
                    <h2 className="due-alert-title">
                      Vencendo nos próximos 7 dias ({alerts.dueSoon.length})
                    </h2>
                    <p className="due-alert-subtitle">
                      Fique de olho nos próximos compromissos agendados
                    </p>
                  </div>
                </div>
              </header>

              <div className="due-alert-list">
                {alerts.dueSoon.map((item) => {
                  const cat = categoryMap[item.categoryId];
                  const isIncome = item.type === 'income';
                  return (
                    <div key={item.id} className="due-alert-item">
                      <div className="due-alert-item-left">
                        <span
                          className="due-alert-cat-icon"
                          style={{ color: cat?.color || 'var(--color-accent-primary)' }}
                        >
                          <Icon name={cat?.icon || 'fa-box-open'} />
                        </span>
                        <div>
                          <strong>{item.description}</strong>
                          <div className="due-alert-meta">
                            <span className="text-soon-strong">
                              {formatDueHint(item.diffDays)}
                            </span>
                            <span>•</span>
                            <span>Dia {formatDate(item.jsDate)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="due-alert-item-right">
                        <span
                          className={`currency-value ${
                            isIncome ? 'text-income' : 'text-expense'
                          }`}
                        >
                          {isIncome ? '+ ' : '- '}
                          {formatCurrency(item.amount)}
                        </span>
                        <button
                          type="button"
                          className="settle-btn settle-btn-pending"
                          onClick={() => toggleTransactionStatus(item)}
                        >
                          <Icon name="fa-check" />{' '}
                          {isIncome ? 'Marcar recebido' : 'Dar baixa'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Cartões de Resumo do Mês: Receitas, Despesas, Saldo Atual (em mãos) e Saldo Previsto */}
      <section className="summary-grid summary-grid-4" aria-label="Resumo financeiro do mês">
        <div className="summary-card summary-card-income">
          <span className="summary-label">Receitas do Mês</span>
          <div className="currency-value summary-value text-income">
            {formatCurrency(summary.income)}
          </div>
          <div className="summary-breakdown">
            <span>Recebido: {formatCurrency(summary.paidIncome)}</span>
            {summary.pendingIncome > 0 && (
              <span className="summary-pending-tag">
                Falta receber: {formatCurrency(summary.pendingIncome)}
              </span>
            )}
          </div>
        </div>

        <div className="summary-card summary-card-expense">
          <span className="summary-label">Despesas do Mês</span>
          <div className="currency-value summary-value text-expense">
            {formatCurrency(summary.expense)}
          </div>
          <div className="summary-breakdown">
            <span>Pago: {formatCurrency(summary.paidExpense)}</span>
            {summary.pendingExpense > 0 && (
              <span className="summary-pending-tag expense">
                A pagar: {formatCurrency(summary.pendingExpense)}
              </span>
            )}
          </div>
        </div>

        <div className="summary-card summary-card-balance">
          <span className="summary-label">Saldo Atual (Em mãos)</span>
          <div
            className={`currency-value summary-value ${
              summary.currentBalance >= 0 ? 'text-income' : 'text-expense'
            }`}
          >
            {formatCurrency(summary.currentBalance)}
          </div>
          <span className="summary-hint">
            Considera apenas o que já foi pago e recebido
          </span>
        </div>

        <div className="summary-card summary-card-projected">
          <span className="summary-label">Saldo Previsto no Mês</span>
          <div
            className={`currency-value summary-value ${
              summary.projectedBalance >= 0 ? 'text-income' : 'text-expense'
            }`}
          >
            {formatCurrency(summary.projectedBalance)}
          </div>
          <span className="summary-hint">
            Previsão final após quitar todas as pendências
          </span>
        </div>
      </section>

      {/* Evolução dos Últimos 6 Meses (Gráfico de Barras) + Indicadores Inteligentes */}
      <Card
        title="Evolução Mensal e Insights"
        subtitle="Acompanhe seu histórico dos últimos 6 meses e veja como este mês se compara ao anterior"
      >
        <MonthlyEvolutionChart
          sixMonthSeries={sixMonthSeries}
          insights={insights}
          categoryMap={categoryMap}
        />
      </Card>

      {/* Grade com Gráfico por Categoria e Últimos Lançamentos */}
      <div className="dashboard-columns">
        <Card
          title="Despesas por Categoria"
          subtitle="Veja para onde seu dinheiro está indo neste mês"
        >
          <CategoryChart
            transactions={monthlyTransactions}
            categoryMap={categoryMap}
          />
        </Card>

        <Card
          title="Lançamentos do Mês"
          subtitle="Clique em 'Dar baixa' para quitar uma conta pendente"
          action={
            <div className="card-header-actions">
              {monthlyTransactions.length > 0 && (
                <Button
                  variant="outline"
                  onClick={() =>
                    exportTransactionsToCsv(
                      monthlyTransactions,
                      categoryMap,
                      formatMonthYear(period.year, period.month)
                    )
                  }
                  title="Baixar planilha Excel (CSV) deste mês"
                >
                  <Icon name="fa-file-csv" /> Exportar Excel
                </Button>
              )}
              <Button variant="primary" onClick={handleOpenCreate}>
                <Icon name="fa-plus" /> Adicionar
              </Button>
            </div>
          }
        >
          {loading ? (
            <p className="empty-state-text">Carregando dados do mês...</p>
          ) : recentTransactions.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-title">Nenhum lançamento neste mês</p>
              <p className="empty-state-text">
                Comece registrando suas receitas ou contas a pagar para acompanhar seu
                saldo atual e previsto.
              </p>
              <Button variant="primary" onClick={handleOpenCreate}>
                <Icon name="fa-plus" /> Novo lançamento
              </Button>
            </div>
          ) : (
            <>
              <div className="transactions-list">
                {recentTransactions.map((tx) => (
                  <TransactionItem
                    key={tx.id}
                    transaction={tx}
                    category={categoryMap[tx.categoryId]}
                    onToggleStatus={toggleTransactionStatus}
                    onEdit={handleOpenEdit}
                    onDelete={removeTransaction}
                  />
                ))}
              </div>

              <div className="dashboard-footer-link">
                <Link to="/lancamentos" className="link-button">
                  Ver todos os lançamentos e filtros ({monthlyTransactions.length}){' '}
                  <Icon name="fa-arrow-right" />
                </Link>
              </div>
            </>
          )}
        </Card>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingTx}
        categories={categories}
        onSaveTransaction={handleSaveTransaction}
      />
    </div>
  );
}
