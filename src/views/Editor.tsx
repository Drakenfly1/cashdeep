import { balance, day, type RecordItem } from "../models/ledger";
import { date, eur } from "./shared";
import { Trash2, Pencil, X } from "lucide-react";
import { useEffect, useRef } from "react";
type Props = {
  item?: RecordItem;
  mode: string;
  change: (m: string) => void;
  save: (a: string, data?: unknown) => void;
  error: string;
  busy: boolean;
  names: string[];
  kind: string;
};
export function Editor({
  item: d,
  mode,
  change,
  save,
  error,
  busy,
  names,
  kind,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const pay = mode === "pay";
  return (
    <dialog ref={ref} onCancel={() => change("")}>
      <div className="line">
        <h2>
          {mode === "detail"
            ? d?.name
            : pay
              ? "Enregistrer un versement"
              : d
                ? "Modifier l’opération"
                : "Nouvelle opération"}
        </h2>
        <button aria-label="Fermer" onClick={() => change("")}>
          <X />
        </button>
      </div>
      {d && mode === "detail" ? (
        <>
          <p>
            {d.label} · {d.kind === "loan" ? "Créance" : "Dette"}{" "}
            {d.sample ? "· Exemple" : ""}
          </p>
          <p>
            Du {date(d.start)} au {date(d.due)}
          </p>
          <strong>{eur(balance(d))} restants</strong> sur {eur(d.amount)}
          <p>{d.note}</p>
          <h3>Versements</h3>
          {!d.payments.length && <p>Aucun versement</p>}
          {d.payments.map((p) => (
            <div className="line" key={p.id}>
              {date(p.date)}
              <b>{eur(p.amount)}</b>
              <button
                aria-label="Annuler ce versement"
                onClick={() =>
                  confirm("Annuler ce versement ?") && save("undo", p.id)
                }
              >
                <Trash2 />
              </button>
            </div>
          ))}
          <div className="actions">
            <button
              onClick={() =>
                confirm("Supprimer cette opération et ses versements ?") &&
                save("delete")
              }
              aria-label="Supprimer"
            >
              <Trash2 />
            </button>
            <button onClick={() => change("edit")}>
              <Pencil /> Modifier
            </button>
            {balance(d) > 0 && (
              <button className="primary" onClick={() => change("pay")}>
                Versement
              </button>
            )}
          </div>
        </>
      ) : (
        <form
          key={mode}
          onSubmit={(e) => {
            e.preventDefault();
            const f = Object.fromEntries(new FormData(e.currentTarget));
            save(mode, { ...f, amount: Math.round(Number(f.amount) * 100) });
          }}
        >
          {!pay && (
            <>
              <label>
                Type
                <select name="kind" defaultValue={d?.kind || kind}>
                  <option value="loan">Créance · On me doit</option>
                  <option value="debt">Dette · Je dois</option>
                </select>
              </label>
              <label>
                Contact
                <input
                  name="name"
                  list="names"
                  required
                  maxLength={80}
                  defaultValue={d?.name}
                />
              </label>
              <datalist id="names">
                {names.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </datalist>
              <label>
                Objet
                <input
                  required
                  name="label"
                  maxLength={100}
                  defaultValue={d?.label}
                />
              </label>
            </>
          )}
          <label>
            Montant (€)
            <input
              type="number"
              name="amount"
              step=".01"
              min=".01"
              required
              max={pay && d ? balance(d) / 100 : 1e9}
              defaultValue={d ? (pay ? balance(d) : d.amount) / 100 : undefined}
            />
          </label>
          <label>
            Date
            <input
              type="date"
              name={pay ? "date" : "start"}
              max={day()}
              required
              min={pay ? d?.start : undefined}
              defaultValue={pay ? day() : d?.start || day()}
            />
          </label>
          {!pay && (
            <>
              <label>
                Échéance
                <input
                  type="date"
                  required
                  name="due"
                  defaultValue={d?.due || day(30)}
                />
              </label>
              <label>
                Note privée
                <textarea name="note" maxLength={1000} defaultValue={d?.note} />
              </label>
            </>
          )}
          <button className="primary" disabled={busy}>
            Enregistrer
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}
