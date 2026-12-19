import { useState, useEffect, useEffectEvent } from "react";
import type { Ledger } from "../models/ledger";
function getKey() {
  let key = localStorage.getItem("space");
  if (!key) {
    key = Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
    localStorage.setItem("space", key);
  }
  return key;
}
export function useLedger() {
  const [key] = useState(getKey);
  const [state, set] = useState<Ledger>(),
    [error, err] = useState(""),
    [busy, wait] = useState(false);
  async function send(action: string, data?: unknown, id?: string) {
    wait(true);
    err("");
    try {
      const res = await fetch("/api/ledger", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action, data, id, version: state?.version }),
      });
      const { secret, error, ...result } = await res.json();
      if (!res.ok) throw Error(error);
      set(result);
      return { secret: secret as string | undefined };
    } catch (e) {
      err(e instanceof Error ? e.message : "Connexion impossible");
    } finally {
      wait(false);
    }
  }
  const initialize = useEffectEvent(() => send("init"));
  useEffect(() => {
    const timer = setTimeout(() => void initialize(), 0);
    return () => clearTimeout(timer);
  }, []);
  return { state, error, send, busy, err };
}
