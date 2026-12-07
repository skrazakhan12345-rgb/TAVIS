import React, { useState } from "react";
import {
  X,
  ShieldCheck,
  Volume2,
  CreditCard,
  CheckCircle2,
  Loader2,
  Lock,
} from "lucide-react";
import { formatMoney } from "../data/currencies";
import { PAYMENT_PROVIDERS } from "../types/user";

export interface EscrowTargetItem {
  id: string;
  title: string;
  counterparty: string;
  unitPriceUsd: number;
  defaultQty?: number;
  ctaLabel?: string;
}

interface EscrowCheckoutModalProps {
  item: EscrowTargetItem | null;
  currencyCode: string;
  targetLanguage: string;
  escrowBalanceUsd: number;
  commissionPct?: number;
  onClose: () => void;
  onConfirmPayment: (payload: {
    item: EscrowTargetItem;
    quantity: number;
    subtotalUsd: number;
    feeUsd: number;
    totalUsd: number;
    paymentMethod: string;
  }) => Promise<void>;
}

export const EscrowCheckoutModal: React.FC<EscrowCheckoutModalProps> = ({
  item,
  currencyCode,
  targetLanguage,
  escrowBalanceUsd,
  commissionPct = 5,
  onClose,
  onConfirmPayment,
}) => {
  const [quantity, setQuantity] = useState(item?.defaultQty || 1);
  const [paymentMethod, setPaymentMethod] = useState("Apple Pay / Google Pay");
  const [submitting, setSubmitting] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);

  React.useEffect(() => {
    setQuantity(item?.defaultQty || 1);
  }, [item]);

  if (!item) return null;

  const activePct = Math.max(0.25, Number(commissionPct) || 5);
  const rate = activePct / 100;
  const subtotalUsd = Number((item.unitPriceUsd * quantity).toFixed(2));
  const platformFeeUsd = Number((subtotalUsd * rate).toFixed(2));
  const totalUsd = Number((subtotalUsd + platformFeeUsd).toFixed(2));

  const speakGuide = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(
      `TAVIS 1-Tap Safe Escrow checkout for ${item.title}. Total including ${activePct} percent protection fee is ${formatMoney(
        totalUsd,
        currencyCode
      )}. Your money stays 256-bit locked until you verify delivery.`
    );
    utter.onstart = () => setVoiceActive(true);
    utter.onend = () => setVoiceActive(false);
    window.speechSynthesis.speak(utter);
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onConfirmPayment({
        item,
        quantity,
        subtotalUsd,
        feeUsd: platformFeeUsd,
        totalUsd,
        paymentMethod,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 bg-slate-950 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold">
                1-Tap Safe Escrow Checkout
              </h2>
              <p className="text-[11px] text-slate-300">
                256-Bit Bank-Grade Protected · {currencyCode} Instant Conversion
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            aria-label="Close Safe Escrow Checkout"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-5 sm:p-6 space-y-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-blue-700 block">
                {item.counterparty}
              </span>
              <h3 className="font-display text-base font-bold text-slate-950 mt-0.5">
                {item.title}
              </h3>
              <span className="font-mono-num text-xs text-slate-600 mt-1 block">
                Unit rate: {formatMoney(item.unitPriceUsd, currencyCode)}
              </span>
            </div>
            <button
              type="button"
              onClick={speakGuide}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                voiceActive
                  ? "bg-blue-600 border-blue-600 text-white"
                  : "bg-white border-slate-200 text-slate-800 hover:bg-slate-100"
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Voice Guide ({targetLanguage})</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Quantity / Units / Days
              </label>
              <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="min-h-[42px] px-3.5 bg-slate-50 hover:bg-slate-100 font-bold text-slate-800 cursor-pointer"
                >
                  −
                </button>
                <input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full text-center font-mono-num text-sm font-bold py-2 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="min-h-[42px] px-3.5 bg-slate-50 hover:bg-slate-100 font-bold text-slate-800 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Global / Local Payment Gateway
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium"
              >
                <option value="Safe Escrow Wallet">
                  Safe Escrow Wallet ({formatMoney(escrowBalanceUsd, currencyCode)})
                </option>
                {PAYMENT_PROVIDERS.map((p) => (
                  <option key={p.provider} value={p.provider}>
                    {p.provider} · {p.regionHint}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <div className="flex items-center justify-between text-slate-600">
              <span>Order Subtotal</span>
              <span className="font-mono-num font-semibold text-slate-950">
                {formatMoney(subtotalUsd, currencyCode)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>TAVIS Ultra-Low Platform Fee ({activePct}%)</span>
              <span className="font-mono-num font-semibold text-emerald-700">
                {formatMoney(platformFeeUsd, currencyCode)}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-sm font-bold text-slate-950">
              <span>Total Escrow Protected</span>
              <span className="font-mono-num text-base">
                {formatMoney(totalUsd, currencyCode)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-600">
            <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              Anti-fraud AI monitors this deal. Funds release to the seller only after delivery verification.
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            )}
            <span>
              {item.ctaLabel || "Confirm 1-Tap Safe Escrow"} · {formatMoney(totalUsd, currencyCode)}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};
