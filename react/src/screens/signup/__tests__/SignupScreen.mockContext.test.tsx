import { screen } from "@testing-library/react";

import {
  captureSubmittedForms,
  loadMockContext,
  renderWithMockContext,
} from "@/test/mock-context/mockContext";

// Real SDK instead of the stubs in src/__mocks__ (see mockContext.tsx)
jest.mock(
  "@auth0/auth0-acul-react/signup",
  () =>
    jest.requireActual(
      "../../../../../node_modules/@auth0/auth0-acul-react/dist/screens/signup.js"
    ),
  { virtual: true }
);
jest.mock(
  "@auth0/auth0-acul-js/signup",
  () =>
    jest.requireActual(
      "../../../../../node_modules/@auth0/auth0-acul-js/dist/screens/signup/index.js"
    ),
  { virtual: true }
);
jest.mock(
  "@auth0/auth0-acul-js",
  () =>
    jest.requireActual(
      "../../../../../node_modules/@auth0/auth0-acul-js/dist/index.js"
    ),
  { virtual: true }
);

// jsdom loads no theme CSS; place the alternative actions below the form as the default theme does
jest.mock("@/utils/helpers/tokenUtils", () => ({
  extractTokenValue: () => "bottom",
}));

let fireEvent: Awaited<ReturnType<typeof renderWithMockContext>>["fireEvent"];
let submit: () => Promise<void>;

const renderVariant = async (
  variant: string,
  loginDisplay: "unified" | "separate"
) => {
  const rendered = await renderWithMockContext(
    loadMockContext(`signup/signup/${variant}`, { loginDisplay }),
    () => import("../index")
  );
  fireEvent = rendered.fireEvent;
  submit = () =>
    rendered.act(async () => {
      rendered.fireEvent.change(screen.getByLabelText(/^password/i), {
        target: { value: "ValidPass123!" },
      });
      rendered.fireEvent.click(
        screen.getByRole("button", { name: /^continue$/i })
      );
    });
};

const phoneInput = () => screen.getByRole("textbox", { name: /phone/i });

// Signup does not depend on login_display; both values must render the same phone input.
describe.each(["unified", "separate"] as const)(
  "SignupScreen with mock context, %s login display",
  (loginDisplay) => {
    let submitted: Record<string, string>[];

    beforeEach(() => {
      submitted = captureSubmittedForms();
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it("lists exactly the available countries, preselects the recommended one, and submits the national number with its country", async () => {
      await renderVariant("typed-phone", loginDisplay);

      const country = screen.getByRole("combobox", { name: "Country" });
      expect(
        [...(country as HTMLSelectElement).options].map((option) => option.text)
      ).toEqual([
        "Select Country",
        "France (+33)",
        "Germany (+49)",
        "United Kingdom (+44)",
        "United States (+1)",
      ]);
      expect(country).toHaveDisplayValue("United States (+1)");

      fireEvent.change(phoneInput(), { target: { value: "201 555 0123" } });
      await submit();

      expect(submitted).toHaveLength(1);
      expect(submitted[0]).toMatchObject({
        identifier_phone: "2015550123",
        identifier_phone_country_code: "US",
      });
    });

    it("leaves the country unset without a recommended country", async () => {
      await renderVariant("typed-phone-no-recommended", loginDisplay);

      const country = screen.getByRole("combobox", { name: "Country" });
      expect(country).toHaveDisplayValue("Select Country");

      fireEvent.change(country, { target: { value: "FR|+33" } });
      fireEvent.change(phoneInput(), { target: { value: "612345678" } });
      await submit();

      expect(submitted[0]).toMatchObject({
        identifier_phone: "612345678",
        identifier_phone_country_code: "FR",
      });
    });

    it("falls back to the previous country picker without country codes", async () => {
      await renderVariant("typed-no-country-codes", loginDisplay);

      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /select country/i })
      ).toBeInTheDocument();

      fireEvent.change(phoneInput(), { target: { value: "+12015550123" } });
      await submit();

      expect(submitted[0]).toMatchObject({ phone_number: "+12015550123" });
      expect(submitted[0]).not.toHaveProperty("identifier_phone_country_code");
    });

    it("shows a disallowed country error next to the phone field and keeps the echoed number", async () => {
      await renderVariant("typed-country-rejected", loginDisplay);

      expect(screen.getByRole("group", { name: /phone/i })).toHaveTextContent(
        "The country code associated with this phone number is not supported for this application."
      );
      expect(phoneInput()).toHaveValue("+33612345678");
      expect(
        screen.getByRole("combobox", { name: "Country" })
      ).toHaveDisplayValue("Select Country");
    });
  }
);
