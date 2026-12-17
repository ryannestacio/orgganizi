import { useEffect, useState } from 'react';
import Button from './Button';
import Input from './Input';
import Icon from './Icon';
import { PAYMENT_METHODS } from '../services/transactionService';
import { formatCurrency, parseCurrencyInput } from '../utils/formatCurrency';
import { toInputDateValue } from '../utils/formatDate';

// Modal reutilizável + Formulário completo de Novo / Editar Lançamento (com Repetição Fixa e Parcelamento)
export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  // Propriedades específicas quando usado como Modal de Lançamento
  initialData = null,
  categories = [],
  onSaveTransaction,
}) {
  const isTransactionModal = typeof onSaveTransaction === 'function';

  const [type, setType] = useState('expense');
  const [status, setStatus] = useState('paid');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(toInputDateValue(new Date()));
  const [paymentMethod, setPaymentMethod] = useState('');

  // Campos de repetição (apenas ao criar novo lançamento)
  const [repeatMode, setRepeatMode] = useState('single'); // 'single' | 'fixed' | 'installment'
  const [repeatCount, setRepeatCount] = useState(12);
  const [installmentValueMode, setInstallmentValueMode] = useState('per_installment'); // 'per_installment' | 'total'

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Preenche o formulário quando abrir para criar ou editar um lançamento
  useEffect(() => {
    if (!isOpen || !isTransactionModal) return;

    setError('');
    if (initialData) {
      setType(initialData.type || 'expense');
      setStatus(initialData.status === 'pending' ? 'pending' : 'paid');
      setAmount(
        initialData.amount
          ? Number(initialData.amount).toFixed(2).replace('.', ',')
          : ''
      );
      setDescription(initialData.description || '');
      setCategoryId(initialData.categoryId || categories[0]?.id || 'alimentacao');
      setDate(toInputDateValue(initialData.date || initialData.jsDate || new Date()));
      setPaymentMethod(initialData.paymentMethod || '');
      setRepeatMode('single');
      setRepeatCount(1);
    } else {
      setType('expense');
      setStatus('paid');
      setAmount('');
      setDescription('');
      setCategoryId(categories[0]?.id || 'alimentacao');
      setDate(toInputDateValue(new Date()));
      setPaymentMethod('');
      setRepeatMode('single');
      setRepeatCount(12);
      setInstallmentValueMode('per_installment');
    }
  }, [isOpen, initialData, categories, isTransactionModal]);

  // Quando o usuário escolhe uma data futura ao criar um lançamento novo, sugere "Pendente" automaticamente
  function handleDateChange(newDateStr) {
    setDate(newDateStr);
    if (!initialData && newDateStr) {
      const todayStr = toInputDateValue(new Date());
      if (newDateStr > todayStr) {
        setStatus('pending');
      }
    }
  }

  function handleSelectRepeatMode(mode) {
    setRepeatMode(mode);
    if (mode === 'fixed') {
      setRepeatCount(12);
    } else if (mode === 'installment') {
      setRepeatCount(6);
    }
  }

  // Fecha o modal ao pressionar a tecla ESC
  useEffect(() => {
    if (!isOpen) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Cálculo da prévia ao vivo quando for Fixo Mensal ou Parcelado
  const numericTypedAmount = parseCurrencyInput(amount);
  const parsedCount = Math.min(Math.max(Number(repeatCount) || 2, 2), 60);
  const previewPerMonth =
    repeatMode === 'installment' && installmentValueMode === 'total'
      ? numericTypedAmount / parsedCount
      : numericTypedAmount;
  const previewTotal =
    repeatMode === 'installment' && installmentValueMode === 'total'
      ? numericTypedAmount
      : numericTypedAmount * parsedCount;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);

    try {
      await onSaveTransaction({
        type,
        status,
        amount,
        description,
        categoryId: categoryId || categories[0]?.id || 'outros',
        date,
        paymentMethod,
        repeatMode: initialData ? 'single' : repeatMode,
        repeatCount: initialData ? 1 : parsedCount,
        installmentValueMode,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Não foi possível salvar o lançamento.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="modal-content">
        <header className="modal-header">
          <h2 className="modal-title">
            {title || (initialData ? 'Editar Lançamento' : 'Novo Lançamento')}
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Fechar janela"
          >
            <Icon name="fa-xmark" />
          </button>
        </header>

        <div className="modal-body">
          {isTransactionModal ? (
            <form onSubmit={handleSubmit} className="transaction-form">
              {/* Seletor rápido de Despesa ou Receita */}
              <div className="type-toggle" role="group" aria-label="Tipo de lançamento">
                <button
                  type="button"
                  className={`type-toggle-btn expense ${
                    type === 'expense' ? 'active' : ''
                  }`}
                  onClick={() => setType('expense')}
                >
                  <Icon name="fa-arrow-trend-down" /> Despesa (Saída)
                </button>
                <button
                  type="button"
                  className={`type-toggle-btn income ${
                    type === 'income' ? 'active' : ''
                  }`}
                  onClick={() => setType('income')}
                >
                  <Icon name="fa-arrow-trend-up" /> Receita (Entrada)
                </button>
              </div>

              {/* Seletor de Situação: Pago/Recebido vs Pendente (Agendado) */}
              <div className="form-group">
                <span className="form-label">
                  {repeatMode === 'single'
                    ? 'Situação do lançamento'
                    : 'Situação da 1ª parcela / 1º mês'}
                </span>
                <div className="status-toggle" role="group" aria-label="Situação">
                  <button
                    type="button"
                    className={`status-toggle-btn paid ${
                      status === 'paid' ? 'active' : ''
                    }`}
                    onClick={() => setStatus('paid')}
                  >
                    <Icon name="fa-circle-check" />{' '}
                    {type === 'income' ? 'Já recebido' : 'Já pago'}
                  </button>
                  <button
                    type="button"
                    className={`status-toggle-btn pending ${
                      status === 'pending' ? 'active' : ''
                    }`}
                    onClick={() => setStatus('pending')}
                  >
                    <Icon name="fa-clock" />{' '}
                    {type === 'income' ? 'A receber (Pendente)' : 'A pagar (Pendente)'}
                  </button>
                </div>
              </div>

              {error && (
                <div className="alert alert-error" role="alert">
                  {error}
                </div>
              )}

              <div className="form-row-2">
                <Input
                  label={
                    repeatMode === 'installment' && installmentValueMode === 'total'
                      ? 'Valor Total da Compra (R$)'
                      : repeatMode === 'installment'
                      ? 'Valor de Cada Parcela (R$)'
                      : repeatMode === 'fixed'
                      ? 'Valor Mensal (R$)'
                      : 'Valor (R$)'
                  }
                  id="tx-amount"
                  type="text"
                  inputMode="decimal"
                  placeholder="Ex.: 150,00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  autoFocus
                />

                <Input
                  label={
                    repeatMode !== 'single'
                      ? 'Data do 1º vencimento'
                      : status === 'pending'
                      ? 'Data de vencimento'
                      : 'Data'
                  }
                  id="tx-date"
                  type="date"
                  value={date}
                  onChange={(e) => handleDateChange(e.target.value)}
                  required
                />
              </div>

              <Input
                label="Descrição"
                id="tx-description"
                type="text"
                maxLength={120}
                placeholder={
                  type === 'income'
                    ? 'Ex.: Salário, Aluguel recebido, Freelance...'
                    : repeatMode === 'fixed'
                    ? 'Ex.: Aluguel, Internet, Academia, Condomínio...'
                    : repeatMode === 'installment'
                    ? 'Ex.: Celular novo, Geladeira, Curso...'
                    : 'Ex.: Conta de luz, Supermercado, Farmácia...'
                }
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />

              <div className="form-row-2">
                <Input
                  label="Categoria"
                  id="tx-category"
                  type="select"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </Input>

                <Input
                  label="Forma de pagamento"
                  id="tx-payment"
                  type="select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm.value} value={pm.value}>
                      {pm.label}
                    </option>
                  ))}
                </Input>
              </div>

              {/* Opção de Repetir Lançamento: Único, Fixo Mensal ou Parcelado */}
              {!initialData && (
                <div className="repeat-box">
                  <span className="form-label">Repetir lançamento?</span>
                  <div className="repeat-mode-tabs" role="group" aria-label="Repetição">
                    <button
                      type="button"
                      className={`repeat-tab-btn ${
                        repeatMode === 'single' ? 'active' : ''
                      }`}
                      onClick={() => handleSelectRepeatMode('single')}
                    >
                      Único
                    </button>
                    <button
                      type="button"
                      className={`repeat-tab-btn ${
                        repeatMode === 'fixed' ? 'active' : ''
                      }`}
                      onClick={() => handleSelectRepeatMode('fixed')}
                    >
                      <Icon name="fa-rotate" /> Fixo Mensal
                    </button>
                    <button
                      type="button"
                      className={`repeat-tab-btn ${
                        repeatMode === 'installment' ? 'active' : ''
                      }`}
                      onClick={() => handleSelectRepeatMode('installment')}
                    >
                      <Icon name="fa-credit-card" /> Parcelado
                    </button>
                  </div>

                  {repeatMode === 'fixed' && (
                    <div className="repeat-details">
                      <Input
                        label="Repetir por quantos meses?"
                        id="tx-fixed-months"
                        type="select"
                        value={repeatCount}
                        onChange={(e) => setRepeatCount(Number(e.target.value))}
                      >
                        <option value={3}>Próximos 3 meses</option>
                        <option value={6}>Próximos 6 meses (Semestre)</option>
                        <option value={12}>Próximos 12 meses (1 Ano)</option>
                        <option value={24}>Próximos 24 meses (2 Anos)</option>
                      </Input>

                      <p className="repeat-preview-text">
                        Serão criados <strong>{parsedCount} lançamentos mensais</strong> de{' '}
                        <strong className="currency-value">
                          {formatCurrency(previewPerMonth)}
                        </strong>{' '}
                        no mesmo dia de cada mês (os próximos meses ficarão agendados como{' '}
                        <em>Pendentes</em>).
                      </p>
                    </div>
                  )}

                  {repeatMode === 'installment' && (
                    <div className="repeat-details">
                      <div className="form-row-2">
                        <Input
                          label="Número de parcelas"
                          id="tx-installments"
                          type="select"
                          value={repeatCount}
                          onChange={(e) => setRepeatCount(Number(e.target.value))}
                        >
                          {Array.from({ length: 23 }, (_, idx) => idx + 2).map((n) => (
                            <option key={n} value={n}>
                              {n}x parcelas
                            </option>
                          ))}
                          <option value={36}>36x parcelas</option>
                          <option value={48}>48x parcelas</option>
                        </Input>

                        <Input
                          label="O valor digitado acima é:"
                          id="tx-installment-mode"
                          type="select"
                          value={installmentValueMode}
                          onChange={(e) => setInstallmentValueMode(e.target.value)}
                        >
                          <option value="per_installment">Valor de cada parcela</option>
                          <option value="total">Valor total (dividir pelas parcelas)</option>
                        </Input>
                      </div>

                      <p className="repeat-preview-text">
                        Resumo: <strong>{parsedCount}x</strong> de{' '}
                        <strong className="currency-value">
                          {formatCurrency(previewPerMonth)}
                        </strong>{' '}
                        (Total:{' '}
                        <strong className="currency-value">
                          {formatCurrency(previewTotal)}
                        </strong>
                        ). As parcelas <code>1/{parsedCount}</code> até{' '}
                        <code>
                          {parsedCount}/{parsedCount}
                        </code>{' '}
                        serão geradas automaticamente nos meses seguintes!
                      </p>
                    </div>
                  )}
                </div>
              )}

              <footer className="modal-footer">
                <Button type="button" variant="ghost" onClick={onClose}>
                  Cancelar
                </Button>
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving
                    ? 'Salvando...'
                    : initialData
                    ? 'Salvar alterações'
                    : repeatMode === 'fixed'
                    ? `Gerar ${parsedCount} meses fixos`
                    : repeatMode === 'installment'
                    ? `Gerar ${parsedCount} parcelas`
                    : 'Adicionar lançamento'}
                </Button>
              </footer>
            </form>
          ) : (
            children
          )}
        </div>
      </div>
    </div>
  );
}
