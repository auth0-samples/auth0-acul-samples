import { forwardRef } from "react";

import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";
import type { CountryOption } from "@/utils/helpers/typedIdentifierUtils";

export interface ULThemeCountryCodeSelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  /**
   * Countries from `countryCodes.available`, see `getCountryOptions`.
   */
  options: CountryOption[];
  /**
   * Visible label, also the select's accessible name.
   */
  label: string;
  /**
   * Text of the empty option shown while no country is selected.
   */
  placeholder?: string;
  /**
   * Paints the error state.
   */
  error?: boolean;
}

/**
 * Phone country selector for the typed identifier inputs.
 *
 * A native `<select>` keeps it keyboard operable and announced by screen readers
 * ("Country, United States (+1)") without extra ARIA wiring. Options are keyed on
 * `code` and `dialCode` together because `code` repeats for countries with several
 * dial codes.
 */
const ULThemeCountryCodeSelect = forwardRef<
  HTMLSelectElement,
  ULThemeCountryCodeSelectProps
>(({ options, label, placeholder, error, id, className, ...rest }, ref) => {
  return (
    <div className={cn("relative w-full mb-2", className)}>
      <label
        htmlFor={id}
        className={cn(
          "absolute left-3 top-1.5 text-xs pointer-events-none",
          "theme-universal:text-input-labels",
          "theme-universal:font-input-label",
          error && "theme-universal:text-error"
        )}
      >
        {label}
      </label>
      <select
        ref={ref}
        id={id}
        aria-invalid={error || undefined}
        className={cn(
          "w-full h-14 appearance-none pl-3 pr-10 pt-5 pb-1 border bg-transparent",
          "focus:outline-none focus-visible:ring-1",
          "theme-universal:bg-input-bg",
          "theme-universal:text-input-text",
          "theme-universal:border-(length:--ul-theme-border-input-border-weight)",
          "theme-universal:border-input-border",
          "theme-universal:rounded-input",
          "theme-universal:text-(length:--ul-theme-font-body-text-size)",
          "theme-universal:font-body-text",
          "theme-universal:focus-visible:border-base-focus",
          "theme-universal:focus-visible:ring-base-focus",
          error && [
            "theme-universal:border-error",
            "theme-universal:focus-visible:border-error",
            "theme-universal:focus-visible:ring-error",
          ]
        )}
        {...rest}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.key} value={option.key}>
            {`${option.label} (${option.dialCode})`}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none theme-universal:text-input-labels"
      />
    </div>
  );
});

ULThemeCountryCodeSelect.displayName = "ULThemeCountryCodeSelect";

export default ULThemeCountryCodeSelect;
