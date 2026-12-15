import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getCachedPatient,
  getCachedPatients,
  getCachedProfile,
  getCachedXrays,
  invalidateClinicCache,
  setCachedPatient,
  setCachedPatients,
  setCachedProfile,
  setCachedXrays,
} from './clinicCache';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('clinicCache', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
    vi.stubGlobal('sessionStorage', createMemoryStorage());
    localStorage.setItem('token', 'jwt-token-doctor-A');
    invalidateClinicCache(undefined, { all: true });
  });

  it('stores and retrieves patients, profile, patient details, and xrays', () => {
    const patients = [{ patientClinicId: 101, patientName: 'Asha' }];
    const profile = { name: 'Dr. Sharma', email: 'dr@clinic.in' };
    const xrays = [{ xrayId: 9, xrayDate: '2026-01-02' }];

    setCachedPatients(patients);
    setCachedProfile(profile);
    setCachedPatient(101, patients[0]);
    setCachedXrays(101, xrays);

    expect(getCachedPatients()).toEqual(patients);
    expect(getCachedProfile()).toEqual(profile);
    expect(getCachedPatient(101)).toEqual(patients[0]);
    expect(getCachedXrays(101)).toEqual(xrays);
  });

  it('isolates cached entries when the logged-in token changes', () => {
    setCachedPatients([{ patientClinicId: 101, patientName: 'Patient A' }]);
    expect(getCachedPatients()).toHaveLength(1);

    localStorage.setItem('token', 'jwt-token-doctor-B');
    expect(getCachedPatients()).toBeNull();
  });

  it('invalidates targeted patient/xray entries while keeping profile unless requested', () => {
    setCachedPatients([{ patientClinicId: 101 }]);
    setCachedPatient(101, { patientClinicId: 101 });
    setCachedXrays(101, [{ xrayId: 5 }]);
    setCachedProfile({ name: 'Dr. Sharma' });

    invalidateClinicCache(101);
    expect(getCachedPatients()).toBeNull();
    expect(getCachedPatient(101)).toBeNull();
    expect(getCachedXrays(101)).toBeNull();
    expect(getCachedProfile()).toEqual({ name: 'Dr. Sharma' });

    invalidateClinicCache(undefined, { profile: true });
    expect(getCachedProfile()).toBeNull();
  });

  it('clears everything including legacy workspace cache on logout reset', () => {
    sessionStorage.setItem('dentsam_ws_cache', '{"stale":true}');
    setCachedPatients([{ patientClinicId: 101 }]);
    setCachedProfile({ name: 'Dr. Sharma' });

    invalidateClinicCache(undefined, { all: true });
    expect(sessionStorage.getItem('dentsam_ws_cache')).toBeNull();
    expect(getCachedPatients()).toBeNull();
    expect(getCachedProfile()).toBeNull();
  });
});
