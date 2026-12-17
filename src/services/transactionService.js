import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  onSnapshot,
  query,
  orderBy,
  Timestamp,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { parseCurrencyInput } from '../utils/formatCurrency';
import { fromInputDateValue } from '../utils/formatDate';

// Formas de pagamento opcionais disponíveis no sistema
export const PAYMENT_METHODS = [
  { value: '', label: 'Não informado (opcional)' },
  { value: 'Pix', label: 'Pix' },
  { value: 'Cartão de Crédito', label: 'Cartão de Crédito' },
  { value: 'Cartão de Débito', label: 'Cartão de Débito' },
  { value: 'Dinheiro', label: 'Dinheiro' },
  { value: 'Boleto', label: 'Boleto' },
  { value: 'Transferência', label: 'Transferência' },
];

// Referência para a subcoleção users/{uid}/transactions
function getTransactionsRef(uid) {
  return collection(db, 'users', uid, 'transactions');
}

// Soma meses a uma data preservando o dia de vencimento (ex: 31/jan + 1 mês -> 28/fev)
function addMonthsPreservingDay(baseDate, monthsToAdd) {
  const year = baseDate.getFullYear();
  const month = baseDate.getMonth() + monthsToAdd;
  const day = baseDate.getDate();

  const candidate = new Date(year, month, day, 12, 0, 0);
  // Se o mês de destino tiver menos dias (ex: fevereiro), ajusta para o último dia do mês
  if (candidate.getDate() !== day) {
    return new Date(year, month + 1, 0, 12, 0, 0);
  }
  return candidate;
}

// Escuta em tempo real todos os lançamentos do usuário ordenados por data (mais recentes primeiro)
export function subscribeToUserTransactions(uid, onUpdate, onError) {
  if (!db || !uid) return () => {};

  const q = query(getTransactionsRef(uid), orderBy('date', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const jsDate =
          typeof data.date?.toDate === 'function'
            ? data.date.toDate()
            : new Date(data.date);

        // Lançamentos antigos sem o campo status são tratados como 'paid' (já pagos/recebidos)
        const status = data.status === 'pending' ? 'pending' : 'paid';

        return {
          id: docSnap.id,
          ...data,
          status,
          amount: Number(data.amount) || 0,
          jsDate,
        };
      });

      onUpdate(list);
    },
    (err) => {
      console.error('Erro ao escutar lançamentos:', err);
      if (onError) onError(err);
    }
  );
}

// Valida e normaliza os campos do lançamento garantindo limites seguros, amount numérico e date como Timestamp
function normalizeTransactionPayload(uid, formData) {
  const numericAmount = parseCurrencyInput(formData.amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error('Informe um valor maior que R$ 0,00.');
  }
  if (numericAmount > 100000000) {
    throw new Error('O valor máximo permitido por lançamento é R$ 100.000.000,00.');
  }

  const trimmedDescription = (formData.description || '').trim();
  if (!trimmedDescription) {
    throw new Error('Digite uma descrição para o lançamento.');
  }
  if (trimmedDescription.length > 120) {
    throw new Error('A descrição deve ter no máximo 120 caracteres.');
  }

  if (!formData.categoryId || String(formData.categoryId).length > 60) {
    throw new Error('Selecione uma categoria válida.');
  }

  const safePaymentMethod = String(formData.paymentMethod || '').slice(0, 40);

  const jsDate =
    formData.date instanceof Date
      ? formData.date
      : fromInputDateValue(formData.date);

  return {
    uid,
    type: formData.type === 'income' ? 'income' : 'expense',
    status: formData.status === 'pending' ? 'pending' : 'paid',
    amount: Number(numericAmount.toFixed(2)), // Sempre salvo como número decimal
    description: trimmedDescription,
    categoryId: formData.categoryId,
    date: Timestamp.fromDate(jsDate), // Sempre salvo como Timestamp do Firestore
    paymentMethod: safePaymentMethod,
  };
}

