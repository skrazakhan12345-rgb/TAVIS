import React, { useMemo, useRef, useState } from "react";
import {
  Heart,
  Share2,
  ChevronUp,
  ChevronDown,
  Globe,
  Sparkles,
  Rocket,
  Video,
  Mic,
  MicOff,
  Sliders,
  Loader2,
  Pin,
  ShieldCheck,
  X,
  Plus,
  Crown,
} from "lucide-react";
import { CONTINENTS, HubCategory, VideoPost } from "../data/tavisData";
import { formatMoney } from "../data/currencies";
import { AdCampaign } from "../types/user";
import { EscrowTargetItem } from "./EscrowCheckoutModal";

interface WatchAndExploreProps {
  posts: VideoPost[];
  adCampaigns: AdCampaign[];
  targetLanguage: string;
  currencyCode: string;
  lowDataMode: boolean;
  searchQuery: string;
  onLikePost: (postId: string) => void;
  onAddPost: (newPost: VideoPost) => void;
  onOpenEscrow: (item: EscrowTargetItem) => void;
  onOpenAuraNegotiator: (opts: {
    title: string;
    sellerName: string;
    priceUsd: number;
  }) => void;
  onOpenAdsManager: (mode: "organic" | "boost" | "paid_ad", targetTitle?: string) => void;
}

const STUDIO_FILTERS = [
  { id: "none", label: "Natural Studio", cssFilter: "none" },
  { id: "royal_gold", label: "Royal Gold 2050", cssFilter: "contrast(1.08) saturate(1.18) sepia(0.14)" },
  { id: "cinematic_slate", label: "Cinematic Crisp", cssFilter: "contrast(1.12) brightness(1.03) saturate(0.95)" },
  { id: "beauty_glow", label: "Silk Beauty Glow", cssFilter: "brightness(1.06) saturate(1.12) contrast(0.98)" },
];

