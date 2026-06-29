export type HomeBanner = {
  id: string;
  title: string;
  subtitle: string | null;
  image_url: string;
  link_url: string | null;
  sort_order: number;
};

export type HomeBannerList = {
  items: HomeBanner[];
};
