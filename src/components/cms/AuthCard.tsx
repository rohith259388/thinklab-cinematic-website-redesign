'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import '@/components/cms/studio.css';

interface AuthCardProps {
  initialMode: 'login' | 'register';
}

export default function AuthCard({ initialMode }: AuthCardProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'otp'>(initialMode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [googleClientId, setGoogleClientId] = useState(
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ''
  );

  const api = useCallback(async (action: string, payload?: unknown) => {
    const res = await fetch(`/api/cms/${action}`, {
      method: payload !== undefined ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: payload !== undefined ? JSON.stringify(payload) : undefined,
      credentials: 'include',
    });
    const text = await res.text().catch(() => '');
    let data: any = {};
    try {
      data = JSON.parse(text);
    } catch {}
    if (!res.ok) {
      throw new Error(
        data?.error ||
          (res.status === 500
            ? 'Server encountered an error. Please try again.'
            : 'Authentication request failed.')
      );
    }
    return data;
  }, []);

  const handleCredentialResponse = useCallback(
    async (response: any) => {
      const token = response?.credential;
      if (token) {
        setBusy(true);
        setError('');
        try {
          const res = await api('google-login', { credential: token });
          if (res?.user) {
            try { localStorage.setItem('thinklab_studio_user', JSON.stringify(res.user)); } catch {}
          }
          window.location.href = '/admin';
        } catch (err: any) {
          setError(err.message || 'Google authentication failed.');
        } finally {
          setBusy(false);
        }
      }
    },
    [api]
  );

  const googleButtonRef = useRef<HTMLDivElement>(null);
  const googleButtonRendered = useRef(false);

  // Load Google Identity Services script immediately on mount
  useEffect(() => {
    let active = true;

    if (!(window as any).google?.accounts) {
      const existing = document.getElementById('google-gsi-client');
      if (!existing) {
        const s = document.createElement('script');
        s.id = 'google-gsi-client';
        s.src = 'https://accounts.google.com/gsi/client';
        s.async = true;
        s.defer = true;
        document.body.appendChild(s);
      }
    }

    fetch('/api/cms/auth-config')
      .then((r) => r.json())
      .then((data) => {
        if (!active || !data?.googleClientId) return;
        setGoogleClientId(data.googleClientId);
      })
      .catch(() => {});

    // "Already signed in" is handled on the server (login/register pages redirect to /admin).

    return () => {
      active = false;
    };
  }, []);

  // Render Google's own ID-token Sign-In button into googleButtonRef, instead of
  // driving google.accounts.id.prompt() ("One Tap") from a click on our own button.
  // One Tap can silently not appear at all — a cooldown after a prior dismissal, or
  // Chrome's FedCM/third-party-cookie restrictions — leaving the user staring at a
  // button that does nothing with no error shown. A rendered button has no such
  // cooldown: it's a real, always-clickable element the whole time.
  useEffect(() => {
    if (!googleClientId || googleButtonRendered.current) return;
    let cancelled = false;
    let attempts = 0;

    const tryRender = () => {
      if (cancelled || googleButtonRendered.current) return;
      const win = window as any;
      if (!win.google?.accounts?.id) {
        attempts++;
        if (attempts > 20) {
          setError('Could not load Google Sign-In. Please refresh the page, or use your email and password above.');
          return;
        }
        setTimeout(tryRender, 150);
        return;
      }
      if (!googleButtonRef.current) return;
      win.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: handleCredentialResponse,
        error_callback: (err: any) => {
          setError(err?.message || 'Google Sign-In could not start. Please try again or use your email and password above.');
        },
      });
      win.google.accounts.id.renderButton(googleButtonRef.current, {
        type: 'icon',
        shape: 'circle',
        theme: 'filled_black',
        size: 'large',
      });
      googleButtonRendered.current = true;
    };

    tryRender();
    return () => {
      cancelled = true;
    };
  }, [googleClientId, handleCredentialResponse]);

  const onLoginSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      const res = await api('login', Object.fromEntries(f));
      if (res?.user) {
        try { localStorage.setItem('thinklab_studio_user', JSON.stringify(res.user)); } catch {}
      }
      window.location.href = '/admin';
    } catch (err: any) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setBusy(false);
    }
  };

  const onRegisterSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get('email') || '').trim().toLowerCase();
    const password = String(f.get('password') || '');
    const confirmPassword = String(f.get('confirmPassword') || '');

    if (!email.endsWith('@thinklabdigitalsolutions.com')) {
      setError('Registration is restricted to @thinklabdigitalsolutions.com email addresses.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const res = await api('register-otp', { email, password, confirmPassword });
      setRegEmail(email);
      setMode('otp');
      setInfoMsg(res?.message || `Verification code sent to ${email}`);
    } catch (err: any) {
      setError(err.message || 'Failed to send verification code.');
    } finally {
      setBusy(false);
    }
  };

  const onOtpSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const otp = String(f.get('otp') || '').trim();
    if (otp.length < 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const res = await api('verify-otp', { email: regEmail, otp });
      if (res?.user) {
        try { localStorage.setItem('thinklab_studio_user', JSON.stringify(res.user)); } catch {}
      }
      window.location.href = '/admin';
    } catch (err: any) {
      setError(err.message || 'Invalid verification code.');
    } finally {
      setBusy(false);
    }
  };

  const onResendOtp = async () => {
    if (!regEmail) return;
    setBusy(true);
    setError('');
    try {
      const res = await api('resend-otp', { email: regEmail });
      setInfoMsg(res?.message || 'New code sent.');
    } catch (err: any) {
      setError(err.message || 'Failed to resend code.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="cms-login cms-auth">
      {mode === 'login' && (
        <form onSubmit={onLoginSubmit}>
          <div className="cms-brand">
            thinklab<span> / studio</span>
          </div>
          <h1>Sign in.</h1>
          <p>Access the editorial surface and live content engine.</p>

          <label>
            Email
            <input
              name="email"
              type="email"
              autoComplete="email"
              placeholder="admin@thinklab.com or name@thinklabdigitalsolutions.com"
              required
            />
          </label>

          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>

          {error && (
            <p role="alert" className="cms-error">
              {error}
            </p>
          )}

          <button disabled={busy} className="cms-primary" type="submit">
            {busy ? 'Signing in…' : 'Sign in'}
          </button>

          <div className="cms-auth-divider">
            <span>or</span>
          </div>

          {/* Google renders its own real ID-token Sign-In button into this element —
              see the renderButton effect above for why this replaced a custom button
              driving prompt() ("One Tap"). */}
          <div className="cms-google-container" ref={googleButtonRef} />
          {!googleClientId && (
            <p className="cms-error">
              Google Sign-In requires NEXT_PUBLIC_GOOGLE_CLIENT_ID to be configured. You can sign in with your email and password above.
            </p>
          )}

          <div className="cms-auth-toggle">
            Don’t have an account?{' '}
            <Link href="/admin/register" className="cms-link-action">
              Register
            </Link>
          </div>
        </form>
      )}

      {mode === 'register' && (
        <form onSubmit={onRegisterSubmit}>
          <div className="cms-brand">
            thinklab<span> / studio</span>
          </div>
          <h1>Create account.</h1>
          <p>Exclusive to team members (@thinklabdigitalsolutions.com)</p>

          <label>
            Work Email
            <input
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@thinklabdigitalsolutions.com"
              required
            />
            <small style={{ color: '#9b94aa', marginTop: 4 }}>
              Must be an official @thinklabdigitalsolutions.com email.
            </small>
          </label>

          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              placeholder="Minimum 8 characters"
              required
            />
          </label>

          <label>
            Confirm Password
            <input
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              placeholder="Re-enter password"
              required
            />
          </label>

          {error && (
            <p role="alert" className="cms-error">
              {error}
            </p>
          )}

          <button disabled={busy} className="cms-primary" type="submit">
            {busy ? 'Sending OTP…' : 'Next →'}
          </button>

          <div className="cms-auth-toggle">
            Already have an account?{' '}
            <Link href="/admin/login" className="cms-link-action">
              Sign in
            </Link>
          </div>
        </form>
      )}

      {mode === 'otp' && (
        <form onSubmit={onOtpSubmit}>
          <div className="cms-brand">
            thinklab<span> / studio</span>
          </div>
          <h1>Verification code.</h1>
          <p>
            Enter the 6-digit code sent to <strong>{regEmail}</strong>
          </p>

          {infoMsg && (
            <div
              style={{
                background: '#1e281f',
                border: '1px solid #3d6a45',
                color: '#a3e4ad',
                padding: '10px 14px',
                borderRadius: '8px',
                fontSize: '13px',
                marginBottom: '16px',
              }}
            >
              {infoMsg}
            </div>
          )}

          <label>
            6-Digit Code
            <input
              name="otp"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              placeholder="123456"
              autoFocus
              required
              style={{
                letterSpacing: '0.4em',
                textAlign: 'center',
                fontSize: '20px',
                fontWeight: 600,
              }}
            />
          </label>

          {error && (
            <p role="alert" className="cms-error">
              {error}
            </p>
          )}

          <button disabled={busy} className="cms-primary" type="submit">
            {busy ? 'Verifying…' : 'Verify & Continue'}
          </button>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '18px',
              fontSize: '12px',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
                setInfoMsg('');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#8c8798',
                cursor: 'pointer',
                padding: 0,
              }}
            >
              ← Change Email
            </button>

            <button
              type="button"
              onClick={onResendOtp}
              disabled={busy}
              style={{
                background: 'none',
                border: 'none',
                color: '#bb9bff',
                cursor: 'pointer',
                padding: 0,
                textDecoration: 'underline',
              }}
            >
              Resend Code
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
