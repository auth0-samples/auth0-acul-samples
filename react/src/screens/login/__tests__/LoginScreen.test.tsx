import {
  login,
  useBranding,
  useCountryCodes,
  useErrors,
  useLoginIdentifiers,
  useScreen,
  useTransaction,
  useUntrustedData,
} from "@auth0/auth0-acul-react/login";
import { act, fireEvent, render, screen } from "@testing-library/react";

import { useCaptcha } from "@/hooks/useCaptcha";
import { CommonTestData } from "@/test/fixtures/common-data";
import { TypedIdentifierTestData } from "@/test/fixtures/typed-identifier-data";
import { ScreenTestUtils } from "@/test/utils/screen-test-utils";

import LoginScreen from "../index";

jest.mock("@/hooks/useCaptcha", () => ({
  useCaptcha: jest.fn(),
}));

describe("LoginScreen", () => {
  const renderScreen = async () => {
    await act(async () => {
      render(<LoginScreen />);
    });
    // Wait for the screen to be fully rendered
    await screen.findByText("Welcome");
  };

  beforeEach(() => {
    jest.clearAllMocks();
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

  it("should render login screen with all form elements", async () => {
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

    expect(screen.getByText("OR")).toBeInTheDocument();
  });

  it("should render captcha when available", async () => {
    const mockScreen = (useScreen as jest.Mock)();
    mockScreen.isCaptchaAvailable = true;
    mockScreen.captcha = {
      provider: "auth0",
      image: "data:image/png;base64,test",
    };
    await renderScreen();

    expect(screen.getByText(/CAPTCHA/)).toBeInTheDocument();
  });

  it("should adapt form fields based on identifier configuration", async () => {
    await renderScreen();

    // Should show username field
    const usename = document.querySelector('input[name="username"]');
    expect(usename).toBeInTheDocument();

    // Should still render the form with submit button
    expect(
      screen.getByRole("button", { name: /^continue$/i })
    ).toBeInTheDocument();
  });

  it("should submit form and call login with credentials", async () => {
    await renderScreen();

    await ScreenTestUtils.fillInput(
      "Phone, Username, or Email*",
      "test@example.com"
    );
    await ScreenTestUtils.fillInput("Password*", "SecurePass123!");
    await ScreenTestUtils.fillInput("CAPTCHA", "mock-value");

    await ScreenTestUtils.clickButton(/^continue$/i);

    expect(login).toHaveBeenCalledWith(
      expect.objectContaining({
        username: "test@example.com",
        password: "SecurePass123!",
        captcha: "mock-value",
      })
    );
  });

  it("should call useErrors hook and verify error handling integration", async () => {
    await renderScreen();

    // Verify useErrors hook was called during render
    expect(useErrors).toHaveBeenCalled();

    expect(
      document.querySelector('input[name="password"]')
    ).toBeInTheDocument();

    // Verify submit button is available
    expect(
      screen.getByRole("button", { name: /^continue$/i })
    ).toBeInTheDocument();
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

  it("should show password toggle button", async () => {
    await renderScreen();

    const showPasswordButton = screen.getByLabelText("Show password");
    expect(showPasswordButton).toBeInTheDocument();
  });

  it("should render username/email field based on active identifiers", async () => {
    await renderScreen();

    const usernameField = screen.getByRole("textbox", {
      name: /phone, username, or email/i,
    });
    expect(usernameField).toBeInTheDocument();
    expect(usernameField).not.toBeDisabled();
  });

  it("should disable captcha rendering when not available", async () => {
    const mockScreen = (useScreen as jest.Mock)();
    mockScreen.isCaptchaAvailable = false;

    await renderScreen();
    expect(screen.queryByAltText("CAPTCHA challenge")).not.toBeInTheDocument();
  });
});

describe("LoginScreen typed identifiers", () => {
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
      render(<LoginScreen />);
    });
    await screen.findByText("Welcome");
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
    it("submits a typed phone with its country and the password", async () => {
      givenContext({ loginDisplay: "unified", identifiers: ["phone"] });
      await renderScreen();

      expect(screen.getAllByRole("textbox")).toHaveLength(1);
      expect(
        screen.getByRole("combobox", { name: "Country" })
      ).toHaveDisplayValue("United States (+1)");

      await ScreenTestUtils.fillInput("Phone number*", "201-555-0123");
      await ScreenTestUtils.fillInput("Password*", "SecurePass123!");
      await ScreenTestUtils.clickButton(/^continue$/i);

      expect(login).toHaveBeenCalledWith({
        identifier: "2015550123",
        identifierType: "phone",
        phoneCountryCode: "US",
        password: "SecurePass123!",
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

      await ScreenTestUtils.fillInput(
        "Phone, Username, or Email*",
        "user@example.com"
      );
      await ScreenTestUtils.fillInput("Password*", "SecurePass123!");
      await ScreenTestUtils.clickButton(/^continue$/i);

      expect(login).toHaveBeenCalledWith({
        username: "user@example.com",
        password: "SecurePass123!",
      });
    });
  });

  describe("separate display", () => {
    it.each([
      ["email", "Email address*", "email", "user@example.com"],
      ["username", "Username*", "text", "jdoe"],
    ])(
      "renders the %s input for the active type and submits it typed",
      async (type, label, inputType, value) => {
        givenContext({
          loginDisplay: "separate",
          identifiers: ["email", "phone", "username"],
          activeIdentifierType: type,
        });
        await renderScreen();

        expect(screen.getByRole("textbox", { name: label })).toHaveAttribute(
          "type",
          inputType
        );
        expect(screen.queryByRole("combobox")).not.toBeInTheDocument();

        await ScreenTestUtils.fillInput(label, value);
        await ScreenTestUtils.fillInput("Password*", "SecurePass123!");
        await ScreenTestUtils.clickButton(/^continue$/i);

        expect(login).toHaveBeenCalledWith({
          identifier: value,
          identifierType: type,
          password: "SecurePass123!",
        });
      }
    );

    it("renders the country selector and national number for the active phone type", async () => {
      givenContext({
        loginDisplay: "separate",
        identifiers: ["email", "phone"],
        activeIdentifierType: "phone",
      });
      await renderScreen();

      expect(
        screen.getAllByRole("option").map((option) => option.textContent)
      ).toEqual([
        "Select Country",
        "France (+33)",
        "Dominican Republic (+1809)",
        "Dominican Republic (+1829)",
        "United States (+1)",
      ]);

      await act(async () => {
        fireEvent.change(screen.getByRole("combobox", { name: "Country" }), {
          target: { value: "DO|+1829" },
        });
      });
      await ScreenTestUtils.fillInput("Phone number*", "555 0123");
      await ScreenTestUtils.fillInput("Password*", "SecurePass123!");
      await ScreenTestUtils.clickButton(/^continue$/i);

      expect(login).toHaveBeenCalledWith({
        identifier: "5550123",
        identifierType: "phone",
        phoneCountryCode: "DO",
        password: "SecurePass123!",
      });
    });

    it("reaches the other identifier types through the alternative actions", async () => {
      givenContext({
        loginDisplay: "separate",
        identifiers: ["email", "phone", "username"],
        activeIdentifierType: "phone",
      });
      await renderScreen();

      expect(
        screen.queryByRole("button", { name: /continue with phone/i })
      ).not.toBeInTheDocument();

      await ScreenTestUtils.clickButton(/continue with username/i);

      expect(
        screen.getByRole("textbox", { name: "Username*" })
      ).toBeInTheDocument();
      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /continue with phone/i })
      ).toBeInTheDocument();
    });
  });

  it("submits untyped without countryCodes in context", async () => {
    givenContext({
      loginDisplay: "separate",
      identifiers: ["email", "phone"],
      activeIdentifierType: "phone",
      withoutCountryCodes: true,
    });
    await renderScreen();

    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /select country/i })
    ).toBeInTheDocument();

    await ScreenTestUtils.fillInput("Phone number*", "+12015550123");
    await ScreenTestUtils.fillInput("Password*", "SecurePass123!");
    await ScreenTestUtils.clickButton(/^continue$/i);

    expect(login).toHaveBeenCalledWith({
      username: "+12015550123",
      password: "SecurePass123!",
    });
  });

  it("shows a disallowed country error next to the phone field and keeps the entered values", async () => {
    const message =
      "The country code associated with this phone number is not supported for this application.";
    givenContext({
      loginDisplay: "unified",
      identifiers: ["phone"],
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

    expect(
      screen.getByRole("group", { name: "Phone number" })
    ).toHaveTextContent(message);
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
      loginDisplay: "unified",
      identifiers: ["phone"],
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

    expect(
      screen.getByRole("group", { name: "Phone number" })
    ).toHaveTextContent(message);
    expect(screen.getByRole("textbox", { name: "Phone number*" })).toHaveValue(
      "+81312345678"
    );
    expect(
      screen.getByRole("combobox", { name: "Country" })
    ).toHaveDisplayValue("Select Country");
  });
});
