import { Suspense } from "react";

import { QualitySurveyView } from "@/components/features/survey/quality-survey-view";
import { LoadingState } from "@/components/feedback/loading-state";

export const metadata = {
  title: "Опрос — SVA Flora",
  description: "Опрос клиентов SVA по качеству цветов и пожеланиям к ассортименту",
};

export default function AnketaPage() {
  return (
    <Suspense
      fallback={
        <LoadingState
          title="Загружаем опрос"
          context="generic"
          className="max-w-none border-0 bg-transparent py-10"
        />
      }
    >
      <QualitySurveyView />
    </Suspense>
  );
}
