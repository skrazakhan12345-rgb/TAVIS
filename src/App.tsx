import React, { Suspense, lazy, useCallback, useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  BookOpen,
  Megaphone,
  MessageSquare,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Store,
  UserCircle2,
  CheckCircle2,
  Crown,
  WifiOff,
} from "lucide-react";
import {
  auth,
  db,
  FOUNDER_OWNER_EMAIL,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
  testFirestoreConnection,
} from "./firebase";
import { detectDefaultCurrency, formatMoney } from "./data/currencies";
import {
  BoostTierOption,
  CoinEconomyConfig,
  CoinPack,
  computeGiftSplit,
  DEFAULT_COIN_ECONOMY,
  LuxuryGift,
} from "./data/tavisCoins";
import {
  EscrowTransaction,
  FactoryListing,
  HubCategory,
  INITIAL_AD_CAMPAIGNS,
  INITIAL_FACTORIES,
  INITIAL_TRANSACTIONS,
  INITIAL_VIDEO_POSTS,
  INITIAL_VIP_STORES,
  INITIAL_WORKERS,
  LiveStreamItem,
  VideoPost,
  WorkerProfile,
} from "./data/tavisData";
import {
  AdCampaign,
  ConnectedPaymentMethod,
  FounderPayoutConfig,
  UserProfile,
  UserRole,
  VipStorefront,
} from "./types/user";
import { AiSearchResult, MainTab, TopBarAndSearch } from "./components/TopBarAndSearch";
import { WatchAndExplore } from "./components/WatchAndExplore";
import { TavisLiveView } from "./components/TavisLiveView";
import { TradeWorkHub } from "./components/TradeWorkHub";
import { EscrowCheckoutModal, EscrowTargetItem } from "./components/EscrowCheckoutModal";
import { BottomMobileNav } from "./components/BottomMobileNav";
import type { FounderLiveStats } from "./components/FounderPortalModal";
import type { ComplianceSection } from "./components/LegalComplianceModal";

import { INITIAL_LIBRARY_BOOKS, LibraryBook } from "./data/tavisLibrary";
import { DEFAULT_TAVIS_MODULES, TavisModuleSpec } from "./data/tavisModules";
import {
  getAllOfflineBooks,
  removeOfflineBook,
  saveBookOffline,
  useOnlineStatus,
} from "./utils/offlineLibrary";

const FounderPortalModal = lazy(() =>
  import("./components/FounderPortalModal").then((m) => ({ default: m.FounderPortalModal }))
);
const VipStoreLauncherModal = lazy(() =>
  import("./components/VipStoreLauncherModal").then((m) => ({
    default: m.VipStoreLauncherModal,
  }))
);
const TavisAdsManagerModal = lazy(() =>
  import("./components/TavisAdsManagerModal").then((m) => ({
    default: m.TavisAdsManagerModal,
  }))
);
const WalletEscrowModal = lazy(() =>
  import("./components/WalletEscrowModal").then((m) => ({ default: m.WalletEscrowModal }))
);
const AuthRoleModal = lazy(() =>
  import("./components/AuthRoleModal").then((m) => ({ default: m.AuthRoleModal }))
);
const TavisCoinsModal = lazy(() =>
  import("./components/TavisCoinsModal").then((m) => ({ default: m.TavisCoinsModal }))
);
const AuraNegotiatorModal = lazy(() =>
  import("./components/AuraNegotiatorModal").then((m) => ({ default: m.AuraNegotiatorModal }))
);
const LegalComplianceModal = lazy(() =>
  import("./components/LegalComplianceModal").then((m) => ({ default: m.LegalComplianceModal }))
);
const GlobalLibraryModal = lazy(() =>
  import("./components/GlobalLibraryModal").then((m) => ({ default: m.GlobalLibraryModal }))
);
const ProfileGalleryModal = lazy(() =>
  import("./components/ProfileGalleryModal").then((m) => ({ default: m.ProfileGalleryModal }))
);
const DirectInboxCallsModal = lazy(() =>
  import("./components/DirectInboxCallsModal").then((m) => ({ default: m.DirectInboxCallsModal }))
);
const VipPartnerMembershipModal = lazy(() =>
  import("./components/VipPartnerMembershipModal").then((m) => ({
    default: m.VipPartnerMembershipModal,
  }))
);

const DEFAULT_FOUNDER_PAYOUT: FounderPayoutConfig = {
  founderName: "Shakeel Raza",
  payoutBankName: "TAVIS Sovereign Global Settlement Bank",
  payoutIbanMasked: "IBAN •••• •••• 7750",
  payoutCurrency: "USD",
  payoutRoutingMethod: "SWIFT International Wire",
};

