// Formata um número para o padrão de moeda brasileiro: R$ 1.234,56
export function formatCurrency(value) {
  const numericValue = Number(value) || 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(numericValue);
}

// Converte uma string digitada (ex: "1.234,56" ou "1234,56") para número decimal (1234.56)
export function parseCurrencyInput(rawValue) {
  if (typeof rawValue === 'number') return rawValue;
  if (!rawValue) return 0;

  // Remove tudo que não for dígito, vírgula ou ponto
  const cleaned = String(rawValue)
    .replace(/[^\d,.-]/g, '')
    .replace(/\./g, '')
    .replace(',', '.');

  const parsed = parseFloat(cleaned);
  return Number.isNaN(parsed) ? 0 : parsed;
}
