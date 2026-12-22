import {
  federatedSignup,
  signup,
  useCountryCodes,
  useErrors,
  useSignupIdentifiers,
  useTransaction,
  useUntrustedData,
  useUsernameValidation,
} from "@auth0/auth0-acul-react/signup-id";
import { act, fireEvent, render, screen } from "@testing-library/react";

import { CommonTestData } from "@/test/fixtures/common-data";
import { TypedIdentifierTestData } from "@/test/fixtures/typed-identifier-data";
import { ScreenTestUtils } from "@/test/utils/screen-test-utils";

import SignupIdScreen from "../index";

// Mock extractTokenValue to return a default value
jest.mock("@/utils/helpers/tokenUtils", () => ({
  extractTokenValue: jest.fn(() => "bottom"),
}));

describe("SignupIdScreen", () => {
  const renderScreen = async () => {
    await act(async () => {
      render(<SignupIdScreen />);
    });
    // Wait for primary action to ensure form is ready
    await screen.findByRole("button", {
      name: CommonTestData.commonTexts.continue,
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render screen with basic structure using CommonTestData", async () => {
    await renderScreen();

    expect(screen.getByText("Create Your Account")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: CommonTestData.commonTexts.continue })
    ).toBeInTheDocument();
    expect(screen.getByText(/Sign up to dev-tenant/)).toBeInTheDocument();
  });

  it("should render identifier fields with proper labels", async () => {
    await renderScreen();

    // Required field (phone) - should have asterisk
    expect(screen.getByLabelText("Phone Number*")).toBeInTheDocument();

    // Optional fields - should have (optional) suffix
    expect(
      screen.getByLabelText("Email Address (optional)")
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Username (optional)")).toBeInTheDocument();
  });

  it("should handle form submission with ScreenTestUtils", async () => {
    await renderScreen();

    // Fill form using ScreenTestUtils
    await ScreenTestUtils.fillInput(/Phone Number/i, "1234567890");
    await ScreenTestUtils.fillInput(/Email Address/i, "test@example.com");
    await ScreenTestUtils.fillInput(/Username/i, "testuser");

    // Submit using CommonTestData button text
    await ScreenTestUtils.clickButton(CommonTestData.commonTexts.continue);

    expect(signup).toHaveBeenCalledWith({
      phone: "1234567890",
      email: "test@example.com",
      username: "testuser",
    });
  });

  it("should render social connections from CommonTestData", async () => {
    await renderScreen();

    const mockTransaction = (useTransaction as jest.Mock).mock.results[0]
      ?.value;

    // Check for social connections using CommonTestData
    const connections = mockTransaction?.alternateConnections || [];
    expect(connections.length).toBeGreaterThan(0);
  });

  it("should handle federated signup using ScreenTestUtils", async () => {
    await renderScreen();

    await ScreenTestUtils.clickButton(/Continue with.*Google/i);

    expect(federatedSignup).toHaveBeenCalledWith({
      connection: "google-oauth2",
    });
  });

  it("should integrate with useErrors hook for error handling", async () => {
    await renderScreen();

    // Verify component renders correctly with error handling in place
    expect(screen.getByText("Create Your Account")).toBeInTheDocument();

    // Verify form structure is intact
    expect(screen.getByText(/Select Country/i)).toBeInTheDocument();
    const phoneInput = document.querySelector('input[name="phone"]');
    expect(phoneInput).toBeInTheDocument();
  });

  it("should render footer links using CommonTestData", async () => {
    await renderScreen();

    expect(screen.getByText("Already have an account?")).toBeInTheDocument();
    expect(
      screen.getByText(CommonTestData.commonTexts.login)
    ).toBeInTheDocument();
  });

  it("should call useSignupIdentifiers hook", async () => {
    await renderScreen();

    // Verify the hook is called to get identifier configuration
    expect(useSignupIdentifiers).toHaveBeenCalled();
  });

  it("should call useUsernameValidation when username field has value", async () => {
    await renderScreen();

    // Type in username field
    await ScreenTestUtils.fillInput(/Username/i, "testuser");

    // Verify username validation hook is called
    expect(useUsernameValidation).toHaveBeenCalled();
  });
});

