import { useForm } from "react-hook-form";

import {
  useErrors,
  useLoginIdentifiers,
  usePasskeyAutofill,
} from "@auth0/auth0-acul-react/login-id";
import type { ErrorItem, IdentifierType } from "@auth0/auth0-acul-react/types";

import Captcha from "@/components/Captcha/index";
import { ULThemeFloatingLabelField } from "@/components/form/ULThemeFloatingLabelField";
import { ULThemeFormMessage } from "@/components/form/ULThemeFormMessage";
import { Form, FormField, FormItem } from "@/components/ui/form";
import { ULThemeButton } from "@/components/ULThemeButton";
import ULThemeCountryCodePicker from "@/components/ULThemeCountryCodePicker";
import { ULThemeAlert, ULThemeAlertTitle } from "@/components/ULThemeError";
import ULThemeLink from "@/components/ULThemeLink";
import { ULThemePhoneIdentifierField } from "@/components/ULThemePhoneIdentifierField";
import { useCaptcha } from "@/hooks/useCaptcha";
import {
  isPhoneNumberSupported,
  transformAuth0CountryCode,
} from "@/utils/helpers/countryUtils";
import {
  getIdentifierDetails,
  getIndividualIdentifierDetails,
} from "@/utils/helpers/identifierUtils";
import {
  getCountryCodeFromKey,
  getCountryOptions,
  getSubmittedValue,
  restoreSubmittedPhone,
} from "@/utils/helpers/typedIdentifierUtils";

import { useLoginIdManager } from "../hooks/useLoginIdManager";

// Autocomplete token per typed identifier input
const TYPED_AUTOCOMPLETE: Record<IdentifierType, string> = {
  email: "email",
  phone: "tel",
  username: "username",
};

interface LoginIdFormValues {
  username: string;
  phone: string;
  phoneCountry: string;
  captcha: string;
}

interface LoginIdFormProps {
  /**
   * The identifier input to render in `separate` login display; omit for `unified`.
   */
  activeIdentifierType?: IdentifierType;
}

