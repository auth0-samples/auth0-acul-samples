import {
  login,
  useBranding,
  useCountryCodes,
  useErrors,
  useLoginId,
  useLoginIdentifiers,
  useScreen,
  useTransaction,
  useUntrustedData,
} from "@auth0/auth0-acul-react/login-id";
import { act, fireEvent, render, screen } from "@testing-library/react";

import { useCaptcha } from "@/hooks/useCaptcha";
import { CommonTestData } from "@/test/fixtures/common-data";
import { TypedIdentifierTestData } from "@/test/fixtures/typed-identifier-data";
import { ScreenTestUtils } from "@/test/utils/screen-test-utils";
import { extractTokenValue } from "@/utils/helpers/tokenUtils";

import LoginIdScreen from "../index";

jest.mock("@/utils/helpers/tokenUtils", () => ({
  extractTokenValue: jest.fn(),
}));

jest.mock("@/hooks/useCaptcha", () => ({
  useCaptcha: jest.fn(),
}));

describe("LoginIdScreen", () => {
  const renderScreen = async () => {
    await act(async () => {
      render(<LoginIdScreen />);
    });
    // Wait for the screen to be fully rendered
    await screen.findByText("Welcome");
  };
  const mockExtractTokenValue = extractTokenValue as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    mockExtractTokenValue.mockReset();
  });

  beforeEach(() => {
    (useLoginIdentifiers as jest.Mock).mockReturnValue([
      "phone",
      "email",
      "username",
    ]);
    const mockedUseCaptcha = useCaptcha as jest.Mock;
    mockedUseCaptcha.mockReturnValue({
      captchaConfig: {
        siteKey: "mock-key",
        provider: "auth0",
        image: "data:image/png;base64,mockimage",
      },
      captchaProps: { label: "CAPTCHA" },
      captchaValue: "mock-value",
    });
  });

  it("should render login-id screen with all form elements", async () => {
    await renderScreen();

    expect(screen.getByText("Welcome")).toBeInTheDocument();
    expect(
      screen.getByText(/Log in to dev-abc to continue to All Applications/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^continue$/i })
    ).toBeInTheDocument();
  });

  it("should set document title from screen data", async () => {
    await renderScreen();
    expect(document.title).toBe("Log in | my app");
  });

  it("should render footer with signup link", async () => {
    await renderScreen();

    expect(screen.getByText("Don't have an account?")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /sign up/i })).toBeInTheDocument();
  });

  it("should render social login buttons", async () => {
    mockExtractTokenValue.mockReturnValue("top");
    await renderScreen();

    expect(
      screen.getByTestId("social-provider-button-google")
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("social-provider-button-hugging-face")
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("social-provider-button-didit")
    ).toBeInTheDocument();
  });

  it("should render login with passkey when enabled", async () => {
    mockExtractTokenValue.mockReturnValue("top");
    (useTransaction as jest.Mock).mockReturnValue({
      ...(useTransaction as jest.Mock)(),
      isPasskeyEnabled: true,
    });
    await renderScreen();

    const passkeyButton = screen.getByRole("button", {
      name: /continue with a passkey/i,
    });
    expect(passkeyButton).toBeInTheDocument();
  });

  it("should render username/email field based on active identifiers", async () => {
    await renderScreen();

    const usernameField = screen.getByRole("textbox", {
      name: /phone or username or email/i,
    });
    expect(usernameField).toBeInTheDocument();
    expect(usernameField).not.toBeDisabled();
  });

  it("should render captcha when available", async () => {
    const mockScreen = (useScreen as jest.Mock)();
    mockScreen.isCaptchaAvailable = true;
    await renderScreen();

    expect(screen.getByAltText("CAPTCHA challenge")).toBeInTheDocument();
  });

  it("should submit form and call login with credentials", async () => {
    await renderScreen();

    await ScreenTestUtils.fillInput(
      "Phone or Username or Email*",
      "test@example.com"
    );
    await ScreenTestUtils.fillInput("CAPTCHA", "mock-value");

    await ScreenTestUtils.clickButton(/^continue$/i);

    expect(login).toHaveBeenCalledWith(
      expect.objectContaining({
        username: "test@example.com",
        captcha: "mock-value",
      })
    );
  });

  it("should display general errors", async () => {
    // Configure mock transaction to have general error
    const mockTransaction = (useTransaction as jest.Mock)();
    mockTransaction.errors = [CommonTestData.errors.network];
    mockTransaction.hasErrors = true;
    // Mock useErrors to return general error (no field)
    (useErrors as jest.Mock).mockReturnValue({
      errors: {
        byField: jest.fn(() => []),
        byType: jest.fn((kind: string) => {
          if (kind === "auth0") {
            return [
              {
                id: "network-error",
                message: CommonTestData.errors.network.message,
                kind: "server",
              },
            ];
          }
          return [];
        }),
      },
      hasError: true,
      dismiss: jest.fn(),
      dismissAll: jest.fn(),
    });

    await renderScreen();

    expect(
      screen.getByText(CommonTestData.errors.network.message)
    ).toBeInTheDocument();
  });

  it("should disable captcha rendering when not available", async () => {
    (useScreen as jest.Mock).mockReturnValue({
      ...(useScreen as jest.Mock)(),
      isCaptchaAvailable: false,
    });

    await renderScreen();

    expect(screen.queryByAltText("CAPTCHA challenge")).not.toBeInTheDocument();
  });
});

