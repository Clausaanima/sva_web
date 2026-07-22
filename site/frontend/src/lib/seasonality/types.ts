import type { SeasonalitySectionId } from "@/lib/seasonality/sections";

export type SeasonalityFlowerLink = {
  label: string;
  href: string;
};

export type SeasonalityPost = {
  id: string;
  title: string;
  excerpt?: string | null;
  body?: string | null;
  image_url: string;
  section: SeasonalitySectionId;
  flower_links: SeasonalityFlowerLink[];
  sort_order: number;
  valid_from?: string | null;
  valid_to?: string | null;
};

export type SeasonalityPostList = {
  items: SeasonalityPost[];
  supply_schedule?: SupplyScheduleDay[];
};

export type SupplyScheduleDay = {
  date: string;
  tags: string[];
};
