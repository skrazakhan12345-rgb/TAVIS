import React, { useMemo, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Download,
  Heart,
  Plus,
  Rocket,
  Share2,
  Sparkles,
  UserCheck,
  Video,
  X,
  Crown,
} from "lucide-react";
import { CONTINENTS, HubCategory, VideoPost } from "../data/tavisData";
import { UserProfile, USER_ROLE_LABELS } from "../types/user";
import { formatMoney } from "../data/currencies";

interface ProfileGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile | null;
  posts: VideoPost[];
  currencyCode: string;
  targetLanguage: string;
  onPublishMedia: (post: VideoPost) => void;
  onBoostPost: (post: VideoPost) => void;
  onJumpToFeedPost: (postId: string) => void;
  onOpenVipMembership?: () => void;
}

export const ProfileGalleryModal: React.FC<ProfileGalleryModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  posts,
  currencyCode,
  targetLanguage,
  onPublishMedia,
  onBoostPost,
  onJumpToFeedPost,
  onOpenVipMembership,
}) => {
  const [viewFilter, setViewFilter] = useState<"mine" | "global">("mine");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadPriceUsd, setUploadPriceUsd] = useState(18);
  const [uploadCta, setUploadCta] = useState<"Buy Now" | "Hire Now" | "Resell Direct">("Buy Now");
  const [uploadCategory, setUploadCategory] = useState<HubCategory>("shopkeepers");
  const [uploadContinent, setUploadContinent] = useState(userProfile?.continent || "Asia");
  const [previewMediaUrl, setPreviewMediaUrl] = useState(
    "/src/assets/images/live_fashion_bazaar_1796608525296.jpg"
  );
  const [shareToast, setShareToast] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const creatorName = userProfile?.displayName || "TAVIS Sovereign Creator";
  const creatorHandle = `@${creatorName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 18) || "tavis_creator"}`;

  const myPosts = useMemo(
    () =>
      posts.filter(
        (p) =>
          p.creatorName === creatorName ||
          p.creatorHandle === creatorHandle ||
          p.id.startsWith("user_vid_")
      ),
    [posts, creatorName, creatorHandle]
  );

  const visiblePosts = viewFilter === "mine" && myPosts.length > 0 ? myPosts : posts;
  const totalLikes = (viewFilter === "mine" && myPosts.length > 0 ? myPosts : posts).reduce(
    (acc, p) => acc + p.likes,
    0
  );

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPreviewMediaUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleShare = async (post: VideoPost) => {
    const shareText = `${post.title} by ${post.creatorName} (${post.creatorHandle}) on TAVIS Super App`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: post.title,
          text: shareText,
          url: window.location.href,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText} · ${window.location.href}`);
      }
      setShareToast(`Shared "${post.title}"`);
      window.setTimeout(() => setShareToast(null), 2600);
    } catch {
      setShareToast("Share link copied cleanly.");
      window.setTimeout(() => setShareToast(null), 2600);
    }
  };

  const handleDownload = (post: VideoPost) => {
    const link = document.createElement("a");
    link.href = post.imageUrl;
    const safeName = post.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32);
    link.download = `tavis-${safeName || post.id}.jpg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setShareToast(`Downloading "${post.title}"`);
    window.setTimeout(() => setShareToast(null), 2400);
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim()) return;
    const newPost: VideoPost = {
      id: `user_vid_${Date.now()}`,
      creatorName,
      creatorHandle,
      roleLabel: userProfile ? USER_ROLE_LABELS[userProfile.role].label : "Global Creator",
      continent: uploadContinent,
      city: "Verified Hub",
      originalLanguage: targetLanguage,
      title: uploadTitle.trim(),
      description: `Published from ${creatorHandle} Personal Gallery · Ultra-HD Auto-Dubbed worldwide in ${targetLanguage}.`,
      imageUrl: previewMediaUrl,
      category: uploadCategory,
      priceUsd: Math.max(1, Number(uploadPriceUsd) || 1),
      ctaType: uploadCta,
      likes: 1,
      shares: 0,
      globalViews: "1",
    };
    onPublishMedia(newPost);
    setUploadTitle("");
    setUploadOpen(false);
    setViewFilter("mine");
    setShareToast("Uploaded to your Public Viral Profile & Global Feed!");
    window.setTimeout(() => setShareToast(null), 2600);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-5xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-slate-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <Video className="w-5 h-5 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold truncate">
                Personal Viral Profile &amp; Public Media Gallery
              </h2>
              <p className="text-xs text-slate-300 truncate">
                {creatorHandle} · 1-Tap Upload, Share &amp; Ultra-HD Download
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Close Personal Viral Profile"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {shareToast && (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{shareToast}</span>
            </div>
          )}

          {/* Profile Hero Card */}
          <div className="p-5 rounded-3xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-slate-950 text-amber-300 flex items-center justify-center font-display text-2xl font-extrabold shrink-0">
                {creatorName.slice(0, 1).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-xl font-extrabold text-slate-950">
                    {creatorName}
                  </h3>
                  <UserCheck className="w-4 h-4 text-blue-600" />
                </div>
                <p className="text-xs text-slate-600 font-medium">
                  {creatorHandle} · {userProfile ? USER_ROLE_LABELS[userProfile.role].label : "TAVIS Member"} ·{" "}
                  {userProfile?.continent || "Global"}
                </p>
                <div className="flex flex-wrap items-center gap-4 mt-2 text-xs font-mono-num font-bold text-slate-900">
                  <span>{visiblePosts.length} Posts</span>
                  <span>{totalLikes.toLocaleString()} Likes</span>
                  <span>180+ Language Dubbing Active</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {userProfile?.isVipPartner ? (
                <div className="px-3 py-2 rounded-xl bg-amber-100 border border-amber-300 text-amber-950 text-xs font-extrabold inline-flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-600" />
                  <span>Verified VIP Partner</span>
                </div>
              ) : onOpenVipMembership && (
                <button
                  type="button"
                  onClick={onOpenVipMembership}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Crown className="w-4 h-4 text-slate-950" />
                  <span>Upgrade to VIP Partner ({formatMoney(19.99, currencyCode)}/mo)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setUploadOpen((prev) => !prev)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-amber-300" />
                <span>{uploadOpen ? "Hide Uploader" : "Upload Photo / Video"}</span>
              </button>
            </div>
          </div>

          {/* 1-Tap Upload Panel */}
          {uploadOpen && (
            <form
              onSubmit={handlePublish}
              className="p-5 rounded-3xl bg-blue-50/70 border border-blue-200 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-sm font-bold text-slate-950 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <span>Quick 1-Tap Media Upload to Public Gallery</span>
                </h4>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5 text-blue-600" />
                  <span>Select Photo / Video File</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
                <img
                  src={previewMediaUrl}
                  alt="Preview upload"
                  referrerPolicy="no-referrer"
                  className="w-full h-28 object-cover rounded-2xl border border-slate-200 bg-slate-200"
                />
                <div className="sm:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      required
                      value={uploadTitle}
                      onChange={(e) => setUploadTitle(e.target.value)}
                      placeholder="Headline (e.g. Fresh Shipment Arrived · Direct Factory Rate)"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                    />
                  </div>
                  <input
                    type="number"
                    min={1}
                    value={uploadPriceUsd}
                    onChange={(e) => setUploadPriceUsd(Number(e.target.value) || 1)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-mono-num"
                    aria-label="Price USD"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={uploadCta}
                      onChange={(e) =>
                        setUploadCta(e.target.value as "Buy Now" | "Hire Now" | "Resell Direct")
                      }
                      className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                    >
                      <option value="Buy Now">Buy Now</option>
                      <option value="Hire Now">Hire Now</option>
                      <option value="Resell Direct">Resell Direct</option>
                    </select>
                    <select
                      value={uploadCategory}
                      onChange={(e) => setUploadCategory(e.target.value as HubCategory)}
                      className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                    >
                      <option value="shopkeepers">Shop</option>
                      <option value="factories">Factory</option>
                      <option value="resellers">Reseller</option>
                      <option value="workers">Worker</option>
                    </select>
                  </div>
                  <select
                    value={uploadContinent}
                    onChange={(e) => setUploadContinent(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                  >
                    {CONTINENTS.filter((c) => c !== "All 7 Continents").map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Publish to Public Gallery
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Filter Switcher */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewFilter("mine")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  viewFilter === "mine"
                    ? "bg-slate-950 text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                My Uploads ({myPosts.length})
              </button>
              <button
                type="button"
                onClick={() => setViewFilter("global")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  viewFilter === "global"
                    ? "bg-slate-950 text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                All Global Showcase ({posts.length})
              </button>
            </div>
            <span className="text-xs text-slate-500">
              Tap any post to Share, Download Ultra-HD, or Boost worldwide
            </span>
          </div>

          {/* Gallery Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visiblePosts.map((post) => (
              <div
                key={post.id}
                className="rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[4/3] bg-slate-900 overflow-hidden">
                    <img
                      src={post.imageUrl}
                      alt={post.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 text-white flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-semibold text-amber-300 block truncate">
                          {post.creatorHandle} · {post.continent}
                        </span>
                        <h4 className="font-display text-sm font-bold line-clamp-1">{post.title}</h4>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-white shrink-0">
                        {formatMoney(post.priceUsd, currencyCode)}
                      </span>
                    </div>
                  </div>
                  <div className="p-3.5 text-xs text-slate-600 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 font-mono-num font-semibold text-slate-800">
                      <Heart className="w-3.5 h-3.5 text-rose-500" />
                      <span>{post.likes.toLocaleString()}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToFeedPost(post.id);
                        onClose();
                      }}
                      className="text-blue-700 font-semibold hover:underline cursor-pointer"
                    >
                      Play in Viral Feed
                    </button>
                  </div>
                </div>

                <div className="px-3.5 pb-3.5 grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleShare(post)}
                    className="min-h-[36px] px-2 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(post)}
                    className="min-h-[36px] px-2 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onBoostPost(post)}
                    className="min-h-[36px] px-2 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Rocket className="w-3.5 h-3.5" />
                    <span>Boost</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
