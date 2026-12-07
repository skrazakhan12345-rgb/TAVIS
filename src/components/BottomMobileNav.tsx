import React from "react";
import { PlaySquare, Radio, Store, Coins, Wallet } from "lucide-react";
import { MainTab } from "./TopBarAndSearch";

interface BottomMobileNavProps {
  activeTab: MainTab;
  onChangeTab: (tab: MainTab) => void;
  onOpenCoinsVault: () => void;
  onOpenWallet: () => void;
}

export const BottomMobileNav: React.FC<BottomMobileNavProps> = ({
  activeTab,
  onChangeTab,
  onOpenCoinsVault,
  onOpenWallet,
}) => {
  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center"
    >
      <button
        type="button"
        onClick={() => onChangeTab("explore")}
        className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
          activeTab === "explore" ? "text-blue-600" : "text-slate-600"
        }`}
      >
        <PlaySquare className="w-5 h-5" />
        <span>Explore</span>
      </button>

      <button
        type="button"
        onClick={() => onChangeTab("live")}
        className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
          activeTab === "live" ? "text-rose-600" : "text-slate-600"
        }`}
      >
        <Radio className="w-5 h-5" />
        <span>Live</span>
      </button>

      <button
        type="button"
        onClick={() => onChangeTab("trade")}
        className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
          activeTab === "trade" ? "text-slate-950" : "text-slate-600"
        }`}
      >
        <Store className="w-5 h-5" />
        <span>Trade</span>
      </button>

      <button
        type="button"
        onClick={onOpenCoinsVault}
        className="h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-amber-700 cursor-pointer"
      >
        <Coins className="w-5 h-5" />
        <span>Coins</span>
      </button>

      <button
        type="button"
        onClick={onOpenWallet}
        className="h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-emerald-700 cursor-pointer"
      >
        <Wallet className="w-5 h-5" />
        <span>Escrow</span>
      </button>
    </nav>
  );
};
