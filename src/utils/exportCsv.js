import { formatDate } from './formatDate';

// Exporta a lista de lançamentos para um arquivo CSV compatível com Excel em português (separador ';' e UTF-8 com BOM)
export function exportTransactionsToCsv(
  transactions = [],
  categoryMap = {},
  filenameLabel = 'lancamentos'
) {
  if (!transactions || transactions.length === 0) return;

  const headers = [
    'Data',
    'Descrição',
    'Tipo',
    'Situação',
    'Categoria',
    'Forma de Pagamento',
    'Recorrência',
    'Valor (R$)',
  ];

  // Escapa aspas e pontos-e-vírgulas para não quebrar colunas no Excel
  function escapeCell(val) {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  }

  const rows = transactions.map((tx) => {
    const isIncome = tx.type === 'income';
    const isPending = tx.status === 'pending';
    const catName = categoryMap[tx.categoryId]?.name || 'Outros';
    const signedAmount = (isIncome ? 1 : -1) * (Number(tx.amount) || 0);
    const formattedNumber = signedAmount.toFixed(2).replace('.', ',');

    let recurrenceLabel = 'Único';
    if (tx.recurrenceType === 'fixed') {
      recurrenceLabel = 'Fixo Mensal';
    } else if (tx.recurrenceType === 'installment') {
      recurrenceLabel = `Parcelado (${tx.installmentIndex}/${tx.installmentTotal})`;
    }

    return [
      escapeCell(formatDate(tx.date || tx.jsDate)),
      escapeCell(tx.description || ''),
      escapeCell(isIncome ? 'Receita' : 'Despesa'),
      escapeCell(
        isPending
          ? isIncome
            ? 'Pendente (A receber)'
            : 'Pendente (A pagar)'
          : isIncome
          ? 'Recebido'
          : 'Pago'
      ),
      escapeCell(catName),
      escapeCell(tx.paymentMethod || 'Não informado'),
      escapeCell(recurrenceLabel),
      escapeCell(formattedNumber),
    ].join(';');
  });

  // \uFEFF (BOM UTF-8) garante que o Excel no Windows/Mac abra acentos como "Descrição" e "Alimentação" perfeitamente
  const csvContent = `\uFEFF${headers.join(';')}\r\n${rows.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  const safeName = filenameLabel
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-_]/g, '-');

  link.href = url;
  link.setAttribute('download', `orgganizi-${safeName}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
