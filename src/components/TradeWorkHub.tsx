import React, { useMemo, useState } from "react";
import {
  Building2,
  Briefcase,
  Store,
  TrendingUp,
  BadgeCheck,
  ShieldCheck,
  Sparkles,
  Rocket,
  Crown,
  Megaphone,
  Plus,
  BookOpen,
  Phone,
  Layers,
} from "lucide-react";
import {
  CONTINENTS,
  FactoryListing,
  HubCategory,
  WorkerProfile,
} from "../data/tavisData";
import { formatMoney } from "../data/currencies";
import { AdCampaign, VipStorefront } from "../types/user";
import type { LibraryBook } from "../data/tavisLibrary";
import type { TavisModuleSpec } from "../data/tavisModules";
import { EscrowTargetItem } from "./EscrowCheckoutModal";

interface TradeWorkHubProps {
  workers: WorkerProfile[];
  factories: FactoryListing[];
  vipStores: VipStorefront[];
  adCampaigns: AdCampaign[];
  libraryBooks: LibraryBook[];
  offlineBookCount: number;
  customModules: TavisModuleSpec[];
  currencyCode: string;
  searchQuery: string;
  initialCategory?: HubCategory | "vip_stores";
  onOpenEscrow: (item: EscrowTargetItem) => void;
  onOpenAuraNegotiator: (opts: {
    title: string;
    sellerName: string;
    priceUsd: number;
  }) => void;
  onOpenStoreLauncher: () => void;
  onOpenAdsManager: (mode?: "organic" | "boost" | "paid_ad", targetTitle?: string) => void;
  onBoostStore: (store: VipStorefront) => void;
  onOpenLibrary: () => void;
  onOpenInboxCalls: () => void;
  onOpenVipMembership?: () => void;
}

