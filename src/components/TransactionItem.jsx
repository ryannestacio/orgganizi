import { useState } from 'react';
import { formatCurrency } from '../utils/formatCurrency';
import { formatDate } from '../utils/formatDate';
import { getDaysFromToday } from '../hooks/useTransactions';
import Button from './Button';
import Icon from './Icon';

// Exibe uma linha de lançamento com status (Pago/Pendente), botão de 1 clique "Dar baixa", editar e excluir
export default function TransactionItem({
  transaction,
  category,
  onToggleStatus,
  onEdit,
  onDelete,
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toggling, setToggling] = useState(false);

  const isIncome = transaction.type === 'income';
  const isPending = transaction.status === 'pending';
  const diffDays = isPending ? getDaysFromToday(transaction.jsDate) : 0;
  const isOverdue = isPending && diffDays < 0;
  const isDueToday = isPending && diffDays === 0;

  const catName = category?.name || 'Outros';
  const catIcon = category?.icon || 'fa-box-open';
  const catColor = category?.color || '#C88A2B';

  async function handleConfirmDelete() {
    setDeleting(true);
    try {
      await onDelete(transaction.id);
    } finally {
      setDeleting(false);
      setConfirmingDelete(false);
    }
  }

  async function handleQuickToggleStatus() {
    if (!onToggleStatus) return;
    setToggling(true);
    try {
      await onToggleStatus(transaction);
    } finally {
      setToggling(false);
    }
  }

  // Texto amigável do selo de status (Pago / Recebido / Em atraso / Vence hoje / Pendente)
  function renderStatusBadge() {
    if (!isPending) {
      return (
        <span className="status-pill status-pill-paid">
          <Icon name="fa-check" /> {isIncome ? 'Recebido' : 'Pago'}
        </span>
      );
    }

    if (isOverdue) {
      const daysLate = Math.abs(diffDays);
      return (
        <span className="status-pill status-pill-overdue">
          <Icon name="fa-triangle-exclamation" /> Atrasado ({daysLate}{' '}
          {daysLate === 1 ? 'dia' : 'dias'})
        </span>
      );
    }

    if (isDueToday) {
      return (
        <span className="status-pill status-pill-today">
          <Icon name="fa-bell" /> Vence hoje!
        </span>
      );
    }

    if (diffDays > 0 && diffDays <= 7) {
      return (
        <span className="status-pill status-pill-soon">
          <Icon name="fa-clock" /> Vence em {diffDays}{' '}
          {diffDays === 1 ? 'dia' : 'dias'}
        </span>
      );
    }

    return (
      <span className="status-pill status-pill-pending">
        <Icon name="fa-clock" /> {isIncome ? 'A receber' : 'A pagar'}
      </span>
    );
  }

  return (
    <div
      className={`transaction-item ${isPending ? 'transaction-item-pending' : ''} ${
        isOverdue ? 'transaction-item-overdue' : ''
      }`}
    >
      <div className="transaction-main">
        <div
          className="transaction-icon"
          style={{
            backgroundColor: `${catColor}18`,
            borderColor: `${catColor}55`,
            color: catColor,
          }}
          aria-hidden="true"
        >
          <Icon name={catIcon} />
        </div>

        <div className="transaction-info">
          <div className="transaction-title-row">
            <strong className="transaction-description">
              {transaction.description}
            </strong>
            {transaction.recurrenceType === 'fixed' && (
              <span className="recurrence-badge">
                <Icon name="fa-rotate" /> Fixa
              </span>
            )}
            {transaction.recurrenceType === 'installment' && (
              <span className="recurrence-badge installment">
                <Icon name="fa-credit-card" /> Parcela{' '}
                {transaction.installmentIndex}/{transaction.installmentTotal}
              </span>
            )}
            {renderStatusBadge()}
          </div>

          <div className="transaction-meta">
            <span>{catName}</span>
            <span className="meta-dot">•</span>
            <span>
              {isPending ? 'Vencimento: ' : ''}
              {formatDate(transaction.date || transaction.jsDate)}
            </span>
            {transaction.paymentMethod && (
              <>
                <span className="meta-dot">•</span>
                <span>{transaction.paymentMethod}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="transaction-right">
        <span
          className={`currency-value transaction-amount ${
            isIncome ? 'text-income' : 'text-expense'
          }`}
        >
          {isIncome ? '+ ' : '- '}
          {formatCurrency(transaction.amount)}
        </span>

        <div className="transaction-actions">
          {!confirmingDelete ? (
            <>
              {/* Botão de 1 clique para dar baixa (ou reabrir caso tenha marcado por engano) */}
              {onToggleStatus && (
                <button
                  type="button"
                  className={`settle-btn ${
                    isPending ? 'settle-btn-pending' : 'settle-btn-paid'
                  }`}
                  onClick={handleQuickToggleStatus}
                  disabled={toggling}
                  title={
                    isPending
                      ? isIncome
                        ? 'Confirmar recebimento com 1 clique'
                        : 'Dar baixa / Marcar como pago com 1 clique'
                      : 'Voltar para pendente'
                  }
                >
                  {toggling ? (
                    '...'
                  ) : isPending ? (
                    <>
                      <Icon name="fa-check" />{' '}
                      {isIncome ? 'Marcar recebido' : 'Dar baixa'}
                    </>
                  ) : (
                    <>
                      <Icon name="fa-rotate-left" /> Reabrir
                    </>
                  )}
                </button>
              )}

              {onEdit && (
                <button
                  type="button"
                  className="action-btn"
                  onClick={() => onEdit(transaction)}
                  title="Editar lançamento"
                >
                  <Icon name="fa-pen" /> Editar
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  className="action-btn action-btn-danger"
                  onClick={() => setConfirmingDelete(true)}
                  title="Excluir lançamento"
                >
                  <Icon name="fa-trash-can" /> Excluir
                </button>
              )}
            </>
          ) : (
            <div className="confirm-delete-inline">
              <span className="confirm-text">Confirmar exclusão?</span>
              <Button
                variant="danger"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="btn-xs"
              >
                {deleting ? '...' : 'Sim, excluir'}
              </Button>
              <Button
                variant="ghost"
                onClick={() => setConfirmingDelete(false)}
                disabled={deleting}
                className="btn-xs"
              >
                Não
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
