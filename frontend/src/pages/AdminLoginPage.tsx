import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { isAuthenticated, login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError((err as Error).message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#eff3e5] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-[420px] bg-white border border-[#dfe5dc] rounded-lg p-7 shadow-sm">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-11 h-11 rounded-full bg-[#eff3e5] flex items-center justify-center text-[#0b4c2a] mb-3">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-serif-brand text-xl font-bold text-[#0b4c2a]">
            Sign In
          </h1>
          <p className="text-[12.5px] text-[#6b7280] mt-1">
            Harrish Bala Enterprises portal
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          <div>
            <label htmlFor="admin-email" className="block text-[12px] font-semibold text-[#374151] mb-1">
              Email Address
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@gmail.com"
              className="w-full border border-[#d1d5db] rounded-md px-3.5 py-2 text-[13px] focus:border-[#0b4c2a] focus:outline-none focus:ring-1 focus:ring-[#0b4c2a]"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-[12px] font-semibold text-[#374151] mb-1">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full border border-[#d1d5db] rounded-md px-3.5 py-2 text-[13px] focus:border-[#0b4c2a] focus:outline-none focus:ring-1 focus:ring-[#0b4c2a]"
            />
          </div>

          {error && (
            <p role="alert" className="text-[12px] text-[#991b1b] bg-[#fef2f2] border border-[#fecaca] rounded-md px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#0b4c2a] hover:bg-[#093e24] disabled:opacity-60 text-white rounded-full py-2.5 text-[12px] font-bold uppercase tracking-[0.04em] cursor-pointer mt-2"
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#eef1ec] text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#0b4c2a] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Storefront</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
