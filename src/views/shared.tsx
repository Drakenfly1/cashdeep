export const eur = (v: number) =>
  (v / 100).toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: v % 100 ? 2 : 0,
  });
export const date = (d: string) =>
  new Date(d).toLocaleDateString("fr", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
