"use client";

import React, { useState, useRef, useMemo } from "react";
import Image from "next/image";
import {
  Sparkles,
  UploadCloud,
  Check,
  Save,
  RotateCcw,
  LayoutGrid,
  Bell,
  Camera,
  Layers,
  ExternalLink,
  Copy,
  CheckCircle2,
  HelpCircle,
  Radio,
} from "lucide-react";
import {
  useSiteSettings,
  CardAspectRatio,
  DEFAULT_SITE_SETTINGS,
  SiteSettings,
} from "@/context/SiteSettingsContext";
import { compressImage, uploadProductImage } from "@/lib/image-compression";
import { useToastStore } from "@/store/useToastStore";

const HERO_IMAGE_PRESETS = [
  {
    name: "Classic Bronze Glow",
    url: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=1000&auto=format&fit=crop",
  },
  {
    name: "Gold & Baroque Pearls",
    url: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?q=80&w=1000&auto=format&fit=crop",
  },
  {
    name: "Golden Hour Atelier",
    url: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?q=80&w=1000&auto=format&fit=crop",
  },
  {
    name: "Minimalist Modern Muse",
    url: "https://images.unsplash.com/photo-1611591475155-426462615521?q=80&w=1000&auto=format&fit=crop",
  },
];

const RATIO_OPTIONS: { id: CardAspectRatio; label: string; desc: string; ratioClass: string }[] = [
  {
    id: "square",
    label: "1:1 Square",
    desc: "Clean & modern, ideal for rings & ear studs",
    ratioClass: "aspect-square",
  },
  {
    id: "portrait",
    label: "4:5 Luxury Portrait",
    desc: "Quiet luxury standard for chokers & pendants",
    ratioClass: "aspect-[4/5]",
  },
  {
    id: "tall",
    label: "3:4 Editorial Tall",
    desc: "Fashion editorial, highlights long necklaces & drops",
    ratioClass: "aspect-[3/4]",
  },
  {
    id: "classic",
    label: "2:3 Dramatic Tall",
    desc: "Tallest dramatic view for full-body styling",
    ratioClass: "aspect-[2/3]",
  },
];

