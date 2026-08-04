import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../lib/axiosInstance';

export default function Profile() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form State
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [userName, setUserName] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState<number | string>('');
  const [medicalId, setMedicalId] = useState('');
  const [clinicAddress, setClinicAddress] = useState('');
  const [clinicPhone, setClinicPhone] = useState('');

  // Password Change State
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/dentists/profile');
      const d = res.data;
      if (d) {
        setFirstName(d.firstName || '');
        setLastName(d.lastName || '');
        setEmail(d.email || '');
        setUserName(d.userName || '');
        setYearsOfExperience(d.yearsOfExperience ?? '');
        setMedicalId(d.medicalId || '');
        setClinicAddress(d.clinicAddress || '');
        setClinicPhone(d.clinicPhone || '');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to load profile details.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword) {
      if (!currentPassword) {
        toast.error('Please enter your current password to set a new password.');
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
      toast.success(res.data?.message || 'Profile updated successfully!');

      // Update doctor name in token/state if updated
      const updatedDentist = res.data?.dentist;
      if (updatedDentist) {
        setUserName(updatedDentist.userName || userName);
      }

      // Reset password fields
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
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh', color: '#38bdf8' }}>
        <div style={{ fontSize: '18px', fontWeight: 600 }}>Loading Doctor Profile...</div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '800px', margin: '40px auto', padding: '0 20px 60px' }}>
      {/* Header Banner */}
      <div style={{
        background: 'var(--app-gradient-hero, linear-gradient(135deg, rgba(2, 132, 199, 0.15) 0%, var(--app-surface-2) 100%))',
        border: '1px solid var(--app-border)',
        borderRadius: '24px',
        padding: '32px 28px',
        boxShadow: 'var(--app-shadow-lg, 0 10px 30px rgba(0, 0, 0, 0.1))',
        marginBottom: '32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '20px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{
            width: '68px',
            height: '68px',
            borderRadius: '50%',
            background: 'var(--app-gradient-brand, linear-gradient(135deg, #0284c7 0%, #0369a1 100%))',
            border: '2px solid var(--app-accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '30px',
            boxShadow: '0 0 20px rgba(56, 189, 248, 0.25)'
          }}>
            🩺
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '26px', fontWeight: 800, color: 'var(--app-text)', letterSpacing: '-0.5px' }}>
              Dr. {firstName || lastName ? `${firstName} ${lastName}`.trim() : userName}
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: '14px', color: 'var(--app-muted)' }}>
              {email} • Registered Dentist
            </p>
          </div>
        </div>
        <button
          onClick={() => navigate('/MainFunctions')}
          style={{
            background: 'var(--app-surface-2)',
            border: '1px solid var(--app-border)',
            color: 'var(--app-text-secondary)',
            padding: '10px 18px',
            borderRadius: '12px',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '13px',
            transition: 'all 0.2s ease'
          }}
        >
          ← Back to Dashboard
        </button>
      </div>

      {/* Main Profile Form Card */}
      <form onSubmit={handleSave} style={{
        background: 'var(--app-surface)',
        border: '1px solid var(--app-border)',
        borderRadius: '24px',
        padding: '32px',
        boxShadow: 'var(--app-shadow-lg, 0 10px 30px rgba(0, 0, 0, 0.08))'
      }}>
        {/* Section 1: Personal Details */}
        <div style={{ marginBottom: '32px' }}>
          <h3 style={{ margin: '0 0 16px', fontSize: '18px', fontWeight: 700, color: 'var(--app-accent)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            👤 Personal Details
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--app-muted)', marginBottom: '6px' }}>FIRST NAME</label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Dr. John"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  background: 'var(--app-input-bg)',
                  border: '1px solid var(--app-border)',
                  borderRadius: '10px',
                  color: 'var(--app-text)',
                  fontSize: '14px',
                  outline: 'none'
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--app-muted)', marginBottom: '6px' }}>LAST NAME</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Smith"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  background: 'var(--app-input-bg)',
                  border: '1px solid var(--app-border)',
                  borderRadius: '10px',
                  color: 'var(--app-text)',
                  fontSize: '14px',
                  outline: 'none'
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--app-muted)', marginBottom: '6px' }}>EMAIL ADDRESS (READ-ONLY)</label>
              <input
                type="email"
                value={email}
                disabled
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  background: 'var(--app-surface-2)',
                  border: '1px solid var(--app-border)',
                  borderRadius: '10px',
                  color: 'var(--app-muted)',
                  fontSize: '14px',
                  cursor: 'not-allowed'
                }}
              />
            </div>
          </div>
        </div>

        {/* Section 2: Clinical Practice Info */}
        <div style={{ marginBottom: '32px' }}>
          <h3 style={{ margin: '0 0 16px', fontSize: '18px', fontWeight: 700, color: 'var(--app-accent)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            🏥 Clinical & Practice Info
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--app-muted)', marginBottom: '6px' }}>MEDICAL LICENSE / DENTAL ID</label>
              <input
                type="text"
                value={medicalId}
                onChange={(e) => setMedicalId(e.target.value)}
                placeholder="e.g. DENT-849201"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  background: 'var(--app-input-bg)',
                  border: '1px solid var(--app-border)',
                  borderRadius: '10px',
                  color: 'var(--app-text)',
                  fontSize: '14px',
                  outline: 'none'
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--app-muted)', marginBottom: '6px' }}>YEARS OF EXPERIENCE</label>
              <input
                type="number"
                min="0"
                max="60"
                value={yearsOfExperience}
                onChange={(e) => setYearsOfExperience(e.target.value)}
                placeholder="8"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  background: 'var(--app-input-bg)',
                  border: '1px solid var(--app-border)',
                  borderRadius: '10px',
                  color: 'var(--app-text)',
                  fontSize: '14px',
                  outline: 'none'
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--app-muted)', marginBottom: '6px' }}>CLINIC PHONE</label>
              <input
                type="text"
                value={clinicPhone}
                onChange={(e) => setClinicPhone(e.target.value)}
                placeholder="+1 (555) 019-2834"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  background: 'var(--app-input-bg)',
                  border: '1px solid var(--app-border)',
                  borderRadius: '10px',
                  color: 'var(--app-text)',
                  fontSize: '14px',
                  outline: 'none'
                }}
              />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--app-muted)', marginBottom: '6px' }}>CLINIC ADDRESS</label>
              <input
                type="text"
                value={clinicAddress}
                onChange={(e) => setClinicAddress(e.target.value)}
                placeholder="Suite 400, Dental Care Building, Medical Center Plaza"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  background: 'var(--app-input-bg)',
                  border: '1px solid var(--app-border)',
                  borderRadius: '10px',
                  color: 'var(--app-text)',
                  fontSize: '14px',
                  outline: 'none'
                }}
              />
            </div>
          </div>
        </div>

        {/* Section 3: Password Update (Optional) */}
        <div style={{ marginBottom: '32px', borderTop: '1px solid var(--app-border)', paddingTop: '24px' }}>
          <button
            type="button"
            onClick={() => setShowPasswordChange(!showPasswordChange)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--app-accent)',
              fontSize: '14px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: 0
            }}
          >
            🔒 {showPasswordChange ? 'Cancel Password Change' : 'Change Password'}
          </button>

          {showPasswordChange && (
            <div style={{ marginTop: '16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--app-muted)', marginBottom: '6px' }}>CURRENT PASSWORD</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    background: 'var(--app-input-bg)',
                    border: '1px solid var(--app-border)',
                    borderRadius: '10px',
                    color: 'var(--app-text)',
                    fontSize: '14px',
                    outline: 'none'
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--app-muted)', marginBottom: '6px' }}>NEW PASSWORD</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    background: 'var(--app-input-bg)',
                    border: '1px solid var(--app-border)',
                    borderRadius: '10px',
                    color: 'var(--app-text)',
                    fontSize: '14px',
                    outline: 'none'
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--app-muted)', marginBottom: '6px' }}>CONFIRM NEW PASSWORD</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    background: 'var(--app-input-bg)',
                    border: '1px solid var(--app-border)',
                    borderRadius: '10px',
                    color: 'var(--app-text)',
                    fontSize: '14px',
                    outline: 'none'
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Submit Button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
          <button
            type="submit"
            disabled={saving}
            style={{
              background: 'var(--app-accent)',
              border: 'none',
              color: '#ffffff',
              padding: '12px 28px',
              borderRadius: '12px',
              fontWeight: 700,
              fontSize: '14px',
              cursor: saving ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 14px rgba(37, 99, 235, 0.3)',
              transition: 'all 0.2s ease',
              opacity: saving ? 0.7 : 1
            }}
          >
            {saving ? 'Saving Profile...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
