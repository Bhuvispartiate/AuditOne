import * as React from "react";
import { cn } from "@/lib/utils";
import { DatePicker } from "@/components/ui/date-picker";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    // Automatically render custom Dark DatePicker whenever type="date" is requested
    if (type === "date") {
      const currentValue =
        typeof props.value === "string"
          ? props.value
          : (props.defaultValue as string) || "";

      const handleDateChange = (dateStr: string) => {
        if (props.onChange) {
          const syntheticEvent = {
            target: { value: dateStr, name: props.name, id: props.id },
            currentTarget: { value: dateStr, name: props.name, id: props.id },
            preventDefault: () => {},
            stopPropagation: () => {},
          } as unknown as React.ChangeEvent<HTMLInputElement>;
          props.onChange(syntheticEvent);
        }
      };

      return (
        <div className="relative w-full">
          <input
            type="hidden"
            ref={ref}
            value={currentValue}
            name={props.name}
            id={props.id}
          />
          <DatePicker
            value={currentValue}
            onChange={handleDateChange}
            placeholder={props.placeholder || "Select date..."}
            disabled={props.disabled}
            className={className}
          />
        </div>
      );
    }

    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-2xl border border-slate-300 bg-white px-3.5 py-1 text-xs font-medium shadow-xs transition-colors file:border-0 file:bg-transparent file:text-xs file:font-semibold placeholder:text-[#9ca3af] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-500 focus-visible:border-neutral-500 disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
