import { test, expect } from "vitest";
import express from "express";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { api } from "./api.ts";
test("espace, paiements, concurrence et agent", async () => {
  const app = express();
  app.use("/api", api(mkdtempSync(join(tmpdir(), "cashdeep-"))));
  const server = app.listen(0, "127.0.0.1");
  try {
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw Error();
    const owner = "b".repeat(64);
    const request = (body?: object, key = owner, path = "ledger") =>
      fetch("http://127.0.0.1:" + address.port + "/api/" + path, {
        method: body ? "POST" : "GET",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
    await request({ action: "init" });
    expect((await request(undefined, "a".repeat(64))).status).toBe(404);
    const cleared = await (
      await request({ action: "clear", version: 0 })
    ).json();
    expect(cleared.items).toEqual([]);
    const { items } = await (
      await request({
        action: "add",
        version: 1,
        data: {
          name: "Lou",
          label: "Prêt",
          kind: "loan",
          amount: 1500,
          start: "2024-01-01",
          due: "2024-02-01",
          note: "confidentiel",
        },
      })
    ).json();
    const id = items[0].id;
    const pay = {
      action: "pay",
      version: 2,
      id,
      data: { amount: 1501, date: "2024-01-02" },
    };
    expect((await request(pay)).status).toBe(400);
    pay.data.amount = 500;
    expect((await request(pay)).status).toBe(200);
    expect((await request(pay)).status).toBe(409);
    const { secret } = await (
      await request({ action: "enable", version: 3 })
    ).json();
    const agent = () => request(undefined, secret, "v1/agent");
    const result = await (await agent()).json();
    expect(result.items[0].remaining).toBe(1000);
    expect(result.items[0]).not.toHaveProperty("note");
    expect(
      (await request({ action: "clear" }, secret, "v1/agent")).status,
    ).toBe(404);
    await request({ action: "disable", version: 4 });
    expect((await agent()).status).toBe(401);
  } finally {
    server.close();
  }
});
