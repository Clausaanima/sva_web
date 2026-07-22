import { SeasonalityEditorView } from "@/components/features/admin/seasonality-editor-view";

export default function AdminContentSeasonalityPage() {
  return (
    <SeasonalityEditorView
      fixedSection="season"
      title="Сезонность"
      description="Сезонные подборки и рекомендации на странице «Сезонность»."
      publicHref="/seasonality?section=season"
    />
  );
}
