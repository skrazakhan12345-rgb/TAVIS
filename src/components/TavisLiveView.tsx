import React, { useState } from "react";
import {
  Radio,
  Gift,
  Coins,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Swords,
  Globe,
} from "lucide-react";
import { LIVE_STREAMS, LiveStreamItem } from "../data/tavisData";
import {
  CoinEconomyConfig,
  LUXURY_GIFTS,
  LuxuryGift,
  computeGiftSplit,
} from "../data/tavisCoins";
import { formatMoney } from "../data/currencies";
import { EscrowTargetItem } from "./EscrowCheckoutModal";

interface TavisLiveViewProps {
  targetLanguage: string;
  currencyCode: string;
  coinBalance: number;
  coinEconomy: CoinEconomyConfig;
  lowDataMode: boolean;
  onSendLuxuryGift: (stream: LiveStreamItem, gift: LuxuryGift) => Promise<boolean>;
  onOpenCoinsVault: () => void;
  onOpenEscrow: (item: EscrowTargetItem) => void;
}

interface LiveChatMessage {
  id: string;
  sender: string;
  country: string;
  text: string;
}

export const TavisLiveView: React.FC<TavisLiveViewProps> = ({
  targetLanguage,
  currencyCode,
  coinBalance,
  coinEconomy,
  lowDataMode,
  onSendLuxuryGift,
  onOpenCoinsVault,
  onOpenEscrow,
}) => {
  const [selectedStreamId, setSelectedStreamId] = useState(LIVE_STREAMS[0].id);
  const [activeBurstGift, setActiveBurstGift] = useState<LuxuryGift | null>(null);
  const [pkBonusLeft, setPkBonusLeft] = useState<Record<string, number>>({});
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<LiveChatMessage[]>([
    {
      id: "m1",
      sender: "Omar · Baghdad",
      country: "IQ",
      text: "Auto-translated: Can you ship 20 packs via Safe Escrow to Baghdad this week?",
    },
    {
      id: "m2",
      sender: "Fatima · Karachi",
      country: "PK",
      text: "Auto-translated: Quality looks crisp! Ordering 5 reseller units right now.",
    },
  ]);

  const activeStream =
    LIVE_STREAMS.find((s) => s.id === selectedStreamId) ?? LIVE_STREAMS[0];

  const handleGift = async (gift: LuxuryGift) => {
    const ok = await onSendLuxuryGift(activeStream, gift);
    if (!ok) return;
    setActiveBurstGift(gift);
    setPkBonusLeft((prev) => ({
      ...prev,
      [activeStream.id]: (prev[activeStream.id] || 0) + gift.coins,
    }));
    setChatMessages((prev) => [
      ...prev,
      {
        id: `gift_${Date.now()}`,
        sender: "You",
        country: "VIP",
        text: `Sent ${gift.emoji} ${gift.name} (${gift.coins.toLocaleString()} Coins)!`,
      },
    ]);
    window.setTimeout(() => setActiveBurstGift(null), 2400);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean) return;
    setChatInput("");
    let finalText = clean;
    if (targetLanguage !== "English") {
      try {
        const res = await fetch("/api/ai/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: clean,
            targetLanguage,
            context: "live shopping stream comment",
          }),
        });
        const data = await res.json();
        if (res.ok && data.translatedText) {
          finalText = `${clean} → ${data.translatedText}`;
        }
      } catch {
        // fallback to original text
      }
    }
    setChatMessages((prev) => [
      ...prev.slice(-12),
      { id: `msg_${Date.now()}`, sender: "You", country: "LIVE", text: finalText },
    ]);
  };

  const leftScore = (activeStream.pkScoreLeft || 0) + (pkBonusLeft[activeStream.id] || 0);
  const rightScore = activeStream.pkScoreRight || 0;
  const totalPk = Math.max(1, leftScore + rightScore);
  const leftPct = Math.round((leftScore / totalPk) * 100);
  const commissionPct = coinEconomy.escrowCommissionPct ?? 1;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Live Channel Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {LIVE_STREAMS.map((stream) => (
            <button
              key={stream.id}
              type="button"
              onClick={() => setSelectedStreamId(stream.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer ${
                stream.id === activeStream.id
                  ? "bg-slate-950 text-white border-slate-950"
                  : "bg-white hover:bg-slate-50 text-slate-800 border-slate-200"
              }`}
            >
              <Radio className="w-3.5 h-3.5 text-rose-500" />
              <span>{stream.hostName}</span>
              <span className="font-mono-num opacity-75">{stream.viewerCount.toLocaleString()}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenCoinsVault}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Coins className="w-4 h-4" />
          <span>Balance: {coinBalance.toLocaleString()} Coins · Top Up</span>
        </button>
      </div>

      {/* Main Live Broadcast Stage + Interactive Gifting / Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Stage */}
        <div className="lg:col-span-7 relative rounded-3xl overflow-hidden bg-slate-950 border border-slate-200 min-h-[420px] sm:min-h-[520px] flex flex-col justify-between">
          <img
            src={activeStream.imageUrl}
            alt={activeStream.title}
            loading={lowDataMode ? "lazy" : "eager"}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/45" />

          {/* 3D Animated Gift Burst */}
          {activeBurstGift && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
              <div className="animate-gift-burst px-6 py-4 rounded-3xl bg-slate-950/85 border-2 border-amber-400 text-center shadow-2xl">
                <span className="text-5xl block">{activeBurstGift.emoji}</span>
                <span className="font-display text-lg font-extrabold text-amber-300 mt-1 block">
                  {activeBurstGift.name}
                </span>
                <span className="text-xs text-white">
                  {coinEconomy.creatorSplitPct}/{coinEconomy.founderSplitPct} Live Split Activated
                </span>
              </div>
            </div>
          )}

          {/* Top Stream Info & PK Battle Bar */}
          <div className="relative z-10 p-4 sm:p-5 space-y-3 text-white">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-semibold">
                <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white font-bold">LIVE</span>
                <span>{activeStream.businessName}</span>
                <span aria-hidden="true">·</span>
                <span>{activeStream.city}</span>
              </div>
              <span className="inline-flex items-center gap-1 font-mono-num">
                <Users className="w-3.5 h-3.5" />
                {activeStream.viewerCount.toLocaleString()} watching
              </span>
            </div>

            {activeStream.pkOpponentName && (
              <div className="p-2.5 rounded-2xl bg-black/55 backdrop-blur-sm space-y-1.5 text-xs">
                <div className="flex items-center justify-between font-bold">
                  <span className="text-amber-300 flex items-center gap-1">
                    <Swords className="w-3.5 h-3.5" />
                    {activeStream.hostName}: {leftScore.toLocaleString()}c
                  </span>
                  <span className="text-sky-300">
                    {activeStream.pkOpponentName}: {rightScore.toLocaleString()}c
                  </span>
                </div>
                <div className="h-2 rounded-full bg-sky-500/40 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-300"
                    style={{ width: `${leftPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Bottom Live Product Buy Strip */}
          <div className="relative z-10 p-4 sm:p-5 text-white space-y-3">
            <div>
              <span className="text-xs text-sky-300 font-semibold flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                <span>Real-time AI Live Translation: {activeStream.originalLanguage} &rarr; {targetLanguage}</span>
              </span>
              <h2 className="font-display text-lg sm:text-xl font-bold mt-0.5">
                {activeStream.title}
              </h2>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[11px] text-slate-200 block">Featured Live Drop</span>
                <strong className="text-sm font-bold block">{activeStream.productTitle}</strong>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenEscrow({
                    id: activeStream.id,
                    title: activeStream.productTitle,
                    counterparty: activeStream.businessName,
                    unitPriceUsd: activeStream.priceUsd,
                    ctaLabel: "Buy Live 1-Tap",
                  })
                }
                className="min-h-[42px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  Buy Live ({commissionPct}% Fee) · {formatMoney(activeStream.priceUsd, currencyCode)}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Panel: Luxury 3D Gift Tray & Live Multilingual Chat */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-950 flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-amber-600" />
                <span>Send 3D Luxury Gift</span>
              </h3>
              <span className="text-[11px] text-slate-500">
                {coinEconomy.creatorSplitPct}% Host · {coinEconomy.founderSplitPct}% Platform
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {LUXURY_GIFTS.map((gift) => {
                const split = computeGiftSplit(gift.coins, coinEconomy);
                return (
                  <button
                    key={gift.id}
                    type="button"
                    onClick={() => void handleGift(gift)}
                    className="p-3 rounded-2xl border border-slate-200 hover:border-amber-400 bg-slate-50 hover:bg-amber-50/70 text-center transition-colors cursor-pointer"
                  >
                    <span className="text-2xl block">{gift.emoji}</span>
                    <span className="text-xs font-bold text-slate-950 block mt-1">{gift.name}</span>
                    <span className="font-mono-num text-[11px] font-bold text-amber-800 block">
                      {gift.coins.toLocaleString()}c
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      {formatMoney(split.totalUsd, currencyCode)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-5 flex-1 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                <span>Live Multilingual Chat ({targetLanguage})</span>
              </span>
              <div className="space-y-2 max-h-[210px] overflow-y-auto pr-1">
                {chatMessages.map((m) => (
                  <div key={m.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <span className="font-bold text-slate-950">{m.sender}</span>
                    <p className="text-slate-700 mt-0.5">{m.text}</p>
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={handleSendChat} className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={`Chat in any language (auto-translated to ${targetLanguage})...`}
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-950 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};
