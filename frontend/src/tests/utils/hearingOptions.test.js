import { describe, expect, it } from "vitest";
import { isAdjournedOutcome } from "../../utils/hearingOptions";

describe("isAdjournedOutcome", () => {
  it.each([
    "adjourned",
    "adjourned_sine_die",
    "Adjourned sine die",
    "Matter adjourned for service",
    "Adjournment to a later date",
  ])("recognizes adjournment wording: %s", (outcome) => {
    expect(isAdjournedOutcome(outcome)).toBe(true);
  });

  it.each(["Judgment reserved", "Matter not reached", "", null])(
    "does not classify non-adjournment outcomes: %s",
    (outcome) => {
      expect(isAdjournedOutcome(outcome)).toBe(false);
    },
  );
});
