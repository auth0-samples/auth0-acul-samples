import { screen } from "@testing-library/react";

import {
  loadMockContext,
  renderWithMockContext,
} from "@/test/mock-context/mockContext";

// Real SDK instead of the stubs in src/__mocks__ (see mockContext.tsx)
jest.mock(
  "@auth0/auth0-acul-react/login-password",
  () =>
    jest.requireActual(
      "../../../../../node_modules/@auth0/auth0-acul-react/dist/screens/login-password.js"
    ),
  { virtual: true }
);
jest.mock(
  "@auth0/auth0-acul-js/login-password",
  () =>
    jest.requireActual(
      "../../../../../node_modules/@auth0/auth0-acul-js/dist/screens/login-password/index.js"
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
  "LoginPasswordScreen with mock context, %s login display",
  (loginDisplay) => {
    it("shows the phone carried from the identifier screen read only, without a country selector", async () => {
      await renderWithMockContext(
        loadMockContext("login-password/login-password/carried-phone", {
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
