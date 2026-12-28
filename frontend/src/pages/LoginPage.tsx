import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Button, PageHeader } from '../components/ui';

export default function LoginPage() {
  const { databaseConfigured, setUser } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register(name, email, password);
      setUser(res.user);
      if (res.user.role === 'officer' || res.user.role === 'admin') {
        navigate('/officer');
      } else {
        navigate('/reports');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md space-y-5">
      <PageHeader
        title={mode === 'login' ? 'Sign in' : 'Create citizen account'}
        lead="Accounts use hashed passwords, httpOnly session cookies, and CSRF protection."
      />

      {!databaseConfigured && (
        <div
          role="note"
          className="border-l-4 border-warning bg-warning-bg px-4 py-3 text-sm text-ink rounded-sm"
        >
          <strong className="font-semibold text-warning">Database not connected yet:</strong> This
          deployment is currently serving read-only CSV records. Once <code>DATABASE_URL</code>,{' '}
          <code>DIRECT_URL</code>, and <code>JWT_SECRET</code> are set in Vercel, sign-in, citizen
          reports, and officer review activate automatically.
        </div>
      )}

      <div className="flex border border-line rounded-sm overflow-hidden w-fit">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setError('');
          }}
          className={`px-4 py-1.5 text-sm font-medium ${
            mode === 'login'
              ? 'bg-river text-white dark:text-[#14191D]'
              : 'bg-surface text-muted hover:bg-subtle'
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setError('');
          }}
          className={`px-4 py-1.5 text-sm font-medium border-l border-line ${
            mode === 'register'
              ? 'bg-river text-white dark:text-[#14191D]'
              : 'bg-surface text-muted hover:bg-subtle'
          }`}
        >
          Register
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        aria-disabled={!databaseConfigured}
        className="border border-line bg-surface rounded-sm p-5 space-y-4"
      >
        {mode === 'register' && (
          <div>
            <label htmlFor="auth-name" className="block text-xs font-semibold text-ink mb-1">
              Full name
            </label>
            <input
              id="auth-name"
              type="text"
              required
              minLength={2}
              disabled={!databaseConfigured || submitting}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-sm disabled:opacity-60"
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="block text-xs font-semibold text-ink mb-1">
            Email address
          </label>
          <input
            id="auth-email"
            type="email"
            required
            disabled={!databaseConfigured || submitting}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-sm disabled:opacity-60"
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="block text-xs font-semibold text-ink mb-1">
            Password {mode === 'register' ? '(minimum 8 characters)' : ''}
          </label>
          <input
            id="auth-password"
            type="password"
            required
            minLength={mode === 'register' ? 8 : 1}
            disabled={!databaseConfigured || submitting}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-canvas border border-line rounded-sm disabled:opacity-60"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-critical font-medium">
            {error}
          </p>
        )}

        <Button type="submit" disabled={!databaseConfigured || submitting} className="w-full">
          {submitting ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create citizen account'}
        </Button>
      </form>
    </div>
  );
}
