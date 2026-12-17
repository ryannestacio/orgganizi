import { useEffect, useState, useMemo, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  subscribeToUserTransactions,
  createTransaction,
  updateTransaction,
  updateTransactionStatus,
  deleteTransaction,
} from '../services/transactionService';

// Calcula quantos dias faltam (ou passaram) entre hoje e a data de vencimento
export function getDaysFromToday(jsDate) {
  if (!(jsDate instanceof Date) || Number.isNaN(jsDate.getTime())) return 0;

  const today = new Date();
  const startOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );
  const targetDay = new Date(
    jsDate.getFullYear(),
    jsDate.getMonth(),
    jsDate.getDate()
  );

  const diffMs = targetDay.getTime() - startOfToday.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

// Formata abreviação de mês/ano para o gráfico de evolução (ex: "Nov/26")
function formatShortMonthLabel(year, monthIndex) {
  const date = new Date(year, monthIndex, 1);
  const monthShort = new Intl.DateTimeFormat('pt-BR', { month: 'short' })
    .format(date)
    .replace('.', '');
  const capitalized = monthShort.charAt(0).toUpperCase() + monthShort.slice(1);
  const shortYear = String(year).slice(-2);
  return `${capitalized}/${shortYear}`;
}

// Hook que escuta os lançamentos do usuário em tempo real e oferece filtros, alertas, evolução e insights
export function useTransactions({ year, month } = {}) {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      setTransactions([]);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    const unsubscribe = subscribeToUserTransactions(
      user.uid,
      (list) => {
        setTransactions(list);
        setError('');
        setLoading(false);
      },
      () => {
        setError('Não foi possível carregar os lançamentos.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Filtra os lançamentos pelo mês/ano quando informado
  const monthlyTransactions = useMemo(() => {
    if (typeof year !== 'number' || typeof month !== 'number') {
      return transactions;
    }

    return transactions.filter((item) => {
      const date = item.jsDate;
      return (
        date instanceof Date &&
        !Number.isNaN(date.getTime()) &&
        date.getFullYear() === year &&
        date.getMonth() === month
      );
    });
  }, [transactions, year, month]);

  // Calcula resumo completo do mês separando Realizado (Pago/Recebido) de Previsto (Pendente)
  const summary = useMemo(() => {
    return monthlyTransactions.reduce(
      (acc, item) => {
        const value = Number(item.amount) || 0;
        const isPaid = item.status !== 'pending';

        if (item.type === 'income') {
          acc.income += value;
          acc.projectedBalance += value;
          if (isPaid) {
            acc.paidIncome += value;
            acc.currentBalance += value;
          } else {
            acc.pendingIncome += value;
          }
        } else {
          acc.expense += value;
          acc.projectedBalance -= value;
          if (isPaid) {
            acc.paidExpense += value;
            acc.currentBalance -= value;
          } else {
            acc.pendingExpense += value;
          }
        }

        acc.balance = acc.projectedBalance;
        return acc;
      },
      {
        income: 0,
        paidIncome: 0,
        pendingIncome: 0,
        expense: 0,
        paidExpense: 0,
        pendingExpense: 0,
        currentBalance: 0,
        projectedBalance: 0,
        balance: 0,
      }
    );
  }, [monthlyTransactions]);

  // Série histórica dos últimos 6 meses (até o mês selecionado no Dashboard) para o gráfico de barras
  const sixMonthSeries = useMemo(() => {
    const refYear = typeof year === 'number' ? year : new Date().getFullYear();
    const refMonth = typeof month === 'number' ? month : new Date().getMonth();

    const buckets = [];
    for (let offset = -5; offset <= 0; offset += 1) {
      const d = new Date(refYear, refMonth + offset, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      buckets.push({
        key: `${y}-${String(m + 1).padStart(2, '0')}`,
        year: y,
        month: m,
        label: formatShortMonthLabel(y, m),
        income: 0,
        expense: 0,
        balance: 0,
        isSelected: offset === 0,
      });
    }

    const bucketMap = buckets.reduce((acc, b) => {
      acc[b.key] = b;
      return acc;
    }, {});

    transactions.forEach((tx) => {
      const date = tx.jsDate;
      if (!(date instanceof Date) || Number.isNaN(date.getTime())) return;

      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const bucket = bucketMap[key];
      if (!bucket) return;

      const amount = Number(tx.amount) || 0;
      if (tx.type === 'income') {
        bucket.income = Number((bucket.income + amount).toFixed(2));
      } else {
        bucket.expense = Number((bucket.expense + amount).toFixed(2));
      }
      bucket.balance = Number((bucket.income - bucket.expense).toFixed(2));
    });

    return buckets;
  }, [transactions, year, month]);

  // Indicadores inteligentes (comparativo com o mês anterior + taxa de economia do mês)
  const insights = useMemo(() => {
    const currentBucket = sixMonthSeries[sixMonthSeries.length - 1] || {
      income: 0,
      expense: 0,
      balance: 0,
    };
    const prevBucket = sixMonthSeries[sixMonthSeries.length - 2] || {
      income: 0,
      expense: 0,
      balance: 0,
    };

    // 1. Variação percentual das despesas em relação ao mês anterior
    let expenseDiffPercent = null;
    const expenseDiffValue = currentBucket.expense - prevBucket.expense;
    if (prevBucket.expense > 0) {
      expenseDiffPercent = Math.round(
        ((currentBucket.expense - prevBucket.expense) / prevBucket.expense) * 100
      );
    }

    // 2. Taxa de economia da renda no mês selecionado
    let savingsRate = null;
    if (currentBucket.income > 0) {
      savingsRate = Math.round(
        ((currentBucket.income - currentBucket.expense) / currentBucket.income) * 100
      );
    }

    // 3. Categoria que mais pesou no orçamento do mês selecionado
    const expenseByCategory = {};
    monthlyTransactions.forEach((tx) => {
      if (tx.type !== 'expense') return;
      const catId = tx.categoryId || 'outros';
      expenseByCategory[catId] = (expenseByCategory[catId] || 0) + (Number(tx.amount) || 0);
    });

    let topCategoryId = null;
    let topCategoryAmount = 0;
    Object.entries(expenseByCategory).forEach(([catId, val]) => {
      if (val > topCategoryAmount) {
        topCategoryId = catId;
        topCategoryAmount = val;
      }
    });

    const topCategoryShare =
      currentBucket.expense > 0 && topCategoryAmount > 0
        ? Math.round((topCategoryAmount / currentBucket.expense) * 100)
        : 0;

    return {
      currentMonth: currentBucket,
      previousMonth: prevBucket,
      expenseDiffPercent,
      expenseDiffValue,
      savingsRate,
      topCategoryId,
      topCategoryAmount,
      topCategoryShare,
    };
  }, [sixMonthSeries, monthlyTransactions]);

  // Identifica contas pendentes em atraso ou que vencem nos próximos 7 dias (em toda a conta do usuário)
  const alerts = useMemo(() => {
    const overdue = [];
    const dueSoon = [];

    transactions.forEach((tx) => {
      if (tx.status !== 'pending') return;
      const diffDays = getDaysFromToday(tx.jsDate);

      if (diffDays < 0) {
        overdue.push({ ...tx, diffDays });
      } else if (diffDays <= 7) {
        dueSoon.push({ ...tx, diffDays });
      }
    });

    overdue.sort((a, b) => a.diffDays - b.diffDays);
    dueSoon.sort((a, b) => a.diffDays - b.diffDays);

    return {
      overdue,
      dueSoon,
      totalAlerts: overdue.length + dueSoon.length,
    };
  }, [transactions]);

  const addTransaction = useCallback(
    async (formData) => {
      if (!user) return null;
      return createTransaction(user.uid, formData);
    },
    [user]
  );

  const editTransaction = useCallback(
    async (transactionId, formData) => {
      if (!user) return;
      await updateTransaction(user.uid, transactionId, formData);
    },
    [user]
  );

  const toggleTransactionStatus = useCallback(
    async (transaction) => {
      if (!user || !transaction) return;
      const nextStatus = transaction.status === 'pending' ? 'paid' : 'pending';
      await updateTransactionStatus(user.uid, transaction.id, nextStatus);
    },
    [user]
  );

  const removeTransaction = useCallback(
    async (transactionId) => {
      if (!user) return;
      await deleteTransaction(user.uid, transactionId);
    },
    [user]
  );

  return {
    transactions,
    monthlyTransactions,
    summary,
    sixMonthSeries,
    insights,
    alerts,
    loading,
    error,
    addTransaction,
    editTransaction,
    toggleTransactionStatus,
    removeTransaction,
  };
}
