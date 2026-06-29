import { getApiBaseUrl } from "@/lib/api/env";

import { catalogImageSrc } from "@/lib/catalog/image-url";



export type AiProviderStatus = {

  available: boolean;

  model?: string | null;

  hint: string;

};



export type FittingAiStatus = {

  gigachat: AiProviderStatus;

  bouquet_sketch: AiProviderStatus;

  browser_cutout: AiProviderStatus;

};



export type HarmonyAiResult = {

  source: "gigachat" | "ollama" | "rules" | string;

  notes: string[];

  model: string | null;

};



export type VisualizeAiResult = {

  source: string;

  image_data_url: string | null;

  hint: string;

};



export type VisualizeItemPayload = {

  product_name: string;

  color_name?: string | null;

  variant_label?: string | null;

  image_url?: string | null;

};



export async function fetchAiStatus(): Promise<FittingAiStatus> {

  const res = await fetch(`${getApiBaseUrl()}/api/v1/fitting-room/ai/status`, {

    headers: { "X-Request-ID": crypto.randomUUID() },

  });

  if (!res.ok) {

    throw new Error("Не удалось проверить AI-сервисы");

  }

  return res.json() as Promise<FittingAiStatus>;

}



export async function fetchAiHarmony(

  items: { product_name: string; color_name?: string | null; variant_label?: string | null }[],

): Promise<HarmonyAiResult> {

  const res = await fetch(`${getApiBaseUrl()}/api/v1/fitting-room/ai/harmony`, {

    method: "POST",

    headers: {

      "Content-Type": "application/json",

      "X-Request-ID": crypto.randomUUID(),

    },

    body: JSON.stringify({ items }),

  });

  if (!res.ok) {

    throw new Error("Не удалось получить AI-совет");

  }

  return res.json() as Promise<HarmonyAiResult>;

}



export async function fetchAiVisualize(items: VisualizeItemPayload[]): Promise<VisualizeAiResult> {

  const res = await fetch(`${getApiBaseUrl()}/api/v1/fitting-room/ai/visualize`, {

    method: "POST",

    headers: {

      "Content-Type": "application/json",

      "X-Request-ID": crypto.randomUUID(),

    },

    body: JSON.stringify({ items }),

  });

  if (!res.ok) {

    throw new Error("Не удалось сгенерировать расстановку");

  }

  return res.json() as Promise<VisualizeAiResult>;

}



async function blobUrlToDataUrl(blobUrl: string): Promise<string> {
  const res = await fetch(blobUrl);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Не удалось прочитать вырезку"));
    reader.readAsDataURL(blob);
  });
}

/** Позиции для visualize: точные названия/гаммы + фото каталога или вырезка. */
export async function buildVisualizePayload(
  items: {
    productName: string;
    colorName?: string | null;
    variantLabel?: string | null;
    imageUrl?: string | null;
    cutoutUrl?: string | null;
  }[],
): Promise<VisualizeItemPayload[]> {
  return Promise.all(
    items.map(async (i) => {
      let image_url: string | null | undefined;
      if (i.cutoutUrl?.startsWith("blob:")) {
        image_url = await blobUrlToDataUrl(i.cutoutUrl);
      } else if (i.cutoutUrl?.startsWith("data:")) {
        image_url = i.cutoutUrl;
      } else {
        image_url = catalogImageSrc(i.imageUrl) ?? i.imageUrl ?? null;
      }
      return {
        product_name: i.productName,
        color_name: i.colorName,
        variant_label: i.variantLabel,
        image_url: image_url ?? null,
      };
    }),
  );
}


