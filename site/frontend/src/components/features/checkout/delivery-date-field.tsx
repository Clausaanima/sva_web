"use client";

import {
  buildDeliveryDatePresets,
  formatDeliveryDateFull,
  minDeliveryDateIso,
  validateDeliveryDateIso,
} from "@/lib/orders/delivery-date";
import { cn } from "@/lib/utils";

const inputClass =
  "w-full min-h-10 rounded-xl border border-muted-foreground/60 bg-background px-3 py-2 text-sm outline-none focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-ring/40";

type DeliveryDateFieldProps = {
  value: string;
  onChange: (iso: string) => void;
  disabled?: boolean;
  error?: string | null;
};

export function DeliveryDateField({
  value,
  onChange,
  disabled,
  error,
}: DeliveryDateFieldProps) {
  const presets = buildDeliveryDatePresets(5);
  const minDate = minDeliveryDateIso();
  const fullLabel = value ? formatDeliveryDateFull(value) : null;
  const dateValidation = value ? validateDeliveryDateIso(value) : null;
  const inlineError =
    error ?? (dateValidation && !dateValidation.ok ? dateValidation.message : null);

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Доставка возможна начиная с завтрашнего дня
      </p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Быстрый выбор даты">
        {presets.map((preset) => {
          const active = value === preset.iso;
          return (
            <button
              key={preset.iso}
              type="button"
              disabled={disabled}
              data-testid="checkout-date-preset"
              onClick={() => onChange(preset.iso)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-left text-xs transition-colors sm:text-[13px]",
                active
                  ? "border-foreground bg-surface text-foreground"
                  : "border-muted-foreground/60 text-muted-foreground hover:border-foreground hover:text-foreground",
              )}
            >
              <span className="block font-medium">{preset.chipLabel}</span>
              <span className="block capitalize text-muted-foreground">
                {preset.weekday}
              </span>
            </button>
          );
        })}
      </div>
      <div>
        <label htmlFor="delivery-date" className="mb-1 block text-sm text-muted-foreground">
          Или укажите дату в календаре
        </label>
        <input
          id="delivery-date"
          type="date"
          min={minDate}
          className={cn(
            inputClass,
            inlineError && "border-destructive focus-visible:border-destructive",
          )}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(inlineError)}
          aria-describedby={inlineError ? "delivery-date-error" : undefined}
        />
      </div>
      {fullLabel ? (
        <p className="text-sm text-foreground" aria-live="polite">
          Выбрано: <span className="font-medium">{fullLabel}</span>
        </p>
      ) : null}
      {inlineError ? (
        <p id="delivery-date-error" className="text-sm text-destructive" role="alert">
          {inlineError}
        </p>
      ) : null}
    </div>
  );
}
