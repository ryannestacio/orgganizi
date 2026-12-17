// Converte Date ou Timestamp do Firestore para o formato brasileiro dd/mm/aaaa
export function formatDate(dateInput) {
  if (!dateInput) return '';

  // Se vier como Timestamp do Firestore (possui método toDate)
  const date =
    typeof dateInput?.toDate === 'function'
      ? dateInput.toDate()
      : new Date(dateInput);

  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

// Formata uma data para o input HTML type="date" (aaaa-mm-dd)
export function toInputDateValue(dateInput = new Date()) {
  const date =
    typeof dateInput?.toDate === 'function'
      ? dateInput.toDate()
      : new Date(dateInput);

  if (Number.isNaN(date.getTime())) return '';

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Converte string aaaa-mm-dd do input para objeto Date no horário local (meio-dia para evitar fuso)
export function fromInputDateValue(dateString) {
  if (!dateString) return new Date();
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0);
}

// Retorna o nome do mês e ano em português (ex: "Novembro de 2026")
export function formatMonthYear(year, monthIndex) {
  const date = new Date(year, monthIndex, 1);
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(date);

  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}
