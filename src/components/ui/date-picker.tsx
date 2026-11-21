import React, { useState, useMemo, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, X, ArrowLeft, Check } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface DarkCalendarProps {
  value?: string | Date;
  onChange?: (dateStr: string) => void;
  onClose?: () => void;
  className?: string;
}

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

const WEEK_DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

export function DarkCalendar({
  value,
  onChange,
  onClose,
  className,
}: DarkCalendarProps) {
  // Parse initial selected date
  const selectedDate = useMemo(() => {
    if (!value) return null;
    const d = typeof value === "string" ? new Date(value) : value;
    return isNaN(d.getTime()) ? null : d;
  }, [value]);

  // Current view year & month
  const [viewDate, setViewDate] = useState<Date>(() => {
    if (selectedDate) return new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
    return new Date();
  });

  // Current view: "days" or "month-year"
  const [viewMode, setViewMode] = useState<"days" | "month-year">("days");

  // Selected year range for the side-wise year list (1970 - 2045)
  const yearsList = useMemo(() => {
    const list: number[] = [];
    for (let y = 1970; y <= 2045; y++) {
      list.push(y);
    }
    return list;
  }, []);

  const yearsRef = useRef<HTMLDivElement>(null);

  // Auto-scroll the year container to the current viewing year when switching to month-year view
  useEffect(() => {
    if (viewMode === "month-year" && yearsRef.current) {
      const activeEl = yearsRef.current.querySelector('[data-active="true"]') as HTMLElement | null;
      if (activeEl) {
        yearsRef.current.scrollTop = activeEl.offsetTop - yearsRef.current.offsetTop - 80;
      }
    }
  }, [viewMode, viewDate]);

  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();

  // Navigation handlers
  const handlePrevMonth = () => {
    setViewDate(new Date(viewYear, viewMonth - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(new Date(viewYear, viewMonth + 1, 1));
  };

  const handleSelectDay = (day: Date) => {
    // Format YYYY-MM-DD
    const y = day.getFullYear();
    const m = String(day.getMonth() + 1).padStart(2, "0");
    const d = String(day.getDate()).padStart(2, "0");
    const dateStr = `${y}-${m}-${d}`;
    onChange?.(dateStr);
    onClose?.();
  };

  const handleSelectMonth = (monthIdx: number) => {
    setViewDate(new Date(viewYear, monthIdx, 1));
  };

  const handleSelectYear = (year: number) => {
    setViewDate(new Date(year, viewMonth, 1));
  };

  // Generate calendar days grid (Monday - Sunday)
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const lastDayOfMonth = new Date(viewYear, viewMonth + 1, 0);

    // Day of week: 0 (Sun) to 6 (Sat). We want 0 (Mon) to 6 (Sun)
    const startDayOfWeek = (firstDayOfMonth.getDay() + 6) % 7;
    const daysInCurrentMonth = lastDayOfMonth.getDate();

    // Previous month days to pad
    const prevMonthLastDate = new Date(viewYear, viewMonth, 0).getDate();
    const days = [];

    // Prepend days from previous month
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const d = prevMonthLastDate - i;
      days.push({
        date: new Date(viewYear, viewMonth - 1, d),
        dayNumber: d,
        isCurrentMonth: false,
      });
    }

    // Current month days
    for (let d = 1; d <= daysInCurrentMonth; d++) {
      days.push({
        date: new Date(viewYear, viewMonth, d),
        dayNumber: d,
        isCurrentMonth: true,
      });
    }

    // Append days from next month to complete the row (multiples of 7)
    const remainder = (7 - (days.length % 7)) % 7;
    for (let d = 1; d <= remainder; d++) {
      days.push({
        date: new Date(viewYear, viewMonth + 1, d),
        dayNumber: d,
        isCurrentMonth: false,
      });
    }

    return days;
  }, [viewYear, viewMonth]);

  // Check if a day is the currently selected date
  const isDaySelected = (day: Date) => {
    if (!selectedDate) return false;
    return (
      day.getFullYear() === selectedDate.getFullYear() &&
      day.getMonth() === selectedDate.getMonth() &&
      day.getDate() === selectedDate.getDate()
    );
  };

  return (
    <div
      className={cn(
        "relative w-[340px] rounded-[28px] bg-[#14141B] text-white p-5 shadow-[0_25px_65px_rgba(0,0,0,0.7)] border border-white/10 select-none overflow-hidden",
        className
      )}
      style={{
        background:
          "radial-gradient(ellipse at 50% 0%, rgba(112, 66, 248, 0.40) 0%, rgba(112, 66, 248, 0.10) 45%, transparent 75%), #14141B",
      }}
    >
      {/* Top illuminated purple pill notch accent matching the image */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-20 h-1.5 bg-[#7042F8] rounded-b-full shadow-[0_2px_14px_rgba(112,66,248,0.95)]" />

      {/* Header: Chevrons & Clickable Month Year Title */}
      <div className="flex items-center justify-between mt-2 mb-5 px-1">
        <button
          type="button"
          onClick={handlePrevMonth}
          className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 active:scale-95 text-neutral-300 hover:text-white flex items-center justify-center transition-all cursor-pointer"
          title="Previous month"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* Clickable Month/Year to toggle the selector view as requested */}
        <button
          type="button"
          onClick={() => setViewMode(viewMode === "days" ? "month-year" : "days")}
          className="group px-3 py-1.5 rounded-xl hover:bg-white/10 transition-all flex items-center gap-1.5 text-base font-bold text-white tracking-tight cursor-pointer"
          title="Click to select month and year"
        >
          <span className="group-hover:text-purple-300 transition-colors">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </span>
          <span className="text-[11px] text-purple-400 font-bold opacity-75 group-hover:opacity-100 transition-opacity">
            {viewMode === "days" ? "▾" : "▴"}
          </span>
        </button>

        <button
          type="button"
          onClick={handleNextMonth}
          className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 active:scale-95 text-neutral-300 hover:text-white flex items-center justify-center transition-all cursor-pointer"
          title="Next month"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* VIEW 1: Standard Days Calendar (Exact match with uploaded screenshot) */}
      {viewMode === "days" ? (
        <div>
          {/* Days of week header */}
          <div className="grid grid-cols-7 gap-1 text-center mb-3">
            {WEEK_DAYS.map((day) => (
              <span
                key={day}
                className="text-[10px] font-bold tracking-widest text-neutral-400 py-1"
              >
                {day}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-y-2 text-center items-center">
            {calendarDays.map((item, idx) => {
              const selected = isDaySelected(item.date);
              return (
                <div key={idx} className="flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => handleSelectDay(item.date)}
                    className={cn(
                      "w-9 h-9 rounded-full text-xs font-semibold flex items-center justify-center transition-all cursor-pointer",
                      selected
                        ? "bg-[#7042F8] text-white font-bold shadow-[0_4px_16px_rgba(112,66,248,0.75)] scale-105"
                        : item.isCurrentMonth
                        ? "text-white hover:bg-white/10"
                        : "text-neutral-500 hover:text-neutral-300 hover:bg-white/5"
                    )}
                  >
                    {item.dayNumber}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* VIEW 2: Side-wise Month & Year Selector */
        <div className="animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10 text-xs font-bold text-neutral-300">
            <span className="flex items-center gap-1.5 text-purple-300">
              <span>All Months</span>
            </span>
            <span className="flex items-center gap-1.5 text-purple-300">
              <span>All Years</span>
            </span>
          </div>

          <div className="grid grid-cols-12 gap-3 h-[240px]">
            {/* Left section: All 12 Months */}
            <div className="col-span-7 grid grid-cols-3 gap-1.5 p-1 content-start overflow-y-auto">
              {MONTH_NAMES.map((name, idx) => {
                const isCurrentMonth = viewMonth === idx;
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => handleSelectMonth(idx)}
                    className={cn(
                      "h-9 rounded-xl text-xs font-semibold transition-all flex items-center justify-center cursor-pointer",
                      isCurrentMonth
                        ? "bg-[#7042F8] text-white font-bold shadow-[0_2px_12px_rgba(112,66,248,0.7)]"
                        : "text-neutral-300 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    {name}
                  </button>
                );
              })}
            </div>

            {/* Right section: Side-wise All Years (Scrollable) */}
            <div
              ref={yearsRef}
              className="col-span-5 h-full overflow-y-auto space-y-1 pr-1 border-l border-white/10 pl-2"
              style={{ scrollbarWidth: "thin" }}
            >
              {yearsList.map((yr) => {
                const isCurrentYear = viewYear === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    data-active={isCurrentYear ? "true" : "false"}
                    onClick={() => handleSelectYear(yr)}
                    className={cn(
                      "w-full h-8 rounded-xl text-xs font-semibold transition-all flex items-center justify-center cursor-pointer",
                      isCurrentYear
                        ? "bg-[#7042F8] text-white font-bold shadow-[0_2px_12px_rgba(112,66,248,0.7)]"
                        : "text-neutral-300 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    {yr}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Confirm & Return to Days Button */}
          <div className="pt-3 mt-2 border-t border-white/10 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewMode("days")}
              className="text-xs text-neutral-400 hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode("days")}
              className="px-4 py-1.5 rounded-xl bg-[#7042F8] hover:bg-[#5f33dc] active:scale-95 text-white text-xs font-bold transition-all shadow-[0_2px_10px_rgba(112,66,248,0.5)] flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>View Days</span>
            </button>
          </div>
        </div>
      )}

      {/* Quick Today & Clear Footer */}
      <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-neutral-400">
        <button
          type="button"
          onClick={() => {
            const today = new Date();
            setViewDate(new Date(today.getFullYear(), today.getMonth(), 1));
            handleSelectDay(today);
          }}
          className="hover:text-purple-400 font-semibold transition-colors cursor-pointer"
        >
          Today
        </button>

        {value && (
          <button
            type="button"
            onClick={() => {
              onChange?.("");
              onClose?.();
            }}
            className="hover:text-rose-400 font-semibold transition-colors cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// Full DatePicker Input Component with Floating Dark Calendar Popover
// ----------------------------------------------------------------------------

export interface DatePickerProps {
  value?: string;
  onChange?: (val: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  align?: "start" | "center" | "end";
  required?: boolean;
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Select date...",
  disabled = false,
  className,
  align = "start",
}: DatePickerProps) {
  const [open, setOpen] = useState(false);

  // Format value for display: e.g. "Feb 20, 2026"
  const displayLabel = useMemo(() => {
    if (!value) return "";
    const parsed = new Date(value);
    if (isNaN(parsed.getTime())) return value;
    const m = MONTH_NAMES[parsed.getMonth()];
    const d = parsed.getDate();
    const y = parsed.getFullYear();
    return `${m} ${d}, ${y}`;
  }, [value]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={cn(
            "flex h-10 w-full items-center justify-between rounded-xl border border-slate-300 bg-white px-3.5 py-1 text-xs text-slate-800 font-semibold shadow-xs hover:border-[#191971] focus:outline-none focus:ring-1 focus:ring-[#191971] disabled:cursor-not-allowed disabled:opacity-50 transition-all cursor-pointer",
            !value && "text-slate-400 font-normal",
            className
          )}
        >
          <div className="flex items-center gap-2 truncate">
            <CalendarIcon className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{displayLabel || placeholder}</span>
          </div>

          {value && !disabled ? (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onChange?.("");
              }}
              className="h-4 w-4 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-3 w-3" />
            </span>
          ) : null}
        </button>
      </PopoverTrigger>

      <PopoverContent
        align={align}
        sideOffset={6}
        className="p-0 border-0 bg-transparent shadow-none"
      >
        <DarkCalendar
          value={value}
          onChange={(newDate) => {
            onChange?.(newDate);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
}
