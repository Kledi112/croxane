export const SIGNUP_GRANT = 100;
export const DAILY_DRIP = 10;

export const CREDIT_COSTS = {
  discovery: 5,
  ask: 2,
  a2a: 10,
  portrait: 20,
} as const;

export type CreditSpendReason = keyof typeof CREDIT_COSTS;
export type CreditLedgerReason =
  | "signup"
  | "daily_drip"
  | CreditSpendReason
  | "refund";

export type TokenProduct = {
  id: string;
  name: string;
  priceUsd: number;
  tokens: number;
  interval: "month" | "one_time";
  blurb: string;
  bestValue?: boolean;
};

export const TOKEN_PLANS: TokenProduct[] = [
  {
    id: "plan_starter",
    name: "Starter",
    priceUsd: 9,
    tokens: 1200,
    interval: "month",
    blurb: "Light Ask + discovery for casual use.",
  },
  {
    id: "plan_pro",
    name: "Pro",
    priceUsd: 19,
    tokens: 3500,
    interval: "month",
    blurb: "Regular A2A meetings and portraits.",
    bestValue: true,
  },
  {
    id: "plan_studio",
    name: "Studio",
    priceUsd: 49,
    tokens: 12000,
    interval: "month",
    blurb: "Power users who live in Ask and discovery.",
  },
];

export const TOKEN_TOPUPS: TokenProduct[] = [
  {
    id: "topup_small",
    name: "Small",
    priceUsd: 5,
    tokens: 400,
    interval: "one_time",
    blurb: "A quick top-up when you run low.",
  },
  {
    id: "topup_medium",
    name: "Medium",
    priceUsd: 15,
    tokens: 1400,
    interval: "one_time",
    blurb: "Best balance of price and tokens.",
    bestValue: true,
  },
  {
    id: "topup_large",
    name: "Large",
    priceUsd: 40,
    tokens: 4500,
    interval: "one_time",
    blurb: "Bulk tokens at the best rate.",
  },
];

export class InsufficientTokensError extends Error {
  readonly code = "insufficient_tokens" as const;
  readonly need: number;
  readonly have: number;

  constructor(need: number, have: number) {
    super(`Not enough Credits. Need ${need}, have ${have}.`);
    this.name = "InsufficientTokensError";
    this.need = need;
    this.have = have;
  }
}