// Adiciona um novo lançamento (único, fixo mensal ou parcelado) em users/{uid}/transactions
export async function createTransaction(uid, formData) {
  if (!db || !uid) throw new Error('Usuário não autenticado.');

  const basePayload = normalizeTransactionPayload(uid, formData);
  const repeatMode = formData.repeatMode || 'single'; // 'single' | 'fixed' | 'installment'
  const rawCount = Number(formData.repeatCount) || 1;
  const repeatCount = Math.min(Math.max(rawCount, 2), 60);

  // Caso 1: Lançamento Único normal
  if (repeatMode === 'single' || rawCount <= 1) {
    const docRef = await addDoc(getTransactionsRef(uid), {
      ...basePayload,
      recurrenceType: 'single',
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  }

  // Caso 2: Lançamento Repetido (Fixo Mensal ou Parcelado em Nx) salvo em lote (writeBatch)
  const batch = writeBatch(db);
  const groupId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const startDate =
    formData.date instanceof Date
      ? formData.date
      : fromInputDateValue(formData.date);

  // No modo parcelado, o usuário pode informar o valor da parcela ou o valor total da compra
  const installmentValueMode = formData.installmentValueMode || 'per_installment';
  const totalInputAmount = basePayload.amount;
  const baseInstallmentAmount =
    repeatMode === 'installment' && installmentValueMode === 'total'
      ? Number((totalInputAmount / repeatCount).toFixed(2))
      : totalInputAmount;

  let firstDocId = null;

  for (let i = 0; i < repeatCount; i += 1) {
    const itemRef = doc(getTransactionsRef(uid));
    if (i === 0) firstDocId = itemRef.id;

    const dueDate = addMonthsPreservingDay(startDate, i);
    const installmentNumber = i + 1;

    // Ajusta diferença de centavos na última parcela caso tenha dividido um valor total
    let itemAmount = baseInstallmentAmount;
    if (
      repeatMode === 'installment' &&
      installmentValueMode === 'total' &&
      i === repeatCount - 1
    ) {
      const previousSum = Number((baseInstallmentAmount * (repeatCount - 1)).toFixed(2));
      itemAmount = Number((totalInputAmount - previousSum).toFixed(2));
    }

    // O primeiro mês respeita o status escolhido (Pago ou Pendente); os meses futuros nascem como Pendentes
    const itemStatus = i === 0 ? basePayload.status : 'pending';

    // Descrição clara indicando a parcela (ex: "Notebook (1/10)") ou mantendo o nome limpo na despesa fixa
    const itemDescription =
      repeatMode === 'installment'
        ? `${basePayload.description} (${installmentNumber}/${repeatCount})`
        : basePayload.description;

    batch.set(itemRef, {
      ...basePayload,
      amount: itemAmount,
      description: itemDescription,
      status: itemStatus,
      date: Timestamp.fromDate(dueDate),
      recurrenceType: repeatMode, // 'fixed' ou 'installment'
      recurrenceGroupId: groupId,
      installmentIndex: installmentNumber,
      installmentTotal: repeatCount,
      createdAt: serverTimestamp(),
    });
  }

  await batch.commit();
  return firstDocId;
}

// Atualiza um lançamento existente
export async function updateTransaction(uid, transactionId, formData) {
  if (!db || !uid) throw new Error('Usuário não autenticado.');

  const payload = normalizeTransactionPayload(uid, formData);
  const docRef = doc(db, 'users', uid, 'transactions', transactionId);

  await updateDoc(docRef, {
    ...payload,
    updatedAt: serverTimestamp(),
  });
}

// Alterna rapidamente o status entre Pago/Recebido ('paid') e Pendente ('pending') com 1 clique
export async function updateTransactionStatus(uid, transactionId, newStatus) {
  if (!db || !uid) throw new Error('Usuário não autenticado.');

  const docRef = doc(db, 'users', uid, 'transactions', transactionId);
  await updateDoc(docRef, {
    status: newStatus === 'pending' ? 'pending' : 'paid',
    updatedAt: serverTimestamp(),
  });
}

// Exclui um lançamento do usuário
export async function deleteTransaction(uid, transactionId) {
  if (!db || !uid) throw new Error('Usuário não autenticado.');

  const docRef = doc(db, 'users', uid, 'transactions', transactionId);
  await deleteDoc(docRef);
}
