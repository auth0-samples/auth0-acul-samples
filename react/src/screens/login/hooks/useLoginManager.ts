import {
  useBranding,
  useCountryCodes,
  useLogin,
  useScreen,
  useTransaction,
  useUntrustedData,
} from "@auth0/auth0-acul-react/login";
import type {
  FederatedLoginOptions,
  LoginMembers,
  LoginPayloadOptions,
  ScreenMembersOnLogin,
  TransactionMembersOnLogin,
} from "@auth0/auth0-acul-react/types";

import locales from "@/screens/login/locales/en.json";
import { executeSafely } from "@/utils/helpers/executeSafely";
import {
  buildLoginIdentifierPayload,
  type LoginIdentifierInput,
} from "@/utils/helpers/typedIdentifierUtils";

export interface LoginSubmission extends LoginIdentifierInput {
  password: string;
  captcha?: string;
}

export const useLoginManager = () => {
  const login: LoginMembers = useLogin();
  const screen: ScreenMembersOnLogin = useScreen();
  const transaction: TransactionMembersOnLogin = useTransaction();
  const branding = useBranding();
  const countryCodes = useCountryCodes();
  const submittedFormData = useUntrustedData()?.submittedFormData ?? null;

  const { alternateConnections, countryCode, countryPrefix } = transaction;
  const { isCaptchaAvailable, captcha, texts, links } = screen;

  const handleLogin = async (payload: LoginSubmission): Promise<void> => {
    // Typed identifiers submit `identifier` + `identifierType` (+ `phoneCountryCode` for a phone);
    // untyped input keeps the `username` payload and the server infers the type.
    const options: LoginPayloadOptions = {
      ...buildLoginIdentifierPayload(payload),
      password: payload.password.trim(),
    };

    if (screen.isCaptchaAvailable && payload.captcha?.trim()) {
      options.captcha = payload.captcha.trim();
    }

    const logOptions = {
      ...options,
      password: "[REDACTED]",
    };

    executeSafely(
      `Perform Login operation with options: ${JSON.stringify(logOptions)}`,
      () => login.login(options)
    );
  };

  const handleFederatedLogin = async (payload: FederatedLoginOptions) => {
    executeSafely(
      `Perform federated login with connection: ${payload.connection}`,
      () => login.federatedLogin(payload)
    );
  };

  const handlePickCountryCode = async () => {
    executeSafely(`Invoked Pick country code`, () => login.pickCountryCode());
  };

  return {
    login,
    handleLogin,
    handleFederatedLogin,
    handlePickCountryCode,
    texts,
    locales,
    isCaptchaAvailable,
    alternateConnections,
    captcha,
    resetPasswordLink: links?.reset_password,
    signupLink: links?.signup,
    countryCode,
    countryPrefix,
    branding,
    countryCodes,
    submittedFormData,
    activeIdentifierType: screen.data?.activeIdentifierType,
  };
};
