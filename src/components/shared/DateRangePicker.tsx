"use client";

import { useState } from "react";
import {
  format,
  startOfDay,
  endOfDay,
  startOfMonth,
  endOfMonth,
  subDays,
  subMonths,
} from "date-fns";
import { id } from "date-fns/locale";
import { Calendar as CalendarIcon, X } from "lucide-react";
import type { DateRange as DayPickerDateRange } from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { DateRange } from "@/types/app";

interface DateRangePickerProps {
  value?: DateRange;
  onChange: (range: DateRange | undefined) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

interface QuickPreset {
  label: string;
  getValue: () => DateRange;
}

const QUICK_PRESETS: QuickPreset[] = [
  {
    label: "Hari Ini",
    getValue: () => ({
      from: startOfDay(new Date()),
      to: endOfDay(new Date()),
    }),
  },
  {
    label: "7 Hari Terakhir",
    getValue: () => ({
      from: startOfDay(subDays(new Date(), 6)),
      to: endOfDay(new Date()),
    }),
  },
  {
    label: "Bulan Ini",
    getValue: () => ({
      from: startOfMonth(new Date()),
      to: endOfMonth(new Date()),
    }),
  },
  {
    label: "Bulan Lalu",
    getValue: () => {
      const lastMonth = subMonths(new Date(), 1);
      return {
        from: startOfMonth(lastMonth),
        to: endOfMonth(lastMonth),
      };
    },
  },
];

export function DateRangePicker({
  value,
  onChange,
  placeholder = "Pilih rentang tanggal",
  className,
  disabled = false,
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);

  // ── Display label ────────────────────────────────────────────────────────────
  const displayText = value
    ? `${format(value.from, "dd MMM yyyy", { locale: id })} – ${format(
        value.to,
        "dd MMM yyyy",
        { locale: id },
      )}`
    : placeholder;

  // ── Handlers ─────────────────────────────────────────────────────────────────
  const handleCalendarSelect = (range: DayPickerDateRange | undefined) => {
    if (!range?.from) {
      onChange(undefined);
      return;
    }

    if (range.from && range.to) {
      onChange({ from: range.from, to: range.to });
      // Close only when both ends are selected
      setOpen(false);
    } else {
      // Single date selected — keep open for second date pick
      onChange({ from: range.from, to: range.from });
    }
  };

  const handlePreset = (preset: QuickPreset) => {
    onChange(preset.getValue());
    setOpen(false);
  };

  const handleClear = () => {
    onChange(undefined);
    setOpen(false);
  };

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          className={cn(
            "justify-start gap-2 font-normal",
            !value && "text-muted-foreground",
            className,
          )}
        >
          <CalendarIcon className="h-4 w-4 shrink-0" />
          <span className="truncate">{displayText}</span>
          {value && (
            <span
              role="button"
              aria-label="Hapus rentang tanggal"
              tabIndex={0}
              className="ml-auto flex h-4 w-4 shrink-0 items-center justify-center rounded-full hover:bg-muted-foreground/20 transition-colors"
              onClick={(e) => {
                e.stopPropagation();
                onChange(undefined);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.stopPropagation();
                  onChange(undefined);
                }
              }}
            >
              <X className="h-3 w-3" />
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-auto p-0" align="start" sideOffset={8}>
        <div className="flex flex-col sm:flex-row">
          {/* ── Quick presets panel ── */}
          <div className="flex flex-col gap-0.5 p-3 sm:border-r">
            <p className="mb-1 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Cepat
            </p>

            {QUICK_PRESETS.map((preset) => (
              <Button
                key={preset.label}
                variant="ghost"
                size="sm"
                className="justify-start text-sm font-normal"
                onClick={() => handlePreset(preset)}
              >
                {preset.label}
              </Button>
            ))}

            <Separator className="my-1" />

            <Button
              variant="ghost"
              size="sm"
              className="justify-start gap-1.5 text-sm font-normal text-muted-foreground"
              onClick={handleClear}
            >
              <X className="h-3.5 w-3.5" />
              Hapus
            </Button>
          </div>

          {/* ── Calendar ── */}
          <Calendar
            mode="range"
            selected={value ? { from: value.from, to: value.to } : undefined}
            onSelect={handleCalendarSelect}
            numberOfMonths={2}
            locale={id}
            className="p-3"
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
