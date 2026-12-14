// Team-recorded caller lines, stored on this device in IndexedDB.
// Keyed by `${scenarioId}:${nodeId}`. Loaded into a sync cache of object URLs.
const DB = 'trust-protocol-voices', STORE = 'clips';
const cache = new Map<string, string>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((res, rej) => { const req = fn(db.transaction(STORE, mode).objectStore(STORE)); req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
}

export const customVoices = {
  get: (key: string) => cache.get(key),
  keys: () => [...cache.keys()],
  subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; },
  async load() {
    try {
      const db = await open();
      await new Promise<void>((res) => {
        const req = db.transaction(STORE).objectStore(STORE).openCursor();
        req.onsuccess = () => { const c = req.result; if (!c) { res(); return; } cache.set(String(c.key), URL.createObjectURL(c.value as Blob)); c.continue(); };
        req.onerror = () => res();
      });
      notify();
    } catch { /* IndexedDB unavailable */ }
  },
  async set(key: string, blob: Blob) {
    await tx('readwrite', (s) => s.put(blob, key));
    const old = cache.get(key); if (old) URL.revokeObjectURL(old);
    cache.set(key, URL.createObjectURL(blob)); notify();
  },
  async remove(key: string) {
    await tx('readwrite', (s) => s.delete(key));
    const old = cache.get(key); if (old) URL.revokeObjectURL(old);
    cache.delete(key); notify();
  },
  async exportPack() {
    const out: Record<string, string> = {};
    for (const [k, url] of cache) {
      const b = await (await fetch(url)).blob();
      out[k] = await new Promise<string>((r) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result)); fr.readAsDataURL(b); });
    }
    return new Blob([JSON.stringify({ app: 'trust-protocol', version: 1, clips: out })], { type: 'application/json' });
  },
  async importPack(file: File) {
    const data = JSON.parse(await file.text()) as { clips?: Record<string, string> };
    let n = 0;
    for (const [k, d] of Object.entries(data.clips ?? {})) { if (!d.startsWith('data:audio')) continue; await this.set(k, await (await fetch(d)).blob()); n++; }
    return n;
  },
};