export default function AdminHomepageCustomizer() {
  const { settings, updateSettings } = useSiteSettings();
  const { addToast } = useToastStore();

  const [form, setForm] = useState<SiteSettings>(settings);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync with live settings when they update externally
  React.useEffect(() => {
    setForm(settings);
  }, [settings]);

  // Check if there are unsaved text edits
  const hasUnsavedChanges = useMemo(() => {
    return JSON.stringify(form) !== JSON.stringify(settings);
  }, [form, settings]);

  // Handle uploading a custom hero image with automatic WebP compression & immediate auto-publish
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      setUploadStatus("Compressing to WebP...");

      const compressed = await compressImage(file, 1600, 1600, 0.85);
      const originalMB = (compressed.originalSize / (1024 * 1024)).toFixed(2);
      const compressedKB = Math.round(compressed.compressedSize / 1024);

      setUploadStatus(`Uploading (${originalMB}MB → ${compressedKB}KB WebP)...`);
      const publicUrl = await uploadProductImage(compressed.file);

      // 1. Update local form
      const updatedForm: SiteSettings = { ...form, heroImage: publicUrl };
      setForm(updatedForm);

      // 2. Automatically save & publish live across all tabs immediately
      await updateSettings(updatedForm);

      addToast({
        title: "Hero Photo Published Live!",
        description: `Successfully compressed & published to storefront (${originalMB}MB → ${compressedKB}KB WebP).`,
        type: "success",
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Upload error";
      console.error(err);
      addToast({
        title: "Photo Upload Notice",
        description: message,
        type: "error",
      });
    } finally {
      setIsUploading(false);
      setUploadStatus("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Preset Selection with auto-save
  const handleSelectPreset = async (url: string) => {
    const updatedForm = { ...form, heroImage: url };
    setForm(updatedForm);
    await updateSettings(updatedForm);
    addToast({
      title: "Hero Preset Active",
      description: "Updated and published live to storefront.",
      type: "success",
    });
  };

  // Card Aspect Ratio change with auto-save
  const handleSelectRatio = async (ratio: CardAspectRatio) => {
    const updatedForm = { ...form, cardAspectRatio: ratio };
    setForm(updatedForm);
    await updateSettings(updatedForm);
    addToast({
      title: "Card Ratio Updated",
      description: `Product cards now display in ${ratio} ratio live across the site.`,
      type: "success",
    });
  };

  // Grid Columns change with auto-save
  const handleSelectGridCols = async (cols: 2 | 3 | 4) => {
    const updatedForm = { ...form, homeGridCols: cols };
    setForm(updatedForm);
    await updateSettings(updatedForm);
    addToast({
      title: "Grid Columns Updated",
      description: `Desktop showcase set to ${cols} columns per row.`,
      type: "success",
    });
  };

  // Items Showcase Count change with auto-save
  const handleSelectCardsCount = async (count: number) => {
    const updatedForm = { ...form, homeCardsCount: count };
    setForm(updatedForm);
    await updateSettings(updatedForm);
    addToast({
      title: "Showcase Items Updated",
      description: `Displaying up to ${count} pieces per tab on homepage.`,
      type: "success",
    });
  };

  // Announcement Bar toggle with auto-save
  const handleToggleAnnouncement = async (active: boolean) => {
    const updatedForm = { ...form, announcementActive: active };
    setForm(updatedForm);
    await updateSettings(updatedForm);
    addToast({
      title: active ? "Announcement Bar Active" : "Announcement Bar Hidden",
      description: "Storefront top banner updated live.",
      type: "info",
    });
  };

  // Copy URL to clipboard
  const handleCopyUrl = async () => {
    if (!form.heroImage) return;
    try {
      await navigator.clipboard.writeText(form.heroImage);
      setCopied(true);
      addToast({
        title: "Image Link Copied",
        description: "Full URL copied to clipboard.",
        type: "success",
      });
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  // Save manual changes (e.g. text inputs) to Supabase & local cache
  const handleSave = async () => {
    try {
      setIsSaving(true);
      const res = await updateSettings(form);
      if (res.success) {
        addToast({
          title: "Storefront Updated Live",
          description: "All homepage hero photos, copy, card ratios, and layouts are live!",
          type: "success",
        });
      } else {
        addToast({
          title: "Saved Locally & Synced",
          description: "Updated locally across tabs. Execute supabase/site_settings.sql to persist across databases.",
          type: "info",
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  // Reset to default settings
  const handleReset = async () => {
    setForm(DEFAULT_SITE_SETTINGS);
    await updateSettings(DEFAULT_SITE_SETTINGS);
    addToast({
      title: "Reset to Defaults",
      description: "Default brand imagery and layout values restored & published live.",
      type: "info",
    });
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Action Header Banner */}
      <div className="bg-white/85 backdrop-blur-md p-5 sm:p-6 rounded-3xl border border-[#A9714B]/20 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sticky top-16 z-20">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-[#A9714B] font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-[#C9A66B]" />
              <span>Storefront Studio</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-semibold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Real-Time Sync Active</span>
            </div>
          </div>
          <h2 className="font-serif text-2xl text-[#3A2416] font-light">
            Homepage & Hero Studio
          </h2>
          <p className="text-xs text-[#3A2416]/70">
            Changes publish automatically across customer screens and open tabs in real time.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleReset}
            className="flex-1 sm:flex-initial py-2.5 px-4 rounded-xl border border-[#A9714B]/25 bg-white text-xs text-[#7A4A2B] font-semibold hover:bg-[#EBD3BE]/30 flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className={`flex-1 sm:flex-initial py-2.5 px-6 rounded-xl text-xs uppercase tracking-widest font-semibold flex items-center justify-center gap-2 shadow-md transition-all ${
              hasUnsavedChanges
                ? "btn-luxury ring-2 ring-[#A9714B]/40 animate-pulse"
                : "btn-luxury hover:shadow-lg disabled:opacity-75"
            }`}
          >
            {isSaving ? (
              <span>Publishing...</span>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>{hasUnsavedChanges ? "Publish Live Changes *" : "Publish Live Changes"}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Grid: 2 Large Workspaces */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
        {/* Left Column: Hero Banner Studio (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white/85 p-6 rounded-3xl border border-[#A9714B]/20 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-[#A9714B]/15 pb-3">
              <h3 className="font-serif text-xl text-[#3A2416] flex items-center gap-2">
                <Camera className="w-5 h-5 text-[#A9714B]" />
                <span>Hero Banner Photo & Branding</span>
              </h3>
              <span className="text-[11px] text-[#7A4A2B] uppercase tracking-wider font-semibold">
                High-Impact
              </span>
            </div>

            {/* Hero Image Live Preview & Upload */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="block text-xs uppercase font-semibold text-[#7A4A2B]">
                  Hero Showcase Photography
                </label>
                <span className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-medium inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  Live on Homepage
                </span>
              </div>

              {/* Preview Window */}
              <div className="relative aspect-[16/9] sm:aspect-[21/9] w-full rounded-2xl overflow-hidden bg-[#3A2416]/5 border-2 border-[#A9714B]/30 shadow-inner group">
                {form.heroImage ? (
                  <Image
                    src={form.heroImage}
                    alt="Hero banner preview"
                    fill
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    className="object-cover object-center transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full text-xs text-[#3A2416]/60">
                    No image configured
                  </div>
                )}

                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="py-2.5 px-5 rounded-xl bg-white text-[#3A2416] text-xs font-semibold shadow-lg hover:bg-[#F6EDE3] flex items-center gap-2 transition-all transform hover:scale-105"
                  >
                    <UploadCloud className="w-4 h-4 text-[#A9714B]" />
                    <span>Upload New Photo</span>
                  </button>
                </div>
              </div>

              {/* Upload CTA and Actions Bar */}
              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageFileChange}
                  accept="image/*"
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="btn-luxury py-2.5 px-5 rounded-xl text-xs uppercase tracking-wider font-semibold flex items-center justify-center gap-2 disabled:opacity-75 shadow-sm hover:shadow"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>{isUploading ? uploadStatus : "Upload from Device"}</span>
                </button>

                {form.heroImage && (
                  <div className="flex items-center gap-2">
                    <a
                      href={form.heroImage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 sm:flex-initial py-2.5 px-3.5 rounded-xl border border-[#A9714B]/30 bg-white hover:bg-[#EBD3BE]/30 text-xs text-[#7A4A2B] font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                      title="Open full-resolution image in new tab"
                    >
                      <span>View Photo</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="py-2.5 px-3.5 rounded-xl border border-[#A9714B]/30 bg-white hover:bg-[#EBD3BE]/30 text-xs text-[#7A4A2B] font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                      title="Copy full image URL"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-700">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Editable URL Field with Clear Explanation */}
              <div className="bg-[#F6EDE3]/60 rounded-2xl p-3 border border-[#A9714B]/20 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#7A4A2B] font-semibold">
                  <span>Image Source URL</span>
                  <span className="text-[10px] text-[#3A2416]/60 font-normal">
                    {form.heroImage.includes("supabase.co") ? "Supabase Storage (WebP)" : "External Link"}
                  </span>
                </div>

                <div className="relative">
                  <input
                    type="url"
                    value={form.heroImage}
                    onChange={(e) => setForm({ ...form, heroImage: e.target.value })}
                    onBlur={() => updateSettings({ ...form })}
                    placeholder="https://..."
                    className="w-full bg-white border border-[#A9714B]/30 rounded-xl px-3 py-2 text-xs text-[#3A2416] font-mono focus:outline-none focus:border-[#A9714B] focus:ring-1 focus:ring-[#A9714B]/30"
                  />
                </div>

                <p className="text-[10px] text-[#3A2416]/65 leading-relaxed">
                  💡 <strong>Notice about link length:</strong> Supabase cloud storage links are long (~110 characters). Even if the text box appears to stop at <code>/public/</code>, the full file path is completely intact, saved, and active.
                </p>
              </div>

              {/* Quick Presets Carousel */}
              <div className="pt-2">
                <span className="text-[11px] uppercase tracking-wider text-[#7A4A2B] font-medium block mb-2">
                  Atelier Curated Presets (Click to apply live):
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {HERO_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => handleSelectPreset(preset.url)}
                      className={`relative aspect-[4/3] rounded-xl overflow-hidden border-2 text-left p-1.5 transition-all ${
                        form.heroImage === preset.url
                          ? "border-[#A9714B] shadow-sm ring-2 ring-[#A9714B]/40"
                          : "border-transparent opacity-75 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={preset.url}
                        alt={preset.name}
                        fill
                        sizes="120px"
                        className="object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                      <span className="absolute bottom-1.5 left-1.5 text-[9px] text-white font-medium leading-tight">
                        {preset.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Hero Copy Settings */}
            <div className="space-y-4 pt-4 border-t border-[#A9714B]/15">
              <div className="flex items-center justify-between">
                <h4 className="font-serif text-lg text-[#3A2416]">
                  Hero Headlines & Story Copy
                </h4>
                <span className="text-[10px] text-[#7A4A2B] uppercase tracking-wider font-semibold">
                  Storefront Messaging
                </span>
              </div>

              <div>
                <label className="block text-xs uppercase font-semibold text-[#7A4A2B] mb-1">
                  Seasonal Tag / Top Capsule
                </label>
                <input
                  type="text"
                  value={form.heroBadge}
                  onChange={(e) => setForm({ ...form, heroBadge: e.target.value })}
                  className="w-full bg-white border border-[#A9714B]/30 rounded-xl px-3 py-2 text-xs text-[#3A2416] focus:outline-none focus:border-[#A9714B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs uppercase font-semibold text-[#7A4A2B] mb-1">
                    Main Headline
                  </label>
                  <input
                    type="text"
                    value={form.heroTitle}
                    onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
                    className="w-full bg-white border border-[#A9714B]/30 rounded-xl px-3 py-2 text-xs text-[#3A2416] focus:outline-none focus:border-[#A9714B]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase font-semibold text-[#7A4A2B] mb-1">
                    Italic Highlight Word
                  </label>
                  <input
                    type="text"
                    value={form.heroHighlight}
                    onChange={(e) => setForm({ ...form, heroHighlight: e.target.value })}
                    className="w-full bg-white border border-[#A9714B]/30 rounded-xl px-3 py-2 text-xs text-[#3A2416] focus:outline-none focus:border-[#A9714B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase font-semibold text-[#7A4A2B] mb-1">
                  Atelier Subtitle Story
                </label>
                <textarea
                  rows={3}
                  value={form.heroSubtitle}
                  onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
                  className="w-full bg-white border border-[#A9714B]/30 rounded-xl p-3 text-xs text-[#3A2416] focus:outline-none focus:border-[#A9714B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs uppercase font-semibold text-[#7A4A2B] mb-1">
                    Primary CTA Label & Link
                  </label>
                  <input
                    type="text"
                    value={form.heroCtaText}
                    onChange={(e) => setForm({ ...form, heroCtaText: e.target.value })}
                    className="w-full bg-white border border-[#A9714B]/30 rounded-xl px-3 py-2 text-xs text-[#3A2416] mb-1.5 focus:outline-none focus:border-[#A9714B]"
                  />
                  <input
                    type="text"
                    value={form.heroCtaLink}
                    onChange={(e) => setForm({ ...form, heroCtaLink: e.target.value })}
                    className="w-full bg-white/70 border border-[#A9714B]/20 rounded-xl px-3 py-1.5 text-[11px] text-[#7A4A2B] font-mono focus:outline-none focus:border-[#A9714B]"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase font-semibold text-[#7A4A2B] mb-1">
                    Secondary CTA Label & Link
                  </label>
                  <input
                    type="text"
                    value={form.heroSecondaryCtaText}
                    onChange={(e) => setForm({ ...form, heroSecondaryCtaText: e.target.value })}
                    className="w-full bg-white border border-[#A9714B]/30 rounded-xl px-3 py-2 text-xs text-[#3A2416] mb-1.5 focus:outline-none focus:border-[#A9714B]"
                  />
                  <input
                    type="text"
                    value={form.heroSecondaryCtaLink}
                    onChange={(e) => setForm({ ...form, heroSecondaryCtaLink: e.target.value })}
                    className="w-full bg-white/70 border border-[#A9714B]/20 rounded-xl px-3 py-1.5 text-[11px] text-[#7A4A2B] font-mono focus:outline-none focus:border-[#A9714B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase font-semibold text-[#7A4A2B] mb-1">
                  Artisan Floating Badge Highlight
                </label>
                <input
                  type="text"
                  value={form.heroFloatingBadgeText}
                  onChange={(e) => setForm({ ...form, heroFloatingBadgeText: e.target.value })}
                  className="w-full bg-white border border-[#A9714B]/30 rounded-xl px-3 py-2 text-xs text-[#3A2416] focus:outline-none focus:border-[#A9714B]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Card Layout, Aspect Ratios & Store Settings (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Section: Card Aspect Ratio Studio */}
          <div className="bg-white/85 p-6 rounded-3xl border border-[#A9714B]/20 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-[#A9714B]/15 pb-3">
              <h3 className="font-serif text-xl text-[#3A2416] flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#A9714B]" />
                <span>Product Card Aspect Ratio</span>
              </h3>
              <span className="text-[11px] text-[#7A4A2B] uppercase tracking-wider font-semibold">
                Live Layout
              </span>
            </div>

            <p className="text-xs text-[#3A2416]/75">
              Choose how jewelry pieces are proportioned on the homepage and catalog. Auto-applies instantly.
            </p>

            {/* Ratio Selector Cards */}
            <div className="grid grid-cols-2 gap-3">
              {RATIO_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectRatio(opt.id)}
                  className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                    form.cardAspectRatio === opt.id
                      ? "border-[#A9714B] bg-[#EBD3BE]/50 shadow-sm ring-2 ring-[#A9714B]/30"
                      : "border-[#A9714B]/20 bg-white/60 hover:bg-white text-[#3A2416]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-[#3A2416]">{opt.label}</span>
                    {form.cardAspectRatio === opt.id && (
                      <span className="w-5 h-5 rounded-full bg-[#A9714B] text-white flex items-center justify-center text-xs shadow-xs">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>

                  {/* Visual Silhouette Box */}
                  <div className="w-full bg-[#3A2416]/10 rounded-lg p-2 flex items-center justify-center my-1.5">
                    <div
                      className={`w-12 ${opt.ratioClass} bg-[#A9714B]/40 rounded border border-[#A9714B] shadow-2xs`}
                    />
                  </div>

                  <p className="text-[10px] text-[#3A2416]/70 leading-tight mt-1">
                    {opt.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Section: Homepage Grid Columns & Count */}
          <div className="bg-white/85 p-6 rounded-3xl border border-[#A9714B]/20 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-[#A9714B]/15 pb-3">
              <h3 className="font-serif text-xl text-[#3A2416] flex items-center gap-2">
                <LayoutGrid className="w-5 h-5 text-[#A9714B]" />
                <span>Homepage Grid Layout</span>
              </h3>
            </div>

            {/* Columns selector */}
            <div>
              <label className="block text-xs uppercase font-semibold text-[#7A4A2B] mb-2">
                Desktop Columns Per Row
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {([2, 3, 4] as const).map((cols) => (
                  <button
                    key={cols}
                    type="button"
                    onClick={() => handleSelectGridCols(cols)}
                    className={`py-3 px-3 rounded-xl border text-center transition-all ${
                      form.homeGridCols === cols
                        ? "border-[#A9714B] bg-[#3A2416] text-[#F6EDE3] shadow-xs font-semibold"
                        : "border-[#A9714B]/25 bg-white/70 text-[#3A2416] hover:bg-white text-xs"
                    }`}
                  >
                    <span className="text-sm font-serif block">{cols} Cols</span>
                    <span className="text-[10px] opacity-75">
                      {cols === 2 ? "Large & Bold" : cols === 3 ? "Balanced" : "Catalog"}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Cards count selector */}
            <div>
              <label className="block text-xs uppercase font-semibold text-[#7A4A2B] mb-2">
                Pieces to Showcase Per Tab
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[4, 6, 8, 12].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleSelectCardsCount(num)}
                    className={`py-2 px-3 rounded-xl border text-center transition-all ${
                      form.homeCardsCount === num
                        ? "border-[#A9714B] bg-[#A9714B] text-white shadow-xs font-semibold"
                        : "border-[#A9714B]/20 bg-white/70 text-[#3A2416] hover:bg-white text-xs"
                    }`}
                  >
                    {num} Items
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section: Announcement Bar Studio */}
          <div className="bg-white/85 p-6 rounded-3xl border border-[#A9714B]/20 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#A9714B]/15 pb-3">
              <h3 className="font-serif text-xl text-[#3A2416] flex items-center gap-2">
                <Bell className="w-5 h-5 text-[#A9714B]" />
                <span>Top Announcement Bar</span>
              </h3>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.announcementActive}
                  onChange={(e) => handleToggleAnnouncement(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#A9714B]" />
              </label>
            </div>

            <div>
              <label className="block text-xs uppercase font-semibold text-[#7A4A2B] mb-1">
                Notice Message Text
              </label>
              <input
                type="text"
                value={form.announcementText}
                onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
                onBlur={() => updateSettings({ ...form })}
                placeholder="e.g. Diwali Festive Offer: Use code GOLD20 for 20% off..."
                className="w-full bg-white border border-[#A9714B]/30 rounded-xl px-3 py-2 text-xs text-[#3A2416] focus:outline-none focus:border-[#A9714B]"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
