import { screen } from "@testing-library/react";

import {
  captureSubmittedForms,
  loadMockContext,
  optionValues,
  renderWithMockContext,
} from "@/test/mock-context/mockContext";

// Real SDK instead of the stubs in src/__mocks__ (see mockContext.tsx)
jest.mock(
  "@auth0/auth0-acul-react/login",
  () =>
    jest.requireActual(
      "../../../../../node_modules/@auth0/auth0-acul-react/dist/screens/login.js"
    ),
  { virtual: true }
);
jest.mock(
  "@auth0/auth0-acul-js/login",
  () =>
    jest.requireActual(
      "../../../../../node_modules/@auth0/auth0-acul-js/dist/screens/login/index.js"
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

const renderVariant = async (variant: string) => {
  const rendered = await renderWithMockContext(
    loadMockContext(`login/login/${variant}`),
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

describe("LoginScreen with mock context", () => {
  let submitted: Record<string, string>[];

  beforeEach(() => {
    submitted = captureSubmittedForms();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("unified display", () => {
    it("shows one identifier input and submits it untyped when several identifiers are enabled", async () => {
      await renderVariant("typed-unified-multi");

      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
      expect(screen.getAllByRole("textbox")).toHaveLength(1);

      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "+12015550123" },
      });
      await submit();

      expect(submitted).toHaveLength(1);
      expect(submitted[0]).toMatchObject({ username: "+12015550123" });
      expect(submitted[0]).not.toHaveProperty("identifier_type");
    });

    it("submits a typed phone with its country for a phone only connection", async () => {
      await renderVariant("typed-unified-phone-only");

      const country = screen.getByRole("combobox", { name: "Country" });
      expect(country).toHaveDisplayValue("United States (+1)");

      fireEvent.change(screen.getByRole("textbox", { name: /phone/i }), {
        target: { value: "201 555 0123" },
      });
      await submit();

      expect(submitted[0]).toMatchObject({
        identifier_type: "phone",
        identifier_phone: "2015550123",
        identifier_phone_country_code: "US",
      });
    });
  });

  describe("separate display", () => {
    it("shows the email input for an active email identifier and offers the other types", async () => {
      await renderVariant("typed-separate-email");
      expect(screen.getByRole("textbox")).toHaveAttribute("type", "email");
      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /continue with phone/i })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /continue with username/i })
      ).toBeInTheDocument();

      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "user@example.com" },
      });
      await submit();

      expect(submitted[0]).toMatchObject({ identifier_type: "email" });
      expect(Object.values(submitted[0])).toContain("user@example.com");
    });

    it("shows a text input for an active username identifier", async () => {
      await renderVariant("typed-separate-username");

      expect(screen.getByRole("textbox")).toHaveAttribute("type", "text");
      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();

      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "jdoe" },
      });
      await submit();

      expect(submitted[0]).toMatchObject({ identifier_type: "username" });
      expect(Object.values(submitted[0])).toContain("jdoe");
    });

    it("shows the country selector and national number for an active phone identifier", async () => {
      await renderVariant("typed-separate-phone");

      const country = screen.getByRole("combobox", { name: "Country" });
      expect(optionValues(country)).toEqual([
        "FR|+33",
        "DE|+49",
        "GB|+44",
        "US|+1",
      ]);
      expect(country).toHaveDisplayValue("United States (+1)");

      fireEvent.change(country, { target: { value: "FR|+33" } });
      fireEvent.change(screen.getByRole("textbox", { name: /phone/i }), {
        target: { value: "612345678" },
      });
      await submit();

      expect(submitted[0]).toMatchObject({
        identifier_type: "phone",
        identifier_phone: "612345678",
        identifier_phone_country_code: "FR",
      });
    });

    it("switches to another identifier type through the alternative actions", async () => {
      await renderVariant("typed-separate-email");

      fireEvent.click(
        screen.getByRole("button", { name: /continue with phone/i })
      );

      expect(
        screen.getByRole("combobox", { name: "Country" })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /continue with email/i })
      ).toBeInTheDocument();
    });
  });

  it("falls back to the previous country picker and an untyped submit without country codes", async () => {
    await renderVariant("typed-no-country-codes");

    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /select country/i })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "+33612345678" },
    });
    await submit();

    expect(submitted[0]).toMatchObject({ username: "+33612345678" });
    expect(submitted[0]).not.toHaveProperty("identifier_type");
  });

  it("shows a disallowed country error next to the phone field and keeps the echoed number", async () => {
    await renderVariant("typed-country-rejected");

    const phoneGroup = screen.getByRole("group", { name: /phone/i });
    expect(phoneGroup).toHaveTextContent(
      "The country code associated with this phone number is not supported for this application."
    );
    expect(screen.getByRole("textbox", { name: /phone/i })).toHaveValue(
      "+33612345678"
    );
    const country = screen.getByRole("combobox", { name: "Country" });
    expect(country).toHaveDisplayValue("Select Country");
    expect(optionValues(country)).not.toContain("FR|+33");
  });
});
