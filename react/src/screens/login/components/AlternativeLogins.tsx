import type { IdentifierType } from "@auth0/auth0-acul-react/types";

import { ULThemeIdentifierSwitch } from "@/components/ULThemeIdentifierSwitch";
import ULThemeSocialProviderButton from "@/components/ULThemeSocialProviderButton";
import type { SocialConnection } from "@/utils/helpers/socialUtils";
import { getSocialProviderDetails } from "@/utils/helpers/socialUtils";

import { useLoginManager } from "../hooks/useLoginManager";

interface AlternativeLoginsProps {
  /** Identifier types to switch to in `separate` login display */
  switchableIdentifierTypes?: IdentifierType[];
  onSwitchIdentifierType?: (identifierType: IdentifierType) => void;
}

const AlternativeLogins = ({
  switchableIdentifierTypes = [],
  onSwitchIdentifierType,
}: AlternativeLoginsProps) => {
  const { texts, locales, alternateConnections, handleFederatedLogin } =
    useLoginManager();

  const handleConnectionLogin = (connection: SocialConnection) => {
    const federatedLoginOptions = {
      connection: connection.name,
      ...(connection.metadata || {}),
    };

    handleFederatedLogin(federatedLoginOptions);
  };

  const hasConnections = !!alternateConnections?.length;

  if (!hasConnections && switchableIdentifierTypes.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3 mt-2">
      {onSwitchIdentifierType && (
        <ULThemeIdentifierSwitch
          identifierTypes={switchableIdentifierTypes}
          labels={{
            email:
              texts?.identifierButtonEmail ||
              locales?.alternativeLogins?.identifierButtons?.email,
            phone:
              texts?.identifierButtonPhone ||
              locales?.alternativeLogins?.identifierButtons?.phone,
            username:
              texts?.identifierButtonUsername ||
              locales?.alternativeLogins?.identifierButtons?.username,
          }}
          groupLabel={
            texts?.identifierSelectorLabel ||
            locales?.alternativeLogins?.identifierSelectorLabel
          }
          onSelect={onSwitchIdentifierType}
        />
      )}
      {alternateConnections?.map((connection: SocialConnection) => {
        if (!connection?.name) {
          return null;
        }

        const { displayName, iconComponent } =
          getSocialProviderDetails(connection);
        const socialButtonText = `${locales?.alternativeLogins?.continueWithText} ${displayName}`;

        return (
          <ULThemeSocialProviderButton
            key={connection.name}
            displayName={displayName}
            buttonText={socialButtonText}
            iconComponent={iconComponent}
            onClick={() => handleConnectionLogin(connection)}
          />
        );
      })}
    </div>
  );
};

export default AlternativeLogins;
