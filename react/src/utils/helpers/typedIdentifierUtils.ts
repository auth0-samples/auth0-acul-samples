import type {
  BrandingMembers,
  CountryCodesMembers,
  IdentifierType,
  LoginDisplay,
} from "@auth0/auth0-acul-react/types";

/**
 * One entry of the phone country selector.
 *
 * `code` is not unique in `countryCodes.available` (a country with several dial codes
 * contributes one entry per code), so `key` combines `code` and `dialCode` and is the
 * value the selector stores. Only `code` is submitted.
 */
export interface CountryOption {
  key: string;
  code: string;
  label: string;
  dialCode: string;
}

const COUNTRY_KEY_SEPARATOR = "|";

/**
 * Order used to pick the identifier input when the server resolved no active type,
 * as documented on `screen.data.activeIdentifierType`.
 */
const ACTIVE_IDENTIFIER_FALLBACK_ORDER: IdentifierType[] = [
  "email",
  "username",
  "phone",
];

/**
 * Builds the country selector options from `countryCodes.available`.
 *
 * Returns `null` when the context carries no list (older server, feature off, or the
 * screen's rendering configuration does not request `country_codes`), so callers keep
 * the previous behavior.
 */
export const getCountryOptions = (
  countryCodes?: CountryCodesMembers | null
): CountryOption[] | null => {
  const available = countryCodes?.available;
  if (!available || available.length === 0) {
    return null;
  }

  return available.map(({ code, label, dialCode }) => ({
    key: `${code}${COUNTRY_KEY_SEPARATOR}${dialCode}`,
    code,
    label,
    dialCode,
  }));
};

/**
 * Returns the option key to preselect: the first entry for `preferredCode`
 * (a previously submitted or the recommended country), or an empty string so the
 * user has to choose.
 */
export const getDefaultCountryKey = (
  options: CountryOption[] | null,
  ...preferredCodes: Array<string | null | undefined>
): string => {
  if (!options) {
    return "";
  }

  for (const preferredCode of preferredCodes) {
    const match = preferredCode
      ? options.find((option) => option.code === preferredCode)
      : undefined;
    if (match) {
      return match.key;
    }
  }

  return "";
};

/**
 * Maps a selector key back to the ISO 3166-1 alpha-2 code the SDK submits.
 */
export const getCountryCodeFromKey = (key?: string): string | undefined => {
  if (!key) {
    return undefined;
  }
  return key.split(COUNTRY_KEY_SEPARATOR)[0] || undefined;
};

/**
 * Strips the formatting characters a user may type around a national number.
 * The server prefixes the selected country's dial code, so only the number is sent.
 */
export const toNationalNumber = (value: string): string =>
  value.replace(/[\s().-]/g, "");

/**
 * Reads the tenant's identifier layout. Defaults to `unified`, the layout
 * used before typed identifiers existed.
 */
export const getLoginDisplay = (
  branding?: BrandingMembers | null
): LoginDisplay =>
  branding?.themes?.default?.identifiers?.loginDisplay ?? "unified";

/**
 * Picks the identifier input to show in `separate` mode: the server resolved
 * `screen.data.activeIdentifierType` when it is enabled for the connection, otherwise
 * the first of email, username, phone.
 */
export const resolveActiveIdentifierType = (
  activeIdentifierType: IdentifierType | undefined,
  identifiers: IdentifierType[]
): IdentifierType | undefined => {
  if (activeIdentifierType && identifiers.includes(activeIdentifierType)) {
    return activeIdentifierType;
  }
  return ACTIVE_IDENTIFIER_FALLBACK_ORDER.find((type) =>
    identifiers.includes(type)
  );
};

/**
 * Reads a string field from `untrustedData.submittedFormData`, used to restore the
 * entered values after the server rejects a submission.
 */
export const getSubmittedValue = (
  submittedFormData:
    | Record<string, string | number | boolean | undefined | null>
    | null
    | undefined,
  ...keys: string[]
): string | undefined => {
  for (const key of keys) {
    const value = submittedFormData?.[key];
    if (typeof value === "string" && value) {
      return value;
    }
  }
  return undefined;
};

export interface RestoredPhone {
  /** Value for the national number field */
  phone: string;
  /** Selector key to preselect, or an empty string to leave the selector unset */
  countryKey: string;
}

/**
 * Splits a phone number echoed back in `submittedFormData` after a rejected submit into the
 * composite input's two fields.
 *
 * The server echoes the number in international format (`+33612345678`) and never echoes the
 * selected country. The longest dial code from `options` that prefixes the number picks the
 * country, and the rest goes into the number field. When no listed dial code matches (for
 * example the number was rejected because its country is not allowed), the full international
 * number is kept and the selector is left unset so the user picks a country again.
 */
export const restoreSubmittedPhone = (
  options: CountryOption[] | null,
  submittedPhone: string | undefined,
  recommendedCode?: string | null
): RestoredPhone => {
  if (!submittedPhone) {
    return {
      phone: "",
      countryKey: getDefaultCountryKey(options, recommendedCode),
    };
  }

  const number = toNationalNumber(submittedPhone);
  if (!options || !number.startsWith("+")) {
    return { phone: submittedPhone, countryKey: "" };
  }

  // Several countries can share the longest matching dial code (+1); prefer the recommended one.
  let match: CountryOption | undefined;
  for (const option of options) {
    const dialCode = toNationalNumber(option.dialCode);
    if (!dialCode || !number.startsWith(dialCode)) {
      continue;
    }
    const matchLength = match ? toNationalNumber(match.dialCode).length : -1;
    if (
      dialCode.length > matchLength ||
      (dialCode.length === matchLength && option.code === recommendedCode)
    ) {
      match = option;
    }
  }

  return match
    ? {
        phone: number.slice(toNationalNumber(match.dialCode).length),
        countryKey: match.key,
      }
    : { phone: submittedPhone, countryKey: "" };
};

/**
 * The identifier as entered on a login form, before it is mapped onto `LoginOptions`.
 */
export interface LoginIdentifierInput {
  value: string;
  /** Set in `separate` display, or for a phone only connection; omit to submit untyped. */
  identifierType?: IdentifierType;
  /** ISO 3166-1 alpha-2 code selected next to a phone number. */
  phoneCountryCode?: string;
}

export type LoginIdentifierPayload =
  | { username: string }
  | {
      identifier: string;
      identifierType: IdentifierType;
      phoneCountryCode?: string;
    };

/**
 * Maps the entered identifier onto the SDK login payload.
 *
 * A typed identifier is sent as `identifier` + `identifierType`; a phone also needs
 * `phoneCountryCode`, without which the SDK requires an untyped submit. Untyped input keeps
 * the previous `username` payload, leaving the server to infer the type.
 */
export const buildLoginIdentifierPayload = ({
  value,
  identifierType,
  phoneCountryCode,
}: LoginIdentifierInput): LoginIdentifierPayload => {
  const trimmed = value.trim();

  if (identifierType === "phone") {
    return phoneCountryCode
      ? {
          identifier: toNationalNumber(trimmed),
          identifierType,
          phoneCountryCode,
        }
      : { username: trimmed };
  }

  if (identifierType) {
    return { identifier: trimmed, identifierType };
  }

  return { username: trimmed };
};
