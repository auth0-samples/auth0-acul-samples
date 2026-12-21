import type { IdentifierType } from "@auth0/auth0-acul-react/types";

import ULThemeSocialProviderButton from "@/components/ULThemeSocialProviderButton";
import { getIcon } from "@/utils/helpers/iconUtils";

export interface ULThemeIdentifierSwitchProps {
  /**
   * Identifier types the user can switch to (the active type excluded).
   */
  identifierTypes: IdentifierType[];
  /**
   * Button text per identifier type, e.g. "Continue with phone".
   */
  labels: Record<IdentifierType, string>;
  /**
   * Accessible name of the button group.
   */
  groupLabel: string;
  onSelect: (identifierType: IdentifierType) => void;
}

/**
 * Alternative actions that switch the identifier input in `separate` login display,
 * rendered with the other alternative logins (passkey, social).
 * Switching is client side; nothing is submitted until the form is.
 */
export function ULThemeIdentifierSwitch({
  identifierTypes,
  labels,
  groupLabel,
  onSelect,
}: ULThemeIdentifierSwitchProps) {
  if (identifierTypes.length === 0) {
    return null;
  }

  return (
    <div role="group" aria-label={groupLabel} className="space-y-3">
      {identifierTypes.map((identifierType) => (
        <ULThemeSocialProviderButton
          key={identifierType}
          type="button"
          displayName={labels[identifierType]}
          buttonText={labels[identifierType]}
          iconComponent={<span className="text-primary">{getIcon()}</span>}
          onClick={() => onSelect(identifierType)}
        />
      ))}
    </div>
  );
}
