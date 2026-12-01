import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import authApi from '../../api/authApi';
import knotnexLogo from '../../assets/logo/logo-knotnex-purple-with-text.svg';

export default function OrgLoginScreen() {
  const { loginOrganization, authError, setAuthError, showToast } = useApp();

  // Login Form State
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');

  // Forgot Password Modal/Mode State ('login' | 'forgot-email' | 'forgot-otp' | 'forgot-reset')
  const [mode, setMode] = useState('login');
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetSuccess, setResetSuccess] = useState('');

  const activeError = localError || authError || '';

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    const trimmedId = identifier.trim();
    if (!trimmedId) {
      setLocalError('Please enter your Organization ID or registered email.');
      return;
    }
    if (!password) {
      setLocalError('Please enter your password.');
      return;
    }

    setLocalError('');
    setAuthError(null);
    setIsSubmitting(true);

    try {
      await loginOrganization({
        identifier: trimmedId,
        password,
        rememberMe,
      });
    } catch (err) {
      setLocalError(
        err?.message || 'Unable to sign in. Please check your credentials and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    const email = resetEmail.trim();
    if (!email || !email.includes('@')) {
      setLocalError('Please enter a valid registered email address.');
      return;
    }
    setLocalError('');
    setIsSubmitting(true);
    try {
      await authApi.forgotPassword(email);
      showToast('Verification code sent to your email.', 'success');
      setMode('forgot-otp');
    } catch (err) {
      setLocalError(err?.message || 'Could not send reset code. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const otp = resetOtp.trim();
    if (!/^\d{4}$/.test(otp)) {
      setLocalError('Please enter the 4-digit verification code sent to your email.');
      return;
    }
    setLocalError('');
    setIsSubmitting(true);
    try {
      const res = await authApi.verifyForgotOtp(resetEmail.trim(), otp);
      const token = res?.data?.resetToken;
      if (!token) {
        throw new Error('Reset token was not returned. Please try again.');
      }
      setResetToken(token);
      setMode('forgot-reset');
    } catch (err) {
      setLocalError(err?.message || 'Invalid or expired verification code.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }
    setLocalError('');
    setIsSubmitting(true);
    try {
      await authApi.resetPassword(resetToken, newPassword);
      setResetSuccess('Your password has been updated. You can now sign in.');
      setMode('login');
      setIdentifier(resetEmail.trim());
      setPassword('');
      setResetOtp('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully!', 'success');
    } catch (err) {
      setLocalError(err?.message || 'Failed to reset password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const switchMode = (nextMode) => {
    setLocalError('');
    setAuthError(null);
    setResetSuccess('');
    if (nextMode === 'forgot-email' && identifier.includes('@')) {
      setResetEmail(identifier.trim());
    }
    setMode(nextMode);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background:
          'linear-gradient(145deg, #F5F3FF 0%, #FFFFFF 48%, #EFEBFD 100%)',
        padding: '24px 16px',
        boxSizing: 'border-box',
        fontFamily:
          "'Google Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '440px',
          background: '#FFFFFF',
          borderRadius: '24px',
          border: '1px solid #E5E7EB',
          boxShadow:
            '0 20px 50px -12px rgba(99, 54, 235, 0.12), 0 4px 16px rgba(17, 24, 39, 0.04)',
          padding: '36px 32px',
          boxSizing: 'border-box',
        }}
      >
        {/* KnotNex Branding Header */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            marginBottom: '28px',
          }}
        >
          <img
            src={knotnexLogo}
            alt="KnotNex"
            style={{ height: '38px', width: 'auto', marginBottom: '16px' }}
          />
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              borderRadius: '999px',
              background: '#EFEBFD',
              color: '#6336EB',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.3px',
              marginBottom: '12px',
            }}
          >
            Organization Portal • org.knotnex.com
          </span>
          <h1
            style={{
              margin: '0 0 6px 0',
              fontSize: '23px',
              fontWeight: 700,
              color: '#1A1A2E',
              letterSpacing: '-0.3px',
            }}
          >
            {mode === 'login' && 'Sign in to Organization Dashboard'}
            {mode === 'forgot-email' && 'Reset Organization Password'}
            {mode === 'forgot-otp' && 'Verify Email Code'}
            {mode === 'forgot-reset' && 'Create New Password'}
          </h1>
          <p
            style={{
              margin: 0,
              fontSize: '13.5px',
              color: '#4B5563',
              lineHeight: 1.5,
            }}
          >
            {mode === 'login' &&
              'Manage your events, career listings, welfare schemes, and community impact.'}
            {mode === 'forgot-email' &&
              'Enter your registered organization email to receive a 4-digit reset code.'}
            {mode === 'forgot-otp' &&
              `Enter the 4-digit verification code sent to ${resetEmail}.`}
            {mode === 'forgot-reset' &&
              'Choose a strong password with uppercase, lowercase, number, and special character.'}
          </p>
        </div>

        {/* Success Message */}
        {resetSuccess ? (
          <div
            role="status"
            style={{
              marginBottom: '18px',
              padding: '12px 14px',
              borderRadius: '12px',
              background: '#ECFDF5',
              border: '1px solid #A7F3D0',
              color: '#065F46',
              fontSize: '13px',
              fontWeight: 500,
            }}
          >
            {resetSuccess}
          </div>
        ) : null}

        {/* Error / Status Banner */}
        {activeError ? (
          <div
            role="alert"
            style={{
              marginBottom: '18px',
              padding: '12px 14px',
              borderRadius: '12px',
              background: '#FEF2F2',
              border: '1px solid #FECACA',
              color: '#991B1B',
              fontSize: '13px',
              fontWeight: 500,
              lineHeight: 1.45,
            }}
          >
            {activeError}
          </div>
        ) : null}

        {/* ── MODE: LOGIN ───────────────────────────────────────────────── */}
        {mode === 'login' && (
          <form
            onSubmit={handleLoginSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
          >
            <div>
              <label
                htmlFor="orgIdentifier"
                style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#374151',
                  marginBottom: '6px',
                }}
              >
                Organization ID or Registered Email
              </label>
              <input
                id="orgIdentifier"
                type="text"
                autoComplete="username"
                placeholder="org@organization.org or Organization ID"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                disabled={isSubmitting}
                style={{
                  width: '100%',
                  height: '44px',
                  padding: '0 14px',
                  borderRadius: '12px',
                  border: '1.5px solid #E5E7EB',
                  fontSize: '14px',
                  color: '#111827',
                  background: '#FFFFFF',
                  boxSizing: 'border-box',
                  outline: 'none',
                }}
                required
              />
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '6px',
                }}
              >
                <label
                  htmlFor="orgPassword"
                  style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#374151',
                  }}
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => switchMode('forgot-email')}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    fontSize: '12.5px',
                    fontWeight: 600,
                    color: '#6336EB',
                    cursor: 'pointer',
                  }}
                >
                  Forgot Password?
                </button>
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  id="orgPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isSubmitting}
                  style={{
                    width: '100%',
                    height: '44px',
                    padding: '0 44px 0 14px',
                    borderRadius: '12px',
                    border: '1.5px solid #E5E7EB',
                    fontSize: '14px',
                    color: '#111827',
                    background: '#FFFFFF',
                    boxSizing: 'border-box',
                    outline: 'none',
                  }}
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#6B7280',
                    cursor: 'pointer',
                    padding: '4px',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                color: '#4B5563',
                cursor: 'pointer',
                userSelect: 'none',
              }}
            >
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{ accentColor: '#6336EB', width: '16px', height: '16px' }}
              />
              Keep me signed in on this browser
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                width: '100%',
                height: '46px',
                borderRadius: '12px',
                border: 'none',
                background: isSubmitting ? '#8B6DF0' : '#6336EB',
                color: '#FFFFFF',
                fontSize: '15px',
                fontWeight: 700,
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                marginTop: '4px',
                boxShadow: '0 8px 20px -4px rgba(99, 54, 235, 0.4)',
              }}
            >
              {isSubmitting ? 'Signing In...' : 'Sign In to Dashboard'}
            </button>
          </form>
        )}

        {/* ── MODE: FORGOT PASSWORD STEP 1 ──────────────────────────────── */}
        {mode === 'forgot-email' && (
          <form
            onSubmit={handleRequestOtp}
            style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
          >
            <div>
              <label
                htmlFor="resetEmail"
                style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#374151',
                  marginBottom: '6px',
                }}
              >
                Registered Organization Email
              </label>
              <input
                id="resetEmail"
                type="email"
                placeholder="org@organization.org"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                disabled={isSubmitting}
                style={{
                  width: '100%',
                  height: '44px',
                  padding: '0 14px',
                  borderRadius: '12px',
                  border: '1.5px solid #E5E7EB',
                  fontSize: '14px',
                  boxSizing: 'border-box',
                }}
                required
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                width: '100%',
                height: '46px',
                borderRadius: '12px',
                border: 'none',
                background: '#6336EB',
                color: '#FFFFFF',
                fontSize: '15px',
                fontWeight: 700,
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
              }}
            >
              {isSubmitting ? 'Sending Code...' : 'Send Verification Code'}
            </button>

            <button
              type="button"
              onClick={() => switchMode('login')}
              style={{
                background: 'none',
                border: 'none',
                color: '#6336EB',
                fontSize: '13.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ← Back to Sign In
            </button>
          </form>
        )}

        {/* ── MODE: FORGOT PASSWORD STEP 2 (OTP) ────────────────────────── */}
        {mode === 'forgot-otp' && (
          <form
            onSubmit={handleVerifyOtp}
            style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
          >
            <div>
              <label
                htmlFor="resetOtp"
                style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#374151',
                  marginBottom: '6px',
                }}
              >
                4-Digit Verification Code
              </label>
              <input
                id="resetOtp"
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder="1234"
                value={resetOtp}
                onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, ''))}
                disabled={isSubmitting}
                style={{
                  width: '100%',
                  height: '46px',
                  padding: '0 14px',
                  borderRadius: '12px',
                  border: '1.5px solid #E5E7EB',
                  fontSize: '18px',
                  letterSpacing: '6px',
                  textAlign: 'center',
                  fontWeight: 700,
                  boxSizing: 'border-box',
                }}
                required
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                width: '100%',
                height: '46px',
                borderRadius: '12px',
                border: 'none',
                background: '#6336EB',
                color: '#FFFFFF',
                fontSize: '15px',
                fontWeight: 700,
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
              }}
            >
              {isSubmitting ? 'Verifying...' : 'Verify Code'}
            </button>

            <button
              type="button"
              onClick={() => switchMode('forgot-email')}
              style={{
                background: 'none',
                border: 'none',
                color: '#6336EB',
                fontSize: '13.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ← Change Email or Resend
            </button>
          </form>
        )}

        {/* ── MODE: FORGOT PASSWORD STEP 3 (RESET) ──────────────────────── */}
        {mode === 'forgot-reset' && (
          <form
            onSubmit={handleResetPassword}
            style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
          >
            <div>
              <label
                htmlFor="newOrgPassword"
                style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#374151',
                  marginBottom: '6px',
                }}
              >
                New Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="newOrgPassword"
                  type={showNewPassword ? 'text' : 'password'}
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={isSubmitting}
                  style={{
                    width: '100%',
                    height: '44px',
                    padding: '0 44px 0 14px',
                    borderRadius: '12px',
                    border: '1.5px solid #E5E7EB',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                  }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((p) => !p)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#6B7280',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                >
                  {showNewPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirmOrgPassword"
                style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#374151',
                  marginBottom: '6px',
                }}
              >
                Confirm New Password
              </label>
              <input
                id="confirmOrgPassword"
                type="password"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isSubmitting}
                style={{
                  width: '100%',
                  height: '44px',
                  padding: '0 14px',
                  borderRadius: '12px',
                  border: '1.5px solid #E5E7EB',
                  fontSize: '14px',
                  boxSizing: 'border-box',
                }}
                required
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                width: '100%',
                height: '46px',
                borderRadius: '12px',
                border: 'none',
                background: '#6336EB',
                color: '#FFFFFF',
                fontSize: '15px',
                fontWeight: 700,
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
              }}
            >
              {isSubmitting ? 'Updating Password...' : 'Update Password'}
            </button>

            <button
              type="button"
              onClick={() => switchMode('login')}
              style={{
                background: 'none',
                border: 'none',
                color: '#6336EB',
                fontSize: '13.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ← Back to Sign In
            </button>
          </form>
        )}

        {/* Footer */}
        <div
          style={{
            marginTop: '24px',
            paddingTop: '18px',
            borderTop: '1px solid #F3F4F6',
            textAlign: 'center',
            fontSize: '12px',
            color: '#6B7280',
            lineHeight: 1.5,
          }}
        >
          Only approved KnotNex organization accounts can access this portal.
        </div>
      </div>
    </div>
  );
}