function LoginIdForm({ activeIdentifierType }: LoginIdFormProps) {
  const {
    texts,
    locales,
    captcha,
    countryCode,
    countryPrefix,
    resetPasswordLink,
    isCaptchaAvailable,
    isPasskeyEnabled,
    showPasskeyAutofill,
    handleLoginId,
    handlePickCountryCode,
    countryCodes,
    submittedFormData,
  } = useLoginIdManager();

  const activeIdentifiers = useLoginIdentifiers();

  // Countries for the composite phone input; null when the context has none
  // (older server or feature off), which keeps the previous country picker.
  const countryOptions = getCountryOptions(countryCodes);

  // Which input to render:
  // - separate display: the active type (email, username, or phone)
  // - unified display, phone only connection, countries in context: the composite phone input
  // - otherwise: one untyped input for every enabled identifier (previous behavior)
  const isPhoneOnly = isPhoneNumberSupported(activeIdentifiers || []);
  const inputType: IdentifierType | undefined =
    activeIdentifierType ??
    (isPhoneOnly && countryOptions ? "phone" : undefined);
  const showCompositePhone = inputType === "phone" && !!countryOptions;

  // Label, input type, and autocomplete for the identifier input
  const identifierDetails = inputType
    ? {
        ...getIndividualIdentifierDetails(inputType, true, texts),
        autoComplete: `${TYPED_AUTOCOMPLETE[inputType]} webauthn`,
      }
    : getIdentifierDetails(
        (activeIdentifiers || undefined) as IdentifierType[] | undefined,
        texts
      );

  // After a server rejection the page re-renders; restore what was entered.
  // The server echoes the identifier as `username`, a phone in international format.
  const submittedIdentifier = getSubmittedValue(submittedFormData, "username");
  const restoredPhone = restoreSubmittedPhone(
    countryOptions,
    showCompositePhone ? submittedIdentifier : undefined,
    countryCodes?.recommended
  );
  const form = useForm<LoginIdFormValues>({
    defaultValues: {
      username: submittedIdentifier ?? "",
      phone: restoredPhone.phone,
      phoneCountry: restoredPhone.countryKey,
      captcha: "",
    },
    reValidateMode: "onBlur",
  });

  const {
    formState: { isSubmitting },
  } = form;

  // Use locales as fallback to SDK texts
  const captchaLabel = texts?.captchaCodePlaceholder
    ? `${texts.captchaCodePlaceholder}*`
    : locales?.loginIdForm?.captchaLabel;
  const forgotPasswordLinkText =
    texts?.forgotPasswordText || locales?.loginIdForm?.forgotPasswordLinkText;
  const continueButtonText =
    texts?.buttonText || locales?.loginIdForm?.continueButtonText;

  const { captchaConfig, captchaProps, captchaValue } = useCaptcha(
    captcha || undefined,
    captchaLabel
  );

  // Enable passkey autofill for identifier field if supported
  // Only register autofill when showPasskeyAutofill is true
  if (isPasskeyEnabled && showPasskeyAutofill) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    usePasskeyAutofill();
  }

  const { errors, hasError, dismiss } = useErrors();

  // Get field-specific SDK errors
  const usernameSDKError = errors.byField("username")[0]?.message;
  // The server reports phone errors, such as a country the application does not allow, on `phone`
  const phoneSDKError = errors.byField("phone")[0]?.message ?? usernameSDKError;
  const identifierSDKError =
    inputType === "phone" ? phoneSDKError : usernameSDKError;
  const captchaSDKError = errors.byField("captcha")[0]?.message;

  // Get general errors (not field-specific)
  const generalErrors: ErrorItem[] = errors
    .byType("auth0")
    .filter((err) => !err.field);

  // Previous round trip country picker, kept when the context has no country list
  const shouldShowCountryPicker =
    !countryOptions && (isPhoneOnly || activeIdentifierType === "phone");

  const onSubmit = async (data: LoginIdFormValues) => {
    await handleLoginId({
      ...(showCompositePhone
        ? {
            value: data.phone,
            identifierType: "phone",
            phoneCountryCode: getCountryCodeFromKey(data.phoneCountry),
          }
        : {
            value: data.username,
            // A phone typed without a selected country goes untyped
            identifierType:
              inputType === "phone" ? undefined : activeIdentifierType,
          }),
      captcha: isCaptchaAvailable && captchaValue ? captchaValue : undefined,
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        {/* Display general errors */}
        {hasError && generalErrors.length > 0 && (
          <div className="space-y-3 mb-4">
            {generalErrors.map((error) => (
              <ULThemeAlert
                key={error.id}
                variant="destructive"
                onDismiss={() => dismiss(error.id)}
              >
                <ULThemeAlertTitle>
                  {error.message || locales?.errors?.errorOccurred}
                </ULThemeAlertTitle>
              </ULThemeAlert>
            ))}
          </div>
        )}

        {/* Country Code Picker - only show if phone numbers are supported */}
        {shouldShowCountryPicker && (
          <div className="mb-4">
            <ULThemeCountryCodePicker
              selectedCountry={transformAuth0CountryCode(
                countryCode,
                countryPrefix
              )}
              onClick={handlePickCountryCode}
              fullWidth
              placeholder={locales?.loginIdForm?.selectCountryPlaceholder}
            />
          </div>
        )}

        {showCompositePhone && countryOptions ? (
          <ULThemePhoneIdentifierField
            countryFieldName="phoneCountry"
            phoneFieldName="phone"
            countryOptions={countryOptions}
            countryLabel={locales?.loginIdForm?.countryLabel}
            countryPlaceholder={locales?.loginIdForm?.selectCountryPlaceholder}
            countryRequiredMessage={locales?.errors?.countryRequired}
            phoneLabel={identifierDetails.label}
            requiredMessage={locales?.errors?.identifierRequired}
            sdkError={phoneSDKError}
            autoFocus
          />
        ) : (
          /* Identifier input field: the active type in separate display, any identifier in unified */
          <FormField
            key={inputType ?? "unified"}
            control={form.control}
            name="username"
            rules={{
              required: locales?.errors?.identifierRequired,
            }}
            render={({ field, fieldState }) => (
              <FormItem>
                <ULThemeFloatingLabelField
                  {...field}
                  label={identifierDetails.label}
                  type={identifierDetails.type}
                  autoComplete={identifierDetails.autoComplete}
                  autoFocus
                  error={!!fieldState.error || !!identifierSDKError}
                />
                <ULThemeFormMessage
                  sdkError={identifierSDKError}
                  hasFormError={!!fieldState.error}
                />
              </FormItem>
            )}
          />
        )}

        {/* Captcha Field */}
        {isCaptchaAvailable && captchaConfig && (
          <Captcha
            control={form.control}
            name="captcha"
            captcha={captchaConfig}
            {...captchaProps}
            sdkError={captchaSDKError}
            rules={{
              required: locales?.errors?.captchaCompletionRequired,
            }}
          />
        )}

        {resetPasswordLink && (
          <div className="mb-4 mt-2 text-left">
            <ULThemeLink href={resetPasswordLink}>
              {forgotPasswordLinkText}
            </ULThemeLink>
          </div>
        )}

        <ULThemeButton type="submit" className="w-full" disabled={isSubmitting}>
          {continueButtonText}
        </ULThemeButton>
      </form>
    </Form>
  );
}

export default LoginIdForm;
