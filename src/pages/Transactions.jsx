import { useMemo, useState } from 'react';
import { useTransactions } from '../hooks/useTransactions';
import { useCategories } from '../hooks/useCategories';
import { formatCurrency } from '../utils/formatCurrency';
import { formatMonthYear } from '../utils/formatDate';
import { exportTransactionsToCsv } from '../utils/exportCsv';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import TransactionItem from '../components/TransactionItem';
import Modal from '../components/Modal';
import Icon from '../components/Icon';

export default function Transactions() {
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}`;

  // Estados dos filtros (mês, categoria, tipo, situação e busca por texto)
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey); // 'all' ou 'YYYY-MM'
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all'); // 'all', 'paid', 'pending'
  const [searchText, setSearchText] = useState('');

  // Estados do modal de criar / editar lançamento
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);

  const {
    transactions,
    loading,
    error,
    addTransaction,
    editTransaction,
    toggleTransactionStatus,
    removeTransaction,
  } = useTransactions();

  const { categories, categoryMap } = useCategories();

  // Gera lista de meses disponíveis (últimos meses + meses com lançamentos) para o filtro
  const monthOptions = useMemo(() => {
    const keys = new Set([currentMonthKey]);
    for (let i = -5; i <= 3; i += 1) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      keys.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
    transactions.forEach((tx) => {
      if (tx.jsDate && !Number.isNaN(tx.jsDate.getTime())) {
        keys.add(
          `${tx.jsDate.getFullYear()}-${String(tx.jsDate.getMonth() + 1).padStart(
            2,
            '0'
          )}`
        );
      }
    });

    return Array.from(keys)
      .sort()
      .reverse()
      .map((key) => {
        const [y, m] = key.split('-').map(Number);
        return {
          value: key,
          label: formatMonthYear(y, m - 1),
        };
      });
  }, [transactions, currentMonthKey]);

  // Aplica filtros de mês, categoria, tipo, situação e busca por texto
  const filteredTransactions = useMemo(() => {
    const queryText = searchText.trim().toLowerCase();

    return transactions.filter((tx) => {
      if (selectedMonth !== 'all' && tx.jsDate) {
        const txMonthKey = `${tx.jsDate.getFullYear()}-${String(
          tx.jsDate.getMonth() + 1
        ).padStart(2, '0')}`;
        if (txMonthKey !== selectedMonth) return false;
      }

      if (selectedCategory !== 'all' && tx.categoryId !== selectedCategory) {
        return false;
      }

      if (selectedType !== 'all' && tx.type !== selectedType) {
        return false;
      }

      if (selectedStatus !== 'all') {
        const txStatus = tx.status === 'pending' ? 'pending' : 'paid';
        if (txStatus !== selectedStatus) return false;
      }

      if (queryText) {
        const desc = (tx.description || '').toLowerCase();
        const catName = (categoryMap[tx.categoryId]?.name || '').toLowerCase();
        const pay = (tx.paymentMethod || '').toLowerCase();
        if (
          !desc.includes(queryText) &&
          !catName.includes(queryText) &&
          !pay.includes(queryText)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [
    transactions,
    selectedMonth,
    selectedCategory,
    selectedType,
    selectedStatus,
    searchText,
    categoryMap,
  ]);

  // Soma das receitas, despesas, pendentes e saldo dos itens filtrados
  const filteredSummary = useMemo(() => {
    return filteredTransactions.reduce(
      (acc, tx) => {
        const amount = Number(tx.amount) || 0;
        const isPending = tx.status === 'pending';

        if (tx.type === 'income') {
          acc.income += amount;
          acc.balance += amount;
          if (!isPending) acc.currentBalance += amount;
        } else {
          acc.expense += amount;
          acc.balance -= amount;
          if (!isPending) acc.currentBalance -= amount;
          if (isPending) acc.pendingExpense += amount;
        }
        return acc;
      },
      { income: 0, expense: 0, pendingExpense: 0, currentBalance: 0, balance: 0 }
    );
  }, [filteredTransactions]);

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

  function handleClearFilters() {
    setSelectedMonth(currentMonthKey);
    setSelectedCategory('all');
    setSelectedType('all');
    setSelectedStatus('all');
    setSearchText('');
  }

  return (
    <div className="page-stack">
      <Card
        title="Meus Lançamentos"
        subtitle="Gerencie suas contas pagas, recebidas e agendadas com baixa em 1 clique."
        action={
          <div className="card-header-actions">
            {filteredTransactions.length > 0 && (
                <Button
                  variant="outline"
                  onClick={() =>
                    exportTransactionsToCsv(
                      filteredTransactions,
                      categoryMap,
                      selectedMonth === 'all' ? 'todos-os-meses' : selectedMonth
                    )
                  }
                  title="Baixar planilha Excel (CSV) dos lançamentos filtrados"
                >
                  <Icon name="fa-file-csv" /> Exportar Excel / CSV
                </Button>
              )}
              <Button variant="primary" onClick={handleOpenCreate}>
                <Icon name="fa-plus" /> Novo Lançamento
              </Button>
          </div>
        }
      >
        {/* Filtros por busca, mês, situação, categoria e tipo */}
        <div className="filters-grid filters-grid-5">
          <Input
            label="Buscar por texto"
            id="filter-search"
            type="text"
            placeholder="Ex.: luz, aluguel, pix..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />

          <Input
            label="Mês"
            id="filter-month"
            type="select"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          >
            <option value="all">Todos os meses</option>
            {monthOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Input>

          <Input
            label="Situação"
            id="filter-status"
            type="select"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="all">Pagos e Pendentes</option>
            <option value="pending">Apenas Pendentes (A pagar/receber)</option>
            <option value="paid">Apenas Pagos / Recebidos</option>
          </Input>

          <Input
            label="Categoria"
            id="filter-category"
            type="select"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="all">Todas as categorias</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </Input>

          <Input
            label="Tipo"
            id="filter-type"
            type="select"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
          >
            <option value="all">Receitas e Despesas</option>
            <option value="income">Apenas Receitas</option>
            <option value="expense">Apenas Despesas</option>
          </Input>
        </div>

        {/* Barra de resumo rápida do filtro atual */}
        <div className="filter-summary-bar">
          <div className="filter-summary-items">
            <span>
              Receitas:{' '}
              <strong className="currency-value text-income">
                {formatCurrency(filteredSummary.income)}
              </strong>
            </span>
            <span>
              Despesas:{' '}
              <strong className="currency-value text-expense">
                {formatCurrency(filteredSummary.expense)}
              </strong>
            </span>
            {filteredSummary.pendingExpense > 0 && (
              <span>
                Falta pagar:{' '}
                <strong className="currency-value text-soon-strong">
                  {formatCurrency(filteredSummary.pendingExpense)}
                </strong>
              </span>
            )}
            <span>
              Saldo Atual:{' '}
              <strong
                className={`currency-value ${
                  filteredSummary.currentBalance >= 0 ? 'text-income' : 'text-expense'
                }`}
              >
                {formatCurrency(filteredSummary.currentBalance)}
              </strong>
            </span>
            <span>
              Saldo Previsto:{' '}
              <strong
                className={`currency-value ${
                  filteredSummary.balance >= 0 ? 'text-income' : 'text-expense'
                }`}
              >
                {formatCurrency(filteredSummary.balance)}
              </strong>
            </span>
          </div>

          {(selectedMonth !== currentMonthKey ||
            selectedCategory !== 'all' ||
            selectedType !== 'all' ||
            selectedStatus !== 'all' ||
            searchText) && (
            <button
              type="button"
              className="link-button"
              onClick={handleClearFilters}
            >
              Limpar filtros
            </button>
          )}
        </div>
      </Card>

      <Card
        title={`Lista de Lançamentos (${filteredTransactions.length})`}
        subtitle="Use 'Dar baixa' para marcar uma conta pendente como paga com 1 clique."
      >
        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <p className="empty-state-text">Carregando seus lançamentos...</p>
        ) : filteredTransactions.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-title">Nenhum lançamento encontrado</p>
            <p className="empty-state-text">
              Adicione uma receita, despesa paga ou conta a vencer clicando em{' '}
              <strong>+ Novo Lançamento</strong> ou no botão flutuante{' '}
              <strong>+</strong>.
            </p>
            <Button variant="primary" onClick={handleOpenCreate}>
              <Icon name="fa-plus" /> Adicionar agora
            </Button>
          </div>
        ) : (
          <div className="transactions-list">
            {filteredTransactions.map((tx) => (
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
        )}
      </Card>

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
