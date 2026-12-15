const CACHE_PREFIX = 'dentsam_cache_v1';
const LEGACY_WS_CACHE_KEY = 'dentsam_ws_cache';
const DEFAULT_TTL_MS = 5 * 60 * 1000;

interface CacheEntry<T> {
  v: T;
  ts: number;
  scope: string;
}

const memStore = new Map<string, CacheEntry<unknown>>();

function getAuthScope(): string {
  try {
    const token =
      (typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null) ||
      (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('token') : null) ||
      '';
    if (token) return token.slice(-16);
  } catch {
    // Ignore storage access errors in SSR/restricted contexts.
  }
  return 'anon';
}

function getSession(): Storage | null {
  try {
    if (typeof sessionStorage !== 'undefined') {
      return sessionStorage;
    }
  } catch {
    // Ignore storage access errors.
  }
  return null;
}

function buildKey(key: string): string {
  return `${CACHE_PREFIX}:${key}`;
}

function readCache<T>(key: string, ttlMs = DEFAULT_TTL_MS): T | null {
  const scope = getAuthScope();
  const fullKey = buildKey(key);
  const now = Date.now();

  const mem = memStore.get(fullKey) as CacheEntry<T> | undefined;
  if (mem) {
    if (mem.scope === scope && now - mem.ts <= ttlMs) {
      return mem.v;
    }
    memStore.delete(fullKey);
  }

  const ss = getSession();
  if (!ss) return null;
  try {
    const raw = ss.getItem(fullKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    if (!parsed || parsed.scope !== scope || now - parsed.ts > ttlMs) {
      ss.removeItem(fullKey);
      return null;
    }
    memStore.set(fullKey, parsed);
    return parsed.v;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, value: T): void {
  const scope = getAuthScope();
  const fullKey = buildKey(key);
  const entry: CacheEntry<T> = {
    v: value,
    ts: Date.now(),
    scope,
  };
  memStore.set(fullKey, entry);

  const ss = getSession();
  if (!ss) return;
  try {
    ss.setItem(fullKey, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors; in-memory cache still holds the entry.
  }
}

function deleteCache(key: string): void {
  const fullKey = buildKey(key);
  memStore.delete(fullKey);
  const ss = getSession();
  if (!ss) return;
  try {
    ss.removeItem(fullKey);
  } catch {
    // Ignore storage errors.
  }
}

export function getCachedPatients<T = unknown>(): T[] | null {
  const data = readCache<T[]>('patients');
  return Array.isArray(data) ? data : null;
}

export function setCachedPatients<T = unknown>(patients: T[]): void {
  if (!Array.isArray(patients)) return;
  writeCache('patients', patients);
}

export function getCachedProfile<T = unknown>(): T | null {
  return readCache<T>('profile');
}

export function setCachedProfile<T = unknown>(profile: T): void {
  if (!profile) return;
  writeCache('profile', profile);
}

export function getCachedPatient<T = unknown>(clinicId: string | number): T | null {
  const cid = String(clinicId ?? '').trim();
  if (!cid) return null;
  return readCache<T>(`patient:${cid}`);
}

export function setCachedPatient<T = unknown>(clinicId: string | number, data: T): void {
  const cid = String(clinicId ?? '').trim();
  if (!cid || !data) return;
  writeCache(`patient:${cid}`, data);
}

export function getCachedXrays<T = unknown>(clinicId: string | number): T[] | null {
  const cid = String(clinicId ?? '').trim();
  if (!cid) return null;
  const data = readCache<T[]>(`xrays:${cid}`);
  return Array.isArray(data) ? data : null;
}

export function setCachedXrays<T = unknown>(clinicId: string | number, xrays: T[]): void {
  const cid = String(clinicId ?? '').trim();
  if (!cid || !Array.isArray(xrays)) return;
  writeCache(`xrays:${cid}`, xrays);
}

export interface PatientRef {
  patientId: string;
  patientName: string;
  patientClinicId: number;
}

export function mapPatientRefs(list: any[]): PatientRef[] {
  return list.map((p: any) => ({
    patientId: p._id,
    patientName:
      [p.firstName, p.lastName].filter(Boolean).join(' ') ||
      p.userName ||
      `Patient #${p.clinicId}`,
    patientClinicId: p.clinicId,
  }));
}

export function invalidateClinicCache(
  clinicId?: string | number,
  options?: { all?: boolean; profile?: boolean }
): void {
  const ss = getSession();
  if (options?.all) {
    memStore.clear();
    if (ss) {
      try {
        for (let i = ss.length - 1; i >= 0; i -= 1) {
          const k = ss.key(i);
          if (k && (k.startsWith(CACHE_PREFIX) || k === LEGACY_WS_CACHE_KEY)) {
            ss.removeItem(k);
          }
        }
      } catch {
        // Ignore storage errors.
      }
    }
    return;
  }

  deleteCache('patients');
  if (options?.profile) {
    deleteCache('profile');
  }

  const cid = clinicId !== undefined && clinicId !== null ? String(clinicId).trim() : '';
  if (cid) {
    deleteCache(`patient:${cid}`);
    deleteCache(`xrays:${cid}`);
  }

  if (ss) {
    try {
      ss.removeItem(LEGACY_WS_CACHE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
}
