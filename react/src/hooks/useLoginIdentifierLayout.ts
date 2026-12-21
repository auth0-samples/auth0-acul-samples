import { useState } from "react";

import type {
  BrandingMembers,
  IdentifierType,
} from "@auth0/auth0-acul-react/types";

import {
  getLoginDisplay,
  resolveActiveIdentifierType,
} from "@/utils/helpers/typedIdentifierUtils";

interface UseLoginIdentifierLayoutParams {
  /** `useLoginIdentifiers()` */
  identifiers: IdentifierType[] | null | undefined;
  /** `useScreen().data?.activeIdentifierType` */
  activeIdentifierType: IdentifierType | undefined;
  /** `useBranding()` */
  branding: BrandingMembers | null | undefined;
}

export interface LoginIdentifierLayout {
  /**
   * The identifier input shown in `separate` display; `undefined` in `unified` display,
   * where one input accepts every enabled identifier.
   */
  activeIdentifierType: IdentifierType | undefined;
  /** The other enabled types, offered as alternative actions in `separate` display. */
  switchableIdentifierTypes: IdentifierType[];
  setActiveIdentifierType: (identifierType: IdentifierType) => void;
}

/**
 * Resolves which identifier input a login screen renders from the tenant's
 * `login_display` and `screen.data.activeIdentifierType`, and holds the client side
 * switch between identifier types in `separate` display.
 */
export const useLoginIdentifierLayout = ({
  identifiers,
  activeIdentifierType,
  branding,
}: UseLoginIdentifierLayoutParams): LoginIdentifierLayout => {
  const enabledIdentifiers = identifiers ?? [];
  const isSeparate =
    getLoginDisplay(branding) === "separate" && enabledIdentifiers.length > 0;

  const [selectedType, setSelectedType] = useState<IdentifierType | undefined>(
    () => resolveActiveIdentifierType(activeIdentifierType, enabledIdentifiers)
  );

  if (!isSeparate) {
    return {
      activeIdentifierType: undefined,
      switchableIdentifierTypes: [],
      setActiveIdentifierType: setSelectedType,
    };
  }

  return {
    activeIdentifierType: selectedType,
    switchableIdentifierTypes: (["email", "username", "phone"] as const).filter(
      (type) => type !== selectedType && enabledIdentifiers.includes(type)
    ),
    setActiveIdentifierType: setSelectedType,
  };
};
