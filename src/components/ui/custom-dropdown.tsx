import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check, Search, X } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface DropdownOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
  icon?: React.ElementType;
}

export interface CustomDropdownProps {
  value: string;
  onChange: (value: string) => void;
  options: (DropdownOption | string)[];
  placeholder?: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  searchable?: boolean;
  className?: string;
  triggerClassName?: string;
  icon?: React.ElementType;
  error?: string;
  name?: string;
  id?: string;
}

export function CustomDropdown({
  value,
  onChange,
  options,
  placeholder = "Select an option...",
  label,
  required = false,
  disabled = false,
  className,
  triggerClassName,
  icon: LeftIcon,
  error,
  id,
}: CustomDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Normalize options to DropdownOption format
  const normalizedOptions: DropdownOption[] = options.map((opt) =>
    typeof opt === "string" ? { value: opt, label: opt } : opt
  );

  // Selected option label
  const selectedOption = normalizedOptions.find((opt) => opt.value === value);

  const handleSelect = (val: string) => {
    onChange(val);
    setIsOpen(false);
  };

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
            aria-haspopup="listbox"
            aria-expanded={isOpen}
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
            <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
              {LeftIcon && (
                <LeftIcon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    selectedOption ? "text-[#1E1E56]" : "text-slate-500"
                  )}
                />
              )}
              {selectedOption ? (
                <div className="flex items-center gap-2 min-w-0 flex-1 truncate">
                  {selectedOption.icon && (
                    <selectedOption.icon className="h-4 w-4 text-[#1E1E56] shrink-0" />
                  )}
                  <span className="text-xs font-bold text-slate-900 truncate">
                    {selectedOption.label}
                  </span>
                  {selectedOption.badge && (
                    <span className="shrink-0 px-2 py-0.5 rounded text-[10px] font-extrabold bg-slate-100 text-slate-900 border border-slate-300">
                      {selectedOption.badge}
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-xs text-slate-500 font-medium truncate">
                  {placeholder}
                </span>
              )}
            </div>

            <ChevronDown
              className={cn(
                "h-4 w-4 text-slate-600 shrink-0 transition-transform duration-200",
                isOpen && "rotate-180 text-[#1E1E56]"
              )}
            />
          </button>
        </PopoverTrigger>

        {/* Floating Dropdown Panel - Portaled to document.body, cannot be clipped by overflow-hidden */}
        <PopoverContent
          align="start"
          sideOffset={4}
          collisionPadding={8}
          className="w-[var(--radix-popover-trigger-width)] min-w-[220px] max-w-[95vw] p-1.5 z-[9999] bg-white border border-slate-300 shadow-2xl rounded-2xl no-scrollbar"
        >
          {/* Options List with no-scrollbar */}
          <div className="max-h-60 overflow-y-auto space-y-0.5 no-scrollbar p-0.5">
            {normalizedOptions.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-500 font-medium">
                No options available
              </div>
            ) : (
              normalizedOptions.map((opt) => {
                const isSelected = opt.value === value;
                const ItemIcon = opt.icon;

                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSelect(opt.value)}
                    role="option"
                    aria-selected={isSelected}
                    className={cn(
                      "w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-colors duration-100 group cursor-pointer",
                      isSelected
                        ? "bg-[#1E1E56] text-white font-bold shadow-xs"
                        : "text-slate-800 hover:bg-slate-100 hover:text-slate-900 font-medium"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
                      {ItemIcon && (
                        <ItemIcon
                          className={cn(
                            "h-4 w-4 shrink-0 transition-colors",
                            isSelected ? "text-white" : "text-slate-500 group-hover:text-slate-900"
                          )}
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "text-xs truncate block leading-tight",
                              isSelected ? "text-white font-bold" : "text-slate-800 font-semibold"
                            )}
                          >
                            {opt.label}
                          </span>
                          {opt.badge && (
                            <span
                              className={cn(
                                "shrink-0 px-1.5 py-0.2 rounded text-[9.5px] font-extrabold border",
                                isSelected
                                  ? "bg-white/20 text-white border-white/30"
                                  : "bg-slate-100 text-slate-800 border-slate-300"
                              )}
                            >
                              {opt.badge}
                            </span>
                          )}
                        </div>
                        {opt.description && (
                          <p
                            className={cn(
                              "text-[10px] font-normal truncate mt-0.5",
                              isSelected ? "text-slate-200" : "text-slate-500"
                            )}
                          >
                            {opt.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {isSelected && (
                      <Check className="h-4 w-4 text-[#2DD4BF] shrink-0 font-bold" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </PopoverContent>
      </Popover>

      {error && <p className="text-[11px] text-rose-500 font-medium">{error}</p>}
    </div>
  );
}
