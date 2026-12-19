import React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CustomCheckboxProps {
  checked: boolean;
  onChange?: (checked: boolean) => void;
  onCheckedChange?: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  boxClassName?: string;
  id?: string;
  name?: string;
}

export function CustomCheckbox({
  checked,
  onChange,
  onCheckedChange,
  label,
  description,
  disabled = false,
  className,
  boxClassName,
  id,
}: CustomCheckboxProps) {
  const toggle = () => {
    if (!disabled) {
      const next = !checked;
      onChange?.(next);
      onCheckedChange?.(next);
    }
  };

  const handleClick = () => {
    toggle();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      toggle();
    }
  };

  return (
    <div
      className={cn(
        "inline-flex items-start gap-2.5 select-none group",
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
        className
      )}
      onClick={handleClick}
    >
      <button
        type="button"
        role="checkbox"
        id={id}
        aria-checked={checked}
        disabled={disabled}
        onKeyDown={handleKeyDown}
        className={cn(
          "h-4.5 w-4.5 rounded-[5px] border-[1.5px] flex items-center justify-center shrink-0 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E1E56]/25 mt-0.5",
          checked
            ? "bg-[#1E1E56] border-[#1E1E56] text-white shadow-xs"
            : "bg-white border-slate-400 group-hover:border-[#1E1E56]",
          boxClassName
        )}
      >
        {checked && (
          <Check className="h-3 w-3 stroke-[3] text-white drop-shadow-2xs animate-in zoom-in-75 duration-100" />
        )}
      </button>

      {(label || description) && (
        <div className="flex flex-col text-left">
          {label && (
            <span
              className={cn(
                "text-xs font-bold leading-tight transition-colors",
                checked ? "text-[#1E1E56]" : "text-slate-900 group-hover:text-[#1E1E56]"
              )}
            >
              {label}
            </span>
          )}
          {description && (
            <span className="text-[11px] text-slate-600 font-medium leading-normal mt-0.5">
              {description}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
