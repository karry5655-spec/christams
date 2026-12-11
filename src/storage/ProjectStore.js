// Local persistence via IndexedDB (supports large photos + imported audio/video Blobs)
// Plus portable .xmas JSON backup file export/import!

const DB_NAME = 'christmas-3d-2026-store';
const DB_VERSION = 1;
const STORE_NAME = 'snapshots';
const SNAPSHOT_KEY = 'latest';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveProjectToDB(snapshot) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(snapshot, SNAPSHOT_KEY);
    tx.oncomplete = () => {
      db.close();
      resolve(true);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function loadProjectFromDB() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(SNAPSHOT_KEY);
    req.onsuccess = () => {
      db.close();
      resolve(req.result || null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

export async function clearProjectFromDB() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(SNAPSHOT_KEY);
    tx.oncomplete = () => {
      db.close();
      resolve(true);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

// Export portable backup file (.xmas JSON) with photos, names, blessings, and theme
export function downloadBackupFile(snapshot) {
  const portable = {
    app: 'christmas-3d-2026',
    version: 1,
    savedAt: snapshot.savedAt,
    themeId: snapshot.themeId,
    mode: snapshot.mode,
    mainCard: snapshot.mainCard,
    photos: snapshot.photos
  };

  const blob = new Blob([JSON.stringify(portable)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `christmas-tree-2026-${dateTag}.xmas.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function parseBackupFile(file) {
  const text = await file.text();
  const data = JSON.parse(text);
  if (!data || data.app !== 'christmas-3d-2026' || !Array.isArray(data.photos)) {
    throw new Error('无效的圣诞树存档文件');
  }
  return data;
}
