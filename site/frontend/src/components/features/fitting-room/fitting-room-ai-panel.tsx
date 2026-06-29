"use client";



import { useEffect, useState } from "react";



import { Button } from "@/components/ui/button";

import {
  buildVisualizePayload,
  fetchAiHarmony,
  fetchAiStatus,
  fetchAiVisualize,
  type FittingAiStatus,
} from "@/lib/fitting-room/ai-api";

import {

  removeBackgroundLocal,

  type RemoveBgProgress,

} from "@/lib/fitting-room/ai-remove-bg";

import type { FittingRoomItem } from "@/lib/fitting-room/types";

import { useFittingRoomStore } from "@/stores/fitting-room";

import { cn } from "@/lib/utils";



type Props = {

  items: FittingRoomItem[];

};



function sourceLabel(source: string, model: string | null): string {

  if (source === "gigachat") return `GigaChat (${model ?? "GigaChat"})`;

  if (source === "ollama") return `Ollama (${model})`;

  if (source === "rules") return "Встроенные правила";

  return source;

}



export function FittingRoomAiPanel({ items }: Props) {

  const setCutout = useFittingRoomStore((s) => s.setCutout);

  const clearCutouts = useFittingRoomStore((s) => s.clearCutouts);



  const [aiStatus, setAiStatus] = useState<FittingAiStatus | null>(null);

  const [bgBusy, setBgBusy] = useState(false);

  const [bgProgress, setBgProgress] = useState<RemoveBgProgress | null>(null);

  const [aiNotes, setAiNotes] = useState<string[] | null>(null);

  const [aiSource, setAiSource] = useState<string | null>(null);

  const [harmonyBusy, setHarmonyBusy] = useState(false);

  const [visualBusy, setVisualBusy] = useState(false);

  const [sketchUrl, setSketchUrl] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);



  useEffect(() => {

    fetchAiStatus()

      .then(setAiStatus)

      .catch(() =>

        setAiStatus(null),

      );

  }, []);



  async function runLocalCutout() {

    if (items.length === 0) return;

    setError(null);

    setBgBusy(true);

    setBgProgress({ done: 0, total: items.length });

    try {

      for (let i = 0; i < items.length; i++) {

        const item = items[i];

        setBgProgress({

          done: i,

          total: items.length,

          label: item.productName,

        });

        const cutout = await removeBackgroundLocal(item.imageUrl, setBgProgress);

        if (cutout) setCutout(item.id, cutout);

      }

      setBgProgress({ done: items.length, total: items.length, label: "Готово" });

    } catch {

      setError(

        "Не удалось вырезать фон. Попробуйте снова или используйте обычный режим стола.",

      );

    } finally {

      setBgBusy(false);

    }

  }



  async function runHarmonyAdvice() {

    if (items.length === 0) return;

    setError(null);

    setHarmonyBusy(true);

    try {

      const result = await fetchAiHarmony(

        items.map((i) => ({

          product_name: i.productName,

          color_name: i.colorName,

          variant_label: i.variantLabel,

        })),

      );

      setAiNotes(result.notes);

      setAiSource(sourceLabel(result.source, result.model));

    } catch {

      setError("Не удалось получить совет. Проверьте GIGACHAT_CREDENTIALS в backend .env.");

    } finally {

      setHarmonyBusy(false);

    }

  }



  async function runBouquetSketch() {

    if (items.length === 0) return;

    setError(null);

    setVisualBusy(true);

    setSketchUrl(null);

    try {

      const result = await fetchAiVisualize(await buildVisualizePayload(items));

      if (result.image_data_url) {

        setSketchUrl(result.image_data_url);

      } else {

        setError(result.hint);

      }

    } catch {

      setError("Эскиз не создан. Проверьте GIGACHAT_CREDENTIALS в backend .env.");

    } finally {

      setVisualBusy(false);

    }

  }



  const hasCutouts = items.some((i) => i.cutoutUrl);



  return (

    <div className="rounded-xl border border-dashed border-primary/40 bg-primary/5 p-3 space-y-3">

      <h2 className="text-sm font-medium">AI-помощник</h2>



      <div className="space-y-2 text-xs text-muted-foreground leading-relaxed">

        <p>

          <strong className="text-foreground">В браузере</strong> — вырезание фона (бесплатно,

          без ключей).

        </p>

        <p>

          <strong className="text-foreground">GigaChat</strong> — совет по сочетанию (

          <a

            href="https://developers.sber.ru/studio"

            className="underline"

            target="_blank"

            rel="noopener noreferrer"

          >

            developers.sber.ru

          </a>

          , Freemium ~1M токенов/год).

        </p>

        <p>

          <strong className="text-foreground">GigaChat text2image</strong> — вазы в ряд по
          фото и названиям из каталога (оттенки не менять; после «вырезать фон» — точнее).

        </p>

      </div>



      {aiStatus && (

        <ul className="text-xs space-y-1">

          {[aiStatus.gigachat, aiStatus.bouquet_sketch].map((p) => (

            <li

              key={p.hint.slice(0, 24)}

              className={cn(

                "rounded-lg px-2 py-1.5",

                p.available

                  ? "bg-green-500/10 text-green-800 dark:text-green-300"

                  : "bg-muted text-muted-foreground",

              )}

            >

              {p.hint}

            </li>

          ))}

        </ul>

      )}



      {error && <p className="text-xs text-destructive">{error}</p>}



      <div className="flex flex-wrap gap-2">

        <Button

          type="button"

          size="sm"

          disabled={bgBusy || items.length === 0}

          onClick={runLocalCutout}

        >

          {bgBusy ? "Вырезаем фон…" : "AI: вырезать фон (локально)"}

        </Button>

        {hasCutouts && (

          <Button type="button" size="sm" variant="outline" onClick={clearCutouts}>

            Сбросить вырезку

          </Button>

        )}

        <Button

          type="button"

          size="sm"

          variant="outline"

          disabled={harmonyBusy || items.length === 0}

          onClick={runHarmonyAdvice}

        >

          {harmonyBusy ? "Думаем…" : "AI: совет по сочетанию"}

        </Button>

        <Button

          type="button"

          size="sm"

          variant="outline"

          disabled={visualBusy || items.length === 0}

          onClick={runBouquetSketch}

        >

          {visualBusy ? "Расставляем в вазах…" : "AI: расстановка в вазах"}

        </Button>

      </div>



      {bgProgress && bgBusy && (

        <p className="text-[10px] text-muted-foreground">

          {bgProgress.label ?? "…"} ({bgProgress.done}/{bgProgress.total})

        </p>

      )}



      {aiNotes && aiNotes.length > 0 && (

        <div className="rounded-lg border bg-background p-2 space-y-1">

          {aiSource && (

            <p className="text-[10px] text-muted-foreground">Источник: {aiSource}</p>

          )}

          {aiNotes.map((n, idx) => (

            <p key={idx} className="text-xs leading-relaxed whitespace-pre-wrap">

              {n}

            </p>

          ))}

        </div>

      )}



      {sketchUrl && (

        <div className="rounded-lg border bg-background p-2 space-y-1">

          <p className="text-[10px] text-muted-foreground">

            Расстановка в вазах — ориентир, не фото поставки

          </p>

          {/* eslint-disable-next-line @next/next/no-img-element */}

          <img

            src={sketchUrl}

            alt="Расстановка срезок в одинаковых вазах"

            className="w-full max-h-64 object-contain rounded-md"

          />

        </div>

      )}

    </div>

  );

}