describe("LoginIdScreen typed identifiers", () => {
  const baseScreen = (useScreen as jest.Mock)();

  const givenContext = ({
    loginDisplay,
    identifiers,
    activeIdentifierType,
    withoutCountryCodes = false,
    submittedFormData = null,
  }: {
    loginDisplay?: "unified" | "separate";
    identifiers: string[];
    activeIdentifierType?: string;
    withoutCountryCodes?: boolean;
    submittedFormData?: Record<string, string> | null;
  }) => {
    // Alternative actions render with the social buttons layout from the theme
    (extractTokenValue as jest.Mock).mockReturnValue("bottom");
    (useBranding as jest.Mock).mockReturnValue(
      TypedIdentifierTestData.branding(loginDisplay)
    );
    (useLoginIdentifiers as jest.Mock).mockReturnValue(identifiers);
    (useCountryCodes as jest.Mock).mockReturnValue(
      withoutCountryCodes
        ? TypedIdentifierTestData.noCountryCodes
        : TypedIdentifierTestData.countryCodes
    );
    (useUntrustedData as jest.Mock).mockReturnValue(
      TypedIdentifierTestData.untrustedData(submittedFormData)
    );
    (useScreen as jest.Mock).mockReturnValue({
      ...baseScreen,
      isCaptchaAvailable: false,
      data: activeIdentifierType ? { activeIdentifierType } : {},
    });
  };

  const renderScreen = async () => {
    await act(async () => {
      render(<LoginIdScreen />);
    });
    await screen.findByText("Welcome");
  };

  const selectCountry = async (optionKey: string) => {
    await act(async () => {
      fireEvent.change(screen.getByRole("combobox", { name: "Country" }), {
        target: { value: optionKey },
      });
    });
  };

  let consoleError: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    (useErrors as jest.Mock).mockReturnValue({
      errors: { byField: jest.fn(() => []), byType: jest.fn(() => []) },
      hasError: false,
      dismiss: jest.fn(),
      dismissAll: jest.fn(),
    });
    (useCaptcha as jest.Mock).mockReturnValue({
      captchaConfig: null,
      captchaProps: {},
      captchaValue: undefined,
    });
    consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  describe("unified display", () => {
    it("submits a typed phone with its country from the single phone input", async () => {
      givenContext({ loginDisplay: "unified", identifiers: ["phone"] });
      await renderScreen();

      expect(screen.getAllByRole("textbox")).toHaveLength(1);
      await ScreenTestUtils.fillInput("Phone number*", "(201) 555-0123");
      await ScreenTestUtils.clickButton(/^continue$/i);

      expect(login).toHaveBeenCalledWith({
        identifier: "2015550123",
        identifierType: "phone",
        phoneCountryCode: "US",
      });
    });

    it("keeps one untyped input when several identifiers are enabled", async () => {
      givenContext({
        loginDisplay: "unified",
        identifiers: ["email", "phone", "username"],
      });
      await renderScreen();

      expect(screen.getAllByRole("textbox")).toHaveLength(1);
      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /continue with phone/i })
      ).not.toBeInTheDocument();

      await ScreenTestUtils.fillInput(
        "Phone or Username or Email*",
        "user@example.com"
      );
      await ScreenTestUtils.clickButton(/^continue$/i);

      expect(login).toHaveBeenCalledWith({ username: "user@example.com" });
    });
  });

  describe("separate display", () => {
    it("renders an email input for the active email type and submits it typed", async () => {
      givenContext({
        loginDisplay: "separate",
        identifiers: ["email", "phone", "username"],
        activeIdentifierType: "email",
      });
      await renderScreen();

      const emailInput = screen.getByRole("textbox", {
        name: "Email address*",
      });
      expect(emailInput).toHaveAttribute("type", "email");
      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();

      await ScreenTestUtils.fillInput("Email address*", " user@example.com ");
      await ScreenTestUtils.clickButton(/^continue$/i);

      expect(login).toHaveBeenCalledWith({
        identifier: "user@example.com",
        identifierType: "email",
      });
    });

    it("renders a text input for the active username type and submits it typed", async () => {
      givenContext({
        loginDisplay: "separate",
        identifiers: ["email", "phone", "username"],
        activeIdentifierType: "username",
      });
      await renderScreen();

      expect(
        screen.getByRole("textbox", { name: "Username*" })
      ).toHaveAttribute("type", "text");

      await ScreenTestUtils.fillInput("Username*", "jdoe");
      await ScreenTestUtils.clickButton(/^continue$/i);

      expect(login).toHaveBeenCalledWith({
        identifier: "jdoe",
        identifierType: "username",
      });
    });

    it("renders the country selector and national number for the active phone type", async () => {
      givenContext({
        loginDisplay: "separate",
        identifiers: ["email", "phone", "username"],
        activeIdentifierType: "phone",
      });
      await renderScreen();

      const countrySelect = screen.getByRole("combobox", { name: "Country" });
      // Exactly the available countries (label and dial code) after the empty option
      expect(
        screen.getAllByRole("option").map((option) => option.textContent)
      ).toEqual([
        "Select Country",
        "France (+33)",
        "Dominican Republic (+1809)",
        "Dominican Republic (+1829)",
        "United States (+1)",
      ]);
      // Recommended country is preselected and announced as the selected value
      expect(countrySelect).toHaveDisplayValue("United States (+1)");
      expect(
        screen.getByRole("textbox", { name: "Phone number*" })
      ).toHaveAttribute("type", "tel");

      await selectCountry("FR|+33");
      await ScreenTestUtils.fillInput("Phone number*", "6 12 34 56 78");
      await ScreenTestUtils.clickButton(/^continue$/i);

      expect(login).toHaveBeenCalledWith({
        identifier: "612345678",
        identifierType: "phone",
        phoneCountryCode: "FR",
      });
    });

    it("keeps the country selector operable from the keyboard", async () => {
      givenContext({
        loginDisplay: "separate",
        identifiers: ["phone"],
        activeIdentifierType: "phone",
      });
      await renderScreen();

      const countrySelect = screen.getByRole("combobox", { name: "Country" });
      await act(async () => {
        countrySelect.focus();
      });
      expect(countrySelect).toHaveFocus();
      expect(countrySelect).not.toHaveAttribute("tabindex", "-1");
      expect(
        screen.getByRole("group", { name: "Phone number" })
      ).toContainElement(countrySelect);
    });

    it("reaches the other identifier types through the alternative actions", async () => {
      givenContext({
        loginDisplay: "separate",
        identifiers: ["email", "phone", "username"],
        activeIdentifierType: "email",
      });
      await renderScreen();

      expect(
        screen.queryByRole("button", { name: /continue with email/i })
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /continue with username/i })
      ).toBeInTheDocument();

      await ScreenTestUtils.clickButton(/continue with phone/i);

      expect(
        screen.getByRole("combobox", { name: "Country" })
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("textbox", { name: "Email address*" })
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /continue with email/i })
      ).toBeInTheDocument();
    });

    it("falls back to the first of email, username, phone when no active type is resolved", async () => {
      givenContext({
        loginDisplay: "separate",
        identifiers: ["phone", "username"],
      });
      await renderScreen();

      expect(
        screen.getByRole("textbox", { name: "Username*" })
      ).toBeInTheDocument();
      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    });
  });

  describe("without countryCodes in context", () => {
    it("keeps the previous country picker and untyped submit for a phone only connection", async () => {
      givenContext({
        loginDisplay: "unified",
        identifiers: ["phone"],
        withoutCountryCodes: true,
      });
      await renderScreen();

      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
      await ScreenTestUtils.clickButton(/select country/i);
      expect((useLoginId as jest.Mock)().pickCountryCode).toHaveBeenCalled();

      await ScreenTestUtils.fillInput("Phone number*", "+12015550123");
      await ScreenTestUtils.clickButton(/^continue$/i);

      expect(login).toHaveBeenCalledWith({ username: "+12015550123" });
    });

    it("submits the active phone untyped in separate display", async () => {
      givenContext({
        loginDisplay: "separate",
        identifiers: ["email", "phone"],
        activeIdentifierType: "phone",
        withoutCountryCodes: true,
      });
      await renderScreen();

      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
      await ScreenTestUtils.fillInput("Phone number*", "+12015550123");
      await ScreenTestUtils.clickButton(/^continue$/i);

      expect(login).toHaveBeenCalledWith({ username: "+12015550123" });
    });
  });

  it("shows a disallowed country error next to the phone field and keeps the entered values", async () => {
    const message =
      "The country code associated with this phone number is not supported for this application.";
    givenContext({
      loginDisplay: "separate",
      identifiers: ["email", "phone"],
      activeIdentifierType: "phone",
      submittedFormData: { username: "+33612345678" },
    });
    (useErrors as jest.Mock).mockReturnValue({
      errors: {
        byField: jest.fn((field: string) =>
          field === "phone" ? [{ id: "phone-error", message, field }] : []
        ),
        byType: jest.fn(() => []),
      },
      hasError: true,
      dismiss: jest.fn(),
      dismissAll: jest.fn(),
    });
    await renderScreen();

    const phoneGroup = screen.getByRole("group", { name: "Phone number" });
    expect(phoneGroup).toHaveTextContent(message);
    expect(screen.getByRole("textbox", { name: "Phone number*" })).toHaveValue(
      "612345678"
    );
    expect(
      screen.getByRole("combobox", { name: "Country" })
    ).toHaveDisplayValue("France (+33)");
  });

  it("keeps the full number and leaves the country unset when its dial code is not listed", async () => {
    const message =
      "The country code associated with this phone number is not supported for this application.";
    givenContext({
      loginDisplay: "separate",
      identifiers: ["email", "phone"],
      activeIdentifierType: "phone",
      submittedFormData: { username: "+81312345678" },
    });
    (useErrors as jest.Mock).mockReturnValue({
      errors: {
        byField: jest.fn((field: string) =>
          field === "phone" ? [{ id: "phone-error", message, field }] : []
        ),
        byType: jest.fn(() => []),
      },
      hasError: true,
      dismiss: jest.fn(),
      dismissAll: jest.fn(),
    });
    await renderScreen();

    const phoneGroup = screen.getByRole("group", { name: "Phone number" });
    expect(phoneGroup).toHaveTextContent(message);
    expect(screen.getByRole("textbox", { name: "Phone number*" })).toHaveValue(
      "+81312345678"
    );
    expect(
      screen.getByRole("combobox", { name: "Country" })
    ).toHaveDisplayValue("Select Country");
  });
});
