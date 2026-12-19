import express from "express";
import { api } from "./api.ts";
const app = express();
app.use("/api", api());
app.use(express.static("dist"));
app.listen(Number(process.env.PORT || 3000), "127.0.0.1");