describe("SignupIdScreen typed phone identifier", () => {
  const renderScreen = async () => {
    await act(async () => {
      render(<SignupIdScreen />);
    });
    await screen.findByRole("button", { name: /^continue$/i });
  };

  const givenContext = ({
    withoutCountryCodes = false,
    withoutRecommended = false,
    submittedFormData = null,
  }: {
    withoutCountryCodes?: boolean;
    withoutRecommended?: boolean;
    submittedFormData?: Record<string, string> | null;
  } = {}) => {
    (useCountryCodes as jest.Mock).mockReturnValue(
      withoutCountryCodes
        ? TypedIdentifierTestData.noCountryCodes
        : {
            ...TypedIdentifierTestData.countryCodes,
            recommended: withoutRecommended
              ? null
              : TypedIdentifierTestData.countryCodes.recommended,
          }
    );
    (useUntrustedData as jest.Mock).mockReturnValue(
      TypedIdentifierTestData.untrustedData(submittedFormData)
    );
    (useSignupIdentifiers as jest.Mock).mockReturnValue([
      { type: "phone", required: true },
      { type: "email", required: false },
    ]);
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
    consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it("lists exactly the available countries and preselects the recommended one", async () => {
    givenContext();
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
    expect(
      screen.getByRole("combobox", { name: "Country" })
    ).toHaveDisplayValue("United States (+1)");
    expect(
      screen.queryByRole("button", { name: /select country/i })
    ).not.toBeInTheDocument();
  });

  it("submits the national number with the selected ISO code", async () => {
    givenContext();
    await renderScreen();

    await selectCountry("FR|+33");
    await ScreenTestUtils.fillInput("Phone Number*", "06 12 34 56 78");
    await ScreenTestUtils.clickButton(/^continue$/i);

    expect(signup).toHaveBeenCalledWith({
      phone: "0612345678",
      phoneCountryCode: "FR",
    });
  });

  it("asks for a country when no recommended country is preselected", async () => {
    givenContext({ withoutRecommended: true });
    await renderScreen();

    expect(screen.getByRole("combobox", { name: "Country" })).toHaveValue("");
    await ScreenTestUtils.fillInput("Phone Number*", "0612345678");
    await ScreenTestUtils.clickButton(/^continue$/i);

    expect(signup).not.toHaveBeenCalled();
    expect(screen.getByText("Select a country")).toBeInTheDocument();
  });

  it("keeps the previous country picker and phone payload without countryCodes in context", async () => {
    givenContext({ withoutCountryCodes: true });
    await renderScreen();

    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /select country/i })
    ).toBeInTheDocument();

    await ScreenTestUtils.fillInput("Phone Number*", "+33612345678");
    await ScreenTestUtils.clickButton(/^continue$/i);

    expect(signup).toHaveBeenCalledWith({ phone: "+33612345678" });
  });

  it("shows a disallowed country error next to the phone field and keeps the entered values", async () => {
    const message =
      "The country code associated with this phone number is not supported for this application.";
    givenContext({
      submittedFormData: { phone_number: "+33612345678" },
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
      screen.getByRole("group", { name: "Phone Number" })
    ).toHaveTextContent(message);
    expect(screen.getByRole("textbox", { name: "Phone Number*" })).toHaveValue(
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
      submittedFormData: { phone_number: "+81312345678" },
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
      screen.getByRole("group", { name: "Phone Number" })
    ).toHaveTextContent(message);
    expect(screen.getByRole("textbox", { name: "Phone Number*" })).toHaveValue(
      "+81312345678"
    );
    expect(
      screen.getByRole("combobox", { name: "Country" })
    ).toHaveDisplayValue("Select Country");
  });
});
