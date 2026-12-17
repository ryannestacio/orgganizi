import {
  collection,
  doc,
  getDocs,
  addDoc,
  deleteDoc,
  writeBatch,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';

// As 8 categorias padrão exigidas pelo MVP (usando ícones profissionais do Font Awesome)
export const DEFAULT_CATEGORIES = [
  { id: 'alimentacao', name: 'Alimentação', color: '#D97724', icon: 'fa-utensils', isDefault: true },
  { id: 'moradia', name: 'Moradia', color: '#8C5E3C', icon: 'fa-house', isDefault: true },
  { id: 'transporte', name: 'Transporte', color: '#3B7A8C', icon: 'fa-car', isDefault: true },
  { id: 'saude', name: 'Saúde', color: '#C04A3E', icon: 'fa-heart-pulse', isDefault: true },
  { id: 'lazer', name: 'Lazer', color: '#C88A2B', icon: 'fa-champagne-glasses', isDefault: true },
  { id: 'educacao', name: 'Educação', color: '#5B6E99', icon: 'fa-graduation-cap', isDefault: true },
  { id: 'contas', name: 'Contas', color: '#9E6B43', icon: 'fa-file-invoice-dollar', isDefault: true },
  { id: 'outros', name: 'Outros', color: '#7A7067', icon: 'fa-box-open', isDefault: true },
];

// Referência para a subcoleção users/{uid}/categories
function getCategoriesRef(uid) {
  return collection(db, 'users', uid, 'categories');
}

// Garante que as 8 categorias padrão existam na conta do usuário (chamado no primeiro acesso)
export async function ensureDefaultCategories(uid) {
  if (!db || !uid) return [];

  const categoriesRef = getCategoriesRef(uid);
  const snapshot = await getDocs(categoriesRef);

  // Se o usuário ainda não tem nenhuma categoria, cria as 8 padrão em lote (batch)
  if (snapshot.empty) {
    const batch = writeBatch(db);

    DEFAULT_CATEGORIES.forEach((cat) => {
      const catDocRef = doc(db, 'users', uid, 'categories', cat.id);
      batch.set(catDocRef, {
        uid,
        name: cat.name,
        color: cat.color,
        icon: cat.icon,
        isDefault: true,
        createdAt: serverTimestamp(),
      });
    });

    await batch.commit();
  }
}

// Busca todas as categorias do usuário autenticado
export async function getUserCategories(uid) {
  if (!db || !uid) return [];

  const q = query(getCategoriesRef(uid), orderBy('name', 'asc'));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  }));
}

// Cria uma nova categoria personalizada para o usuário
export async function createCategory(uid, { name, color, icon }) {
  if (!db || !uid) throw new Error('Usuário não autenticado.');

  const trimmedName = name.trim();
  if (!trimmedName) throw new Error('Digite um nome para a categoria.');
  if (trimmedName.length > 40) {
    throw new Error('O nome da categoria deve ter no máximo 40 caracteres.');
  }

  const docRef = await addDoc(getCategoriesRef(uid), {
    uid,
    name: trimmedName,
    color: color || '#C88A2B',
    icon: icon || 'fa-tag',
    isDefault: false,
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

// Exclui uma categoria personalizada (impede exclusão das categorias padrão por segurança)
export async function deleteCategory(uid, categoryId) {
  if (!db || !uid) throw new Error('Usuário não autenticado.');
  const docRef = doc(db, 'users', uid, 'categories', categoryId);
  await deleteDoc(docRef);
}
