import React, { useState, useRef, useEffect } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  X,
  RotateCcw,
} from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface CustomDatePickerProps {
  value?: string; // Format: "YYYY-MM-DD"
  onChange: (dateStr: string) => void;
  placeholder?: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  minDate?: string;
  maxDate?: string;
  className?: string;
  triggerClassName?: string;
  error?: string;
  id?: string;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const DAY_NAMES = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function formatDisplayDate(dateStr?: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (isNaN(year) || isNaN(month) || isNaN(day)) return dateStr;

  const d = new Date(year, month, day);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function CustomDatePicker({
  value,
  onChange,
  placeholder = "DD/MM/YYYY",
  label,
  required = false,
  disabled = false,
  minDate,
  maxDate,
  className,
  triggerClassName,
  error,
  id,
}: CustomDatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMonthOpen, setIsMonthOpen] = useState(false);
  const [isYearOpen, setIsYearOpen] = useState(false);

  // Initialize view date based on value or today
  const initialDate = value ? new Date(value) : new Date();
  const validInitialDate = isNaN(initialDate.getTime()) ? new Date() : initialDate;

  const [viewYear, setViewYear] = useState(validInitialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(validInitialDate.getMonth());

  // Close inner dropdowns when popover closes
  useEffect(() => {
    if (!isOpen) {
      setIsMonthOpen(false);
      setIsYearOpen(false);
    }
  }, [isOpen]);

  // Keep view aligned when value changes externally
  useEffect(() => {
    if (value) {
      const parsed = new Date(value);
      if (!isNaN(parsed.getTime())) {
        setViewYear(parsed.getFullYear());
        setViewMonth(parsed.getMonth());
      }
    }
  }, [value]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    const formattedMonth = String(viewMonth + 1).padStart(2, "0");
    const formattedDay = String(day).padStart(2, "0");
    const dateStr = `${viewYear}-${formattedMonth}-${formattedDay}`;
    onChange(dateStr);
    setIsOpen(false);
  };

  const handleSetToday = () => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    onChange(todayStr);
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("");
  };

  // Generate days in month grid
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();

  // Today comparison
  const today = new Date();
  const isCurrentMonth =
    today.getFullYear() === viewYear && today.getMonth() === viewMonth;
  const todayDay = today.getDate();

  // Selected date comparison
  const selectedDate = value ? new Date(value) : null;
  const isSelectedMonth =
    selectedDate &&
    !isNaN(selectedDate.getTime()) &&
    selectedDate.getFullYear() === viewYear &&
    selectedDate.getMonth() === viewMonth;
  const selectedDay = isSelectedMonth ? selectedDate?.getDate() : null;

  // Year select options (span from 1950 to current year + 10)
  const currentYear = new Date().getFullYear();
  const yearOptions: number[] = [];
  for (let y = currentYear + 5; y >= 1960; y--) {
    yearOptions.push(y);
  }

  return (
    <div className={cn("space-y-1.5 w-full", className)}>
      {label && (
        <label
          htmlFor={id}
          className="text-xs font-bold text-slate-900 flex items-center justify-between"
        >
          <span>
            {label}
            {required && <span className="text-rose-500 ml-0.5">*</span>}
          </span>
        </label>
      )}

      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            id={id}
            disabled={disabled}
            className={cn(
              "w-full h-10 px-3.5 rounded-xl border bg-white flex items-center justify-between text-left transition-all duration-150 focus:outline-none cursor-pointer",
              isOpen
                ? "border-[#1E1E56] ring-2 ring-[#1E1E56]/15 shadow-sm"
                : "border-slate-300 hover:border-slate-400 shadow-2xs",
              error && "border-rose-400 ring-2 ring-rose-100",
              disabled && "bg-slate-50 text-slate-400 cursor-not-allowed border-slate-200",
              triggerClassName
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1 truncate">
              <CalendarIcon
                className={cn(
                  "h-4 w-4 shrink-0 transition-colors",
                  value ? "text-[#1E1E56]" : "text-slate-500"
                )}
              />
              {value ? (
                <span className="text-xs font-bold text-slate-900 truncate">
                  {formatDisplayDate(value)}
                </span>
              ) : (
                <span className="text-xs text-slate-500 font-medium truncate">
                  {placeholder}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {value && !disabled && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={handleClear}
                  title="Clear date"
                  className="h-5 w-5 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </span>
              )}
            </div>
          </button>
        </PopoverTrigger>

        {/* Floating Calendar Popover - Portaled to document.body, cannot be clipped by overflow-hidden */}
        <PopoverContent
          align="start"
          sideOffset={4}
          collisionPadding={8}
          className="w-72 p-3.5 z-[9999] bg-white border border-slate-300 shadow-2xl rounded-2xl select-none no-scrollbar"
        >
          {/* Header: Month & Year Controls */}
          <div className="flex items-center justify-between gap-1 mb-3">
            <button
              type="button"
              onClick={handlePrevMonth}
              title="Previous month"
              className="h-7 w-7 rounded-lg border border-slate-300 flex items-center justify-center text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1.5 relative">
              {/* Customized Month Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setIsMonthOpen((prev) => !prev);
                    setIsYearOpen(false);
                  }}
                  className="h-7 px-2.5 text-xs font-bold text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg flex items-center gap-1.5 focus:outline-none focus:border-[#1E1E56] cursor-pointer shadow-2xs"
                >
                  <span>{MONTH_NAMES[viewMonth]}</span>
                  <ChevronDown className="h-3 w-3 text-slate-500" />
                </button>

                {isMonthOpen && (
                  <div className="absolute left-0 top-8 z-[10000] w-36 max-h-48 overflow-y-auto rounded-xl border border-slate-300 bg-white p-1 shadow-2xl no-scrollbar animate-in fade-in zoom-in-95">
                    {MONTH_NAMES.map((name, idx) => {
                      const isSelected = viewMonth === idx;
                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => {
                            setViewMonth(idx);
                            setIsMonthOpen(false);
                          }}
                          className={cn(
                            "w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer",
                            isSelected
                              ? "bg-[#1E1E56] text-white font-bold shadow-xs"
                              : "text-slate-800 hover:bg-[#E5E9F6] hover:text-[#1E1E56]"
                          )}
                        >
                          <span>{name}</span>
                          {isSelected && <Check className="h-3 w-3 text-[#2DD4BF]" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Customized Year Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setIsYearOpen((prev) => !prev);
                    setIsMonthOpen(false);
                  }}
                  className="h-7 px-2 text-xs font-bold text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg flex items-center gap-1.5 focus:outline-none focus:border-[#1E1E56] cursor-pointer shadow-2xs"
                >
                  <span>{viewYear}</span>
                  <ChevronDown className="h-3 w-3 text-slate-500" />
                </button>

                {isYearOpen && (
                  <div className="absolute right-0 top-8 z-[10000] w-28 max-h-48 overflow-y-auto rounded-xl border border-slate-300 bg-white p-1 shadow-2xl no-scrollbar animate-in fade-in zoom-in-95">
                    {yearOptions.map((y) => {
                      const isSelected = viewYear === y;
                      return (
                        <button
                          key={y}
                          type="button"
                          onClick={() => {
                            setViewYear(y);
                            setIsYearOpen(false);
                          }}
                          className={cn(
                            "w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer",
                            isSelected
                              ? "bg-[#1E1E56] text-white font-bold shadow-xs"
                              : "text-slate-800 hover:bg-[#E5E9F6] hover:text-[#1E1E56]"
                          )}
                        >
                          <span>{y}</span>
                          {isSelected && <Check className="h-3 w-3 text-[#2DD4BF]" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              title="Next month"
              className="h-7 w-7 rounded-lg border border-slate-300 flex items-center justify-center text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Days of Week Header */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {DAY_NAMES.map((d) => (
              <span
                key={d}
                className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider py-1"
              >
                {d}
              </span>
            ))}
          </div>

          {/* Calendar Days Grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {/* Empty leading padding days */}
            {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-8 w-8" />
            ))}

            {/* Day cells */}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNumber = idx + 1;
              const isSelected = selectedDay === dayNumber;
              const isToday = isCurrentMonth && todayDay === dayNumber;

              return (
                <button
                  key={dayNumber}
                  type="button"
                  onClick={() => handleSelectDay(dayNumber)}
                  className={cn(
                    "h-8 w-8 rounded-xl text-xs font-bold transition-all duration-150 flex items-center justify-center relative cursor-pointer",
                    isSelected
                      ? "bg-[#1E1E56] text-white shadow-xs scale-105"
                      : isToday
                      ? "text-[#1E1E56] bg-slate-100 font-extrabold ring-1 ring-[#1E1E56]"
                      : "text-slate-800 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  <span>{dayNumber}</span>
                  {isSelected && (
                    <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#2DD4BF]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Bottom Actions Bar */}
          <div className="flex items-center justify-between pt-3 mt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={handleSetToday}
              className="text-[11px] font-bold text-[#1E1E56] hover:text-[#16A6A1] transition-colors flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Today</span>
            </button>

            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setIsOpen(false);
                }}
                className="text-[11px] font-bold text-slate-700 hover:text-rose-600 transition-colors cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </PopoverContent>
      </Popover>

      {error && <p className="text-[11px] text-rose-500 font-medium">{error}</p>}
    </div>
  );
}
