import { z } from "zod";
export const day = (offset = 0) =>
  new Date(Date.now() + 86400000 * offset).toISOString().slice(0, 10);
const money = z.number().int().positive().max(1e11);
const date = z.iso.date().min(10);
export const payment = z.object({
  amount: money,
  date: date.refine((d) => d <= day()),
});
export const entry = z
  .object({
    name: z.string().trim().min(1).max(80),
    label: z.string().trim().min(1).max(100),
    kind: z.enum(["loan", "debt"]),
    amount: money,
    start: date.refine((d) => d <= day()),
    due: date,
    note: z.string().max(1000),
  })
  .refine((d) => d.start <= d.due);
export type Entry = z.infer<typeof entry>;
export type RecordItem = Entry & {
  id: string;
  sample?: boolean;
  payments: (z.infer<typeof payment> & { id: string })[];
};
export type Ledger = {
  items: RecordItem[];
  agent: boolean;
  version: number;
  user: string;
};
export function balance(d: RecordItem, at = "9999-12-31") {
  return d.start > at
    ? 0
    : d.amount -
        d.payments.reduce((s, p) => s + (p.date <= at ? p.amount : 0), 0);
}
export function total(items: RecordItem[], kind: Entry["kind"], at?: string) {
  return items.reduce((s, d) => s + (d.kind === kind ? balance(d, at) : 0), 0);
}
export function samples(): RecordItem[] {
  const rows: [string, string, number, number, number, number, boolean?][] = [
    ["Sophie Martin", "Prêt personnel", 1500, 500, -10, 2],
    ["Lucas Bernard", "Achat ordinateur", 850, 0, -19, 5, true],
    ["Emma Dubois", "Avance de loyer", 1200, 600, -30, 8],
    ["Thomas Laurent", "Voyage", 750, 200, -42, -3, true],
    ["Camille Moreau", "Projet immobilier", 3800, 800, -53, 15],
    ["Hugo Petit", "Travaux", 2800, 800, -68, 22, true],
    ["Sarah Cohen", "Équipement", 2000, 1000, -82, 25],
    ["Antoine Roux", "Prêt familial", 4500, 1500, -106, 35],
    ["Julie Simon", "Formation", 2400, 1200, -120, 28, true],
    ["Nicolas Leroy", "Achat véhicule", 5500, 1650, -175, 47],
    ["Manon Richard", "Déménagement", 2200, 1200, -180, 53, true],
    ["Paul Girard", "Vacances", 1800, 1800, -149, 0],
  ];
  return rows.map(([name, label, amount, paid, start, due, debt]) => ({
    id: crypto.randomUUID(),
    name,
    label,
    kind: debt ? "debt" : "loan",
    amount: amount * 100,
    start: day(start),
    due: day(due),
    note: "",
    sample: true,
    payments: paid
      ? [
          {
            amount: paid * 100,
            date: day(Math.min(start + 9, 0)),
            id: crypto.randomUUID(),
          },
        ]
      : [],
  }));
}
