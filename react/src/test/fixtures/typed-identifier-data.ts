import type {
  BrandingMembers,
  CountryCodesMembers,
  LoginDisplay,
  UntrustedDataMembers,
} from "@auth0/auth0-acul-react/types";

/**
 * Context for the typed identifier screens (login-id, login, signup-id, signup), shaped as
 * the SDK exposes it: `countryCodes` from the `country_codes` context configuration and
 * `branding.themes.default.identifiers.loginDisplay`.
 */
export const TypedIdentifierTestData = {
  /**
   * `countryCodes` with a repeated `code` (the Dominican Republic has several dial codes) to cover keying the
   * selector on `code` plus `dialCode`.
   */
  countryCodes: {
    available: [
      { code: "FR", label: "France", dialCode: "+33" },
      { code: "DO", label: "Dominican Republic", dialCode: "+1809" },
      { code: "DO", label: "Dominican Republic", dialCode: "+1829" },
      { code: "US", label: "United States", dialCode: "+1" },
    ],
    recommended: "US",
  } satisfies CountryCodesMembers,

  /** `countryCodes` as the SDK returns it when the context carries none. */
  noCountryCodes: undefined,

  branding: (loginDisplay?: LoginDisplay): BrandingMembers => ({
    settings: null,
    themes: loginDisplay
      ? {
          default: {
            borders: {},
            colors: {},
            displayName: "Default",
            fonts: {},
            pageBackground: {},
            widget: {},
            identifiers: { loginDisplay },
          },
        }
      : null,
  }),

  untrustedData: (
    submittedFormData: UntrustedDataMembers["submittedFormData"] = null
  ): UntrustedDataMembers => ({
    submittedFormData,
    authorizationParams: null,
  }),
};