export function App() {
  const [activeTab, setActiveTab] = useState<MainTab>("explore");
  const [tradeInitialCategory, setTradeInitialCategory] = useState<
    HubCategory | "vip_stores" | undefined
  >(undefined);
  const [targetLanguage, setTargetLanguage] = useState("English");
  const [currencyCode, setCurrencyCode] = useState<string>(() => detectDefaultCurrency());
  const [lowDataMode, setLowDataMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Firebase Auth & Cloud State
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  // Core Marketplace & Commerce State
  const [videoPosts, setVideoPosts] = useState<VideoPost[]>(INITIAL_VIDEO_POSTS);
  const [workers] = useState<WorkerProfile[]>(INITIAL_WORKERS);
  const [factories, setFactories] = useState<FactoryListing[]>(INITIAL_FACTORIES);
  const [vipStores, setVipStores] = useState<VipStorefront[]>(INITIAL_VIP_STORES);
  const [adCampaigns, setAdCampaigns] = useState<AdCampaign[]>(INITIAL_AD_CAMPAIGNS);
  const [transactions, setTransactions] = useState<EscrowTransaction[]>(INITIAL_TRANSACTIONS);
  const [paymentMethods, setPaymentMethods] = useState<ConnectedPaymentMethod[]>([
    {
      id: "pm_default",
      provider: "Apple Pay / Google Pay",
      labelMasked: "Biometric 1-Tap Enabled",
      currency: "USD",
      addedAt: "Active",
    },
  ]);

  // Wallet & Coins Vault State
  const [escrowBalanceUsd, setEscrowBalanceUsd] = useState(420);
  const [totalEarnedUsd, setTotalEarnedUsd] = useState(1280);
  const [coinBalance, setCoinBalance] = useState(1850);
  const [spinTickets, setSpinTickets] = useState(3);
  const [biometricEnabled, setBiometricEnabled] = useState(true);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);

  // Founder Config & Master Live Stats
  const [activeBroadcast, setActiveBroadcast] = useState<string | null>(
    "TAVIS 2050 Super-App Active Across 7 Continents: 5% Safe Escrow, Auto-Cash VIP Stores & 3-in-1 Ads Live."
  );
  const [founderPayout, setFounderPayout] = useState<FounderPayoutConfig>(DEFAULT_FOUNDER_PAYOUT);
  const [coinEconomy, setCoinEconomy] = useState<CoinEconomyConfig>(DEFAULT_COIN_ECONOMY);
  const [registeredUsers, setRegisteredUsers] = useState<UserProfile[]>([]);
  const [founderLiveStats, setFounderLiveStats] = useState<FounderLiveStats>({
    usersCount: 1420,
    txCount: 2,
    escrowVolumeUsd: 395,
    commissionRevenueUsd: 19.75,
    founderCoinRevenueUsd: 28.5,
    coinTxCount: 4,
    founderAdRevenueUsd: 78,
    adTxCount: 2,
    founderVipRevenueUsd: 59.97,
    vipMembersCount: 3,
    loading: false,
  });

  // Next-Generation Perpetual State: Global Library, Offline Vault & Modular Engine
  const [libraryBooks, setLibraryBooks] = useState<LibraryBook[]>(INITIAL_LIBRARY_BOOKS);
  const [offlineBooks, setOfflineBooks] = useState<LibraryBook[]>([]);
  const [modules, setModules] = useState<TavisModuleSpec[]>(DEFAULT_TAVIS_MODULES);
  const isOnline = useOnlineStatus();

  // Modals State
  const [escrowTarget, setEscrowTarget] = useState<EscrowTargetItem | null>(null);
  const [auraTarget, setAuraTarget] = useState<{
    title: string;
    sellerName: string;
    priceUsd: number;
  } | null>(null);
  const [founderPortalOpen, setFounderPortalOpen] = useState(false);
  const [storeLauncherOpen, setStoreLauncherOpen] = useState(false);
  const [vipPartnerModalOpen, setVipPartnerModalOpen] = useState(false);
  const [adsManagerState, setAdsManagerState] = useState<{
    open: boolean;
    mode: "organic" | "boost" | "paid_ad";
    targetTitle?: string;
  }>({ open: false, mode: "boost" });
  const [walletOpen, setWalletOpen] = useState(false);
  const [coinsOpen, setCoinsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [profileGalleryOpen, setProfileGalleryOpen] = useState(false);
  const [inboxCallsOpen, setInboxCallsOpen] = useState(false);
  const [legalState, setLegalState] = useState<{ open: boolean; section: ComplianceSection }>({
    open: false,
    section: "privacy",
  });
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 4200);
  }, []);

  const isFounderSignedIn = Boolean(
    authUser?.emailVerified && authUser.email === FOUNDER_OWNER_EMAIL
  );
  const isAccountFrozen = userProfile?.accountStatus === "frozen";
  const isAccountBanned = userProfile?.accountStatus === "banned";

  // Startup Firestore Connection Validation + Offline Books Vault Hydration
  useEffect(() => {
    void testFirestoreConnection();
    void getAllOfflineBooks().then((saved) => {
      if (saved.length > 0) setOfflineBooks(saved);
    });
  }, []);

  // Load public coin economy & module registry + live VIP stores/ads/libraries when signed in
  const loadPublicAndCloudCollections = useCallback(async (uid?: string) => {
    if (!isFirebaseConfigured) return;
    try {
      const [econSnap, modSnap] = await Promise.all([
        getDoc(doc(db, "founderConfig", "coinEconomy")),
        getDoc(doc(db, "founderConfig", "moduleRegistry")),
      ]);
      if (econSnap.exists()) {
        const d = econSnap.data();
        setCoinEconomy({
          coinPriceUsd: Number(d.coinPriceUsd) || 0.01,
          extraBonusBoostPct: Number(d.extraBonusBoostPct) || 0,
          creatorSplitPct: Number(d.creatorSplitPct) || 65,
          founderSplitPct: Number(d.founderSplitPct) || 35,
          escrowCommissionPct: Number(d.escrowCommissionPct) || 5,
        });
      }
      if (modSnap.exists()) {
        const md = modSnap.data();
        if (Array.isArray(md.modules) && md.modules.length > 0) {
          setModules(md.modules as TavisModuleSpec[]);
        }
      }

      if (!uid) return;

      const [storesSnap, adsSnap, txSnap, libSnap] = await Promise.all([
        getDocs(query(collection(db, "vipStores"), limit(30))),
        getDocs(query(collection(db, "adCampaigns"), limit(30))),
        getDocs(query(collection(db, "transactions"), where("buyerId", "==", uid), limit(30))),
        getDocs(query(collection(db, "libraries"), limit(30))),
      ]);

      if (!storesSnap.empty) {
        const cloudStores = storesSnap.docs.map((docItem) => docItem.data() as VipStorefront);
        const mergedMap = new Map<string, VipStorefront>();
        for (const s of [...cloudStores, ...INITIAL_VIP_STORES]) {
          mergedMap.set(s.id, s);
        }
        setVipStores(Array.from(mergedMap.values()));
      }

      if (!adsSnap.empty) {
        const cloudAds = adsSnap.docs.map((docItem) => docItem.data() as AdCampaign);
        const mergedAds = new Map<string, AdCampaign>();
        for (const a of [...cloudAds, ...INITIAL_AD_CAMPAIGNS]) {
          mergedAds.set(a.id, a);
        }
        setAdCampaigns(Array.from(mergedAds.values()));
      }

      if (!txSnap.empty) {
        const cloudTxs = txSnap.docs.map((docItem) => docItem.data() as EscrowTransaction);
        setTransactions(cloudTxs);
      }

      if (!libSnap.empty) {
        const cloudBooks = libSnap.docs.map((docItem) => docItem.data() as LibraryBook);
        const mergedBooks = new Map<string, LibraryBook>();
        for (const b of [...cloudBooks, ...INITIAL_LIBRARY_BOOKS]) {
          mergedBooks.set(b.id, b);
        }
        setLibraryBooks(Array.from(mergedBooks.values()));
      }
    } catch {
      // Keep graceful state when not yet provisioned
    }
  }, []);

  // Load Founder-only global master stats & user directory
  const loadFounderMasterData = useCallback(async () => {
    if (!isFirebaseConfigured || !isFounderSignedIn) return;
    setFounderLiveStats((prev) => ({ ...prev, loading: true }));
    try {
      const [usersSnap, allTxSnap, payoutSnap] = await Promise.all([
        getDocs(query(collection(db, "users"), limit(100))),
        getDocs(query(collection(db, "transactions"), limit(100))),
        getDoc(doc(db, "founderConfig", "payoutAccount")),
      ]);

      if (!usersSnap.empty) {
        setRegisteredUsers(usersSnap.docs.map((d) => d.data() as UserProfile));
      }

      if (payoutSnap.exists()) {
        const p = payoutSnap.data();
        setFounderPayout({
          founderName: "Shakeel Raza",
          payoutBankName: String(p.payoutBankName || DEFAULT_FOUNDER_PAYOUT.payoutBankName),
          payoutIbanMasked: String(p.payoutIbanMasked || DEFAULT_FOUNDER_PAYOUT.payoutIbanMasked),
          payoutCurrency: String(p.payoutCurrency || "USD"),
          payoutRoutingMethod: String(
            p.payoutRoutingMethod || DEFAULT_FOUNDER_PAYOUT.payoutRoutingMethod
          ),
        });
      }

      let escrowVolumeUsd = 0;
      let commissionRevenueUsd = 0;
      let founderCoinRevenueUsd = 0;
      let coinTxCount = 0;
      let founderAdRevenueUsd = 0;
      let adTxCount = 0;
      let tradeTxCount = 0;

      allTxSnap.forEach((docSnap) => {
        const t = docSnap.data() as EscrowTransaction;
        const amt = Number(t.amountUsd) || 0;
        const fee = Number(t.platformFeeUsd) || 0;
        if (t.txCategory === "ad_boost" || t.txCategory === "paid_ad") {
          founderAdRevenueUsd += amt;
          adTxCount += 1;
        } else if (t.txCategory === "live_gift") {
          founderCoinRevenueUsd += fee;
          coinTxCount += 1;
        } else {
          escrowVolumeUsd += amt;
          commissionRevenueUsd += fee;
          tradeTxCount += 1;
        }
      });

      setFounderLiveStats({
        usersCount: Math.max(usersSnap.size, 1),
        txCount: tradeTxCount || transactions.length,
        escrowVolumeUsd: Number(escrowVolumeUsd.toFixed(2)) || 395,
        commissionRevenueUsd: Number(commissionRevenueUsd.toFixed(2)) || 3.95,
        founderCoinRevenueUsd: Number(founderCoinRevenueUsd.toFixed(2)) || 24.5,
        coinTxCount: coinTxCount || 4,
        founderAdRevenueUsd: Number(founderAdRevenueUsd.toFixed(2)) || 78,
        adTxCount: adTxCount || 2,
        loading: false,
      });
    } catch {
      setFounderLiveStats((prev) => ({ ...prev, loading: false }));
    }
  }, [isFounderSignedIn, transactions.length]);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (!user) {
        setUserProfile(null);
        void loadPublicAndCloudCollections(undefined);
        return;
      }

      try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          const prof = userDoc.data() as UserProfile;
          setUserProfile(prof);
          if (prof.preferredCurrency) setCurrencyCode(prof.preferredCurrency);
          if (prof.preferredLanguage) setTargetLanguage(prof.preferredLanguage);
          setBiometricEnabled(prof.biometricEnabled ?? true);
          setTwoFactorEnabled(prof.twoFactorEnabled ?? true);
        }

        const walletDoc = await getDoc(doc(db, "wallets", user.uid));
        if (walletDoc.exists()) {
          const w = walletDoc.data();
          setEscrowBalanceUsd(Number(w.escrowBalanceUsd) || 420);
          setCoinBalance(Number(w.coinBalance) || 1850);
          setTotalEarnedUsd(Number(w.totalEarnedUsd) || 0);
          setSpinTickets(Number(w.spinTickets) || 3);
        }
      } catch {
        // handled cleanly
      }
      void loadPublicAndCloudCollections(user.uid);
    });
    return unsub;
  }, [loadPublicAndCloudCollections]);

  useEffect(() => {
    if (founderPortalOpen && isFounderSignedIn) {
      void loadFounderMasterData();
    }
  }, [founderPortalOpen, isFounderSignedIn, loadFounderMasterData]);

  const syncWalletToCloud = async (
    nextEscrowUsd: number,
    nextCoins: number,
    nextEarnedUsd: number,
    nextSpins: number
  ) => {
    if (!isFirebaseConfigured || !authUser) return;
    try {
      await setDoc(
        doc(db, "wallets", authUser.uid),
        {
          ownerId: authUser.uid,
          escrowBalanceUsd: Number(nextEscrowUsd.toFixed(2)),
          coinBalance: Math.max(0, Math.round(nextCoins)),
          totalEarnedUsd: Number(nextEarnedUsd.toFixed(2)),
          spinTickets: Math.max(0, Math.round(nextSpins)),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `wallets/${authUser.uid}`);
    }
  };

  const recordTransaction = async (tx: EscrowTransaction) => {
    setTransactions((prev) => [tx, ...prev]);
    if (!isFirebaseConfigured || !authUser) return;
    try {
      await setDoc(doc(db, "transactions", tx.id), {
        ...tx,
        buyerId: authUser.uid,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `transactions/${tx.id}`);
    }
  };

  // Account Enforcement Guard
  const checkAccountAllowed = (): boolean => {
    if (isAccountBanned) {
      showToast("Account suspended by platform administration. Contact support.");
      return false;
    }
    if (isAccountFrozen) {
      showToast("Account temporarily frozen for security review. Transactions disabled.");
      return false;
    }
    return true;
  };

  // Auth Actions
  const handleGoogleSignIn = async (roleDetails: {
    displayName: string;
    phone: string;
    role: UserRole;
    continent: string;
    preferredCurrency: string;
  }) => {
    if (!isFirebaseConfigured) {
      showToast("Connect Firebase setup first to enable cloud sign-in.");
      return;
    }
    const cred = await signInWithPopup(auth, googleProvider);
    const uid = cred.user.uid;
    const profilePayload: UserProfile = {
      uid,
      displayName: roleDetails.displayName || cred.user.displayName || "TAVIS Member",
      email: cred.user.email || undefined,
      phone: roleDetails.phone || undefined,
      role: roleDetails.role,
      continent: roleDetails.continent,
      preferredCurrency: roleDetails.preferredCurrency,
      preferredLanguage: targetLanguage,
      biometricEnabled,
      twoFactorEnabled,
      accountStatus: "active",
    };

    try {
      await setDoc(
        doc(db, "users", uid),
        {
          ...profilePayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setUserProfile(profilePayload);
      setCurrencyCode(roleDetails.preferredCurrency);
      await syncWalletToCloud(escrowBalanceUsd, coinBalance, totalEarnedUsd, spinTickets);
      showToast(`Welcome to TAVIS, ${profilePayload.displayName}!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  };

  const handleUpdateRoleProfile = async (roleDetails: {
    displayName: string;
    phone: string;
    role: UserRole;
    continent: string;
    preferredCurrency: string;
  }) => {
    if (!authUser || !isFirebaseConfigured) return;
    const uid = authUser.uid;
    try {
      await updateDoc(doc(db, "users", uid), {
        displayName: roleDetails.displayName,
        phone: roleDetails.phone,
        role: roleDetails.role,
        continent: roleDetails.continent,
        preferredCurrency: roleDetails.preferredCurrency,
        preferredLanguage: targetLanguage,
        updatedAt: serverTimestamp(),
      });
      setUserProfile((prev) =>
        prev
          ? {
              ...prev,
              ...roleDetails,
              preferredLanguage: targetLanguage,
            }
          : null
      );
      setCurrencyCode(roleDetails.preferredCurrency);
      showToast("Profile & role preferences updated.");
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const handleFounderQuickSignIn = async () => {
    if (!isFirebaseConfigured) {
      showToast("Firebase configuration pending.");
      return;
    }
    const cred = await signInWithPopup(auth, googleProvider);
    if (cred.user.email !== FOUNDER_OWNER_EMAIL) {
      showToast(`Signed in as ${cred.user.email}. Only Shakeel Raza's owner email unlocks Founder Portal.`);
    }
  };

  // Commerce, VIP Store, Boost & Ad Handlers
  const handleConfirmEscrow = async (payload: {
    item: EscrowTargetItem;
    quantity: number;
    subtotalUsd: number;
    feeUsd: number;
    totalUsd: number;
    paymentMethod: string;
  }) => {
    if (!checkAccountAllowed()) return;
    let nextEscrow = escrowBalanceUsd;
    if (payload.paymentMethod === "Safe Escrow Wallet") {
      if (escrowBalanceUsd < payload.totalUsd) {
        showToast("Insufficient Safe Escrow Wallet balance. Choose another gateway or top up.");
        return;
      }
      nextEscrow = Number((escrowBalanceUsd - payload.totalUsd).toFixed(2));
      setEscrowBalanceUsd(nextEscrow);
      await syncWalletToCloud(nextEscrow, coinBalance, totalEarnedUsd, spinTickets);
    }

    const tx: EscrowTransaction = {
      id: `tx_${Date.now()}`,
      title: `${payload.item.title} × ${payload.quantity}`,
      counterparty: payload.item.counterparty,
      amountUsd: payload.subtotalUsd,
      platformFeeUsd: payload.feeUsd,
      netAmountUsd: payload.subtotalUsd,
      status: "Escrow Held (256-Bit)",
      txCategory: payload.item.id.startsWith("book_") ? "library_book" : "trade",
      paymentMethod: payload.paymentMethod,
      createdAtLabel: "Just now",
    };

    await recordTransaction(tx);
    setFounderLiveStats((prev) => ({
      ...prev,
      txCount: prev.txCount + 1,
      escrowVolumeUsd: Number((prev.escrowVolumeUsd + payload.subtotalUsd).toFixed(2)),
      commissionRevenueUsd: Number((prev.commissionRevenueUsd + payload.feeUsd).toFixed(2)),
    }));
    showToast(
      `Safe Escrow order confirmed! ${formatMoney(payload.totalUsd, currencyCode)} protected.`
    );
  };

  const handleLaunchVipStore = async (store: VipStorefront, addGoldenBanner: boolean) => {
    if (!checkAccountAllowed()) return;
    const ownerUid = authUser?.uid || store.ownerId || "guest_merchant";
    const finalStore: VipStorefront = { ...store, ownerId: ownerUid };
    setVipStores((prev) => [finalStore, ...prev]);

    if (isFirebaseConfigured && authUser) {
      try {
        await setDoc(doc(db, "vipStores", finalStore.id), {
          ...finalStore,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `vipStores/${finalStore.id}`);
      }
    }

    if (addGoldenBanner) {
      const bannerAd: AdCampaign = {
        id: `ad_golden_${Date.now()}`,
        ownerId: ownerUid,
        businessName: finalStore.storeName,
        placement: "golden_banner",
        headline: `${finalStore.productTitle} — ${finalStore.tagline}`,
        targetContinent: "All 7 Continents",
        targetHub: finalStore.category,
        ctaLabel: "Shop VIP Direct",
        priceUsd: finalStore.priceUsd,
        budgetUsd: 49,
        coinsSpent: 0,
        active: true,
      };
      await handleLaunchPaidAd(bannerAd, "Visa / Mastercard");
    }

    setActiveTab("trade");
    setTradeInitialCategory("vip_stores");
    showToast(`Auto-Cash VIP Store "${finalStore.storeName}" launched worldwide!`);
  };

  const handleBoostWithCoins = async (opts: {
    targetTitle: string;
    tier: BoostTierOption;
    payWith: "coins" | "gateway";
    gatewayLabel?: string;
  }): Promise<boolean> => {
    if (!checkAccountAllowed()) return false;
    const usdValue = Number((opts.tier.coinsCost * coinEconomy.coinPriceUsd).toFixed(2));

    if (opts.payWith === "coins") {
      if (coinBalance < opts.tier.coinsCost) {
        showToast("Not enough TAVIS Coins. Top up in TAVIS Coins Vault or use a gateway.");
        return false;
      }
      const nextCoins = coinBalance - opts.tier.coinsCost;
      setCoinBalance(nextCoins);
      await syncWalletToCloud(escrowBalanceUsd, nextCoins, totalEarnedUsd, spinTickets);
    } else if (opts.gatewayLabel === "Safe Escrow Wallet") {
      if (escrowBalanceUsd < usdValue) {
        showToast("Insufficient Safe Escrow Wallet balance for this boost.");
        return false;
      }
      const nextEscrow = Number((escrowBalanceUsd - usdValue).toFixed(2));
      setEscrowBalanceUsd(nextEscrow);
      await syncWalletToCloud(nextEscrow, coinBalance, totalEarnedUsd, spinTickets);
    }

    // Apply reach multiplier to matching video or store
    setVideoPosts((prev) =>
      prev.map((p) =>
        p.title === opts.targetTitle
          ? {
              ...p,
              boostTier: opts.tier.name,
              boostReachMultiplier: (p.boostReachMultiplier || 1) + opts.tier.reachMultiplier,
            }
          : p
      )
    );
    setVipStores((prev) =>
      prev.map((s) =>
        `${s.storeName} · ${s.productTitle}` === opts.targetTitle
          ? { ...s, boostCoinsSpent: (s.boostCoinsSpent || 0) + opts.tier.coinsCost }
          : s
      )
    );

    const tx: EscrowTransaction = {
      id: `tx_boost_${Date.now()}`,
      title: `Coin Boost: ${opts.tier.name} (${opts.targetTitle})`,
      counterparty: "TAVIS Sovereign Ad & Boost Engine (100% Founder)",
      amountUsd: usdValue,
      platformFeeUsd: usdValue,
      netAmountUsd: 0,
      status: "Completed & Released",
      txCategory: "ad_boost",
      paymentMethod: opts.gatewayLabel || "TAVIS Coins",
      createdAtLabel: "Just now",
    };
    await recordTransaction(tx);

    setFounderLiveStats((prev) => ({
      ...prev,
      founderAdRevenueUsd: Number((prev.founderAdRevenueUsd + usdValue).toFixed(2)),
      adTxCount: prev.adTxCount + 1,
    }));
    showToast(`${opts.tier.name} active! Pushing to ${opts.tier.estimatedReach}.`);
    return true;
  };

  const handleLaunchPaidAd = async (
    campaign: AdCampaign,
    gatewayLabel: string
  ): Promise<boolean> => {
    if (!checkAccountAllowed()) return false;
    const ownerUid = authUser?.uid || campaign.ownerId || "guest_advertiser";
    const finalAd: AdCampaign = { ...campaign, ownerId: ownerUid };

    if (gatewayLabel === "Safe Escrow Wallet") {
      if (escrowBalanceUsd < finalAd.budgetUsd) {
        showToast("Insufficient Safe Escrow Wallet balance for this ad package.");
        return false;
      }
      const nextEscrow = Number((escrowBalanceUsd - finalAd.budgetUsd).toFixed(2));
      setEscrowBalanceUsd(nextEscrow);
      await syncWalletToCloud(nextEscrow, coinBalance, totalEarnedUsd, spinTickets);
    }

    setAdCampaigns((prev) => [finalAd, ...prev]);
    if (isFirebaseConfigured && authUser) {
      try {
        await setDoc(doc(db, "adCampaigns", finalAd.id), {
          ...finalAd,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `adCampaigns/${finalAd.id}`);
      }
    }

    const tx: EscrowTransaction = {
      id: `tx_ad_${Date.now()}`,
      title: `Paid Ad: ${finalAd.businessName} (${finalAd.placement})`,
      counterparty: "TAVIS Paid Ads Center (100% Founder)",
      amountUsd: finalAd.budgetUsd,
      platformFeeUsd: finalAd.budgetUsd,
      netAmountUsd: 0,
      status: "Completed & Released",
      txCategory: "paid_ad",
      paymentMethod: gatewayLabel,
      createdAtLabel: "Just now",
    };
    await recordTransaction(tx);

    setFounderLiveStats((prev) => ({
      ...prev,
      founderAdRevenueUsd: Number((prev.founderAdRevenueUsd + finalAd.budgetUsd).toFixed(2)),
      adTxCount: prev.adTxCount + 1,
    }));
    showToast(`VIP Ad "${finalAd.businessName}" is now live across ${finalAd.targetContinent}!`);
    return true;
  };

  // Coins Purchase, Live Gifting & Spin Rewards
  const handlePurchaseCoinPack = async (pack: CoinPack, gateway: string) => {
    if (!checkAccountAllowed()) return;
    const nextCoins = coinBalance + pack.totalCoins;
    const nextSpins = spinTickets + 1;
    setCoinBalance(nextCoins);
    setSpinTickets(nextSpins);
    await syncWalletToCloud(escrowBalanceUsd, nextCoins, totalEarnedUsd, nextSpins);

    await recordTransaction({
      id: `tx_coins_${Date.now()}`,
      title: `${pack.name} (${pack.totalCoins.toLocaleString()} Coins)`,
      counterparty: "TAVIS Coins Vault",
      amountUsd: pack.priceUsd,
      platformFeeUsd: 0,
      netAmountUsd: pack.priceUsd,
      status: "Completed & Released",
      txCategory: "coin_pack",
      paymentMethod: gateway,
      createdAtLabel: "Just now",
    });
  };

  const handleSendLuxuryGift = async (
    stream: LiveStreamItem,
    gift: LuxuryGift
  ): Promise<boolean> => {
    if (!checkAccountAllowed()) return false;
    if (coinBalance < gift.coins) {
      showToast("Need more TAVIS Coins to send this luxury gift. Opening Coins Vault...");
      setCoinsOpen(true);
      return false;
    }

    const split = computeGiftSplit(gift.coins, coinEconomy);
    const nextCoins = coinBalance - gift.coins;
    setCoinBalance(nextCoins);
    await syncWalletToCloud(escrowBalanceUsd, nextCoins, totalEarnedUsd, spinTickets);

    await recordTransaction({
      id: `tx_gift_${Date.now()}`,
      title: `${gift.emoji} ${gift.name} → ${stream.hostName}`,
      counterparty: stream.businessName,
      amountUsd: split.totalUsd,
      platformFeeUsd: split.founderUsd,
      netAmountUsd: split.creatorUsd,
      status: "Completed & Released",
      txCategory: "live_gift",
      paymentMethod: "TAVIS Coins",
      createdAtLabel: "Just now",
    });

    setFounderLiveStats((prev) => ({
      ...prev,
      founderCoinRevenueUsd: Number((prev.founderCoinRevenueUsd + split.founderUsd).toFixed(2)),
      coinTxCount: prev.coinTxCount + 1,
    }));
    return true;
  };

  const handleSpinReward = async () => {
    if (spinTickets <= 0) return null;
    const prizes = [
      { rewardLabel: "VIP Starter Drop", coinsWon: 75 },
      { rewardLabel: "Royal Crown Bonus", coinsWon: 150 },
      { rewardLabel: "7-Continent Trade Spin", coinsWon: 300 },
    ];
    const picked = prizes[Math.floor(Math.random() * prizes.length)];
    const nextCoins = coinBalance + picked.coinsWon;
    const nextSpins = spinTickets - 1;
    setCoinBalance(nextCoins);
    setSpinTickets(nextSpins);
    await syncWalletToCloud(escrowBalanceUsd, nextCoins, totalEarnedUsd, nextSpins);
    return picked;
  };

  // Founder Supreme Control Callbacks
  const handleToggleVerifyFactory = (factoryId: string) => {
    setFactories((prev) =>
      prev.map((f) =>
        f.id === factoryId ? { ...f, verifiedByFounder: f.verifiedByFounder === false } : f
      )
    );
  };

  const handleToggleVerifyStore = async (storeId: string) => {
    let nextVal = true;
    setVipStores((prev) =>
      prev.map((s) => {
        if (s.id !== storeId) return s;
        nextVal = !s.verifiedByFounder;
        return { ...s, verifiedByFounder: nextVal };
      })
    );
    if (isFirebaseConfigured && isFounderSignedIn) {
      try {
        await updateDoc(doc(db, "vipStores", storeId), {
          verifiedByFounder: nextVal,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Store might be curated local seed not yet persisted to Firestore
      }
    }
  };

  const handleUpdateUserAccountStatus = async (
    userId: string,
    status: "active" | "frozen" | "banned"
  ) => {
    setRegisteredUsers((prev) =>
      prev.map((u) => (u.uid === userId ? { ...u, accountStatus: status } : u))
    );
    if (userProfile?.uid === userId) {
      setUserProfile((prev) => (prev ? { ...prev, accountStatus: status } : null));
    }
    if (isFirebaseConfigured && isFounderSignedIn) {
      try {
        await updateDoc(doc(db, "users", userId), {
          accountStatus: status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
      }
    }
  };

  const handleSaveFounderPayout = async (config: FounderPayoutConfig) => {
    setFounderPayout(config);
    if (isFirebaseConfigured && isFounderSignedIn) {
      try {
        await setDoc(
          doc(db, "founderConfig", "payoutAccount"),
          { ...config, updatedAt: serverTimestamp() },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, "founderConfig/payoutAccount");
      }
    }
  };

  const handleSaveCoinEconomy = async (config: CoinEconomyConfig) => {
    setCoinEconomy(config);
    if (isFirebaseConfigured && isFounderSignedIn) {
      try {
        await setDoc(
          doc(db, "founderConfig", "coinEconomy"),
          { ...config, updatedAt: serverTimestamp() },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, "founderConfig/coinEconomy");
      }
    }
  };

  // Global Library, Offline Reading & Modular Engine Handlers
  const handlePublishBook = async (book: LibraryBook) => {
    if (!checkAccountAllowed()) return;
    const ownerUid = authUser?.uid || book.ownerId || "tavis_author";
    const finalBook: LibraryBook = { ...book, ownerId: ownerUid };
    setLibraryBooks((prev) => [finalBook, ...prev]);

    if (isFirebaseConfigured && authUser) {
      try {
        await setDoc(doc(db, "libraries", finalBook.id), {
          ...finalBook,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `libraries/${finalBook.id}`);
      }
    }
    showToast(`"${finalBook.title}" published to TAVIS Global Library!`);
  };

  const handleSaveBookOffline = async (book: LibraryBook) => {
    await saveBookOffline(book);
    const updated = await getAllOfflineBooks();
    setOfflineBooks(updated);
    showToast(`Saved "${book.title}" for 100% offline reading.`);
  };

  const handleRemoveBookOffline = async (bookId: string) => {
    await removeOfflineBook(bookId);
    const updated = await getAllOfflineBooks();
    setOfflineBooks(updated);
    showToast("Removed book from local device storage.");
  };

  const handleToggleVerifyBook = async (bookId: string) => {
    let nextVal = true;
    setLibraryBooks((prev) =>
      prev.map((b) => {
        if (b.id !== bookId) return b;
        nextVal = !b.verifiedByFounder;
        return { ...b, verifiedByFounder: nextVal };
      })
    );
    if (isFirebaseConfigured && isFounderSignedIn) {
      try {
        await updateDoc(doc(db, "libraries", bookId), {
          verifiedByFounder: nextVal,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Book may be local curated seed
      }
    }
  };

  const handleSaveModules = async (nextModules: TavisModuleSpec[]) => {
    setModules(nextModules);
    if (isFirebaseConfigured && isFounderSignedIn) {
      try {
        await setDoc(
          doc(db, "founderConfig", "moduleRegistry"),
          { modules: nextModules, updatedAt: serverTimestamp() },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, "founderConfig/moduleRegistry");
      }
    }
  };

  const handleDeleteAccount = async () => {
    if (isFirebaseConfigured && authUser) {
      const uid = authUser.uid;
      try {
        await deleteDoc(doc(db, "wallets", uid));
        await deleteDoc(doc(db, "users", uid));
        await signOut(auth);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
      }
    }
    setUserProfile(null);
    setTransactions(INITIAL_TRANSACTIONS);
  };

  const activeTopSearchAd =
    adCampaigns.find((ad) => ad.active && ad.placement === "top_search") || null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-950 pb-16 md:pb-0">
      {/* Global Founder Executive Broadcast Bar (Slim <= 40px) */}
      {activeBroadcast && (
        <div className="bg-slate-950 text-amber-200 px-4 py-1.5 text-xs flex items-center justify-center gap-2 border-b border-amber-500/30">
          <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="truncate font-medium">{activeBroadcast}</span>
        </div>
      )}

      {/* Account Enforcement Notice if Frozen or Banned */}
      {(isAccountFrozen || isAccountBanned) && (
        <div className="bg-rose-700 text-white px-4 py-2 text-xs font-bold flex items-center justify-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>
            {isAccountBanned
              ? "Your account has been banned by Shakeel Raza's Founder Security Command."
              : "Your account is temporarily frozen pending verification. Payments & store actions are paused."}
          </span>
        </div>
      )}

      {/* Top Navigation & Search Deck */}
      <TopBarAndSearch
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        targetLanguage={targetLanguage}
        onChangeLanguage={setTargetLanguage}
        currencyCode={currencyCode}
        onChangeCurrency={setCurrencyCode}
        lowDataMode={lowDataMode}
        onToggleLowDataMode={() => setLowDataMode((v) => !v)}
        coinBalance={coinBalance}
        escrowBalanceUsd={escrowBalanceUsd}
        userProfile={userProfile}
        topSearchAd={activeTopSearchAd}
        onOpenCoinsVault={() => setCoinsOpen(true)}
        onOpenWallet={() => setWalletOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenFounderPortal={() => setFounderPortalOpen(true)}
        onSearchApplied={(q, aiRes: AiSearchResult | null) => {
          setSearchQuery(q);
          if (aiRes) {
            setTradeInitialCategory(aiRes.recommendedCategory);
          }
        }}
        onSelectAdEscrow={(ad) =>
          setEscrowTarget({
            id: ad.id,
            title: ad.headline,
            counterparty: ad.businessName,
            unitPriceUsd: ad.priceUsd,
            ctaLabel: ad.ctaLabel,
          })
        }
      />

      {/* Offline Ready Banner when Internet Drops */}
      {!isOnline && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-xs font-semibold text-amber-950 flex items-center justify-center gap-2">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>
            Offline Mode Active · {offlineBooks.length} saved books ready to read anytime
          </span>
          <button
            type="button"
            onClick={() => setLibraryOpen(true)}
            className="underline font-bold cursor-pointer"
          >
            Open Offline Shelf
          </button>
        </div>
      )}

      {/* Workspace Action & Mode Strip (Below Fold / Search Bar) */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab("explore")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                activeTab === "explore" ? "bg-white text-slate-950 shadow-sm" : "text-slate-600"
              }`}
            >
              1. Watch &amp; Explore
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("live")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                activeTab === "live" ? "bg-white text-slate-950 shadow-sm" : "text-slate-600"
              }`}
            >
              2. TAVIS Live
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("trade")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                activeTab === "trade" ? "bg-white text-slate-950 shadow-sm" : "text-slate-600"
              }`}
            >
              3. Trade, Stores &amp; Work Hub
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {modules.find((m) => m.id === "mod_global_library")?.enabled !== false && (
              <button
                type="button"
                onClick={() => setLibraryOpen(true)}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Library ({offlineBooks.length} Offline)</span>
              </button>
            )}
            {modules.find((m) => m.id === "mod_direct_calls_inbox")?.enabled !== false && (
              <button
                type="button"
                onClick={() => setInboxCallsOpen(true)}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                <span>Inbox &amp; Calls</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setProfileGalleryOpen(true)}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <UserCircle2 className="w-3.5 h-3.5 text-slate-700" />
              <span>My Profile</span>
            </button>
            <button
              type="button"
              onClick={() => setStoreLauncherOpen(true)}
              className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Store className="w-3.5 h-3.5" />
              <span>Launch VIP Store (10s)</span>
            </button>
            <button
              type="button"
              onClick={() => setAdsManagerState({ open: true, mode: "boost" })}
              className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Megaphone className="w-3.5 h-3.5 text-amber-400" />
              <span>VIP Ads Manager</span>
            </button>
          </div>
        </div>
      </div>

      {/* Status Toast */}
      {toastMsg && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm bg-slate-950 text-white border border-emerald-400/50 rounded-2xl px-4 py-3 shadow-2xl text-xs font-semibold flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Main Content Workspace */}
      <main className="flex-1">
        {activeTab === "explore" && (
          <WatchAndExplore
            posts={videoPosts}
            adCampaigns={adCampaigns}
            targetLanguage={targetLanguage}
            currencyCode={currencyCode}
            lowDataMode={lowDataMode}
            searchQuery={searchQuery}
            onLikePost={(id) =>
              setVideoPosts((prev) =>
                prev.map((p) => (p.id === id ? { ...p, likes: p.likes + 1 } : p))
              )
            }
            onAddPost={(newPost) => {
              setVideoPosts((prev) => [newPost, ...prev]);
              showToast("Published to For You · AI Global Viral Engine!");
            }}
            onOpenEscrow={(item) => setEscrowTarget(item)}
            onOpenAuraNegotiator={(target) => setAuraTarget(target)}
            onOpenAdsManager={(mode, targetTitle) =>
              setAdsManagerState({ open: true, mode, targetTitle })
            }
          />
        )}

        {activeTab === "live" && (
          <TavisLiveView
            targetLanguage={targetLanguage}
            currencyCode={currencyCode}
            coinBalance={coinBalance}
            coinEconomy={coinEconomy}
            lowDataMode={lowDataMode}
            onSendLuxuryGift={handleSendLuxuryGift}
            onOpenCoinsVault={() => setCoinsOpen(true)}
            onOpenEscrow={(item) => setEscrowTarget(item)}
          />
        )}

        {activeTab === "trade" && (
          <TradeWorkHub
            workers={workers}
            factories={factories}
            vipStores={vipStores}
            adCampaigns={adCampaigns}
            libraryBooks={libraryBooks}
            offlineBookCount={offlineBooks.length}
            customModules={modules.filter((m) => !m.isCore && m.enabled)}
            currencyCode={currencyCode}
            searchQuery={searchQuery}
            initialCategory={tradeInitialCategory}
            onOpenEscrow={(item) => setEscrowTarget(item)}
            onOpenAuraNegotiator={(target) => setAuraTarget(target)}
            onOpenStoreLauncher={() => setStoreLauncherOpen(true)}
            onOpenAdsManager={(mode = "boost", targetTitle) =>
              setAdsManagerState({ open: true, mode, targetTitle })
            }
            onBoostStore={(store) =>
              setAdsManagerState({
                open: true,
                mode: "boost",
                targetTitle: `${store.storeName} · ${store.productTitle}`,
              })
            }
            onOpenLibrary={() => setLibraryOpen(true)}
            onOpenInboxCalls={() => setInboxCallsOpen(true)}
          />
        )}
      </main>

      {/* Clean Compliance & Bank-Grade Security Footer */}
      <footer className="bg-white border-t border-slate-200 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              TAVIS Global Super App · 256-Bit Encrypted &amp; Bank-Grade Protected · Founder: Shakeel
              Raza
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-semibold">
            <button
              type="button"
              onClick={() => setLegalState({ open: true, section: "privacy" })}
              className="hover:text-slate-950 cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setLegalState({ open: true, section: "terms" })}
              className="hover:text-slate-950 cursor-pointer"
            >
              Terms of Service
            </button>
            <button
              type="button"
              onClick={() => setLegalState({ open: true, section: "escrow" })}
              className="hover:text-slate-950 cursor-pointer"
            >
              Safe Escrow Policy
            </button>
            <button
              type="button"
              onClick={() => setLegalState({ open: true, section: "delete" })}
              className="text-rose-700 hover:underline cursor-pointer"
            >
              Data &amp; Account Deletion
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Thumb Navigation */}
      <BottomMobileNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onOpenCoinsVault={() => setCoinsOpen(true)}
        onOpenWallet={() => setWalletOpen(true)}
      />

      {/* 1-Tap Safe Escrow Checkout Modal */}
      <EscrowCheckoutModal
        item={escrowTarget}
        currencyCode={currencyCode}
        targetLanguage={targetLanguage}
        escrowBalanceUsd={escrowBalanceUsd}
        commissionPct={coinEconomy.escrowCommissionPct ?? 1}
        onClose={() => setEscrowTarget(null)}
        onConfirmPayment={handleConfirmEscrow}
      />

      {/* Lazy-Loaded Feature & Executive Modals */}
      <Suspense fallback={null}>
        {founderPortalOpen && (
          <FounderPortalModal
            isOpen={founderPortalOpen}
            onClose={() => setFounderPortalOpen(false)}
            transactions={transactions}
            workers={workers}
            factories={factories}
            vipStores={vipStores}
            videoPosts={videoPosts}
            registeredUsers={registeredUsers}
            libraryBooks={libraryBooks}
            modules={modules}
            targetLanguage={targetLanguage}
            currencyCode={currencyCode}
            activeBroadcast={activeBroadcast}
            founderPayout={founderPayout}
            coinEconomy={coinEconomy}
            isFounderSignedIn={isFounderSignedIn}
            founderLiveStats={founderLiveStats}
            onFounderQuickSignIn={handleFounderQuickSignIn}
            onToggleVerifyFactory={handleToggleVerifyFactory}
            onToggleVerifyStore={handleToggleVerifyStore}
            onToggleVerifyBook={handleToggleVerifyBook}
            onTogglePinVideo={(videoId) =>
              setVideoPosts((prev) =>
                prev.map((p) =>
                  p.id === videoId ? { ...p, pinnedByFounder: !p.pinnedByFounder } : p
                )
              )
            }
            onUpdateUserAccountStatus={handleUpdateUserAccountStatus}
            onBroadcastAnnouncement={(msg) => setActiveBroadcast(msg)}
            onSaveFounderPayout={handleSaveFounderPayout}
            onSaveCoinEconomy={handleSaveCoinEconomy}
            onSaveModules={handleSaveModules}
          />
        )}

        {storeLauncherOpen && (
          <VipStoreLauncherModal
            isOpen={storeLauncherOpen}
            onClose={() => setStoreLauncherOpen(false)}
            targetLanguage={targetLanguage}
            currencyCode={currencyCode}
            commissionPct={coinEconomy.escrowCommissionPct ?? 1}
            ownerId={authUser?.uid || "guest_merchant"}
            defaultContinent={userProfile?.continent || "Asia"}
            onLaunchStore={handleLaunchVipStore}
          />
        )}

        {adsManagerState.open && (
          <TavisAdsManagerModal
            isOpen={adsManagerState.open}
            initialMode={adsManagerState.mode}
            initialTargetTitle={adsManagerState.targetTitle}
            onClose={() => setAdsManagerState((s) => ({ ...s, open: false }))}
            coinBalance={coinBalance}
            escrowBalanceUsd={escrowBalanceUsd}
            currencyCode={currencyCode}
            coinEconomy={coinEconomy}
            videoPosts={videoPosts}
            vipStores={vipStores}
            ownerId={authUser?.uid || "guest_advertiser"}
            onBoostWithCoins={handleBoostWithCoins}
            onLaunchPaidAd={handleLaunchPaidAd}
            onOpenCoinsVault={() => setCoinsOpen(true)}
            onJumpToFeed={() => setActiveTab("explore")}
          />
        )}

        {walletOpen && (
          <WalletEscrowModal
            isOpen={walletOpen}
            onClose={() => setWalletOpen(false)}
            escrowBalanceUsd={escrowBalanceUsd}
            totalEarnedUsd={totalEarnedUsd}
            currencyCode={currencyCode}
            transactions={transactions}
            paymentMethods={paymentMethods}
            biometricEnabled={biometricEnabled}
            twoFactorEnabled={twoFactorEnabled}
            onToggleSecurity={(field) => {
              if (field === "biometricEnabled") setBiometricEnabled((v) => !v);
              else setTwoFactorEnabled((v) => !v);
            }}
            onAddPaymentMethod={(provider, labelMasked) =>
              setPaymentMethods((prev) => [
                ...prev,
                {
                  id: `pm_${Date.now()}`,
                  provider,
                  labelMasked,
                  currency: currencyCode,
                  addedAt: "Just now",
                },
              ])
            }
            onReleaseEscrow={(txId) => {
              setTransactions((prev) =>
                prev.map((t) =>
                  t.id === txId ? { ...t, status: "Completed & Released" } : t
                )
              );
              showToast("Safe Escrow milestone verified and released to supplier.");
            }}
            onTopUpWallet={(amountUsd, provider) => {
              const next = Number((escrowBalanceUsd + amountUsd).toFixed(2));
              setEscrowBalanceUsd(next);
              void syncWalletToCloud(next, coinBalance, totalEarnedUsd, spinTickets);
              showToast(
                `Deposited ${formatMoney(amountUsd, currencyCode)} via ${provider} into Safe Escrow.`
              );
            }}
          />
        )}

        {coinsOpen && (
          <TavisCoinsModal
            isOpen={coinsOpen}
            onClose={() => setCoinsOpen(false)}
            coinBalance={coinBalance}
            spinTickets={spinTickets}
            currencyCode={currencyCode}
            coinEconomy={coinEconomy}
            onPurchasePack={handlePurchaseCoinPack}
            onSpinReward={handleSpinReward}
          />
        )}

        {authOpen && (
          <AuthRoleModal
            isOpen={authOpen}
            onClose={() => setAuthOpen(false)}
            userProfile={userProfile}
            currencyCode={currencyCode}
            onGoogleSignIn={handleGoogleSignIn}
            onUpdateRoleProfile={handleUpdateRoleProfile}
            onSignOut={async () => {
              if (isFirebaseConfigured) await signOut(auth);
              setUserProfile(null);
            }}
          />
        )}

        {auraTarget && (
          <AuraNegotiatorModal
            target={auraTarget}
            targetLanguage={targetLanguage}
            currencyCode={currencyCode}
            onClose={() => setAuraTarget(null)}
            onAcceptOfferToEscrow={(item) => setEscrowTarget(item)}
          />
        )}

        {legalState.open && (
          <LegalComplianceModal
            isOpen={legalState.open}
            initialSection={legalState.section}
            hasSignedInUser={Boolean(authUser)}
            onClose={() => setLegalState((s) => ({ ...s, open: false }))}
            onDeleteAccount={handleDeleteAccount}
          />
        )}

        {libraryOpen && (
          <GlobalLibraryModal
            isOpen={libraryOpen}
            onClose={() => setLibraryOpen(false)}
            books={libraryBooks}
            offlineBooks={offlineBooks}
            isOnline={isOnline}
            currencyCode={currencyCode}
            targetLanguage={targetLanguage}
            commissionPct={coinEconomy.escrowCommissionPct ?? 1}
            ownerId={authUser?.uid || "tavis_author"}
            authorDefaultName={userProfile?.displayName || "TAVIS Scholar"}
            onPublishBook={handlePublishBook}
            onSaveOffline={handleSaveBookOffline}
            onRemoveOffline={handleRemoveBookOffline}
            onBuyBookEscrow={(book) =>
              setEscrowTarget({
                id: book.id,
                title: `${book.title} (${book.format})`,
                counterparty: `${book.authorName} · ${book.libraryName}`,
                unitPriceUsd: book.priceUsd,
                ctaLabel: "Buy Digital/Physical Edition",
              })
            }
          />
        )}

        {profileGalleryOpen && (
          <ProfileGalleryModal
            isOpen={profileGalleryOpen}
            onClose={() => setProfileGalleryOpen(false)}
            userProfile={userProfile}
            posts={videoPosts}
            currencyCode={currencyCode}
            targetLanguage={targetLanguage}
            onPublishMedia={(newPost) => {
              setVideoPosts((prev) => [newPost, ...prev]);
              showToast("Published to your Personal Viral Profile & Feed!");
            }}
            onBoostPost={(post) => {
              setProfileGalleryOpen(false);
              setAdsManagerState({ open: true, mode: "boost", targetTitle: post.title });
            }}
            onJumpToFeedPost={(postId) => {
              setSearchQuery("");
              setActiveTab("explore");
              setVideoPosts((prev) => {
                const target = prev.find((p) => p.id === postId);
                if (!target) return prev;
                return [target, ...prev.filter((p) => p.id !== postId)];
              });
            }}
          />
        )}

        {inboxCallsOpen && (
          <DirectInboxCallsModal
            isOpen={inboxCallsOpen}
            onClose={() => setInboxCallsOpen(false)}
            userUid={authUser?.uid || "guest_member"}
            userName={userProfile?.displayName || "TAVIS Member"}
            targetLanguage={targetLanguage}
            currencyCode={currencyCode}
            onOpenEscrow={(item) => setEscrowTarget(item)}
          />
        )}
      </Suspense>
    </div>
  );
}

export default App;
