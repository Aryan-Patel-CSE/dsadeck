import React, { useEffect, useRef, useState } from 'react';
import { animate, stagger } from 'animejs';
import { ArrowLeft, AlertCircle, Eye, EyeOff, LogIn, UserPlus, CheckCircle2, KeyRound, Check, Flame, BookOpen, Lock } from 'lucide-react';
import { authApi } from '../utils/api.js';
import { DSADeckEmblem } from '../components/ui/Icons.jsx';

const PREVIEW_PROBLEMS = [
  { title: 'Two Sum', topic: 'Arrays', difficulty: 'Easy', solved: true },
  { title: 'Valid Parentheses', topic: 'Stack', difficulty: 'Easy', solved: true },
  { title: 'Longest Substring', topic: 'Sliding Window', difficulty: 'Medium', solved: true },
  { title: 'Merge Intervals', topic: 'Intervals', difficulty: 'Medium', solved: false },
];

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

export const AuthPage = ({
  initialMode = 'login',
  redirectNotice = null,
  onAuthenticated,
  onBack,
}) => {
  const [mode, setMode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('resetToken') ? 'reset' : initialMode;
  });
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('resetToken') || '';
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(false);

  const pageRef = useRef(null);
  const previewRef = useRef(null);
  const formFieldsRef = useRef(null);
  const googleBtnRef = useRef(null);
  const onAuthenticatedRef = useRef(onAuthenticated);

  useEffect(() => {
    onAuthenticatedRef.current = onAuthenticated;
  }, [onAuthenticated]);

  // Initialize Google Identity Services button when VITE_GOOGLE_CLIENT_ID is configured
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !googleBtnRef.current) return;

    let cancelled = false;
    let pollTimer = null;

    const handleCredentialResponse = async (response) => {
      if (!response?.credential || cancelled) return;
      setError(null);
      setLoading(true);
      try {
        const user = await authApi.googleLogin(response.credential);
        await onAuthenticatedRef.current(user);
      } catch (err) {
        if (!cancelled) {
          setError({
            message: err?.message || 'Unable to sign in with Google.',
            recovery: err?.recovery || 'Please try again or sign in with your email and password.',
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const renderGoogleButton = () => {
      if (cancelled || !googleBtnRef.current || !window.google?.accounts?.id) return false;

      const theme = document.documentElement.getAttribute('data-theme') === 'light' ? 'outline' : 'filled_black';
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse,
        auto_select: false,
      });

      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        type: 'standard',
        theme,
        size: 'large',
        text: mode === 'login' ? 'signin_with' : 'signup_with',
        shape: 'rectangular',
        logo_alignment: 'left',
        width: Math.min(360, googleBtnRef.current.offsetWidth || 360),
      });
      return true;
    };

    if (!renderGoogleButton()) {
      // Lazy-load Google Identity Services only when GOOGLE_CLIENT_ID is configured
      if (!document.querySelector('script[src="https://accounts.google.com/gsi/client"]')) {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      let attempts = 0;
      pollTimer = window.setInterval(() => {
        attempts += 1;
        if (renderGoogleButton() || attempts > 30) {
          window.clearInterval(pollTimer);
        }
      }, 200);
    }

    return () => {
      cancelled = true;
      if (pollTimer) window.clearInterval(pollTimer);
    };
  }, [mode]);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    if (pageRef.current) {
      animate(pageRef.current.querySelectorAll('.auth-reveal'), {
        translateY: [16, 0],
        opacity: [0, 1],
        duration: 560,
        delay: stagger(70),
        ease: 'outExpo',
      });
    }

    if (previewRef.current) {
      animate(previewRef.current.querySelectorAll('.auth-preview-row'), {
        translateX: [-10, 0],
        opacity: [0, 1],
        duration: 460,
        delay: stagger(75, { start: 220 }),
        ease: 'outExpo',
      });
    }
  }, []);

  // Re-stagger form fields cleanly when toggling Log in <-> Sign up
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !formFieldsRef.current) return;

    animate(formFieldsRef.current.querySelectorAll('.auth-field'), {
      translateY: [8, 0],
      opacity: [0, 1],
      duration: 320,
      delay: stagger(45),
      ease: 'outExpo',
    });
  }, [mode]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    if (mode === 'register' && trimmedName.length < 2) {
      setError({
        message: 'Please enter your full name.',
        recovery: 'Use at least 2 characters so your profile is identifiable.',
      });
      return;
    }
    if (mode !== 'reset' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError({
        message: 'Please enter a valid email address.',
        recovery: 'Double-check for missing "@" or domain typos.',
      });
      return;
    }
    if (mode === 'reset' && !resetToken.trim()) {
      setError({
        message: 'Reset token is required.',
        recovery: 'Paste the token from your email or request a new one.',
      });
      return;
    }
    if ((mode === 'register' || mode === 'reset') && password.length < 6) {
      setError({
        message: 'Password must be at least 6 characters.',
        recovery: 'Choose a longer password to protect your account.',
      });
      return;
    }
    if (mode === 'login' && !password) {
      setError({
        message: 'Please enter your password.',
        recovery: 'Use "Forgot password?" below if you need to reset it.',
      });
      return;
    }

    setLoading(true);

    try {
      if (mode === 'forgot') {
        const res = await authApi.forgotPassword(email.trim());
        setNotice(res.message);
        if (res.data?.devResetToken) {
          setResetToken(res.data.devResetToken);
          setMode('reset');
        }
        return;
      }

      if (mode === 'reset') {
        const res = await authApi.resetPassword({
          token: resetToken.trim(),
          password,
        });
        setNotice(res.message);
        setPassword('');
        setResetToken('');
        setMode('login');
        return;
      }

      const user =
        mode === 'login'
          ? await authApi.login({ email: email.trim(), password })
          : await authApi.register({ name: name.trim(), email: email.trim(), password });
      await onAuthenticated(user);
    } catch (err) {
      setError({
        message: err?.message || 'Unable to complete request.',
        recovery: err?.recovery || 'Please double-check your details and try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-portal" ref={pageRef}>
      {/* Left Domain-Authentic Visual Showcase */}
      <section className="auth-visual" aria-label="DSADeck workspace preview">
        <div className="auth-visual-top auth-reveal">
          <button type="button" className="btn btn-ghost auth-back-btn" onClick={onBack}>
            <ArrowLeft size={16} />
            Back to sheets
          </button>
        </div>

        <div className="auth-showcase-center auth-reveal">
          <div className="auth-preview-card" ref={previewRef} aria-hidden="true">
            <div className="auth-preview-head">
              <div>
                <div className="auth-preview-title">Blind 75</div>
                <div className="auth-preview-sub">Curated interview sprint</div>
              </div>
              <span className="auth-preview-pill mono">42 / 75</span>
            </div>

            <div className="auth-preview-progress">
              <div className="auth-preview-progress-fill" style={{ width: '56%' }} />
            </div>

            <div className="auth-preview-rows">
              {PREVIEW_PROBLEMS.map((item) => (
                <div key={item.title} className={`auth-preview-row ${item.solved ? 'is-solved' : ''}`}>
                  <span className="auth-preview-check">
                    {item.solved && <Check size={11} strokeWidth={3} />}
                  </span>
                  <div className="auth-preview-row-text">
                    <span className="auth-preview-row-title">{item.title}</span>
                    <span className="auth-preview-row-topic">{item.topic}</span>
                  </div>
                  <span className={`auth-preview-diff is-${item.difficulty.toLowerCase()}`}>
                    {item.difficulty}
                  </span>
                </div>
              ))}
            </div>

            <div className="auth-preview-foot">
              <span className="auth-preview-stat">
                <Flame size={13} style={{ color: 'var(--accent)' }} />
                14-day streak
              </span>
              <span className="auth-preview-stat mono">56% done</span>
            </div>
          </div>
        </div>

        <div className="auth-visual-copy auth-reveal">
          <h2 className="auth-visual-heading">
            One focused sheet at a time.
          </h2>
          <p className="auth-visual-desc">
            Track every problem, keep your daily streak alive, and save solution notes right next to the question.
          </p>

          <div className="auth-highlights">
            <span>
              <BookOpen size={14} style={{ color: 'var(--accent)' }} />
              6 curated DSA sheets
            </span>
            <span>
              <Flame size={14} style={{ color: 'var(--accent)' }} />
              Live streak tracking
            </span>
            <span>
              <Lock size={14} style={{ color: 'var(--accent)' }} />
              Synced to your account
            </span>
          </div>
        </div>
      </section>

      {/* Right Interactive Auth Form */}
      <section className="auth-form-pane">
        <div className="auth-form-shell auth-reveal">
          <button
            type="button"
            className="btn btn-ghost auth-mobile-back"
            onClick={onBack}
            style={{ paddingLeft: 0, marginBottom: 'var(--space-4)' }}
          >
            <ArrowLeft size={16} />
            Back to sheets
          </button>

          <div className="auth-brand-row">
            <DSADeckEmblem size={30} />
            <span className="auth-brand-name">DSADeck</span>
          </div>

          <div className="auth-form-card">
            <div className="auth-form-header">
              <h1 className="auth-form-title">
                {mode === 'login'
                  ? 'Welcome back'
                  : mode === 'register'
                  ? 'Create your account'
                  : mode === 'forgot'
                  ? 'Reset your password'
                  : 'Set a new password'}
              </h1>
              <p className="auth-form-subtitle">
                {redirectNotice
                  ? redirectNotice
                  : mode === 'login'
                  ? 'Log in to open your sheets and continue tracking progress.'
                  : mode === 'register'
                  ? 'Sign up to start tracking problems, streaks, and notes.'
                  : mode === 'forgot'
                  ? 'Enter your email address to receive a password reset link.'
                  : 'Paste your reset token and choose a new password.'}
              </p>
            </div>

            {(mode === 'login' || mode === 'register') && (
              <div className="auth-switcher" role="tablist" aria-label="Account mode">
                <div
                  className="auth-switcher-thumb"
                  style={{ transform: mode === 'login' ? 'translateX(0%)' : 'translateX(100%)' }}
                />
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  className={`auth-switcher-btn ${mode === 'login' ? 'active' : ''}`}
                  onClick={() => switchMode('login')}
                >
                  Log in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  className={`auth-switcher-btn ${mode === 'register' ? 'active' : ''}`}
                  onClick={() => switchMode('register')}
                >
                  Sign up
                </button>
              </div>
            )}

            {notice && (
              <div className="auth-success" role="status">
                <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{notice}</span>
              </div>
            )}

            {error && (
              <div className="auth-error" role="alert">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <div>
                  <div style={{ fontWeight: 600 }}>{error.message}</div>
                  <div style={{ marginTop: 2, opacity: 0.9 }}>{error.recovery}</div>
                </div>
              </div>
            )}

            {(mode === 'login' || mode === 'register') && GOOGLE_CLIENT_ID && (
              <>
                <div className="auth-google-wrap">
                  <div ref={googleBtnRef} className="auth-google-gsi" />
                </div>

                <div className="auth-divider" aria-hidden="true">
                  <span>or continue with email</span>
                </div>
              </>
            )}

            <form onSubmit={handleSubmit} ref={formFieldsRef} className="auth-form" noValidate>
              {mode === 'register' && (
                <label className="auth-field">
                  <span>Full name</span>
                  <input
                    type="text"
                    className="input auth-input"
                    placeholder="Alex Rivera"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    minLength={2}
                    autoComplete="name"
                  />
                </label>
              )}

              {mode !== 'reset' && (
                <label className="auth-field">
                  <span>Email address</span>
                  <input
                    type="email"
                    className="input auth-input"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </label>
              )}

              {mode === 'reset' && (
                <label className="auth-field">
                  <span>Reset token</span>
                  <input
                    type="text"
                    className="input auth-input mono"
                    placeholder="Paste reset token"
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    required
                  />
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>
                    Need another token?{' '}
                    <button
                      type="button"
                      className="auth-inline-link"
                      onClick={() => switchMode('forgot')}
                    >
                      Request a new one
                    </button>
                  </span>
                </label>
              )}

              {mode !== 'forgot' && (
                <label className="auth-field">
                  <div className="auth-label-row">
                    <span>{mode === 'reset' ? 'New password' : 'Password'}</span>
                    {mode === 'login' && (
                      <button
                        type="button"
                        className="auth-inline-link"
                        onClick={() => switchMode('forgot')}
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="auth-password-wrap">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="input auth-input"
                      style={{ paddingRight: 44 }}
                      placeholder={
                        mode === 'register' || mode === 'reset'
                          ? 'At least 6 characters'
                          : 'Enter your password'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={mode === 'login' ? undefined : 6}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    />
                    <button
                      type="button"
                      className="auth-password-toggle"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {(mode === 'register' || mode === 'reset') && (
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', fontWeight: 400 }}>
                      Use at least 6 characters.
                    </span>
                  )}
                </label>
              )}

              <button
                type="submit"
                className="btn btn-primary auth-submit"
                disabled={loading}
              >
                {mode === 'login' ? (
                  <LogIn size={16} />
                ) : mode === 'register' ? (
                  <UserPlus size={16} />
                ) : (
                  <KeyRound size={16} />
                )}
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Log in'
                  : mode === 'register'
                  ? 'Create account'
                  : mode === 'forgot'
                  ? 'Send reset link'
                  : 'Update password'}
              </button>
            </form>

            {/* Clear account switch prompt */}
            <div className="auth-footer-switch">
              {mode === 'login' && (
                <p>
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    className="auth-switch-link"
                    onClick={() => switchMode('register')}
                  >
                    Sign up
                  </button>
                </p>
              )}
              {mode === 'register' && (
                <p>
                  Already have an account?{' '}
                  <button
                    type="button"
                    className="auth-switch-link"
                    onClick={() => switchMode('login')}
                  >
                    Log in
                  </button>
                </p>
              )}
              {(mode === 'forgot' || mode === 'reset') && (
                <p>
                  Remembered your password?{' '}
                  <button
                    type="button"
                    className="auth-switch-link"
                    onClick={() => switchMode('login')}
                  >
                    Back to log in
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
