const stringCache = new Map<string, string | null>();

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === null) {
      stringCache.clear();
    } else {
      stringCache.delete(event.key);
    }
  });
}

function loadString(key: string): string | null {
  if (stringCache.has(key)) {
    return stringCache.get(key) ?? null;
  }
  try {
    const value = localStorage.getItem(key);
    stringCache.set(key, value);
    return value;
  } catch {
    return null;
  }
}

function saveString(key: string, value: string): void {
  stringCache.set(key, value);
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function loadJson<T>(key: string, fallback: T): T {
  const raw = loadString(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown): void {
  try {
    saveString(key, JSON.stringify(value));
  } catch {
    // Ignore serialization or storage quota errors
  }
}

function remove(key: string): void {
  stringCache.set(key, null);
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

export const appStorage = {
  loadString,
  saveString,
  loadJson,
  saveJson,
  remove,
};