export const WatchAndExplore: React.FC<WatchAndExploreProps> = ({
  posts,
  adCampaigns,
  targetLanguage,
  currencyCode,
  lowDataMode,
  searchQuery,
  onLikePost,
  onAddPost,
  onOpenEscrow,
  onOpenAuraNegotiator,
  onOpenAdsManager,
}) => {
  const [feedMode, setFeedMode] = useState<"for_you" | "all">("for_you");
  const [activeIndex, setActiveIndex] = useState(0);
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);
  const [translatedMap, setTranslatedMap] = useState<Record<string, { title: string; desc: string }>>({});
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [touchStartY, setTouchStartY] = useState<number | null>(null);

  // Ultra-HD AI Creator Studio Drawer State
  const [studioOpen, setStudioOpen] = useState(false);
  const [creatorTitle, setCreatorTitle] = useState("");
  const [creatorDesc, setCreatorDesc] = useState("");
  const [creatorPriceUsd, setCreatorPriceUsd] = useState(35);
  const [creatorContinent, setCreatorContinent] = useState("Asia");
  const [creatorCity, setCreatorCity] = useState("Lahore");
  const [creatorCategory, setCreatorCategory] = useState<HubCategory>("shopkeepers");
  const [creatorCta, setCreatorCta] = useState<"Buy Now" | "Hire Now" | "Resell Direct">("Buy Now");
  const [selectedFilterId, setSelectedFilterId] = useState("royal_gold");
  const [viralTemplate, setViralTemplate] = useState("Luxury Sovereign Gold");
  const [skinGlowLevel, setSkinGlowLevel] = useState(65);
  const [kineticLines, setKineticLines] = useState<string[]>([]);
  const [generatingKinetic, setGeneratingKinetic] = useState(false);
  const [studioNotice, setStudioNotice] = useState<string | null>(null);
  const [royalVoiceActive, setRoyalVoiceActive] = useState(true);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [enhancingVoice, setEnhancingVoice] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const orderedPosts = useMemo(() => {
    const filtered = searchQuery.trim()
      ? posts.filter((p) => {
          const q = searchQuery.toLowerCase();
          return (
            p.title.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.creatorName.toLowerCase().includes(q) ||
            p.city.toLowerCase().includes(q)
          );
        })
      : posts;
    const list = filtered.length > 0 ? [...filtered] : [...posts];

    if (feedMode === "for_you") {
      return list.sort((a, b) => {
        const pinDiff = Number(Boolean(b.pinnedByFounder)) - Number(Boolean(a.pinnedByFounder));
        if (pinDiff !== 0) return pinDiff;
        const boostDiff = (b.boostReachMultiplier || 1) - (a.boostReachMultiplier || 1);
        if (boostDiff !== 0) return boostDiff;
        return b.likes - a.likes;
      });
    }
    return list;
  }, [posts, feedMode, searchQuery]);

  const safeIdx = Math.min(activeIndex, Math.max(0, orderedPosts.length - 1));
  const currentPost = orderedPosts[safeIdx];
  const sponsoredVideoAd = adCampaigns.find(
    (ad) => ad.active && ad.placement === "sponsored_video"
  );

  const handleStep = (delta: number) => {
    setActiveIndex((idx) => {
      const next = idx + delta;
      if (next < 0) return 0;
      if (next >= orderedPosts.length) return orderedPosts.length - 1;
      return next;
    });
  };

  const handleDoubleTapLike = (postId: string) => {
    onLikePost(postId);
    setHeartBurstId(postId);
    window.setTimeout(() => setHeartBurstId(null), 700);
  };

  const handleTranslatePost = async (post: VideoPost) => {
    setTranslatingId(post.id);
    try {
      const res = await fetch("/api/ai/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: `${post.title} || ${post.description}`,
          targetLanguage,
          context: "viral commerce video caption",
        }),
      });
      const data = await res.json();
      if (res.ok && data.translatedText) {
        const [tTitle, tDesc] = String(data.translatedText).split("||");
        setTranslatedMap((prev) => ({
          ...prev,
          [post.id]: {
            title: (tTitle || data.translatedText).trim(),
            desc: (tDesc || post.description).trim(),
          },
        }));
      }
    } finally {
      setTranslatingId(null);
    }
  };

  const handleRecordRoyalPitch = async () => {
    if (recordingVoice) {
      recorderRef.current?.stop();
      setRecordingVoice(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        const reader = new FileReader();
        reader.onload = async () => {
          setEnhancingVoice(true);
          try {
            const res = await fetch("/api/ai/transcribe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                audioBase64: reader.result as string,
                mimeType: blob.type || "audio/webm",
                targetLanguage,
                mode: "creator",
              }),
            });
            const data = await res.json();
            if (res.ok) {
              setCreatorDesc(data.royalScript || data.translatedText || data.transcript || "");
            }
          } finally {
            setEnhancingVoice(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      recorderRef.current = rec;
      rec.start();
      setRecordingVoice(true);
    } catch {
      setRecordingVoice(false);
    }
  };

  const handleGenerateKineticSubtitles = async () => {
    const promptInput = creatorTitle.trim() || creatorDesc.trim();
    if (!promptInput) {
      setStudioNotice("Enter a short headline or pitch first so AI can build your kinetic subtitles.");
      return;
    }
    setStudioNotice(null);
    setGeneratingKinetic(true);
    try {
      const res = await fetch("/api/ai/studio-script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: promptInput,
          targetLanguage,
          templateName: viralTemplate,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not generate kinetic subtitles");
      if (data.hookTitle && !creatorTitle.trim()) {
        setCreatorTitle(data.hookTitle);
      }
      if (Array.isArray(data.kineticLines)) {
        setKineticLines(data.kineticLines);
      }
      if (data.voiceoverPitch) {
        const tagLine = Array.isArray(data.hashtags) ? ` ${data.hashtags.join(" ")}` : "";
        setCreatorDesc(`${data.voiceoverPitch}${tagLine}`);
      }
    } catch (err) {
      setStudioNotice(err instanceof Error ? err.message : "AI Studio generation unavailable.");
    } finally {
      setGeneratingKinetic(false);
    }
  };

  const handlePublishCreatorVideo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!creatorTitle.trim()) return;
    const assetByCat: Record<HubCategory, string> = {
      factories: "/src/assets/images/video_factory_textiles_1796608523240.jpg",
      shopkeepers: "/src/assets/images/video_electronics_warehouse_1796608522155.jpg",
      resellers: "/src/assets/images/video_artisan_ceramics_1796608523914.jpg",
      workers: "/src/assets/images/video_craftsman_solar_1796608524222.jpg",
    };

    const subtitleTag =
      kineticLines.length > 0 ? ` [AI Subtitles: ${kineticLines.slice(0, 2).join(" · ")}]` : "";

    const newPost: VideoPost = {
      id: `vid_${Date.now()}`,
      creatorName: "You · TAVIS Creator",
      creatorHandle: "@tavis_creator",
      roleLabel: royalVoiceActive
        ? `Ultra-HD ${viralTemplate} · Royal Voice AI`
        : `Ultra-HD ${viralTemplate}`,
      continent: creatorContinent,
      city: creatorCity,
      originalLanguage: targetLanguage,
      title: creatorTitle.trim(),
      description:
        `${
          creatorDesc.trim() ||
          "Filmed in TAVIS Ultra-HD AI Studio with 180+ language AI dubbing and 1-tap Safe Escrow."
        }${subtitleTag}`,
      imageUrl: assetByCat[creatorCategory],
      likes: 1,
      shares: 0,
      globalViews: "1",
      ctaType: creatorCta,
      priceUsd: Math.max(1, creatorPriceUsd),
      category: creatorCategory,
      boostReachMultiplier: 2,
    };

    onAddPost(newPost);
    setStudioOpen(false);
    setCreatorTitle("");
    setCreatorDesc("");
    setKineticLines([]);
    setStudioNotice(null);
    setActiveIndex(0);
  };

  if (!currentPost) return null;

  const localized = translatedMap[currentPost.id];
  const displayTitle = localized?.title || currentPost.title;
  const displayDesc = localized?.desc || currentPost.description;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-5">
      {/* Top Feed Mode & Studio Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setFeedMode("for_you");
              setActiveIndex(0);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              feedMode === "for_you" ? "bg-white text-slate-950 shadow-sm" : "text-slate-600"
            }`}
          >
            For You · AI Viral Engine
          </button>
          <button
            type="button"
            onClick={() => {
              setFeedMode("all");
              setActiveIndex(0);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              feedMode === "all" ? "bg-white text-slate-950 shadow-sm" : "text-slate-600"
            }`}
          >
            Global Feed ({orderedPosts.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenAdsManager("boost", currentPost.title)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Rocket className="w-3.5 h-3.5 text-amber-700" />
            <span>Boost Video</span>
          </button>

          <button
            type="button"
            onClick={() => setStudioOpen(true)}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-sky-400" />
            <span>Creator Studio</span>
          </button>
        </div>
      </div>

      {/* Main Responsive Split: Vertical TikTok Swipe Deck + Commerce Context */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Vertical Swipe Player */}
        <div className="lg:col-span-5 flex justify-center">
          <div
            onTouchStart={(e) => setTouchStartY(e.touches[0].clientY)}
            onTouchEnd={(e) => {
              if (touchStartY === null) return;
              const delta = touchStartY - e.changedTouches[0].clientY;
              if (delta > 45) handleStep(1);
              else if (delta < -45) handleStep(-1);
              setTouchStartY(null);
            }}
            onDoubleClick={() => handleDoubleTapLike(currentPost.id)}
            className="relative w-full max-w-[400px] h-[590px] sm:h-[640px] rounded-3xl overflow-hidden bg-slate-950 border border-slate-200 shadow-xl select-none"
          >
            <img
              src={currentPost.imageUrl}
              alt={displayTitle}
              loading={lowDataMode ? "lazy" : "eager"}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/25 pointer-events-none" />

            {/* Double-tap heart burst */}
            {heartBurstId === currentPost.id && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <Heart className="w-24 h-24 text-rose-500 fill-rose-500 animate-bounce" />
              </div>
            )}

            {/* Top Info Strip (Clean unboxed metadata) */}
            <div className="absolute top-4 left-4 right-14 text-white text-xs space-y-1">
              <div className="flex flex-wrap items-center gap-1.5 font-semibold">
                {currentPost.pinnedByFounder && (
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <Pin className="w-3.5 h-3.5" />
                    <span>Founder #1 Spotlight</span>
                    <span aria-hidden="true">·</span>
                  </span>
                )}
                <span>{currentPost.continent}</span>
                <span aria-hidden="true">·</span>
                <span>{currentPost.globalViews} views</span>
                {currentPost.boostTier && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-300">{currentPost.boostTier}</span>
                  </>
                )}
              </div>
            </div>

            {/* Right Rail Vertical Actions */}
            <div className="absolute right-3 bottom-28 flex flex-col items-center gap-3.5 text-white">
              <button
                type="button"
                onClick={() => onLikePost(currentPost.id)}
                className="flex flex-col items-center gap-0.5 cursor-pointer"
                aria-label="Like video"
              >
                <div className="w-11 h-11 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center hover:bg-rose-600/80 transition-colors">
                  <Heart className="w-5 h-5" />
                </div>
                <span className="font-mono-num text-[11px] font-semibold">
                  {currentPost.likes.toLocaleString()}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleTranslatePost(currentPost)}
                disabled={translatingId === currentPost.id}
                className="flex flex-col items-center gap-0.5 cursor-pointer"
                aria-label="Translate caption"
              >
                <div className="w-11 h-11 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center hover:bg-blue-600/80 transition-colors">
                  {translatingId === currentPost.id ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Globe className="w-5 h-5" />
                  )}
                </div>
                <span className="text-[11px] font-semibold">Dub</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenAdsManager("boost", currentPost.title)}
                className="flex flex-col items-center gap-0.5 cursor-pointer"
                aria-label="Boost with TAVIS Coins"
              >
                <div className="w-11 h-11 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-md hover:bg-amber-300 transition-colors">
                  <Rocket className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold text-amber-300">Boost</span>
              </button>

              <button
                type="button"
                onClick={() => handleStep(1)}
                className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                aria-label="Next video"
              >
                <ChevronDown className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => handleStep(-1)}
                className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                aria-label="Previous video"
              >
                <ChevronUp className="w-5 h-5" />
              </button>
            </div>

            {/* Bottom Caption + 1-Tap Buy/Hire Overlay */}
            <div className="absolute bottom-4 left-4 right-16 text-white space-y-2.5">
              <div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-sky-300">
                  <span>{currentPost.creatorHandle}</span>
                  {(currentPost.creatorName.includes("Al-Noor") ||
                    currentPost.creatorName.includes("SunVolt") ||
                    currentPost.roleLabel.toLowerCase().includes("factory")) && (
                    <span className="px-1.5 py-0.2 rounded-full bg-amber-400/90 text-slate-950 text-[10px] font-extrabold inline-flex items-center gap-0.5">
                      <Crown className="w-2.5 h-2.5 text-slate-950" />
                      <span>VIP</span>
                    </span>
                  )}
                  <span>· {currentPost.city} · Auto-Dubbed to {targetLanguage}</span>
                </div>
                <h2 className="font-display text-lg font-bold leading-snug mt-0.5">
                  {displayTitle}
                </h2>
                <p className="text-xs text-slate-200 line-clamp-2 mt-1">{displayDesc}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onOpenEscrow({
                      id: currentPost.id,
                      title: displayTitle,
                      counterparty: currentPost.creatorName,
                      unitPriceUsd: currentPost.priceUsd,
                      ctaLabel: currentPost.ctaType,
                    })
                  }
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {currentPost.ctaType} · {formatMoney(currentPost.priceUsd, currencyCode)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onOpenAuraNegotiator({
                      title: displayTitle,
                      sellerName: currentPost.creatorName,
                      priceUsd: currentPost.priceUsd,
                    })
                  }
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Aura Negotiate</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Companion Details, Playlist & Sponsored Video Ad */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-blue-700">
                  {currentPost.roleLabel} · {currentPost.originalLanguage} &rarr; {targetLanguage}
                </span>
                <h3 className="font-display text-xl font-bold text-slate-950 mt-0.5 flex items-center gap-2">
                  <span>{currentPost.creatorName}</span>
                  {(currentPost.creatorName.includes("Al-Noor") ||
                    currentPost.creatorName.includes("SunVolt") ||
                    currentPost.roleLabel.toLowerCase().includes("factory")) && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold inline-flex items-center gap-1">
                      <Crown className="w-3 h-3 text-amber-600" />
                      <span>VIP Partner</span>
                    </span>
                  )}
                </h3>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-slate-500 block">1-Tap Escrow Price</span>
                <span className="font-mono-num text-xl font-extrabold text-slate-950">
                  {formatMoney(currentPost.priceUsd, currencyCode)}
                </span>
              </div>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{displayDesc}</p>

            {currentPost.wholesaleUsd && (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-700">
                  Zero-Investment Reseller Margin Potential: Wholesale{" "}
                  <strong className="font-mono-num text-slate-950">
                    {formatMoney(currentPost.wholesaleUsd, currencyCode)}
                  </strong>{" "}
                  &rarr; Retail{" "}
                  <strong className="font-mono-num text-emerald-700">
                    {formatMoney(currentPost.priceUsd, currencyCode)}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onOpenEscrow({
                      id: `${currentPost.id}_resell`,
                      title: `${displayTitle} (Reseller Direct)`,
                      counterparty: currentPost.creatorName,
                      unitPriceUsd: currentPost.wholesaleUsd || currentPost.priceUsd,
                      ctaLabel: "Resell Wholesale",
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-slate-950 text-white font-semibold cursor-pointer"
                >
                  Lock Wholesale Margin
                </button>
              </div>
            )}

            {/* Sponsored Video Campaign Card (Mode 3 Paid Ad) */}
            {sponsoredVideoAd && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <span className="text-[11px] font-bold text-amber-900 block">
                    Sponsored Video Spotlight · {sponsoredVideoAd.businessName}
                  </span>
                  <p className="text-xs sm:text-sm font-semibold text-slate-950">
                    {sponsoredVideoAd.headline}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenEscrow({
                      id: sponsoredVideoAd.id,
                      title: sponsoredVideoAd.headline,
                      counterparty: sponsoredVideoAd.businessName,
                      unitPriceUsd: sponsoredVideoAd.priceUsd,
                      ctaLabel: sponsoredVideoAd.ctaLabel,
                    })
                  }
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-950 text-amber-300 text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  {sponsoredVideoAd.ctaLabel} · {formatMoney(sponsoredVideoAd.priceUsd, currencyCode)}
                </button>
              </div>
            )}
          </div>

          {/* Up Next Horizontal/Grid Queue */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-sm font-bold text-slate-950">
                Up Next in {feedMode === "for_you" ? "For You · AI Viral Engine" : "Global Feed"}
              </h4>
              <button
                type="button"
                onClick={() => onOpenAdsManager("organic")}
                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                Promote Your Video (Free / Boost / Pro Ad)
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {orderedPosts.map((post, idx) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`p-2.5 rounded-2xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                    idx === safeIdx
                      ? "bg-slate-950 text-white border-slate-950"
                      : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-950"
                  }`}
                >
                  <img
                    src={post.imageUrl}
                    alt={post.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-14 h-16 rounded-xl object-cover shrink-0 bg-slate-200"
                  />
                  <div className="min-w-0">
                    <span className="text-[11px] opacity-75 block truncate">
                      {post.creatorName} · {post.continent}
                    </span>
                    <span className="text-xs font-bold line-clamp-2 block mt-0.5">{post.title}</span>
                    <span className="font-mono-num text-[11px] font-semibold text-sky-400 mt-0.5 block">
                      {formatMoney(post.priceUsd, currencyCode)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Ultra-HD AI Creator Studio Modal */}
      {studioOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden my-auto">
            <div className="px-6 py-4 bg-slate-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Video className="w-5 h-5 text-sky-400" />
                <div>
                  <h3 className="font-display text-lg font-bold">
                    Ultra-HD AI Studio · Viral Templates, Glow &amp; Subtitles
                  </h3>
                  <p className="text-xs text-slate-300">
                    CapCut-speed 1-tap templates · Pure HD skin-smoothing · 180+ language auto-typing
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStudioOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                aria-label="Close Creator Studio"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePublishCreatorVideo} className="p-5 sm:p-6 space-y-4">
              {/* Live Studio Preview + Pure HD Skin Glow & Color Filter */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center p-3.5 rounded-2xl bg-slate-950 text-white">
                <div className="sm:col-span-5 relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-900">
                  <img
                    src="/src/assets/images/live_fashion_bazaar_1796608525296.jpg"
                    alt="Ultra-HD Studio Preview"
                    referrerPolicy="no-referrer"
                    style={{
                      filter: `${
                        STUDIO_FILTERS.find((f) => f.id === selectedFilterId)?.cssFilter || "none"
                      } brightness(${1 + skinGlowLevel * 0.0018}) contrast(${1 - skinGlowLevel * 0.0008})`,
                    }}
                    className="w-full h-full object-cover"
                  />
                  {kineticLines.length > 0 && (
                    <div className="absolute inset-x-2 bottom-2 p-2 rounded-lg bg-slate-950/80 text-center">
                      <span className="text-[11px] font-display font-extrabold text-amber-300 uppercase tracking-wide block">
                        {kineticLines[0]}
                      </span>
                    </div>
                  )}
                </div>

                <div className="sm:col-span-7 space-y-3">
                  <div>
                    <span className="text-[11px] font-semibold text-sky-300 block mb-1.5">
                      1-Tap Viral Templates
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        "Luxury Sovereign Gold",
                        "Fast Factory Drop",
                        "Kinetic Promo 2050",
                        "Crystal Documentary",
                      ].map((tpl) => (
                        <button
                          key={tpl}
                          type="button"
                          onClick={() => setViralTemplate(tpl)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-left truncate cursor-pointer ${
                            viralTemplate === tpl
                              ? "bg-amber-400 text-slate-950"
                              : "bg-white/10 text-slate-200 hover:bg-white/20"
                          }`}
                        >
                          {tpl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="text-slate-300 font-semibold">
                        Pure HD Skin-Smoothing &amp; Studio Glow
                      </span>
                      <span className="font-mono-num text-amber-300 font-bold">{skinGlowLevel}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={skinGlowLevel}
                      onChange={(e) => setSkinGlowLevel(Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-blue-600" />
                  <span>Ultra-HD Color Grade &amp; Beauty Filter</span>
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {STUDIO_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSelectedFilterId(f.id)}
                      className={`px-2.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                        selectedFilterId === f.id
                          ? "bg-slate-950 text-white border-slate-950"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={royalVoiceActive}
                    onChange={(e) => setRoyalVoiceActive(e.target.checked)}
                    className="w-4 h-4 accent-blue-600"
                  />
                  <span>AI Royal Voice Enhancer (Deep Studio Tone)</span>
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleGenerateKineticSubtitles()}
                    disabled={generatingKinetic}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {generatingKinetic ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    )}
                    <span>AI Kinetic Subtitles ({targetLanguage})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRecordRoyalPitch()}
                    disabled={enhancingVoice}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      recordingVoice
                        ? "bg-rose-600 text-white"
                        : "bg-white border border-slate-200 text-slate-800"
                    }`}
                  >
                    {enhancingVoice ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : recordingVoice ? (
                      <MicOff className="w-3.5 h-3.5" />
                    ) : (
                      <Mic className="w-3.5 h-3.5 text-blue-600" />
                    )}
                    <span>{recordingVoice ? "Stop Pitch" : "Record Voice Pitch"}</span>
                  </button>
                </div>
              </div>

              {studioNotice && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  {studioNotice}
                </p>
              )}

              {kineticLines.length > 0 && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
                  <span className="text-[11px] font-bold text-amber-900 block">
                    Smart AI Auto-Typed Kinetic Subtitles ({targetLanguage})
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {kineticLines.map((line, i) => (
                      <span
                        key={`${line}_${i}`}
                        className="px-2.5 py-1 rounded-lg bg-slate-950 text-amber-300 text-xs font-bold"
                      >
                        {i + 1}. {line}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Video Headline
                  </label>
                  <input
                    type="text"
                    required
                    value={creatorTitle}
                    onChange={(e) => setCreatorTitle(e.target.value)}
                    placeholder="e.g. Fresh Export Leather Bags Direct from Workshop"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pitch / Auto-Dubbed Script
                  </label>
                  <textarea
                    rows={2}
                    value={creatorDesc}
                    onChange={(e) => setCreatorDesc(e.target.value)}
                    placeholder="Describe your product or service..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    1-Tap Escrow Price (USD)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={creatorPriceUsd}
                    onChange={(e) => setCreatorPriceUsd(Number(e.target.value) || 1)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Button Action &amp; Hub
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={creatorCta}
                      onChange={(e) =>
                        setCreatorCta(e.target.value as "Buy Now" | "Hire Now" | "Resell Direct")
                      }
                      className="px-2.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                    >
                      <option value="Buy Now">Buy Now</option>
                      <option value="Hire Now">Hire Now</option>
                      <option value="Resell Direct">Resell Direct</option>
                    </select>
                    <select
                      value={creatorCategory}
                      onChange={(e) => setCreatorCategory(e.target.value as HubCategory)}
                      className="px-2.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                    >
                      <option value="shopkeepers">Shop</option>
                      <option value="factories">Factory</option>
                      <option value="resellers">Reseller</option>
                      <option value="workers">Worker</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Continent
                  </label>
                  <select
                    value={creatorContinent}
                    onChange={(e) => setCreatorContinent(e.target.value)}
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={creatorCity}
                    onChange={(e) => setCreatorCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
              >
                Publish to Global Viral Engine (Free)
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
