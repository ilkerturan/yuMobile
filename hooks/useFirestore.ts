import { useState, useEffect } from 'react';
import {
  collection,
  query,
  onSnapshot,
  DocumentData,
  Query,
} from 'firebase/firestore';

export function useFirestoreQuery<T = DocumentData>(
  firestoreQuery: Query | null
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!firestoreQuery) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubscribe = onSnapshot(
      firestoreQuery,
      (snapshot) => {
        const results: T[] = [];
        snapshot.forEach((doc) => {
          results.push({ id: doc.id, ...doc.data() } as T);
        });
        setData(results);
        setLoading(false);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [firestoreQuery]);

  return { data, loading, error };
}