import { useEffect, useReducer } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';

/**
 * Cache foto profil publik (thumbnail) per username.
 * Data berasal dari koleksi `publicAvatars/{username}` yang boleh dibaca siapa pun,
 * sementara dokumen `users/{uid}` (berisi email) tetap privat.
 * Setiap username dibaca maksimal satu kali per sesi.
 */
const cache = new Map<string, string | null>();
const inflight = new Map<string, Promise<void>>();
const listeners = new Map<string, Set<() => void>>();

function notify(username: string) {
  listeners.get(username)?.forEach((cb) => cb());
}

export function getCachedAvatar(username: string): string | null | undefined {
  return cache.get(username);
}

/** Dipanggil setelah pengguna mengganti/menghapus foto agar semua tampilan langsung ikut berubah. */
export function setCachedAvatar(username: string, url: string | null) {
  cache.set(username, url);
  notify(username);
}

function subscribeAvatar(username: string, cb: () => void): () => void {
  let set = listeners.get(username);
  if (!set) {
    set = new Set();
    listeners.set(username, set);
  }
  set.add(cb);
  return () => {
    set!.delete(cb);
    if (set!.size === 0) listeners.delete(username);
  };
}

function ensureAvatarLoaded(username: string): Promise<void> {
  if (cache.has(username)) return Promise.resolve();
  const existing = inflight.get(username);
  if (existing) return existing;

  // Foto profil hanyalah pemanis: kegagalan apa pun (termasuk error sinkron) tidak boleh merusak UI.
  let request: Promise<void>;
  try {
    request = getDoc(doc(db, 'publicAvatars', username)).then((snap) => {
      const url = snap.exists() ? (snap.data().photoURL as string | undefined) : undefined;
      cache.set(username, typeof url === 'string' && url.startsWith('data:image/') ? url : null);
    });
  } catch (err) {
    request = Promise.reject(err);
  }

  const task = request
    .catch((err) => {
      // Aturan Firestore belum diperbarui / offline: tampilkan inisial, jangan ganggu pengguna.
      console.debug('Avatar publik tidak dapat dimuat:', username, (err as { code?: string })?.code ?? err);
      cache.set(username, null);
    })
    .finally(() => {
      inflight.delete(username);
      notify(username);
    });

  inflight.set(username, task);
  return task;
}

/** Mengembalikan thumbnail foto profil publik milik `username`, atau undefined bila tidak ada. */
export function useAvatarPhoto(username?: string): string | undefined {
  const [, forceRender] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    if (!username) return;
    const unsubscribe = subscribeAvatar(username, forceRender);
    void ensureAvatarLoaded(username);
    return unsubscribe;
  }, [username]);

  if (!username) return undefined;
  return getCachedAvatar(username) ?? undefined;
}