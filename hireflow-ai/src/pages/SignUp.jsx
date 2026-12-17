import { useEffect, useState } from 'react';
import {
  Sparkles,
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext.jsx';
import { navigate } from '../hooks/useHashRoute.js';

export default function SignUp() {
  const { signup, isAuthenticated } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) navigate('dashboard');
  }, [isAuthenticated]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await signup(name, email, password);
      navigate('dashboard');
    } catch (err) {
      setError(err.message || 'Could not create your account.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400';

  const fieldClass =
    'flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100';

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-950 via-indigo-950 to-violet-950 px-4 py-10">

      <div className="w-full max-w-md">

        <div className="mb-7 text-center">
          <div className="mb-4 inline-flex rounded-2xl bg-gradient-to-br from-blue-500 to-violet-500 p-3 text-white shadow-lg">
            <Sparkles size={30} />
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-white">
            HireFlow AI
          </h1>

          <p className="mt-2 text-sm text-indigo-200">
            Intelligent Recruitment Management
          </p>
        </div>

        <div className="rounded-3xl bg-white p-7 shadow-2xl sm:p-9">

          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-900">
              Create your account
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Register your HR account to get started.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Full name
              </label>

              <div className={fieldClass}>
                <UserRound size={18} className="text-slate-400" />

                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  maxLength={80}
                  required
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Email address
              </label>

              <div className={fieldClass}>
                <Mail size={18} className="text-slate-400" />

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Password
              </label>

              <div className={fieldClass}>
                <LockKeyhole size={18} className="text-slate-400" />

                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  className={inputClass}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-violet-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-slate-400">
                Use at least 8 characters.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Confirm password
              </label>

              <div className={fieldClass}>
                <LockKeyhole size={18} className="text-slate-400" />

                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  required
                  className={inputClass}
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Creating account...' : 'Create Account'}
              {!loading && <ArrowRight size={18} />}
            </button>

          </form>

          <div className="my-6 border-t border-slate-100" />

          <p className="text-center text-sm text-slate-500">
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => navigate('signin')}
              className="font-semibold text-violet-600 hover:text-violet-800"
            >
              Sign In
            </button>
          </p>

        </div>

        <p className="mt-6 text-center text-xs text-indigo-200">
          © 2026 HireFlow AI. Intelligent Hiring Solutions.
        </p>

      </div>
    </div>
  );
}