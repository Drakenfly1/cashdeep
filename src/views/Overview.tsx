import { lazy, Suspense } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  ChevronRight,
  CalendarDays,
} from "lucide-react";

import { balance, total, day, type RecordItem } from "../models/ledger";
import { Avatar } from "./Avatar";
import { eur, date } from "./shared";
const Chart = lazy(() => import("./Chart"));
export function Overview({
  items,
  open,
  more,
}: {
  items: RecordItem[];
  open: (d: RecordItem) => void;
  more: () => void;
}) {
  const loans = total(items, "loan"),
    debts = total(items, "debt");
  const active = items.filter((d) => balance(d));
  const due = active
    .filter((d) => d.due >= day())
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 4);
  return (
    <>
      <div className="cards">
        {[Wallet, ArrowDownLeft, ArrowUpRight].map((Icon, i) => {
          const count = active.filter(
            (d) => d.kind === (i === 1 ? "loan" : "debt"),
          ).length;
          return (
            <article key={i}>
              <div className="row">
                <span className="tile">
                  <Icon size={20} />
                </span>
                {["Solde net", "À recevoir", "À rembourser"][i]}
              </div>
              <strong>{eur([loans - debts, loans, debts][i])}</strong>
              <small>
                {i
                  ? count +
                    (i === 1 ? " créance" : " dette") +
                    (count > 1 ? "s actives" : " active")
                  : "Créances − Dettes"}
              </small>
              {!i ? (
                <svg
                  className="wave"
                  viewBox="0 0 200 160"
                  preserveAspectRatio="none"
                >
                  {Array.from({ length: 26 }, (_, j) => (
                    <path
                      key={j}
                      d={`M0 ${170 + j * 2} C90 ${70 - j * 2} 130 ${225 - j * 5} 210 ${30 - j * 3}`}
                      stroke="white"
                      opacity=".21"
                      fill="none"
                    />
                  ))}
                </svg>
              ) : (
                <svg className="spark" viewBox="0 0 100 44">
                  <polyline
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    fill="none"
                    points={Array.from({ length: 12 }, (_, j) =>
                      total(
                        items,
                        i === 1 ? "loan" : "debt",
                        day((j - 11) * 14),
                      ),
                    )
                      .map(
                        (v, j, vs) =>
                          j * 9 + "," + (40 - (v / Math.max(...vs, 1)) * 36),
                      )
                      .join(" ")}
                  />
                </svg>
              )}
            </article>
          );
        })}
      </div>
      <div className="split">
        <Suspense fallback={<article>Chargement du graphique…</article>}>
          <Chart items={items} />
        </Suspense>
        <article>
          <div className="line">
            <h2>Prochaines échéances</h2>
            <button className="link" onClick={more}>
              Voir tout <ChevronRight size={15} />
            </button>
          </div>
          {due.map((d) => (
            <button className="due" key={d.id} onClick={() => open(d)}>
              <Avatar name={d.name} />
              <div>
                {d.name}
                <small>
                  <CalendarDays size={13} /> {date(d.due)}
                </small>
              </div>
              <b className={d.kind}>
                {d.kind === "loan" ? "+" : "−"} {eur(balance(d))}
              </b>
            </button>
          ))}
          {!due.length && <p>Aucune échéance à venir.</p>}
        </article>
      </div>
    </>
  );
}
