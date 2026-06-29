import type { components } from "@/lib/api/generated/schema";

export type CatalogProduct = components["schemas"]["Product"] & {
  id: string;
  link_id: string;
  name: string;
  price_rub: number;
  stock_quantity: number;
  pack_quantity?: number;
  pack_type?: string | null;
  in_transit?: boolean;
  category_id?: string;
  category_name?: string | null;
  color_name?: string | null;
  country?: string | null;
  available_growths?: number[];
  available_sizes?: string[];
  available_weights?: number[];
  is_hit?: boolean;
  is_new?: boolean;
  description?: string | null;
  image_url?: string | null;
};

export type ProductVariant = {
  link_id: string;
  growth_cm?: number | null;
  size?: string | null;
  weight_g?: number | null;
  price_rub: number;
  stock_quantity: number;
  pack_quantity?: number;
  pack_type?: string | null;
  in_transit?: boolean;
  expected_arrival_date?: string | null;
  max_preorder_quantity?: number | null;
};
