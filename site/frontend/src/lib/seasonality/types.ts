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
  flower_links: SeasonalityFlowerLink[];
  sort_order: number;
};

export type SeasonalityPostList = {
  items: SeasonalityPost[];
};
