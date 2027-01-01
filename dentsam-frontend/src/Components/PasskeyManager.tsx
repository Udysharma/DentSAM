import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { startRegistration } from '@simplewebauthn/browser';
import { toast } from 'sonner';
import api from '../lib/axiosInstance';

interface PasskeyItem {
  id: string;
  credentialIdPreview: string;
  deviceName: string;
  transports: string[];
  createdAt: string;
}

export default function PasskeyManager() {
  const [passkeys, setPasskeys] = useState<PasskeyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [deviceName, setDeviceName] = useState('');
  const [addPassword, setAddPassword] = useState('');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletePassword, setDeletePassword] = useState('');

  const isSupported =
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined';

  const fetchPasskeys = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/auth/passkey');
      setPasskeys(Array.isArray(res.data?.passkeys) ? res.data.passkeys : []);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load passkeys.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPasskeys();
  }, [fetchPasskeys]);

  const handleAddPasskey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupported) {
      toast.error('Your browser does not support passkeys (WebAuthn).');
      return;
    }
    if (!addPassword) {
      toast.error('Please enter your current password to add a passkey.');
      return;
    }

    setAdding(true);
    try {
      const optRes = await api.post('/api/auth/passkey/register/options', {
        password: addPassword,
      });

      const attestation = await startRegistration({ optionsJSON: optRes.data });

      const verifyRes = await api.post('/api/auth/passkey/register/verify', {
        credential: attestation,
        deviceName: deviceName.trim() || 'Passkey device',
      });

      const created: PasskeyItem | undefined = verifyRes.data?.passkey;
      if (created) {
        setPasskeys((prev) => [created, ...prev]);
      } else {
        await fetchPasskeys();
      }

      toast.success('Passkey added successfully.');
      setDeviceName('');
      setAddPassword('');
      setShowAddForm(false);
    } catch (err: any) {
      if (err?.name === 'NotAllowedError' || err?.name === 'AbortError') {
        toast.info('Passkey setup was cancelled.');
      } else {
        toast.error(
          err?.response?.data?.message ||
            err?.message ||
            'Could not add passkey. Please try again.'
        );
      }
    } finally {
      setAdding(false);
    }
  };

  const handleDeletePasskey = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!deletePassword) {
      toast.error('Please enter your current password to delete this passkey.');
      return;
    }

    setDeletingId(id);
    try {
      await api.delete(`/api/auth/passkey/${id}`, {
        data: { password: deletePassword },
      });
      setPasskeys((prev) => prev.filter((pk) => pk.id !== id));
      setConfirmDeleteId(null);
      setDeletePassword('');
      toast.success('Passkey deleted.');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete passkey.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="ed-card profile-card-grid" style={{ marginTop: '48px' }}>
      <div>
        <p className="section-number">04 / Passkeys</p>
        <h2 style={{ margin: 0, fontSize: '32px', letterSpacing: '-0.04em' }}>
          Biometric Login
        </h2>
        <p style={{ marginTop: '12px', color: 'var(--muted)', fontSize: '13.5px', lineHeight: 1.55 }}>
          Sign in securely with fingerprint, Face ID, or Windows Hello instead of typing a password.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {!isSupported && (
          <div
            style={{
              padding: '12px 16px',
              borderRadius: '12px',
              border: '1px solid rgba(248, 113, 113, 0.4)',
              background: 'rgba(248, 113, 113, 0.1)',
              fontSize: '13px',
            }}
          >
            Passkeys are not supported on this browser or device.
          </div>
        )}

        {/* Saved passkeys list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {loading ? (
            <p className="section-number" style={{ margin: 0 }}>
              Loading saved passkeys…
            </p>
          ) : passkeys.length === 0 ? (
            <div
              style={{
                padding: '18px',
                borderRadius: '14px',
                border: '1px dashed var(--line)',
                color: 'var(--muted)',
                fontSize: '13.5px',
              }}
            >
              No passkeys added yet. Add one below to enable passwordless sign-in.
            </div>
          ) : (
            passkeys.map((pk) => {
              const isConfirming = confirmDeleteId === pk.id;
              return (
                <div
                  key={pk.id}
                  style={{
                    padding: '16px 18px',
                    borderRadius: '14px',
                    border: '1px solid var(--glass-border, var(--line))',
                    background: 'rgba(255, 255, 255, 0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <strong style={{ display: 'block', fontSize: '15px', color: 'var(--ink)' }}>
                        {pk.deviceName}
                      </strong>
                      <span style={{ fontSize: '12px', color: 'var(--muted)' }}>
                        ID {pk.credentialIdPreview}
                        {pk.transports?.length ? ` · ${pk.transports.join(', ')}` : ''}
                        {pk.createdAt
                          ? ` · Added ${new Date(pk.createdAt).toLocaleDateString()}`
                          : ''}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="ed-btn ed-btn--ghost"
                      style={{
                        minHeight: '36px',
                        padding: '6px 14px',
                        fontSize: '11px',
                        borderColor: isConfirming ? 'rgba(248, 113, 113, 0.6)' : undefined,
                      }}
                      onClick={() => {
                        setDeletePassword('');
                        setConfirmDeleteId(isConfirming ? null : pk.id);
                      }}
                    >
                      {isConfirming ? 'Cancel' : 'Delete'}
                    </button>
                  </div>

                  {isConfirming && (
                    <form
                      onSubmit={(e) => handleDeletePasskey(e, pk.id)}
                      style={{
                        display: 'flex',
                        gap: '10px',
                        flexWrap: 'wrap',
                        paddingTop: '12px',
                        borderTop: '1px solid var(--line-soft, var(--line))',
                      }}
                    >
                      <input
                        type="password"
                        className="ed-input"
                        placeholder="Confirm password to delete"
                        autoComplete="current-password"
                        value={deletePassword}
                        onChange={(e) => setDeletePassword(e.target.value)}
                        style={{ flex: '1 1 220px' }}
                        required
                      />
                      <button
                        type="submit"
                        className="ed-btn"
                        disabled={deletingId === pk.id}
                        style={{
                          minHeight: '40px',
                          padding: '8px 18px',
                          background: '#dc2626',
                          color: '#ffffff',
                        }}
                      >
                        {deletingId === pk.id ? 'Deleting…' : 'Confirm Delete'}
                      </button>
                    </form>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Add passkey form */}
        {!showAddForm ? (
          <div>
            <button
              type="button"
              className="ed-btn"
              disabled={!isSupported}
              onClick={() => {
                setAddPassword('');
                setShowAddForm(true);
              }}
            >
              <span>+ Add Passkey</span>
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleAddPasskey}
            style={{
              padding: '20px',
              borderRadius: '16px',
              border: '1px solid rgba(127, 184, 234, 0.35)',
              background: 'rgba(127, 184, 234, 0.05)',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
              <div>
                <label className="ed-label" htmlFor="pk-device-name">
                  <span>Device Label</span>
                  <small style={{ color: 'var(--muted)' }}>Optional</small>
                </label>
                <input
                  id="pk-device-name"
                  type="text"
                  className="ed-input"
                  maxLength={60}
                  placeholder="e.g. Clinic Laptop (Windows Hello)"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                />
              </div>

              <div>
                <label className="ed-label" htmlFor="pk-password">
                  <span>Confirm Current Password</span>
                </label>
                <input
                  id="pk-password"
                  type="password"
                  className="ed-input"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={addPassword}
                  onChange={(e) => setAddPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button type="submit" className="ed-btn" disabled={adding}>
                <span>{adding ? 'Waiting for Device…' : 'Create Passkey'}</span>
                <span aria-hidden="true">↗</span>
              </button>
              <button
                type="button"
                className="ed-btn ed-btn--ghost"
                onClick={() => {
                  setShowAddForm(false);
                  setAddPassword('');
                }}
                disabled={adding}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--muted)', lineHeight: 1.5 }}>
          Password re-entry is required before adding or removing a passkey. Signed up with Google and
          don&apos;t have a password yet? Use{' '}
          <Link to="/ForgotPassword" style={{ color: 'var(--ice, #7fb8ea)' }}>
            Forgot Password
          </Link>{' '}
          to set one first.
        </p>
      </div>
    </div>
  );
}
