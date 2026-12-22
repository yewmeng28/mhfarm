/** A tiny key-value store, so the save manager can be tested without a browser. */
export interface Storage {
  read(key: string): Promise<string | undefined>;
  write(key: string, value: string): Promise<void>;
}

const STORE = 'saves';

export async function openIndexedDb(name = 'mhfarm'): Promise<Storage> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  const run = <T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) =>
    new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = action(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });

  return {
    read: (key) => run('readonly', (store) => store.get(key) as IDBRequest<string | undefined>),
    write: async (key, value) => {
      await run('readwrite', (store) => store.put(value, key));
    },
  };
}
