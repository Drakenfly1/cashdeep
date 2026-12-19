import { useState } from "react";
import {
  LayoutDashboard,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Users,
  History,
  Settings,
  Search,
  Bell,
  Plus,
  ChevronRight,
  Menu,
  Download,
  Layers,
  Plug,
  ArrowLeftRight,
} from "lucide-react";
import { useLedger } from "./controllers/useLedger";
import { balance, day, total, type RecordItem } from "./models/ledger";
import { Overview } from "./views/Overview";
import { Avatar } from "./views/Avatar";
import { date, eur } from "./views/shared";
import { Editor } from "./views/Editor";
const pages = [
  "Tableau de bord",
  "Opérations",
  "Créances",
  "Dettes",
  "Échéances",
  "Contacts",
  "Versements",
  "Agent IA",
  "Paramètres",
];
const icons = [
  LayoutDashboard,
  ArrowLeftRight,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Users,
  History,
  Plug,
  Settings,
];
const status = (d: RecordItem) =>
  !balance(d) ? "Soldée" : d.due < day() ? "En retard" : "En cours";
function download(rows: string[][]) {
  const csv = rows
    .map((row) =>
      row
        .map(
          (s) =>
            '"' +
            (/^[\s]*[+=@-]/.test(s) ? "'" : "") +
            s.replaceAll('"', '""') +
            '"',
        )
        .join(";"),
    )
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["\uFEFF" + csv], { type: "text/csv" }),
  );
  link.download = "cashdeep.csv";
  link.click();
  URL.revokeObjectURL(link.href);
}
export default function App() {
  const { state, send, error, err, busy } = useLedger();
  const [page, set] = useState(0),
    [filter, choose] = useState(""),
    [query, search] = useState(""),
    [mode, edit] = useState(""),
    [id, select] = useState(""),
    [menu, toggle] = useState(false),
    [token, reveal] = useState("");

  if (!state) return <p>{error || "Chargement…"}</p>;
  const { items, user, agent } = state;
  const names = [...new Set(items.map((d) => d.name))];
  function go(i: number) {
    set(i);
    search("");
    choose("");
    toggle(false);
    err("");
    reveal("");
    window.scrollTo(0, 0);
  }
  function open(d: RecordItem) {
    select(d.id);
    edit("detail");
  }
  const rows = items
    .filter(
      (d) =>
        (page !== 2 || d.kind === "loan") &&
        (page !== 3 || d.kind === "debt") &&
        (page !== 4 || balance(d)) &&
        (!filter || status(d) === filter) &&
        [d.name, d.label]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      page === 4 ? a.due.localeCompare(b.due) : b.start.localeCompare(a.start),
    );
  const alerts = items.filter((d) => status(d) === "En retard").length;
  const nav = (i: number) => {
    const Icon = icons[i];
    return (
      <button
        key={i}
        className={page === i ? "selected" : ""}
        onClick={() => go(i)}
      >
        <Icon />
        {pages[i]}
        {i === 4 && alerts > 0 && <em>{alerts}</em>}
      </button>
    );
  };
  return (
    <div className={menu ? "wrapper expanded" : "wrapper"}>
      {menu && (
        <button
          className="shade"
          aria-label="Fermer le menu"
          onClick={() => toggle(false)}
        />
      )}
      <aside>
        <div className="brand">
          <span>
            <Layers />
          </span>
          Cashdeep
        </div>
        <h4>Menu principal</h4>
        {icons.slice(0, 7).map((_, i) => nav(i))}
        <h4>Outils</h4>
        {nav(7)}
        {nav(8)}
        <button className="profile" onClick={() => go(8)}>
          <Avatar name={user} />
          <div>
            {user}
            <small>Espace personnel</small>
          </div>
          <ChevronRight />
        </button>
      </aside>
      <main>
        <header>
          <button
            className="mobile"
            aria-label="Menu"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <div className="search">
            <Search />
            <input
              placeholder="Rechercher une opération…"
              value={query}
              onChange={(e) => {
                if (![1, 2, 3, 4, 6].includes(page)) go(1);
                search(e.target.value);
              }}
            />
          </div>
          <div className="today">
            <CalendarDays />
            {date(day())}
          </div>
          <button
            className="bell"
            aria-label="Retards"
            onClick={() => {
              go(4);
              choose("En retard");
            }}
          >
            <Bell />
            {!!alerts && <i />}
          </button>
          <button onClick={() => go(8)}>
            <Avatar name={user} />
          </button>
        </header>
        <section>
          <div className="line title">
            <div>
              <h1>{pages[page]}</h1>
              {!page && <p>Vue d’ensemble de vos créances et dettes</p>}
            </div>
            {page < 7 && (
              <button
                className="primary"
                onClick={() => {
                  select("");
                  edit("add");
                }}
              >
                <Plus /> Nouvelle opération
              </button>
            )}
          </div>
          {error && !mode && <p role="alert">{error}</p>}
          {!page && <Overview items={items} open={open} more={() => go(4)} />}
          {page <= 4 && (
            <article className="table">
              <div className="line">
                <h2>
                  {page === 0
                    ? "Opérations récentes"
                    : rows.length + " opération(s)"}
                </h2>
                {!page ? (
                  <button className="link" onClick={() => go(1)}>
                    Tout voir <ChevronRight />
                  </button>
                ) : (
                  <div className="row">
                    <select
                      aria-label="Statut"
                      value={filter}
                      onChange={(e) => choose(e.target.value)}
                    >
                      <option value="">Tous les statuts</option>
                      {[
                        "En cours",
                        "En retard",
                        ...(page === 4 ? [] : ["Soldée"]),
                      ].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    <button
                      aria-label="Exporter CSV"
                      onClick={() =>
                        download([
                          [
                            "Contact",
                            "Objet",
                            "Type",
                            "Initial EUR",
                            "Restant EUR",
                            "Date",
                            "Échéance",
                          ],
                          ...rows.map((d) => [
                            d.name,
                            d.label,
                            d.kind === "loan" ? "Créance" : "Dette",
                            String(d.amount / 100),
                            String(balance(d) / 100),
                            d.start,
                            d.due,
                          ]),
                        ])
                      }
                    >
                      <Download />
                    </button>
                  </div>
                )}
              </div>
              <div className="grid head">
                <span>Contact</span>
                <span>Type</span>
                <span>Montant</span>
                <span>Restant</span>
                <span>Échéance</span>
                <span>Statut</span>
              </div>
              {rows.slice(0, page ? undefined : 5).map((d) => (
                <button className="grid" key={d.id} onClick={() => open(d)}>
                  <div className="row">
                    <Avatar name={d.name} />
                    <div>
                      {d.name}
                      <small>{d.label}</small>
                    </div>
                  </div>
                  <span className={d.kind}>
                    {d.kind === "loan" ? (
                      <>
                        <ArrowDownLeft />
                        Créance
                      </>
                    ) : (
                      <>
                        <ArrowUpRight />
                        Dette
                      </>
                    )}
                  </span>
                  <span>{eur(d.amount)}</span>
                  <b>{eur(balance(d))}</b>
                  <span>{date(d.due)}</span>
                  <span
                    className={
                      "badge s" +
                      (status(d) === "En retard"
                        ? "n"
                        : status(d) === "Soldée"
                          ? "l"
                          : "a")
                    }
                  >
                    {status(d)}
                  </span>
                  <ChevronRight />
                </button>
              ))}
              {!rows.length && <p>Aucune opération trouvée.</p>}
            </article>
          )}
          {page === 5 && (
            <article>
              {names.map((n) => {
                const list = items.filter((d) => d.name === n);
                return (
                  <button
                    className="due"
                    key={n}
                    onClick={() => {
                      go(1);
                      search(n);
                    }}
                  >
                    <Avatar name={n} />
                    {n}
                    <b>{eur(total(list, "loan") - total(list, "debt"))}</b>
                    <ChevronRight />
                  </button>
                );
              })}
              {!names.length && "Ajoutez une opération pour créer un contact."}
            </article>
          )}
          {page === 6 && (
            <article>
              {rows
                .flatMap((d) => d.payments.map((p) => ({ ...p, d })))
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((p) => (
                  <button className="due" key={p.id} onClick={() => open(p.d)}>
                    <Avatar name={p.d.name} />
                    <div>
                      {p.d.name}
                      <small>
                        {date(p.date)} · {p.d.label}
                      </small>
                    </div>
                    <b className={p.d.kind}>{eur(p.amount)}</b>
                  </button>
                ))}
              {!rows.some((d) => d.payments.length) && "Aucun versement."}
            </article>
          )}
          {page === 7 && (
            <article className="options">
              <h2>API en lecture seule · {agent ? "Active" : "Désactivée"}</h2>
              <p>
                Autorisez un agent de confiance à lire les contacts, montants,
                objets, échéances et versements. Les notes privées sont exclues.
              </p>
              <code>GET /api/v1/agent</code>
              <p>
                Utilisez un serveur HTTPS et l’en-tête Authorization avec le
                préfixe Bearer suivi du jeton.
              </p>
              {token && (
                <>
                  <p>
                    Copiez le jeton maintenant. Il ne sera plus affiché après
                    avoir quitté cette page.
                  </p>
                  <code>{token}</code>
                </>
              )}
              <button
                className="primary"
                disabled={busy}
                onClick={async () => {
                  if (!agent || confirm("Remplacer le jeton existant ?"))
                    reveal((await send("enable"))?.secret || "");
                }}
              >
                {agent ? "Renouveler" : "Créer un jeton"}
              </button>
              {agent && (
                <button
                  onClick={async () => {
                    await send("disable");
                    reveal("");
                  }}
                >
                  Révoquer
                </button>
              )}
            </article>
          )}
          {page === 8 && (
            <article className="options">
              <h2>Espace personnel · EUR</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void send(
                    "profile",
                    new FormData(e.currentTarget).get("user"),
                  );
                }}
              >
                <label>
                  Nom affiché
                  <input
                    name="user"
                    defaultValue={user}
                    required
                    maxLength={60}
                  />
                </label>
                <button className="primary">Enregistrer</button>
              </form>
              <p>
                Votre accès dépend de la clé enregistrée dans ce navigateur.
                Conservez-la en lieu sûr avant d’effacer vos données locales.
              </p>
              <button
                onClick={() =>
                  prompt(
                    "Clé privée de votre espace",
                    localStorage.getItem("space") || "",
                  )
                }
              >
                Afficher ma clé privée
              </button>
              <button
                onClick={async () => {
                  const key = prompt(
                    "Clé privée à restaurer (sauvegardez votre clé actuelle avant de changer)",
                  );
                  if (
                    key &&
                    /^[a-f0-9]{64}$/.test(key) &&
                    (
                      await fetch("/api/ledger", {
                        headers: { Authorization: "Bearer " + key },
                      })
                    ).ok
                  ) {
                    localStorage.setItem("space", key);
                    location.reload();
                  } else if (key) err("Clé invalide");
                }}
              >
                Changer d’espace
              </button>
              {items.some((d) => d.sample) && (
                <button
                  onClick={() =>
                    confirm(
                      "Effacer tous les exemples, y compris ceux modifiés ?",
                    ) && send("clear")
                  }
                >
                  Effacer les exemples
                </button>
              )}
            </article>
          )}
          {!page && items.some((d) => d.sample) && (
            <button className="link" onClick={() => go(8)}>
              Gérer les données d’exemple
            </button>
          )}
        </section>
      </main>
      {mode && (
        <Editor
          item={items.find((d) => d.id === id)}
          names={names}
          kind={page === 3 ? "debt" : "loan"}
          mode={mode}
          change={(m) => {
            edit(m);
            err("");
          }}
          busy={busy}
          error={error}
          save={async (a, data) => {
            if (await send(a, data, id))
              edit(a === "delete" || a === "add" ? "" : "detail");
          }}
        />
      )}
    </div>
  );
}
