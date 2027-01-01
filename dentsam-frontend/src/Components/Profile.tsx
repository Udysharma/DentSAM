import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../lib/axiosInstance';
import { getCachedProfile, invalidateClinicCache, setCachedProfile } from '../lib/clinicCache';
import PasskeyManager from './PasskeyManager';

export default function Profile() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [userName, setUserName] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState<number | string>('');
  const [medicalId, setMedicalId] = useState('');
  const [clinicAddress, setClinicAddress] = useState('');
  const [clinicPhone, setClinicPhone] = useState('');

  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const applyProfile = (d: any) => {
    if (!d) return;
    setFirstName(d.firstName || '');
    setLastName(d.lastName || '');
    setEmail(d.email || '');
    setUserName(d.userName || '');
    setYearsOfExperience(d.yearsOfExperience ?? '');
    setMedicalId(d.medicalId || '');
    setClinicAddress(d.clinicAddress || '');
    setClinicPhone(d.clinicPhone || '');
  };

  const fetchProfile = async () => {
    const cached = getCachedProfile<any>();
    if (cached) {
      applyProfile(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const res = await api.get('/api/dentists/profile');
      const d = res.data;
      if (d) {
        setCachedProfile(d);
        applyProfile(d);
      }
    } catch (err: any) {
      if (!cached) {
        toast.error(err.response?.data?.error || 'Failed to load profile details.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword) {
      if (!currentPassword) {
        toast.error('Please enter your current password.');
        return;
      }
      if (newPassword.length < 6) {
        toast.error('New password must be at least 6 characters.');
        return;
      }
      if (newPassword !== confirmPassword) {
        toast.error('New passwords do not match.');
        return;
      }
    }

    setSaving(true);
    try {
      const payload: any = {
        firstName,
        lastName,
        yearsOfExperience: Number(yearsOfExperience) || 0,
        medicalId,
        clinicAddress,
        clinicPhone,
      };
      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }

      const res = await api.patch('/api/dentists/profile', payload);
      invalidateClinicCache(undefined, { profile: true });
      toast.success(res.data?.message || 'Profile updated successfully.');

      const updatedDentist = res.data?.dentist;
      if (updatedDentist) {
        setUserName(updatedDentist.userName || userName);
        setCachedProfile(updatedDentist);
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordChange(false);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="ed-page" style={{ display: 'grid', placeItems: 'center' }}>
        <p className="section-number">Loading doctor dossier…</p>
      </div>
    );
  }

  const displayName = firstName || lastName ? `${firstName} ${lastName}`.trim() : userName;

  return (
    <div>
      <section className="page-intro">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: '20px',
          }}
        >
          <div>
            <p className="section-number">Clinician account / {email}</p>
            <h1>Dr. {displayName || 'Profile'}.</h1>
          </div>
          <button type="button" className="ed-btn ed-btn--ghost" onClick={() => navigate('/MainFunctions')}>
            <span>← Back to Workspace</span>
          </button>
        </div>
      </section>

      <div className="ed-shell" style={{ padding: '48px 0 96px' }}>
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '48px' }}>
          {/* 01 / Personal Details */}
          <div className="ed-card profile-card-grid">
            <div>
              <p className="section-number">01 / Personal identity</p>
              <h2 style={{ margin: 0, fontSize: '32px', letterSpacing: '-0.04em' }}>Clinician Info</h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '24px' }}>
              <div>
                <label className="ed-label" htmlFor="pr-first">First Name</label>
                <input
                  id="pr-first"
                  type="text"
                  className="ed-input"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="First name"
                />
              </div>
              <div>
                <label className="ed-label" htmlFor="pr-last">Last Name</label>
                <input
                  id="pr-last"
                  type="text"
                  className="ed-input"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Last name"
                />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="ed-label" htmlFor="pr-email">
                  <span>Email Address</span>
                  <small style={{ color: 'var(--muted)' }}>Read-only</small>
                </label>
                <input
                  id="pr-email"
                  type="email"
                  className="ed-input"
                  value={email}
                  disabled
                  style={{ opacity: 0.65, cursor: 'not-allowed' }}
                />
              </div>
            </div>
          </div>

          {/* 02 / Practice Info */}
          <div className="ed-card profile-card-grid">
            <div>
              <p className="section-number">02 / Practice details</p>
              <h2 style={{ margin: 0, fontSize: '32px', letterSpacing: '-0.04em' }}>Clinic &amp; License</h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '24px' }}>
              <div>
                <label className="ed-label" htmlFor="pr-med">Medical License ID</label>
                <input
                  id="pr-med"
                  type="text"
                  className="ed-input"
                  value={medicalId}
                  onChange={(e) => setMedicalId(e.target.value)}
                  placeholder="DENT-849201"
                />
              </div>
              <div>
                <label className="ed-label" htmlFor="pr-exp">Years of Experience</label>
                <input
                  id="pr-exp"
                  type="number"
                  min="0"
                  max="60"
                  className="ed-input"
                  value={yearsOfExperience}
                  onChange={(e) => setYearsOfExperience(e.target.value)}
                  placeholder="5"
                />
              </div>
              <div>
                <label className="ed-label" htmlFor="pr-phone">Clinic Phone</label>
                <input
                  id="pr-phone"
                  type="text"
                  className="ed-input"
                  value={clinicPhone}
                  onChange={(e) => setClinicPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="ed-label" htmlFor="pr-addr">Clinic Address</label>
                <input
                  id="pr-addr"
                  type="text"
                  className="ed-input"
                  value={clinicAddress}
                  onChange={(e) => setClinicAddress(e.target.value)}
                  placeholder="Clinic address"
                />
              </div>
            </div>
          </div>

          {/* 03 / Security */}
          <div className="ed-card profile-card-grid">
            <div>
              <p className="section-number">03 / Security</p>
              <h2 style={{ margin: 0, fontSize: '32px', letterSpacing: '-0.04em' }}>Credentials</h2>
            </div>

            <div>
              <button
                type="button"
                className="text-link"
                onClick={() => setShowPasswordChange(!showPasswordChange)}
              >
                {showPasswordChange ? 'Cancel password change' : 'Change account password'}{' '}
                <span aria-hidden="true">→</span>
              </button>

              {showPasswordChange && (
                <div
                  style={{
                    marginTop: '24px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '20px',
                  }}
                >
                  <div>
                    <label className="ed-label">Current Password</label>
                    <input
                      type="password"
                      className="ed-input"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••"
                    />
                  </div>
                  <div>
                    <label className="ed-label">New Password</label>
                    <input
                      type="password"
                      className="ed-input"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                    />
                  </div>
                  <div>
                    <label className="ed-label">Confirm New Password</label>
                    <input
                      type="password"
                      className="ed-input"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                    />
                  </div>
                </div>
              )}

              <div style={{ marginTop: '36px' }}>
                <button type="submit" className="ed-btn" disabled={saving}>
                  <span>{saving ? 'Saving Profile…' : 'Save Profile Changes'}</span>
                  <span aria-hidden="true">↗</span>
                </button>
              </div>
            </div>
          </div>
        </form>

        {/* 04 / Passkeys (WebAuthn Management) */}
        <PasskeyManager />
      </div>
    </div>
  );
}
