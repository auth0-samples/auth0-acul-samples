import { TypedIdentifierTestData } from "@/test/fixtures/typed-identifier-data";
import {
  getCountryOptions,
  restoreSubmittedPhone,
} from "@/utils/helpers/typedIdentifierUtils";

describe("restoreSubmittedPhone", () => {
  const options = getCountryOptions(TypedIdentifierTestData.countryCodes);

  it("splits an echoed number into the listed country and the national number", () => {
    expect(restoreSubmittedPhone(options, "+33612345678")).toEqual({
      phone: "612345678",
      countryKey: "FR|+33",
    });
  });

  it("prefers the longest matching dial code", () => {
    expect(restoreSubmittedPhone(options, "+18095550123")).toEqual({
      phone: "5550123",
      countryKey: "DO|+1809",
    });
  });

  it("prefers the recommended country when several share the matching dial code", () => {
    const sharedDialCode = getCountryOptions({
      available: [
        { code: "CA", label: "Canada", dialCode: "+1" },
        { code: "US", label: "United States", dialCode: "+1" },
      ],
      recommended: null,
    });

    expect(
      restoreSubmittedPhone(sharedDialCode, "+12015550123", "US").countryKey
    ).toBe("US|+1");
  });

  it("keeps the full number and leaves the country unset when no dial code matches", () => {
    expect(restoreSubmittedPhone(options, "+81312345678", "US")).toEqual({
      phone: "+81312345678",
      countryKey: "",
    });
  });

  it("keeps a number without a leading plus as entered", () => {
    expect(restoreSubmittedPhone(options, "612345678", "US")).toEqual({
      phone: "612345678",
      countryKey: "",
    });
  });

  it("preselects the recommended country when nothing was submitted", () => {
    expect(restoreSubmittedPhone(options, undefined, "US")).toEqual({
      phone: "",
      countryKey: "US|+1",
    });
  });
});
