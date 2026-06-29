export type FittingRoomItem = {
  id: string;
  productId: string;
  productName: string;
  imageUrl?: string | null;
  colorName?: string | null;
  country?: string | null;
  variantLabel?: string | null;
  growthCm?: number | null;
  /** 0.6–1.4 относительный масштаб на столе */
  scale: number;
  zIndex: number;
  /** blob: URL после локального вырезания фона (браузер) */
  cutoutUrl?: string | null;
};
