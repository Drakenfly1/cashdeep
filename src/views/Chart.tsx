import { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { total, day, type RecordItem } from "../models/ledger";
import { eur } from "./shared";
const colors = ["#385bf5", "#ff9054"];
export default function Chart({ items }: { items: RecordItem[] }) {
  const [months, set] = useState(6);
  const now = new Date(day());
  const data = Array.from({ length: months }, (_, i) => {
    const end = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 2 - months + i, 0),
    );
    const at = end.toISOString().slice(0, 10);
    const month = end
      .toLocaleString("fr", { month: "short", timeZone: "UTC" })
      .replace(".", "");
    return {
      month: month[0].toUpperCase() + month.slice(1),
      Créances: total(items, "loan", at),
      Dettes: total(items, "debt", at),
    };
  });
  return (
    <article className="chart">
      <div className="line">
        <h2>Évolution des soldes</h2>
        <select
          aria-label="Période"
          value={months}
          onChange={(e) => set(+e.target.value)}
        >
          {[3, 6, 12].map((m) => (
            <option value={m} key={m}>
              {m} derniers mois
            </option>
          ))}
        </select>
      </div>
      <div className="legend">
        <i />
        Créances
        <i />
        Dettes
      </div>
      <div style={{ height: 215 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 17, bottom: 0, left: 0 }}
          >
            <defs>
              {colors.map((c, i) => (
                <linearGradient id={"g" + i} key={c} x2="0" y2="1">
                  <stop stopColor={c} stopOpacity=".18" />
                  <stop offset="100%" stopColor={c} stopOpacity=".01" />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid
              vertical={false}
              strokeDasharray="4 4"
              stroke="#e4e8f1"
            />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              dy={8}
              minTickGap={10}
            />
            <YAxis
              width={57}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) =>
                v >= 100000 ? v / 100000 + " k €" : v / 100 + " €"
              }
            />
            <Tooltip formatter={(v) => eur(Number(v))} />
            {["Créances", "Dettes"].map((k, i) => (
              <Area
                key={k}
                dataKey={k}
                type="monotone"
                stroke={colors[i]}
                fill={"url(#g" + i + ")"}
                strokeWidth={3}
                dot={{ r: 4, fill: "white", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
}