export const TradeWorkHub: React.FC<TradeWorkHubProps> = ({
  workers,
  factories,
  vipStores,
  adCampaigns,
  libraryBooks,
  offlineBookCount,
  customModules,
  currencyCode,
  searchQuery,
  initialCategory,
  onOpenEscrow,
  onOpenAuraNegotiator,
  onOpenStoreLauncher,
  onOpenAdsManager,
  onBoostStore,
  onOpenLibrary,
  onOpenInboxCalls,
  onOpenVipMembership,
}) => {
  const [selectedContinent, setSelectedContinent] = useState("All 7 Continents");
  const [activeSubTab, setActiveSubTab] = useState<
    "vip_stores" | "factories" | "resellers" | "shopkeepers" | "workers"
  >(initialCategory || "vip_stores");

  React.useEffect(() => {
    if (initialCategory) setActiveSubTab(initialCategory);
  }, [initialCategory]);

  const goldenBannerAds = useMemo(
    () =>
      adCampaigns.filter(
        (ad) =>
          ad.active &&
          ad.placement === "golden_banner" &&
          (selectedContinent === "All 7 Continents" ||
            ad.targetContinent === "All 7 Continents" ||
            ad.targetContinent === selectedContinent)
      ),
    [adCampaigns, selectedContinent]
  );

  const filteredStores = useMemo(() => {
    return vipStores
      .filter((s) => {
        const contOk =
          selectedContinent === "All 7 Continents" || s.continent === selectedContinent;
        const q = searchQuery.trim().toLowerCase();
        const searchOk =
          !q ||
          s.storeName.toLowerCase().includes(q) ||
          s.productTitle.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q);
        return contOk && searchOk;
      })
      .sort((a, b) => (b.boostCoinsSpent || 0) - (a.boostCoinsSpent || 0));
  }, [vipStores, selectedContinent, searchQuery]);

  const filteredFactories = useMemo(() => {
    return factories.filter((f) => {
      const contOk =
        selectedContinent === "All 7 Continents" || f.continent === selectedContinent;
      const q = searchQuery.trim().toLowerCase();
      const searchOk =
        !q ||
        f.companyName.toLowerCase().includes(q) ||
        f.specialty.toLowerCase().includes(q) ||
        f.city.toLowerCase().includes(q);
      return contOk && searchOk;
    });
  }, [factories, selectedContinent, searchQuery]);

  const filteredWorkers = useMemo(() => {
    return workers.filter((w) => {
      const contOk =
        selectedContinent === "All 7 Continents" || w.continent === selectedContinent;
      const q = searchQuery.trim().toLowerCase();
      const searchOk =
        !q ||
        w.name.toLowerCase().includes(q) ||
        w.skill.toLowerCase().includes(q) ||
        w.city.toLowerCase().includes(q);
      return contOk && searchOk;
    });
  }, [workers, selectedContinent, searchQuery]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Workspace Action Deck */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950 tracking-tight">
            Global Trade, Auto-Cash VIP Stores &amp; Work Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Direct across 7 continents · Safe Escrow protected in {currencyCode}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenLibrary}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Global Library &amp; Offline Books ({libraryBooks.length})</span>
          </button>

          <button
            type="button"
            onClick={onOpenInboxCalls}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Phone className="w-4 h-4 text-blue-600" />
            <span>Direct Chat &amp; AI Calls</span>
          </button>

          <button
            type="button"
            onClick={onOpenStoreLauncher}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Launch VIP Store (10s)</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenAdsManager("boost")}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Megaphone className="w-4 h-4 text-amber-400" />
            <span>3-in-1 VIP Ads Manager</span>
          </button>
        </div>
      </div>

      {/* Global Digital Library & Offline Education Strip */}
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-emerald-900">
            <BookOpen className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>TAVIS Global Library &amp; Book Store</span>
            <span aria-hidden="true">·</span>
            <span>{libraryBooks.length} Titles Online</span>
            <span aria-hidden="true">·</span>
            <span>{offlineBookCount} Saved Offline on Device</span>
          </div>
          <p className="text-xs text-slate-700">
            Scholars, teachers, authors &amp; students can publish books/courses globally and save any
            title with 1 tap for 100% offline reading.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenLibrary}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold shrink-0 cursor-pointer"
        >
          Open Digital Library
        </button>
      </div>

      {/* Live Plugged-in Future Modules Deployed by Founder */}
      {customModules.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {customModules.map((mod) => (
            <div
              key={mod.id}
              className="p-4 rounded-2xl bg-white border border-blue-200 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
                  <Layers className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate">{mod.name}</span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5 truncate">{mod.description}</p>
              </div>
              <span className="text-[11px] font-mono-num font-bold text-emerald-700 shrink-0">
                Active Module
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Golden VIP Storefront Banner Campaigns */}
      {goldenBannerAds.map((ad) => (
        <div
          key={ad.id}
          className="rounded-3xl border border-amber-300 bg-gradient-to-r from-amber-50 via-white to-amber-50/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-amber-900">
              <Crown className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Golden VIP Storefront Banner</span>
              <span aria-hidden="true">·</span>
              <span>{ad.businessName}</span>
              <span aria-hidden="true">·</span>
              <span>{ad.targetContinent}</span>
            </div>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-950">
              {ad.headline}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                onOpenEscrow({
                  id: ad.id,
                  title: ad.headline,
                  counterparty: ad.businessName,
                  unitPriceUsd: ad.priceUsd,
                  ctaLabel: ad.ctaLabel,
                })
              }
              className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>
                {ad.ctaLabel} · {formatMoney(ad.priceUsd, currencyCode)}
              </span>
            </button>
          </div>
        </div>
      ))}

      {/* Segmented Hub Navigation + Continent Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-2xl">
          {[
            { id: "vip_stores" as const, label: "Auto-Cash VIP Stores", icon: Store },
            { id: "factories" as const, label: "Global Factories", icon: Building2 },
            { id: "resellers" as const, label: "Zero-Capital Resellers", icon: TrendingUp },
            { id: "shopkeepers" as const, label: "Shopkeepers", icon: Store },
            { id: "workers" as const, label: "Daily Workers", icon: Briefcase },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeSubTab === tab.id
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <select
          aria-label="Filter by Continent"
          value={selectedContinent}
          onChange={(e) => setSelectedContinent(e.target.value)}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900"
        >
          {CONTINENTS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* 1. Auto-Cash VIP Stores (2050) */}
      {(activeSubTab === "vip_stores" || activeSubTab === "shopkeepers") && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredStores
            .filter((s) => activeSubTab === "vip_stores" || s.category === "shopkeepers")
            .map((store) => (
              <article
                key={store.id}
                className="bg-white border border-slate-200 rounded-3xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                    <img
                      src={store.imageUrl}
                      alt={store.productTitle}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-blue-700 inline-flex items-center gap-1">
                        {store.verifiedByFounder && (
                          <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        <span>{store.storeName}</span>
                      </span>
                      <span>{store.continent}</span>
                    </div>

                    <h3 className="font-display text-base font-bold text-slate-950">
                      {store.productTitle}
                    </h3>
                    <p className="text-xs text-slate-600 line-clamp-2">{store.description}</p>

                    <div className="pt-2 flex items-baseline justify-between text-xs">
                      <div>
                        <span className="text-slate-500 block">1-Tap Price</span>
                        <span className="font-mono-num text-lg font-extrabold text-slate-950">
                          {formatMoney(store.priceUsd, currencyCode)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-500 block">Wholesale Lot</span>
                        <span className="font-mono-num text-sm font-bold text-emerald-700">
                          {formatMoney(store.wholesalePriceUsd, currencyCode)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenEscrow({
                        id: store.id,
                        title: store.productTitle,
                        counterparty: store.storeName,
                        unitPriceUsd: store.priceUsd,
                        ctaLabel: "Buy 1-Tap Escrow",
                      })
                    }
                    className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                  >
                    Buy 1-Tap
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAuraNegotiator({
                        title: store.productTitle,
                        sellerName: store.storeName,
                        priceUsd: store.priceUsd,
                      })
                    }
                    className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                    <span>Aura</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onBoostStore(store)}
                    className="min-h-[40px] px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Rocket className="w-3.5 h-3.5 text-amber-700" />
                    <span>Boost</span>
                  </button>
                </div>
              </article>
            ))}
        </div>
      )}

      {/* 2. Global Factories & Zero-Investment Resellers */}
      {(activeSubTab === "factories" || activeSubTab === "resellers") && (
        <div className="space-y-4">
          {onOpenVipMembership && (
            <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-white border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400 flex items-center justify-center shrink-0">
                  <Crown className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold text-slate-950 uppercase tracking-wide">
                      Verified VIP Partner Membership
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                      {formatMoney(19.99, currencyCode)}/mo
                    </span>
                    <span className="text-[11px] text-emerald-700 font-bold">
                      100% Free Signup Available for Everyone
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    For global factories &amp; wholesalers: Get Golden Crown Badge, #1 priority in 100+ languages, &amp; wholesale buyer trust.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenVipMembership}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer shrink-0"
              >
                <Crown className="w-4 h-4 text-slate-950" />
                <span>Join VIP Partner</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredFactories.map((factory) => (
              <article
                key={factory.id}
                className="bg-white border border-slate-200 rounded-3xl overflow-hidden flex flex-col sm:flex-row"
              >
                <img
                  src={factory.imageUrl}
                  alt={factory.companyName}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="sm:w-48 h-48 sm:h-auto object-cover bg-slate-100 shrink-0"
                />
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-900 inline-flex items-center gap-1">
                        {factory.verifiedByFounder !== false && (
                          <BadgeCheck className="w-4 h-4 text-emerald-600" />
                        )}
                        <span>{factory.city}</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        {factory.isVipPartner && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold inline-flex items-center gap-1">
                            <Crown className="w-3 h-3 text-amber-600" />
                            <span>VIP Partner</span>
                          </span>
                        )}
                        <span>{factory.deliveryDays}d DDP</span>
                      </div>
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-950">
                      {factory.companyName}
                    </h3>
                  <p className="text-xs text-slate-600">{factory.specialty}</p>
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-mono-num">
                    <span className="font-bold text-slate-950">
                      Factory: {formatMoney(factory.unitPriceUsd, currencyCode)}
                    </span>
                    <span className="text-emerald-700 font-bold">
                      Resell at: {formatMoney(factory.retailPriceUsd, currencyCode)}
                    </span>
                    <span className="text-slate-500">MOQ {factory.minOrderQty}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenEscrow({
                        id: factory.id,
                        title: `${factory.specialty} (${
                          activeSubTab === "resellers" ? "Zero-Capital Drop" : "Factory Lot"
                        })`,
                        counterparty: factory.companyName,
                        unitPriceUsd: factory.unitPriceUsd,
                        defaultQty: activeSubTab === "resellers" ? 1 : factory.minOrderQty,
                        ctaLabel:
                          activeSubTab === "resellers"
                            ? "Resell with $0 Upfront"
                            : "Order Factory Direct",
                      })
                    }
                    className="flex-1 min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                  >
                    {activeSubTab === "resellers" ? "Resell Direct" : "Order Direct"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAuraNegotiator({
                        title: factory.specialty,
                        sellerName: factory.companyName,
                        priceUsd: factory.unitPriceUsd * factory.minOrderQty,
                      })
                    }
                    className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                    <span>Aura Deal</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
          </div>
        </div>
      )}

      {/* 3. Daily Skilled & Unskilled Workers */}
      {activeSubTab === "workers" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredWorkers.map((worker) => (
            <article
              key={worker.id}
              className="bg-white border border-slate-200 rounded-3xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{worker.continent} · {worker.city}</span>
                  <span className="font-mono-num font-bold text-amber-700">★ {worker.rating.toFixed(1)}</span>
                </div>
                <h3 className="font-display text-base font-bold text-slate-950 flex items-center gap-1.5">
                  <span>{worker.name}</span>
                  {worker.verified && <BadgeCheck className="w-4 h-4 text-emerald-600" />}
                </h3>
                <p className="text-xs font-semibold text-blue-700">{worker.skill}</p>
                <p className="text-xs text-slate-500">
                  Languages: {worker.languages.join(" · ")} · {worker.jobsCompleted} jobs completed
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] text-slate-500 block">Daily Rate</span>
                  <span className="font-mono-num text-base font-extrabold text-slate-950">
                    {formatMoney(worker.dailyUsd, currencyCode)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenEscrow({
                      id: worker.id,
                      title: `Hire ${worker.name} — ${worker.skill} (1 Day)`,
                      counterparty: worker.name,
                      unitPriceUsd: worker.dailyUsd,
                      ctaLabel: "Hire Safe Escrow",
                    })
                  }
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  Hire 1-Tap
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
