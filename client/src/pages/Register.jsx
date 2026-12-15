import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import '../styles/auth.css';

const EMPTY = { email: '', firstName: '', lastName: '', password: '', confirmPassword: '' };

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setErrors([]);
    try {
      await api('/auth/register', { method: 'POST', body: form });
      navigate('/login?registered=1', { replace: true });
    } catch (err) {
      setErrors(err.errors || [err.message]);
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2>Register</h2>

        {errors.length > 0 && (
          <div className="error-box">
            {errors.map((error) => (
              <p key={error}>{error}</p>
            ))}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="user_email">Email</label>
          <input type="email" id="user_email" value={form.email} onChange={update('email')} required />

          <label htmlFor="FirstName">First Name</label>
          <input type="text" id="FirstName" value={form.firstName} onChange={update('firstName')} required />

          <label htmlFor="LastName">Last Name</label>
          <input type="text" id="LastName" value={form.lastName} onChange={update('lastName')} required />

          <label htmlFor="password">Password</label>
          <input
            type="password"
            id="password"
            value={form.password}
            onChange={update('password')}
            autoComplete="new-password"
            required
          />

          <label htmlFor="confirm_password">Confirm Password</label>
          <input
            type="password"
            id="confirm_password"
            value={form.confirmPassword}
            onChange={update('confirmPassword')}
            autoComplete="new-password"
            required
          />

          <button className="auth-submit" type="submit" disabled={busy}>
            {busy ? 'Registering...' : 'Register'}
          </button>

          <Link to="/login" className="auth-link">
            Already have an account? Click to Login
          </Link>
        </form>
      </div>
    </div>
  );
}
