import { useLoginIdentifiers } from "@auth0/auth0-acul-react/login";
import type { IdentifierType } from "@auth0/auth0-acul-react/types";

import ULThemeCard from "@/components/ULThemeCard";
import ULThemePageLayout from "@/components/ULThemePageLayout";
import ULThemeSeparator from "@/components/ULThemeSeparator";
import { useLoginIdentifierLayout } from "@/hooks/useLoginIdentifierLayout";
import { extractTokenValue } from "@/utils/helpers/tokenUtils";
import { applyAuth0Theme } from "@/utils/theme/themeEngine";

import AlternativeLogins from "./components/AlternativeLogins";
import Footer from "./components/Footer";
import Header from "./components/Header";
import LoginForm from "./components/LoginForm";
import { useLoginManager } from "./hooks/useLoginManager";

function LoginScreen() {
  // Extracting attributes from hook made out of LoginInstance class of Auth0 React ACUL SDK
  const {
    login,
    texts,
    locales,
    alternateConnections,
    branding,
    activeIdentifierType: serverActiveIdentifierType,
  } = useLoginManager();

  // login_display "separate": one input per identifier type, the others reachable as alternative actions
  const {
    activeIdentifierType,
    switchableIdentifierTypes,
    setActiveIdentifierType,
  } = useLoginIdentifierLayout({
    identifiers: useLoginIdentifiers(),
    activeIdentifierType: serverActiveIdentifierType,
    branding,
  });

  const showSeparator =
    (alternateConnections && alternateConnections.length > 0) ||
    switchableIdentifierTypes.length > 0;

  const separatorText = texts?.separatorText || locales?.page?.orText;
  document.title = texts?.pageTitle || locales?.page?.title;

  applyAuth0Theme(login);

  const socialLoginAlignment = extractTokenValue(
    "--ul-theme-widget-social-buttons-layout"
  );

  const renderSocialLogins = (alignment: "top" | "bottom") => (
    <>
      {alignment === "bottom" && showSeparator && (
        <ULThemeSeparator text={separatorText} />
      )}
      <AlternativeLogins
        switchableIdentifierTypes={switchableIdentifierTypes}
        onSwitchIdentifierType={(identifierType: IdentifierType) =>
          setActiveIdentifierType(identifierType)
        }
      />
      {alignment === "top" && showSeparator && (
        <ULThemeSeparator text={separatorText} />
      )}
    </>
  );

  return (
    // Applying UDS theme overrides using the "theme-universal" class
    <ULThemePageLayout className="theme-universal">
      <ULThemeCard className="w-full max-w-[400px] gap-0">
        <Header />
        {socialLoginAlignment === "top" && renderSocialLogins("top")}
        <LoginForm
          key={activeIdentifierType ?? "unified"}
          activeIdentifierType={activeIdentifierType}
        />
        <Footer />
        {socialLoginAlignment !== "top" && renderSocialLogins("bottom")}
      </ULThemeCard>
    </ULThemePageLayout>
  );
}

export default LoginScreen;
