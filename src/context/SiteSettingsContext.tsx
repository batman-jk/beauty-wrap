"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/types";

export type CardAspectRatio = "square" | "portrait" | "tall" | "classic";

export interface SiteSettings {
  // Hero Banner Customization
  heroBadge: string;
  heroTitle: string;
  heroHighlight: string;
  heroSubtitle: string;
  heroImage: string;
  heroFloatingBadgeText: string;
  heroCtaText: string;
  heroCtaLink: string;
  heroSecondaryCtaText: string;
  heroSecondaryCtaLink: string;

  // Homepage Card Layout Customization
  cardAspectRatio: CardAspectRatio;
  homeGridCols: 2 | 3 | 4;
  homeCardsCount: number;

  // Announcement Bar
  announcementText: string;
  announcementActive: boolean;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  heroBadge: "Autumn Winter 2026 Atelier",
  heroTitle: "Quiet Luxury for the",
  heroHighlight: "Modern Muse.",
  heroSubtitle:
    "Sculpted in 18K gold vermeil, natural baroque pearls, and warm bronze tones. Designed to sit like liquid light against your skin, effortlessly transitioning from morning light to candlelit evenings.",
  heroImage:
    "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=1000&auto=format&fit=crop",
  heroFloatingBadgeText:
    "Hypoallergenic, water-safe coatings engineered for lifetime elegance.",
  heroCtaText: "Shop The Collection",
  heroCtaLink: "/shop",
  heroSecondaryCtaText: "Discover Bridal & Festive",
  heroSecondaryCtaLink: "/shop?category=Bridal+Sets",

  cardAspectRatio: "square",
  homeGridCols: 4,
  homeCardsCount: 4,

  announcementText: "Complimentary insured shipping on all orders over ₹1,999 • Use code HERLUXE",
  announcementActive: true,
};

const LOCAL_STORAGE_KEY = "her_beauty_wrap_site_settings";
const BROADCAST_CHANNEL_NAME = "her_beauty_wrap_studio_sync";

interface SiteSettingsContextType {
  settings: SiteSettings;
  loading: boolean;
  updateSettings: (newSettings: Partial<SiteSettings>) => Promise<{ success: boolean; error?: string }>;
  refreshSettings: () => Promise<void>;
}

const SiteSettingsContext = createContext<SiteSettingsContextType>({
  settings: DEFAULT_SITE_SETTINGS,
  loading: false,
  updateSettings: async () => ({ success: false }),
  refreshSettings: async () => {},
});

export function SiteSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (cached) {
          return { ...DEFAULT_SITE_SETTINGS, ...JSON.parse(cached) };
        }
      } catch {
        // Fallback to default
      }
    }
    return DEFAULT_SITE_SETTINGS;
  });

  const [loading, setLoading] = useState(false);
  const settingsRef = useRef<SiteSettings>(settings);
  settingsRef.current = settings;

  // Fetch live settings from Supabase
  const fetchLiveSettings = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("site_settings")
        .select("settings")
        .eq("id", "default")
        .maybeSingle();

      if (!error && data && data.settings) {
        const remoteSettings = (typeof data.settings === "object"
          ? data.settings
          : JSON.parse(String(data.settings))) as Partial<SiteSettings>;

        // Check local cache
        let cachedSettings: Partial<SiteSettings> = {};
        if (typeof window !== "undefined") {
          try {
            const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
            if (raw) cachedSettings = JSON.parse(raw);
          } catch {
            // ignore
          }
        }

        const merged: SiteSettings = {
          ...DEFAULT_SITE_SETTINGS,
          ...cachedSettings,
          ...remoteSettings,
        };

        // If local had a custom uploaded heroImage (e.g. Supabase storage or custom URL)
        // and remote still has the default Unsplash placeholder, preserve the custom one!
        if (
          cachedSettings.heroImage &&
          cachedSettings.heroImage !== DEFAULT_SITE_SETTINGS.heroImage &&
          (!remoteSettings.heroImage || remoteSettings.heroImage === DEFAULT_SITE_SETTINGS.heroImage)
        ) {
          merged.heroImage = cachedSettings.heroImage;
          // Sync it back to Supabase in the background
          supabase
            .from("site_settings")
            .upsert(
              {
                id: "default",
                settings: merged as unknown as Json,
                updated_at: new Date().toISOString(),
              },
              { onConflict: "id" }
            )
            .then();
        }

        setSettings(merged);
        if (typeof window !== "undefined") {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
        }
      }
    } catch (err) {
      console.warn("Notice checking live site settings:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Real-time synchronization across browser tabs and Supabase
  useEffect(() => {
    fetchLiveSettings();

    // 1. Cross-tab instant communication via BroadcastChannel
    let bc: BroadcastChannel | null = null;
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      bc.onmessage = (event) => {
        if (event.data?.type === "SETTINGS_UPDATED" && event.data.payload) {
          setSettings(event.data.payload);
        }
      };
    }

    // 2. Storage event fallback for other open tabs
    const handleStorage = (e: StorageEvent) => {
      if (e.key === LOCAL_STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          setSettings((prev) => ({ ...prev, ...parsed }));
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", handleStorage);

    // 3. Supabase Realtime channel
    const channel = supabase
      .channel("site_settings_live_updates")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "site_settings",
        },
        () => {
          fetchLiveSettings();
        }
      )
      .subscribe();

    return () => {
      if (bc) bc.close();
      window.removeEventListener("storage", handleStorage);
      supabase.removeChannel(channel);
    };
  }, [fetchLiveSettings]);

  // Update settings in Supabase & local state & broadcast to all tabs
  const updateSettings = useCallback(
    async (partialSettings: Partial<SiteSettings>) => {
      const merged: SiteSettings = { ...settingsRef.current, ...partialSettings };

      // 1. Optimistic local state update
      setSettings(merged);

      // 2. Local storage persistence
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
        } catch (err) {
          console.warn("Could not save to localStorage:", err);
        }

        // 3. Instant BroadcastChannel dispatch to all other tabs (e.g. Storefront tab)
        if ("BroadcastChannel" in window) {
          try {
            const bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
            bc.postMessage({ type: "SETTINGS_UPDATED", payload: merged });
            bc.close();
          } catch {
            // ignore
          }
        }
      }

      // 4. Remote Supabase persistence
      try {
        const { error } = await supabase.from("site_settings").upsert(
          {
            id: "default",
            settings: merged as unknown as Json,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        );

        if (error) {
          console.warn("Supabase settings update notice:", error.message);
          return { success: false, error: error.message };
        }

        return { success: true };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Unknown error";
        return { success: false, error: message };
      }
    },
    []
  );

  return (
    <SiteSettingsContext.Provider
      value={{
        settings,
        loading,
        updateSettings,
        refreshSettings: fetchLiveSettings,
      }}
    >
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  return useContext(SiteSettingsContext);
}
