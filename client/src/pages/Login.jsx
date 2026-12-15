import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import '../styles/auth.css';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setErrors([]);
    try {
      await login(email, password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrors(err.errors || [err.message]);
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2>Login</h2>

        {searchParams.has('registered') && errors.length === 0 && (
          <div className="error-box success-box">
            <p>Registration successful! You can now log in.</p>
          </div>
        )}

        {errors.length > 0 && (
          <div className="error-box">
            {errors.map((error) => (
              <p key={error}>{error}</p>
            ))}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="user_email">Email</label>
          <input
            type="email"
            id="user_email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />

          <label htmlFor="password">Password</label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />

          <button className="auth-submit" type="submit" disabled={busy}>
            {busy ? 'Logging in...' : 'Login'}
          </button>

          <button type="button" className="forgot-password-link" onClick={() => setShowForgot(true)}>
            Forgot password?
          </button>

          <Link to="/register" className="auth-link">
            Don&apos;t have an account? Click to Register
          </Link>
        </form>
      </div>

      {showForgot && (
        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowForgot(false);
          }}
        >
          <div className="modal-box">
            <h3>Forgot your password?</h3>
            <p>
              Please contact <a href="mailto:19020136@usc.edu.ph">19020136@usc.edu.ph</a> for assistance with
              resetting your password.
            </p>
            <button type="button" onClick={() => setShowForgot(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
