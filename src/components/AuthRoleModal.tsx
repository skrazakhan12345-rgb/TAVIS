import React, { useState } from "react";
import { X, ShieldCheck, Globe, UserCheck, Loader2, LogOut } from "lucide-react";
import { CONTINENTS } from "../data/tavisData";
import { WORLD_CURRENCIES } from "../data/currencies";
import { USER_ROLE_LABELS, UserProfile, UserRole } from "../types/user";

interface AuthRoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile | null;
  currencyCode: string;
  onGoogleSignIn: (roleDetails: {
    displayName: string;
    phone: string;
    role: UserRole;
    continent: string;
    preferredCurrency: string;
  }) => Promise<void>;
  onUpdateRoleProfile: (roleDetails: {
    displayName: string;
    phone: string;
    role: UserRole;
    continent: string;
    preferredCurrency: string;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenVipMembership?: () => void;
}

export const AuthRoleModal: React.FC<AuthRoleModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  currencyCode,
  onGoogleSignIn,
  onUpdateRoleProfile,
  onSignOut,
  onOpenVipMembership,
}) => {
  const [displayName, setDisplayName] = useState(userProfile?.displayName || "");
  const [phone, setPhone] = useState(userProfile?.phone || "");
  const [role, setRole] = useState<UserRole>(userProfile?.role || "shopkeeper");
  const [continent, setContinent] = useState(userProfile?.continent || "Asia");
  const [preferredCurrency, setPreferredCurrency] = useState(
    userProfile?.preferredCurrency || currencyCode
  );
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName);
      setPhone(userProfile.phone || "");
      setRole(userProfile.role);
      setContinent(userProfile.continent);
      setPreferredCurrency(userProfile.preferredCurrency);
    } else {
      setPreferredCurrency(currencyCode);
    }
  }, [userProfile, currencyCode]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        displayName: displayName.trim() || "TAVIS Member",
        phone: phone.trim(),
        role,
        continent,
        preferredCurrency,
      };
      if (userProfile) {
        await onUpdateRoleProfile(payload);
      } else {
        await onGoogleSignIn(payload);
      }
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 bg-slate-950 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="font-display text-lg font-bold">
                {userProfile ? "Your TAVIS Account & Role" : "Join TAVIS · 7 Continents"}
              </h2>
              <p className="text-xs text-slate-300">
                100% Free Registration · Google Verified Authentication
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Close Auth Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* 100% Free Registration Banner */}
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold text-emerald-950">
                100% FREE Registration for All Daily Workers, Buyers, Students, Teachers &amp; Shopkeepers
              </span>
            </div>
            <span className="font-extrabold text-[11px] px-2 py-0.5 rounded-full bg-emerald-600 text-white shrink-0">
              $0 Free
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 block">
                1. Choose Your TAVIS Role
              </span>
              <span className="text-[11px] text-emerald-700 font-semibold">
                $0 to Join &amp; Register
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(Object.keys(USER_ROLE_LABELS) as UserRole[]).map((rKey) => {
                const info = USER_ROLE_LABELS[rKey];
                return (
                  <button
                    key={rKey}
                    type="button"
                    onClick={() => setRole(rKey)}
                    className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                      role === rKey
                        ? "bg-slate-950 text-white border-slate-950"
                        : "bg-slate-50 hover:bg-slate-100 text-slate-950 border-slate-200"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <strong className="text-xs block">{info.label}</strong>
                      <span className="text-[10px] font-bold text-emerald-600">Free</span>
                    </div>
                    <span className="text-[11px] opacity-80 block mt-0.5">{info.summary}</span>
                  </button>
                );
              })}
            </div>

            {role === "factory" && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2 mt-2">
                <span>
                  Factory registration is 100% Free. Optional <strong>Verified VIP Partner ($19.99/mo)</strong> membership unlocks the Golden Crown Badge &amp; Top Search Rank.
                </span>
                {onOpenVipMembership && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenVipMembership();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-950 text-amber-300 font-bold text-[11px] cursor-pointer"
                  >
                    View VIP Partner ($19.99/mo)
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name / Business Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Tariq Traders or Your Name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mobile Number with Country Code
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+92 300 0000000 / +964..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Continent
              </label>
              <select
                value={continent}
                onChange={(e) => setContinent(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
              >
                {CONTINENTS.filter((c) => c !== "All 7 Continents").map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Preferred Currency
              </label>
              <select
                value={preferredCurrency}
                onChange={(e) => setPreferredCurrency(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono-num"
              >
                {WORLD_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.countryHint}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <span className="text-xs text-slate-600 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>256-Bit Bank Protected</span>
            </span>

            <div className="flex items-center gap-2">
              {userProfile && (
                <button
                  type="button"
                  onClick={() => void onSignOut().then(onClose)}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              )}
              <button
                type="submit"
                disabled={loading}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
                <span>{userProfile ? "Save Role Profile" : "Continue with Google"}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
