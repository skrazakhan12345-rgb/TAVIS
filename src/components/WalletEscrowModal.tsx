import React, { useState } from "react";
import {
  X,
  ShieldCheck,
  Lock,
  CreditCard,
  Plus,
  CheckCircle2,
  Fingerprint,
} from "lucide-react";
import { EscrowTransaction } from "../data/tavisData";
import { formatMoney } from "../data/currencies";
import { ConnectedPaymentMethod, PAYMENT_PROVIDERS } from "../types/user";

interface WalletEscrowModalProps {
  isOpen: boolean;
  onClose: () => void;
  escrowBalanceUsd: number;
  totalEarnedUsd: number;
  currencyCode: string;
  transactions: EscrowTransaction[];
  paymentMethods: ConnectedPaymentMethod[];
  biometricEnabled: boolean;
  twoFactorEnabled: boolean;
  onToggleSecurity: (field: "biometricEnabled" | "twoFactorEnabled") => void;
  onAddPaymentMethod: (provider: string, labelMasked: string) => void;
  onReleaseEscrow: (txId: string) => void;
  onTopUpWallet: (amountUsd: number, provider: string) => void;
}

export const WalletEscrowModal: React.FC<WalletEscrowModalProps> = ({
  isOpen,
  onClose,
  escrowBalanceUsd,
  totalEarnedUsd,
  currencyCode,
  transactions,
  paymentMethods,
  biometricEnabled,
  twoFactorEnabled,
  onToggleSecurity,
  onAddPaymentMethod,
  onReleaseEscrow,
  onTopUpWallet,
}) => {
  const [newProvider, setNewProvider] = useState(PAYMENT_PROVIDERS[0].provider);
  const [newLabel, setNewLabel] = useState("");
  const [topUpUsd, setTopUpUsd] = useState(50);

  if (!isOpen) return null;

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    onAddPaymentMethod(newProvider, newLabel.trim());
    setNewLabel("");
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 bg-slate-950 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-lg font-bold">
                Safe Escrow Wallet &amp; Global Gateways
              </h2>
              <p className="text-xs text-slate-300">
                256-Bit Encrypted &amp; Bank-Grade Protected · Anti-Fraud AI Active
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Close Wallet"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Balances & Bank-Grade Shield */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-slate-950 text-white">
              <span className="text-xs text-slate-300 block">Safe Escrow Balance</span>
              <span className="font-mono-num text-2xl font-extrabold text-emerald-400 mt-1 block">
                {formatMoney(escrowBalanceUsd, currencyCode)}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-xs text-slate-500 block">Creator &amp; Trade Earnings</span>
              <span className="font-mono-num text-2xl font-extrabold text-slate-950 mt-1 block">
                {formatMoney(totalEarnedUsd, currencyCode)}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col justify-between">
              <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-700" />
                <span>256-Bit Bank Protected</span>
              </span>
              <div className="flex items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => onToggleSecurity("biometricEnabled")}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                    biometricEnabled ? "bg-emerald-700 text-white" : "bg-white text-slate-700"
                  }`}
                >
                  <Fingerprint className="w-3 h-3" />
                  <span>Biometric {biometricEnabled ? "ON" : "OFF"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSecurity("twoFactorEnabled")}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    twoFactorEnabled ? "bg-emerald-700 text-white" : "bg-white text-slate-700"
                  }`}
                >
                  2FA {twoFactorEnabled ? "ON" : "OFF"}
                </button>
              </div>
            </div>
          </div>

          {/* Instant Wallet Deposit */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <strong className="text-slate-950 block">Instant Safe Escrow Top-Up</strong>
              <span className="text-slate-600">
                Fund once, pay globally with 1 tap across 180+ currencies.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={topUpUsd}
                onChange={(e) => setTopUpUsd(Number(e.target.value))}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono-num font-bold"
              >
                {[25, 50, 100, 250, 500].map((v) => (
                  <option key={v} value={v}>
                    {formatMoney(v, currencyCode)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onTopUpWallet(topUpUsd, newProvider)}
                className="min-h-[38px] px-4 py-2 rounded-xl bg-slate-950 text-white text-xs font-bold cursor-pointer"
              >
                + Deposit via {newProvider.split(" ")[0]}
              </button>
            </div>
          </div>

          {/* Connect Global Payment Gateway */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-950 flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-blue-600" />
              <span>Connected Global &amp; Local Payment Methods</span>
            </h3>
            <form onSubmit={handleConnect} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={newProvider}
                onChange={(e) => setNewProvider(e.target.value)}
                className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
              >
                {PAYMENT_PROVIDERS.map((p) => (
                  <option key={p.provider} value={p.provider}>
                    {p.provider} ({p.regionHint})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="Account / Last 4 digits (e.g. •••• 4242)"
                className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
              />
              <button
                type="submit"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Connect Method</span>
              </button>
            </form>

            {paymentMethods.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {paymentMethods.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <strong className="text-slate-950 block">{m.provider}</strong>
                      <span className="font-mono-num text-slate-600">{m.labelMasked}</span>
                    </div>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Safe Escrow Ledger */}
          <div className="space-y-2">
            <h3 className="font-display text-sm font-bold text-slate-950">
              Recent Escrow &amp; Platform Ledger
            </h3>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <strong className="text-slate-950 block truncate">{tx.title}</strong>
                    <span className="text-slate-500">
                      {tx.counterparty} · {tx.paymentMethod || "Safe Escrow"} · Fee{" "}
                      {formatMoney(tx.platformFeeUsd, currencyCode)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-num font-bold text-slate-950">
                      {formatMoney(tx.amountUsd, currencyCode)}
                    </span>
                    {tx.status === "Escrow Held (256-Bit)" ? (
                      <button
                        type="button"
                        onClick={() => onReleaseEscrow(tx.id)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                      >
                        Release Funds
                      </button>
                    ) : (
                      <span className="font-semibold text-emerald-700">{tx.status}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
