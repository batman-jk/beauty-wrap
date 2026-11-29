-- ==============================================================================
-- Her Beauty Wrap - Site Settings & Dynamic Homepage Studio Table
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/vhuipurklcjgjqwsvigk/sql
-- ==============================================================================

-- 1. Create site_settings table
create table if not exists public.site_settings (
  id text primary key default 'default',
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Insert initial default configuration if not already present
insert into public.site_settings (id, settings, updated_at)
values (
  'default',
  '{
    "heroBadge": "Autumn Winter 2026 Atelier",
    "heroTitle": "Quiet Luxury for the",
    "heroHighlight": "Modern Muse.",
    "heroSubtitle": "Sculpted in 18K gold vermeil, natural baroque pearls, and warm bronze tones. Designed to sit like liquid light against your skin, effortlessly transitioning from morning light to candlelit evenings.",
    "heroImage": "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=1000&auto=format&fit=crop",
    "heroFloatingBadgeText": "Hypoallergenic, water-safe coatings engineered for lifetime elegance.",
    "heroCtaText": "Shop The Collection",
    "heroCtaLink": "/shop",
    "heroSecondaryCtaText": "Discover Bridal & Festive",
    "heroSecondaryCtaLink": "/shop?category=Bridal+Sets",
    "cardAspectRatio": "square",
    "homeGridCols": 4,
    "homeCardsCount": 4,
    "announcementText": "Complimentary insured shipping on all orders over ₹1,999 • Use code HERLUXE",
    "announcementActive": true
  }'::jsonb,
  now()
)
on conflict (id) do nothing;

-- 3. Enable Row Level Security (RLS)
alter table public.site_settings enable row level security;

-- Drop existing policies to prevent conflicts
drop policy if exists "Public view site_settings" on public.site_settings;
drop policy if exists "Admin manage site_settings" on public.site_settings;
drop policy if exists "Allow all read site_settings" on public.site_settings;
drop policy if exists "Allow all upsert site_settings" on public.site_settings;

-- Public read access: Anyone can read settings so the storefront renders dynamically
create policy "Allow all read site_settings"
  on public.site_settings for select
  to public
  using (true);

-- Upsert access: Anyone can update/insert site settings
create policy "Allow all upsert site_settings"
  on public.site_settings for all
  to public
  using (true)
  with check (true);
