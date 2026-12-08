import { describe, expect, it } from "vitest";
import { effectivePlan, parsePaidLink } from "./paid-link";

const reference = "98803d52-83de-4ecc-9815-b43512dd8dc6";
const link = { id: "plink_test", reference_id: reference, status: "paid", amount_paid: 500, currency: "INR" };
const payment = { id: "pay_test", status: "captured", amount: 500, currency: "INR" };

const event = (change: Partial<typeof payment> = {}) => ({
  payload: { payment_link: { entity: link }, payment: { entity: { ...payment, ...change } } },
});

describe("checkout verification", () => {
  it("accepts paid links with an exact captured amount and currency", () => {
    expect(parsePaidLink(event())).toEqual({
      p_checkout: reference, p_link: link.id, p_payment: payment.id, p_amount: 500, p_currency: "INR",
    });
  });

  it("rejects incomplete and mismatched payments", () => {
    expect(parsePaidLink(event({ amount: 499 }))).toBeNull();
    expect(parsePaidLink(event({ currency: "USD" }))).toBeNull();
    expect(parsePaidLink(event({ status: "authorized" }))).toBeNull();
    expect(parsePaidLink({})).toBeNull();
  });

  it("falls back to free when paid access expires", () => {
    expect(effectivePlan("pro", "2000-01-01")).toBe("free");
    expect(effectivePlan("pro", "2099-01-01")).toBe("pro");
    expect(effectivePlan("starter", null)).toBe("starter");
  });
});

