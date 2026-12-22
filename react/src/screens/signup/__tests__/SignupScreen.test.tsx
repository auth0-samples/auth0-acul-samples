import {
  signup,
  useCountryCodes,
  useErrors,
  usePasswordValidation,
  useSignupIdentifiers,
  useUntrustedData,
  useUsernameValidation,
} from "@auth0/auth0-acul-react/signup";
import { act, fireEvent, render, screen } from "@testing-library/react";

import { TypedIdentifierTestData } from "@/test/fixtures/typed-identifier-data";
import { ScreenTestUtils } from "@/test/utils/screen-test-utils";

import SignupScreen from "../index";

describe("SignupScreen", () => {
  const renderScreen = async () => {
    await act(async () => {
      render(<SignupScreen />);
    });
    await screen.findByRole("button", { name: /continue/i });
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render signup screen with all form elements", async () => {
    await renderScreen();

    // Verify basic screen structure using known text from mock
    expect(screen.getByText("Create Your Account")).toBeInTheDocument();
    expect(screen.getByText(/sign up to.*continue/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /continue/i })
    ).toBeInTheDocument();

    // Verify form fields are present
    expect(screen.getByLabelText(/email address\*/i)).toBeInTheDocument();
    expect(
      document.querySelector('input[name="password"]')
    ).toBeInTheDocument();
    expect(screen.getByText(/select country/i)).toBeInTheDocument(); // Country picker
  });

  it("should validate required fields and prevent submission with invalid data", async () => {
    await renderScreen();

    // Try to submit without filling required email
    await ScreenTestUtils.clickButton(/continue/i);

    expect(signup).not.toHaveBeenCalled();

    // Try with invalid email format
    await ScreenTestUtils.fillInput(/email address\*/i, "invalid-email");
    await ScreenTestUtils.clickButton(/continue/i);

    expect(signup).not.toHaveBeenCalled();
  });

  it("should successfully submit form with valid data and call signup function", async () => {
    await renderScreen();

    // Fill out the form with valid data
    await ScreenTestUtils.fillInput(/email address\*/i, "test@example.com");
    await ScreenTestUtils.fillInput(/password\*/i, "ValidPass123!");

    // Submit the form
    await ScreenTestUtils.clickButton(/continue/i);

    // Verify signup function was called with correct data
    expect(signup).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "test@example.com",
        password: "ValidPass123!",
      })
    );
  });

  it("should display password validation rules when user types and use username validation", async () => {
    await renderScreen();

    // Fill password to trigger validation display
    await ScreenTestUtils.fillInput(/password\*/i, "test123");

    // Verify hooks are called
    expect(useUsernameValidation).toHaveBeenCalled();
    expect(usePasswordValidation).toHaveBeenCalled();
  });

  it("should call useErrors hook and verify error handling integration", async () => {
    await renderScreen();

    // Verify useErrors hook was called during render
    expect(useErrors).toHaveBeenCalled();

    // Verify the component renders correctly with error handling in place
    expect(screen.getByText("Create Your Account")).toBeInTheDocument();

    // Verify form fields are present (errors would appear near these fields)
    expect(screen.getByLabelText(/email address\*/i)).toBeInTheDocument();
    expect(
      document.querySelector('input[name="password"]')
    ).toBeInTheDocument();

    // Verify submit button is available
    expect(
      screen.getByRole("button", { name: /continue/i })
    ).toBeInTheDocument();
  });

  it("should adapt form fields based on identifier configuration", async () => {
    // Test with phone as required identifier
    (useSignupIdentifiers as jest.Mock).mockReturnValue([
      { type: "phone", required: true },
      { type: "email", required: false },
      { type: "username", required: false },
    ]);

    await renderScreen();

    // Should show country picker for phone (required)
    expect(screen.getByText(/select country/i)).toBeInTheDocument();

    // Should show phone field
    const phoneInput = document.querySelector('input[name="phoneNumber"]');
    expect(phoneInput).toBeInTheDocument();

    // Should still render the form with submit button
    expect(
      screen.getByRole("button", { name: /continue/i })
    ).toBeInTheDocument();
  });
});

describe("SignupScreen typed phone identifier", () => {
  const renderScreen = async () => {
    await act(async () => {
      render(<SignupScreen />);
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
    await ScreenTestUtils.fillInput("Phone number*", "06 12 34 56 78");
    await ScreenTestUtils.fillInput(/password\*/i, "ValidPass123!");
    await ScreenTestUtils.clickButton(/^continue$/i);

    expect(signup).toHaveBeenCalledWith({
      phoneNumber: "0612345678",
      phoneCountryCode: "FR",
      password: "ValidPass123!",
    });
  });

  it("asks for a country when no recommended country is preselected", async () => {
    givenContext({ withoutRecommended: true });
    await renderScreen();

    expect(screen.getByRole("combobox", { name: "Country" })).toHaveValue("");
    await ScreenTestUtils.fillInput("Phone number*", "0612345678");
    await ScreenTestUtils.fillInput(/password\*/i, "ValidPass123!");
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

    await ScreenTestUtils.fillInput("Phone number*", "+33612345678");
    await ScreenTestUtils.fillInput(/password\*/i, "ValidPass123!");
    await ScreenTestUtils.clickButton(/^continue$/i);

    expect(signup).toHaveBeenCalledWith({
      phoneNumber: "+33612345678",
      password: "ValidPass123!",
    });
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
