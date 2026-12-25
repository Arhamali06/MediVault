/**
 * Keeps uploaded files in IndexedDB so they survive a refresh (localStorage can only hold text).
 * When IndexedDB is blocked or full, a file is held in memory until the page is closed.
 */
const DB_NAME = 'medivault-files';
const STORE = 'files';
const memory = new Map<string, File>();
let connection: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch((error: unknown) => {
    connection = null; // allow a later retry
    throw error;
  });
  return connection;
}

async function run<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const request = action(transaction.objectStore(STORE));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

/** Resolves to false when the file could only be kept in memory. */
export async function saveFile(id: string, file: File): Promise<boolean> {
  try {
    await run('readwrite', (store) => store.put(file, id));
    return true;
  } catch (error) {
    console.error('Unable to store the uploaded file permanently.', error);
    memory.set(id, file);
    return false;
  }
}

export async function getFile(id: string): Promise<File | null> {
  const held = memory.get(id);
  if (held) return held;
  try {
    return (await run<File | undefined>('readonly', (store) => store.get(id))) ?? null;
  } catch (error) {
    console.error('Unable to read the uploaded file.', error);
    return null;
  }
}

export async function deleteFile(id: string): Promise<void> {
  memory.delete(id);
  try {
    await run('readwrite', (store) => store.delete(id));
  } catch (error) {
    console.error('Unable to delete the stored file.', error);
  }
}

export async function clearFiles(): Promise<void> {
  memory.clear();
  try {
    await run('readwrite', (store) => store.clear());
  } catch (error) {
    console.error('Unable to clear stored files.', error);
  }
}
