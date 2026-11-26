// src/storage.js
// Persist the imported image in IndexedDB and user preferences in localStorage.

const DB_NAME = "map-measure";
const DB_VERSION = 1;
const STORE_NAME = "images";
const IMAGE_KEY = "current-image";
const ALPHA_KEY = "map-measure:overlay-alpha";

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
  });
}

export async function saveImage(blob) {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    await new Promise((resolve, reject) => {
      const request = store.put(blob, IMAGE_KEY);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
    return true;
  } catch {
    return false;
  }
}

export async function loadStoredImage() {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const blob = await new Promise((resolve, reject) => {
      const request = store.get(IMAGE_KEY);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    if (!blob) return null;

    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });

    return decodeImage(dataUrl);
  } catch {
    return null;
  }
}

export async function deleteStoredImage() {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    await new Promise((resolve, reject) => {
      const request = store.delete(IMAGE_KEY);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch {
    // Non-fatal.
  }
}

export function decodeImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to decode image"));
    img.src = dataUrl;
  });
}

export function saveOverlayAlpha(alpha) {
  try {
    localStorage.setItem(ALPHA_KEY, String(alpha));
  } catch {
    // Non-fatal: preference just won't persist.
  }
}

export function loadOverlayAlpha() {
  const value = parseFloat(localStorage.getItem(ALPHA_KEY));
  if (!Number.isFinite(value)) return null;
  return Math.min(Math.max(value, 0.1), 1);
}
