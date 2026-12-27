import React, { useState } from 'react';
import { CheckCircle2, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { submitCartEnquiry } from '../services/api';
import type { BusinessSettings } from '../types';

interface CartDrawerProps {
  settings: BusinessSettings;
}

export function CartDrawer({ settings }: CartDrawerProps) {
  const { items, subtotal, totalCount, isOpen, closeCart, updateQuantity, removeItem, clearCart } = useCart();
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    referenceNumber: string;
    estimatedTotal: number;
    whatsappUrl: string;
  } | null>(null);

  if (!isOpen) return null;

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || items.length === 0) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await submitCartEnquiry({
        businessName: businessName.trim() || 'Storefront Cart Enquiry',
        phone: phone.trim(),
        notes: notes.trim(),
        items: items.map((i) => ({ source: i.source, id: i.id, quantity: i.quantity })),
      });
      setConfirmation({
        referenceNumber: res.data.referenceNumber,
        estimatedTotal: res.data.estimatedTotal,
        whatsappUrl: res.data.whatsappUrl,
      });
      clearCart();
      setBusinessName('');
      setPhone('');
      setNotes('');
    } catch (err) {
      setError((err as Error).message || 'Could not submit cart enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/45 animate-hbe-fade"
        onClick={() => {
          setConfirmation(null);
          setError(null);
          closeCart();
        }}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className="relative z-10 w-full max-w-[400px] h-full bg-white flex flex-col shadow-2xl animate-hbe-drawer"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb] bg-[#eff3e5]">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#0b4c2a]" />
            <h2 className="font-serif-brand text-[16px] font-bold text-[#0b4c2a]">
              Your Cart ({totalCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmation(null);
              setError(null);
              closeCart();
            }}
            aria-label="Close cart"
            className="p-1.5 rounded-full text-[#374151] hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {confirmation ? (
            <div className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] p-5 text-center my-6">
              <CheckCircle2 className="w-10 h-10 text-[#16a34a] mx-auto mb-2.5" />
              <h3 className="font-serif-brand text-[16px] font-bold text-[#14532d]">
                Order Enquiry Saved
              </h3>
              <p className="text-[12.5px] text-[#166534] mt-1">
                Reference: <span className="font-bold tabular-nums">{confirmation.referenceNumber}</span>
              </p>
              <p className="text-[12px] text-[#374151] mt-2 tabular-nums">
                Estimated Total: <strong>Rs.{confirmation.estimatedTotal.toFixed(2)}</strong>
              </p>
              <p className="text-[11px] text-[#6b7280] mt-1">
                Final rates will be confirmed with you on WhatsApp.
              </p>
              {confirmation.whatsappUrl && (
                <a
                  href={confirmation.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center justify-center gap-2 w-full bg-[#2dbd65] hover:bg-[#249e54] text-white rounded-full py-2.5 px-4 text-[12px] font-bold uppercase tracking-[0.04em]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send on WhatsApp</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setConfirmation(null);
                  closeCart();
                }}
                className="mt-3 text-[12px] font-medium text-[#0b4c2a] hover:underline cursor-pointer"
              >
                Continue Browsing
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-16 text-[#6b7280]">
              <ShoppingBag className="w-10 h-10 text-[#cbd5cb] mb-3" />
              <p className="text-[14px] font-medium text-[#374151]">Your cart is empty</p>
              <p className="text-[12px] mt-1">Add products from the category grid to request a quote.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#eef1ec]">
              {items.map((item) => (
                <div key={item.key} className="py-3.5 flex items-start gap-3">
                  {item.image && (
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-14 h-12 rounded object-cover shrink-0 border border-[#e5e7eb]"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[13px] font-semibold text-[#1f2937] leading-snug">
                        {item.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        aria-label={`Remove ${item.name}`}
                        className="text-[#9ca3af] hover:text-[#dc2626] p-0.5 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] text-[#6b7280] tabular-nums mt-0.5">
                      Rs.{item.unitPrice.toFixed(2)} / {item.unit}
                      {item.isStartingPrice ? ' onwards' : ''}
                    </p>
                    <div className="flex items-center justify-between mt-2">
                      <div className="inline-flex items-center border border-[#d1d5db] rounded-full">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-[#374151] hover:text-[#0b4c2a] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            if (Number.isFinite(val) && val > 0) updateQuantity(item.key, val);
                          }}
                          aria-label={`${item.name} quantity`}
                          className="w-12 text-center text-[12px] font-semibold text-[#1f2937] tabular-nums focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-[#374151] hover:text-[#0b4c2a] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-[12.5px] font-bold text-[#0b4c2a] tabular-nums">
                        Rs.{(item.unitPrice * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {!confirmation && items.length > 0 && (
          <form onSubmit={handleSubmitOrder} className="border-t border-[#e5e7eb] px-5 py-4 bg-[#fafbf6] space-y-2.5">
            <div className="flex items-center justify-between text-[13.5px] font-bold text-[#0b4c2a]">
              <span>Estimated Subtotal</span>
              <span className="tabular-nums">Rs.{subtotal.toFixed(2)}</span>
            </div>
            <p className="text-[10.5px] text-[#6b7280] leading-tight">
              Indicative total — final wholesale rates confirmed on WhatsApp.
            </p>

            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Your name / Hotel or business name"
              className="w-full bg-white border border-[#d1d5db] rounded-md px-3 py-2 text-[12px] text-[#1f2937] placeholder:text-[#9ca3af] focus:border-[#0b4c2a] focus:outline-none"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone / WhatsApp number (optional)"
              className="w-full bg-white border border-[#d1d5db] rounded-md px-3 py-2 text-[12px] text-[#1f2937] placeholder:text-[#9ca3af] focus:border-[#0b4c2a] focus:outline-none"
            />
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Delivery location or notes (optional)"
              className="w-full bg-white border border-[#d1d5db] rounded-md px-3 py-2 text-[12px] text-[#1f2937] placeholder:text-[#9ca3af] focus:border-[#0b4c2a] focus:outline-none"
            />

            {error && (
              <p role="alert" className="text-[11.5px] text-[#991b1b] bg-[#fef2f2] border border-[#fecaca] rounded px-2.5 py-1.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#2dbd65] hover:bg-[#249e54] disabled:opacity-60 text-white rounded-full py-2.5 px-4 text-[11.5px] font-bold uppercase tracking-[0.04em] cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{submitting ? 'Submitting Order...' : 'WhatsApp Order Enquiry'}</span>
            </button>
          </form>
        )}
      </aside>
    </div>
  );
}
