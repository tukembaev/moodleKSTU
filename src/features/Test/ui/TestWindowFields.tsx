import { format } from "date-fns";
import { CalendarClock } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { FieldLabel } from "shared/components/FieldLabel";
import { getDateLocale } from "shared/config/i18n/dateLocale";
import { cn } from "shared/lib/utils";
import { Button } from "shared/shadcn/ui/button";
import { Calendar } from "shared/shadcn/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "shared/shadcn/ui/popover";

const HOURS = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, "0"));
const MINUTES = Array.from({ length: 12 }, (_, step) => String(step * 5).padStart(2, "0"));

const minuteOptions = (selected?: string) => {
  if (!selected || MINUTES.includes(selected)) return MINUTES;
  return [...MINUTES, selected].sort();
};

export const toDatetimeLocalValue = (value?: string | Date | null) => {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const fromDatetimeLocalValue = (value: string): string | null => {
  if (!value.trim()) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
};

const parseLocalDateTime = (value: string) => {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

export const testWindowIsValid = (opensAt: string, closesAt: string) => {
  if (!opensAt || !closesAt) return true;
  const open = new Date(opensAt);
  const close = new Date(closesAt);
  if (Number.isNaN(open.getTime()) || Number.isNaN(close.getTime())) return false;
  return close > open;
};

const TimeColumn = ({
  label,
  values,
  selected,
  onSelect,
}: {
  label: string;
  values: string[];
  selected?: string;
  onSelect: (value: string) => void;
}) => {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLButtonElement>("[data-selected='true']")
      ?.scrollIntoView({ block: "center" });
  }, [selected]);

  return (
    <div className="flex w-11 shrink-0 flex-col border-l">
      <span className="border-b py-1.5 text-center text-[11px] text-muted-foreground">
        {label}
      </span>
      <div ref={listRef} className="h-[232px] overflow-y-auto p-1">
        {values.map((item) => {
          const isSelected = item === selected;
          return (
            <button
              key={item}
              type="button"
              data-selected={isSelected}
              className={cn(
                "flex h-7 w-full items-center justify-center rounded-md text-xs",
                isSelected
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-accent hover:text-accent-foreground"
              )}
              onClick={() => onSelect(item)}
            >
              {item}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const withTime = (day: Date, hours: number, minutes: number) => {
  const next = new Date(day);
  next.setHours(hours, minutes, 0, 0);
  return next;
};

const DateTimePicker = ({
  id,
  value,
  onChange,
  disabledBefore,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  disabledBefore?: Date;
}) => {
  const { t, i18n } = useTranslation();
  const locale = getDateLocale(i18n.language);
  const selected = parseLocalDateTime(value);
  const hour = selected ? String(selected.getHours()).padStart(2, "0") : undefined;
  const minute = selected ? String(selected.getMinutes()).padStart(2, "0") : undefined;

  const commit = (next: Date) => onChange(toDatetimeLocalValue(next));

  const selectDay = (day?: Date) => {
    if (!day) return;
    commit(withTime(day, selected?.getHours() ?? 9, selected?.getMinutes() ?? 0));
  };

  const selectHour = (nextHour: string) => {
    const base = selected ?? new Date();
    commit(withTime(base, Number(nextHour), selected?.getMinutes() ?? 0));
  };

  const selectMinute = (nextMinute: string) => {
    const base = selected ?? new Date();
    commit(withTime(base, selected?.getHours() ?? 9, Number(nextMinute)));
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className={cn(
            "w-full justify-start text-left font-normal",
            !selected && "text-muted-foreground"
          )}
        >
          <CalendarClock className="size-4 shrink-0" />
          <span className="truncate">
            {selected
              ? format(selected, "d MMM yyyy, HH:mm", { locale })
              : t("Выберите дату и время")}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-fit p-0" align="start">
        <div className="flex w-max items-stretch">
          <Calendar
            mode="single"
            selected={selected}
            onSelect={selectDay}
            defaultMonth={selected ?? disabledBefore}
            disabled={disabledBefore ? { before: disabledBefore } : undefined}
            className="p-2"
            classNames={{
              months: "flex flex-col",
              month: "flex flex-col gap-2",
              caption: "relative flex items-center justify-center pt-1",
              table: "w-auto border-collapse",
              head_row: "flex",
              row: "mt-1 flex w-auto",
            }}
          />
          <TimeColumn
            label={t("Час")}
            values={HOURS}
            selected={hour}
            onSelect={selectHour}
          />
          <TimeColumn
            label={t("Мин")}
            values={minuteOptions(minute)}
            selected={minute}
            onSelect={selectMinute}
          />
        </div>
        {selected && (
          <div className="flex items-center justify-between border-t px-2 py-1.5">
            <span className="text-xs text-muted-foreground">
              {format(selected, "d MMM yyyy, HH:mm", { locale })}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2"
              onClick={() => onChange("")}
            >
              {t("Очистить")}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};

export const TestWindowFields = ({
  opensAt,
  closesAt,
  onChange,
}: {
  opensAt: string;
  closesAt: string;
  onChange: (next: { opensAt: string; closesAt: string }) => void;
}) => {
  const { t } = useTranslation();
  const invalid = !testWindowIsValid(opensAt, closesAt);
  const openDate = parseLocalDateTime(opensAt);

  return (
    <div className="flex flex-col gap-3 md:col-span-2">
      <div>
        <FieldLabel>{t("Доступность для сдачи")}</FieldLabel>
        <p className="text-xs text-muted-foreground">
          {t(
            "Тест откроется в указанное время и закроется, когда оно истечёт. Пустые поля оставляют открытие и закрытие вручную."
          )}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <FieldLabel htmlFor="test-opens-at">{t("Открытие для сдачи")}</FieldLabel>
          <DateTimePicker
            id="test-opens-at"
            value={opensAt}
            onChange={(opensAtNext) => onChange({ opensAt: opensAtNext, closesAt })}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <FieldLabel htmlFor="test-closes-at">{t("Закрытие сдачи")}</FieldLabel>
          <DateTimePicker
            id="test-closes-at"
            value={closesAt}
            disabledBefore={openDate}
            onChange={(closesAtNext) => onChange({ opensAt, closesAt: closesAtNext })}
          />
        </div>
      </div>
      {invalid && (
        <p className="text-xs text-destructive">
          {t("Время закрытия должно быть позже времени открытия")}
        </p>
      )}
    </div>
  );
};
