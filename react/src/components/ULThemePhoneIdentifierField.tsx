import { useFormContext } from "react-hook-form";

import { ULThemeFloatingLabelField } from "@/components/form/ULThemeFloatingLabelField";
import { ULThemeFormMessage } from "@/components/form/ULThemeFormMessage";
import { FormField, FormItem, useFormField } from "@/components/ui/form";
import ULThemeCountryCodeSelect from "@/components/ULThemeCountryCodeSelect";
import type { CountryOption } from "@/utils/helpers/typedIdentifierUtils";

export interface ULThemePhoneIdentifierFieldProps {
  /**
   * Form field holding the selected country option key.
   */
  countryFieldName: string;
  /**
   * Form field holding the national number.
   */
  phoneFieldName: string;
  /**
   * Countries from `countryCodes.available`, see `getCountryOptions`.
   */
  countryOptions: CountryOption[];
  countryLabel: string;
  countryPlaceholder?: string;
  phoneLabel: string;
  /**
   * Validation message when the field is required and empty. Omit for an optional field.
   */
  requiredMessage?: string;
  countryRequiredMessage?: string;
  /**
   * Server error for the phone identifier, for example a country the application does not allow.
   */
  sdkError?: string;
  autoFocus?: boolean;
}

/**
 * Composite phone input: a country selector next to the national number field.
 *
 * Both values are submitted in one request (`phoneCountryCode` plus the national number),
 * so the user never leaves the screen to pick a country.
 */
export function ULThemePhoneIdentifierField({
  countryFieldName,
  phoneFieldName,
  countryOptions,
  countryLabel,
  countryPlaceholder,
  phoneLabel,
  requiredMessage,
  countryRequiredMessage,
  sdkError,
  autoFocus,
}: ULThemePhoneIdentifierFieldProps) {
  const { control } = useFormContext();
  const isRequired = !!requiredMessage;

  return (
    <div role="group" aria-label={phoneLabel.replace(/\*$/, "")}>
      <FormField
        control={control}
        name={countryFieldName}
        rules={{
          // A typed number needs its country, even when the phone field itself is optional.
          validate: (value, formValues) =>
            !!value ||
            !formValues?.[phoneFieldName] ||
            countryRequiredMessage ||
            false,
        }}
        render={({ field, fieldState }) => (
          <FormItem>
            <CountrySelectControl
              field={field}
              hasError={!!fieldState.error || !!sdkError}
              countryOptions={countryOptions}
              countryLabel={countryLabel}
              countryPlaceholder={countryPlaceholder}
            />
            <ULThemeFormMessage hasFormError={!!fieldState.error} />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name={phoneFieldName}
        rules={{ required: isRequired ? requiredMessage : false }}
        render={({ field, fieldState }) => (
          <FormItem>
            <ULThemeFloatingLabelField
              {...field}
              label={phoneLabel}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              autoFocus={autoFocus}
              error={!!fieldState.error || !!sdkError}
            />
            <ULThemeFormMessage
              sdkError={sdkError}
              hasFormError={!!fieldState.error}
            />
          </FormItem>
        )}
      />
    </div>
  );
}

interface CountrySelectControlProps {
  field: {
    name: string;
    value?: string;
    onChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
    onBlur: () => void;
    ref: React.Ref<HTMLSelectElement>;
  };
  hasError: boolean;
  countryOptions: CountryOption[];
  countryLabel: string;
  countryPlaceholder?: string;
}

/**
 * Binds the select to its FormItem id so the label and validation message are associated.
 */
function CountrySelectControl({
  field,
  hasError,
  countryOptions,
  countryLabel,
  countryPlaceholder,
}: CountrySelectControlProps) {
  const { formItemId } = useFormField();

  return (
    <ULThemeCountryCodeSelect
      {...field}
      value={field.value ?? ""}
      id={formItemId}
      options={countryOptions}
      label={countryLabel}
      placeholder={countryPlaceholder}
      error={hasError}
    />
  );
}
