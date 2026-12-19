import react from "@vitejs/plugin-react";
import { defineConfig, type ViteDevServer, type PreviewServer } from "vite";
import { api } from "./server/api.ts";
import express from "express";
function mount(server: ViteDevServer | PreviewServer) {
  const app = express();
  app.use("/api", api());
  server.middlewares.use("/api", (req, res, next) => {
    req.url = "/api" + req.url;
    app(req as express.Request, res as express.Response, next);
  });
}
export default defineConfig({
  plugins: [
    react(),
    { name: "ledger", configureServer: mount, configurePreviewServer: mount },
  ],
});
