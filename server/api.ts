import express from "express";
import { DatabaseSync } from "node:sqlite";
import { createHash, randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";
import {
  entry,
  payment,
  balance,
  samples,
  type RecordItem,
} from "../src/models/ledger.ts";
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export function api(dir = process.env.CASHDEEP_DIR || resolve("../.cashdeep")) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(resolve(dir, "ledger.sqlite"));
  db.exec(
    "CREATE TABLE IF NOT EXISTS spaces (id TEXT PRIMARY KEY, token TEXT UNIQUE, items TEXT, version INTEGER DEFAULT 0, user TEXT DEFAULT 'Alex Martin')",
  );
  const router = express.Router();
  router.use(express.json({ limit: "32kb" }));
  router.use((req, res) => {
    res.set("Cache-Control", "no-store");
    const fail = (error: string, code = 400) =>
      res.status(code).json({ error });
    const key = req.headers.authorization?.match(
      /^Bearer ([a-f0-9]{64})$/,
    )?.[1];
    if (!key) return fail("Accès refusé", 401);
    const id = hash(key);
    if (req.path === "/v1/agent" && req.method === "GET") {
      const row = db.prepare("SELECT items FROM spaces WHERE token=?").get(id);
      if (!row) return fail("Accès refusé", 401);
      return res.json({
        currency: "EUR",
        unit: "cent",
        items: JSON.parse(String(row.items)).map((d: RecordItem) => ({
          ...d,
          note: undefined,
          remaining: balance(d),
        })),
      });
    }
    if (req.path !== "/ledger") return fail("Route inconnue", 404);
    if (req.method === "POST" && req.body?.action === "init")
      db.prepare("INSERT OR IGNORE INTO spaces(id,items) VALUES(?,?)").run(
        id,
        JSON.stringify(samples()),
      );
    const row = db.prepare("SELECT * FROM spaces WHERE id=?").get(id);
    if (!row) return fail("Espace introuvable", 404);
    let items: RecordItem[] = JSON.parse(String(row.items)),
      token = row.token,
      user = row.user,
      version = Number(row.version),
      secret: string | undefined;
    const b = req.body;
    if (req.method === "POST" && b?.action !== "init") {
      if (b?.version !== version)
        return fail("Données modifiées. Actualisez la page.", 409);
      try {
        const d = items.find((x) => x.id === b.id);
        switch (b.action) {
          case "add":
            items.unshift({
              ...entry.parse(b.data),
              id: crypto.randomUUID(),
              payments: [],
            });
            break;
          case "clear":
            items = items.filter((x) => !x.sample);
            break;
          case "profile":
            user = z.string().trim().min(1).max(60).parse(b.data);
            break;
          case "enable":
            secret = randomBytes(32).toString("hex");
            token = hash(secret);
            break;
          case "disable":
            token = null;
            break;
          default:
            if (!d) return fail("Opération inconnue");
            if (b.action === "delete") items = items.filter((x) => x !== d);
            else if (b.action === "edit") {
              Object.assign(d, entry.parse(b.data));
              if (balance(d) < 0 || d.payments.some((p) => p.date < d.start))
                return fail("Montant ou date incompatible avec les versements");
            } else if (b.action === "pay") {
              const p = payment.parse(b.data);
              if (p.amount > balance(d) || p.date < d.start)
                return fail("Vérifiez le montant et la date du versement");
              d.payments.unshift({ ...p, id: crypto.randomUUID() });
            } else if (b.action === "undo")
              d.payments = d.payments.filter((p) => p.id !== b.data);
            else return fail("Commande inconnue");
        }
      } catch {
        return fail("Vérifiez les champs, les dates et les montants.");
      }
      if (
        !db
          .prepare(
            "UPDATE spaces SET items=?, token=?,user=?,version=version+1 WHERE id=? AND version=?",
          )
          .run(JSON.stringify(items), token, user, id, version).changes
      )
        return fail("Actualisez la page", 409);
      version++;
    } else if (!["GET", "POST"].includes(req.method))
      return fail("Méthode invalide", 405);
    return res.json({ items, agent: !!token, user, version, secret });
  });
  return router;
}
