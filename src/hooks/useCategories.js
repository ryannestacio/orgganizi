import { useEffect, useState, useCallback } from 'react';
import {
  collection,
  onSnapshot,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import {
  createCategory,
  deleteCategory,
  DEFAULT_CATEGORIES,
} from '../services/categoryService';

// Hook que mantém a lista de categorias do usuário sincronizada em tempo real
export function useCategories() {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user || !db) {
      setCategories([]);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    const q = query(
      collection(db, 'users', user.uid, 'categories'),
      orderBy('name', 'asc')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
        // Caso o batch inicial ainda esteja salvando, usa as categorias padrão como fallback imediato
        setCategories(list.length > 0 ? list : DEFAULT_CATEGORIES);
        setLoading(false);
      },
      (err) => {
        console.error('Erro ao buscar categorias:', err);
        setError('Não foi possível carregar suas categorias.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Mapa rápido por id para encontrar nome, cor e ícone de qualquer categoria em O(1)
  const categoryMap = categories.reduce((acc, cat) => {
    acc[cat.id] = cat;
    return acc;
  }, {});

  const addCategory = useCallback(
    async (data) => {
      if (!user) return null;
      return createCategory(user.uid, data);
    },
    [user]
  );

  const removeCategory = useCallback(
    async (categoryId) => {
      if (!user) return;
      await deleteCategory(user.uid, categoryId);
    },
    [user]
  );

  return {
    categories,
    categoryMap,
    loading,
    error,
    addCategory,
    removeCategory,
  };
}
