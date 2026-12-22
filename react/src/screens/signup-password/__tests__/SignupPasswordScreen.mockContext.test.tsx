import { screen } from "@testing-library/react";

import {
  loadMockContext,
  renderWithMockContext,
} from "@/test/mock-context/mockContext";

// Real SDK instead of the stubs in src/__mocks__ (see mockContext.tsx)
jest.mock(
  "@auth0/auth0-acul-react/signup-password",
  () =>
    jest.requireActual(
      "../../../../../node_modules/@auth0/auth0-acul-react/dist/screens/signup-password.js"
    ),
  { virtual: true }
);
jest.mock(
  "@auth0/auth0-acul-js/signup-password",
  () =>
    jest.requireActual(
      "../../../../../node_modules/@auth0/auth0-acul-js/dist/screens/signup-password/index.js"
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

describe.each(["unified", "separate"] as const)(
  "SignupPasswordScreen with mock context, %s login display",
  (loginDisplay) => {
    it("shows the phone carried from the identifier screen read only, without a country selector", async () => {
      await renderWithMockContext(
        loadMockContext("signup-password/signup-password/carried-phone", {
          loginDisplay,
        }),
        () => import("../index")
      );

      const carried = screen.getByDisplayValue("+12015550123");
      expect(carried).toHaveAttribute("readonly");
      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("group", { name: /phone/i })
      ).not.toBeInTheDocument();
    });
  }
);
