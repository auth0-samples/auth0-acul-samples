import type { ComponentType } from "react";

/**
 * Helpers for tests that render a screen against a full Universal Login mock context
 * (the `public/screens/**` variants served to ul-context-inspector) through the real SDK,
 * instead of the hook stubs under `src/__mocks__`.
 *
 * A test file opts in by mapping the SDK entry points it needs to their built files, because
 * the SDK packages only export an `import` condition that Jest's CommonJS resolver skips:
 *
 *   jest.mock("@auth0/auth0-acul-react/login-id", () => jest.requireActual(SDK_REACT + "login-id.js"), { virtual: true });
 */

type MockContext = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/**
 * Reads a mock context variant, e.g. `login-id/login-id/typed-separate-phone`.
 * `loginDisplay` overrides `branding.themes.default.identifiers.login_display`.
 */
export const loadMockContext = (
  variant: string,
  { loginDisplay }: { loginDisplay?: "unified" | "separate" } = {}
): MockContext => {
  // Copied so a test's overrides never leak into the next one
  const context: MockContext = JSON.parse(
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    JSON.stringify(require(`../../../public/screens/${variant}.json`))
  );

  if (loginDisplay) {
    context.branding ??= {};
    context.branding.themes ??= {};
    context.branding.themes.default ??= {};
    context.branding.themes.default.identifiers = {
      ...context.branding.themes.default.identifiers,
      login_display: loginDisplay,
    };
  }

  return context;
};

/**
 * Collects the fields of every form the SDK submits (it posts a hidden form to the server).
 */
export const captureSubmittedForms = () => {
  const submitted: Record<string, string>[] = [];
  jest.spyOn(HTMLFormElement.prototype, "submit").mockImplementation(function (
    this: HTMLFormElement
  ) {
    submitted.push(
      Object.fromEntries(new FormData(this)) as Record<string, string>
    );
  });
  return submitted;
};

type TestingLibrary = typeof import("@testing-library/react/pure");

let cleanupCurrentRender: (() => void) | undefined;

afterEach(() => {
  cleanupCurrentRender?.();
  cleanupCurrentRender = undefined;
});

/**
 * Installs the context as `window.universal_login_context` and renders the screen.
 *
 * The SDK creates its screen instance from the context when its module first loads, so every
 * render starts from a fresh module registry. Testing Library is loaded into that same registry
 * (its `pure` build, cleaned up after each test) so it drives the same React copy as the screen;
 * use the returned `fireEvent` and `act` to interact with it. Queries can use the global `screen`.
 */
export const renderWithMockContext = async (
  context: MockContext,
  loadScreen: () => Promise<{ default: ComponentType }>
): Promise<Pick<TestingLibrary, "act" | "fireEvent">> => {
  jest.resetModules();
  (
    window as unknown as { universal_login_context: MockContext }
  ).universal_login_context = context;

  const testingLibrary: TestingLibrary = await import(
    "@testing-library/react/pure"
  );
  const { default: Screen } = await loadScreen();
  await testingLibrary.act(async () => {
    testingLibrary.render(<Screen />);
  });
  cleanupCurrentRender = testingLibrary.cleanup;

  return { act: testingLibrary.act, fireEvent: testingLibrary.fireEvent };
};

/** Option values of a select, without the empty placeholder option. */
export const optionValues = (select: HTMLElement) =>
  [...(select as HTMLSelectElement).options]
    .map((option) => option.value)
    .filter(Boolean);
