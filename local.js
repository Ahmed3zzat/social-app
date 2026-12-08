import express from "express";
import boottstrap from "./src/app.controller.js";
import chalk from "chalk";
import "dotenv/config";
import { runSocket } from "./src/socketio/index.js";

const app = express();
const port = process.env.PORT || 3000;

await boottstrap(app, express);

const server = app.listen(port, () => {
  console.log(
    chalk.blue.bgRed.bold(`Server running on http://localhost:${port}`),
  );
});

runSocket(server)

