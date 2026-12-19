import { expect, test } from "vitest";
import { balance, total, type RecordItem } from "./models/ledger";
const d: RecordItem = {
  id: "1",
  name: "Lou",
  label: "Loyer",
  start: "2025-01-01",
  due: "2025-03-01",
  kind: "loan",
  note: "",
  amount: 10000,
  payments: [{ id: "a", amount: 999, date: "2025-02-10" }],
};
test("respecte les dates et les centimes", () => {
  expect(balance(d, "2024-12-31")).toBe(0);
  expect(balance(d, "2025-02-09")).toBe(10000);
  expect(balance(d, "2025-02-10")).toBe(9001);
});
test("sépare les soldes", () => {
  const items = [d, { ...d, kind: "debt" as const, amount: 1500 }];
  expect(total(items, "loan")).toBe(9001);
  expect(total(items, "debt")).toBe(501);
});
