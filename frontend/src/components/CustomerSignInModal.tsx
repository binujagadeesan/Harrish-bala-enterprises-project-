import React, { useEffect, useState } from 'react';
import { CheckCircle2, LogOut, Mail, Phone, User, X } from 'lucide-react';
import { customerSignIn, type CustomerProfile } from '../services/api';

interface CustomerSignInModalProps {
  open: boolean;
  onClose: () => void;
  customer: CustomerProfile | null;
  onSignedIn: (profile: CustomerProfile) => void;
  onSignOut: () => void;
}

export function CustomerSignInModal({
  open,
  onClose,
  customer,
  onSignedIn,
  onSignOut,
}: CustomerSignInModalProps) {
  const [ownerName, setOwnerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const cleanName = ownerName.trim();
    const cleanDigits = mobileNumber.replace(/\D+/g, '');
    const normalizedMobile =
      cleanDigits.length === 12 && cleanDigits.startsWith('91')
        ? cleanDigits.slice(2)
        : cleanDigits.length === 11 && cleanDigits.startsWith('0')
          ? cleanDigits.slice(1)
          : cleanDigits;
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2 || !/[A-Za-z]/.test(cleanName)) {
      setError('Please enter a valid Owner Name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(normalizedMobile)) {
      setError('Please enter a valid 10-digit Mobile Number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(cleanEmail)) {
      setError('Please enter a valid, existing Email ID.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await customerSignIn({
        ownerName: cleanName,
        mobileNumber: normalizedMobile,
        email: cleanEmail,
      });
      onSignedIn(res.data);
      setOwnerName('');
      setMobileNumber('');
      setEmail('');
      onClose();
    } catch (err) {
      setError((err as Error).message || 'Could not verify your details. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0f2f1e]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Customer Sign In"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] bg-white border border-[#e3e6dd] rounded-sm shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#f6f7f2] border-b border-[#e3e6dd]">
          <div>
            <h2 className="font-serif-brand text-[20px] font-bold text-[#16422a] leading-tight">
              {customer ? 'Account Details' : 'Sign In'}
            </h2>
            <p className="text-[12px] text-[#5c665e] mt-0.5">
              {customer
                ? 'Signed in to Harrish Bala Enterprises'
                : 'Enter owner name, mobile number & verified email ID'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="p-1.5 text-[#5c665e] hover:text-[#16422a] hover:bg-white rounded-sm cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {customer ? (
            <div className="space-y-4">
              <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-sm p-4 space-y-2.5 text-[13px] text-[#1e2420]">
                <div className="flex items-center gap-2 text-[#166534] font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Verified Sign-In</span>
                </div>
                <div className="flex items-center gap-2.5 pt-1">
                  <User className="w-4 h-4 text-[#2c7a4b] shrink-0" />
                  <span className="font-medium">{customer.ownerName}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#2c7a4b] shrink-0" />
                  <span className="tabular-nums">{customer.mobileNumber}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#2c7a4b] shrink-0" />
                  <span className="break-all">{customer.email}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
                className="w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-[#fef2f2] text-[#991b1b] border border-[#fecaca] rounded-sm py-2.5 text-[12px] font-semibold uppercase tracking-[0.04em] cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="cust-owner-name" className="block text-[12px] font-semibold text-[#1e2420] mb-1.5">
                  Owner Name
                </label>
                <input
                  id="cust-owner-name"
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Enter owner name"
                  autoComplete="name"
                  className="w-full border border-[#d1d7cc] rounded-sm px-3.5 py-2.5 text-[13.5px] text-[#1e2420] placeholder:text-[#869087] focus:border-[#16422a] focus:outline-none focus:ring-1 focus:ring-[#16422a]"
                />
              </div>

              <div>
                <label htmlFor="cust-mobile" className="block text-[12px] font-semibold text-[#1e2420] mb-1.5">
                  Mobile Number
                </label>
                <input
                  id="cust-mobile"
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={14}
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="10-digit mobile number"
                  autoComplete="tel"
                  className="w-full border border-[#d1d7cc] rounded-sm px-3.5 py-2.5 text-[13.5px] text-[#1e2420] placeholder:text-[#869087] focus:border-[#16422a] focus:outline-none focus:ring-1 focus:ring-[#16422a] tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="cust-email" className="block text-[12px] font-semibold text-[#1e2420] mb-1.5">
                  Email ID
                </label>
                <input
                  id="cust-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  autoComplete="email"
                  className="w-full border border-[#d1d7cc] rounded-sm px-3.5 py-2.5 text-[13.5px] text-[#1e2420] placeholder:text-[#869087] focus:border-[#16422a] focus:outline-none focus:ring-1 focus:ring-[#16422a]"
                />
                <p className="text-[11px] text-[#6d776f] mt-1">
                  Only real, existing email addresses are accepted.
                </p>
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-[12px] text-[#991b1b] bg-[#fef2f2] border border-[#fecaca] rounded-sm px-3 py-2"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#16422a] hover:bg-[#0f2f1e] disabled:opacity-60 text-white rounded-sm py-2.5 text-[12.5px] font-semibold uppercase tracking-[0.06em] cursor-pointer transition-colors"
              >
                {submitting ? 'Verifying Email...' : 'Sign In'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
