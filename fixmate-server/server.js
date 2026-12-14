import { pathToFileURL } from "node:url";
import { env } from "./config/env.js";
import {
  closeDB,
  connectDB,
  detectTransactionSupport,
  ensureIndexes,
} from "./config/db.js";
import { initAuth } from "./config/auth.js";
import { createApp } from "./app.js";

/**
 * Start the API:
 *   1. connect MongoDB
 *   2. create application indexes
 *   3. probe transaction support (replica set vs standalone)
 *   4. initialize BetterAuth with the shared database
 *   5. start the HTTP server
 */
export async function startServer({ port = env.port, registerHandlers = false } = {}) {
  await connectDB();
  await ensureIndexes();
  const withTransactions = await detectTransactionSupport();
  initAuth({ withTransactions });

  const app = createApp();
  const server = await new Promise((resolve, reject) => {
    const instance = app.listen(port, () => resolve(instance));
    instance.once("error", reject);
  });

  const address = server.address();
  const actualPort = address && typeof address === "object" ? address.port : port;
  console.log(
    `FixMate API listening on port ${actualPort} (${env.nodeEnv}, transactions: ${
      withTransactions ? "enabled" : "not supported"
    })`,
  );

  if (registerHandlers) registerProcessHandlers(server);

  return { app, server, port: actualPort };
}

let shuttingDown = false;

/** Gracefully stop accepting HTTP requests, then close the MongoDB client. */
export async function shutdown(server, signal = "SIGTERM", { exit = true } = {}) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received: shutting down FixMate API...`);

  const forceExit = setTimeout(() => {
    console.error("Graceful shutdown timed out; forcing exit.");
    if (exit) process.exit(1);
  }, 10000);
  forceExit.unref();

  let exitCode = 0;
  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error && error.code !== "ERR_SERVER_NOT_RUNNING") reject(error);
          else resolve();
        });
      });
    }
    await closeDB();
    console.log("HTTP server and MongoDB connection closed.");
  } catch (error) {
    exitCode = 1;
    console.error("Error during shutdown:", error);
  } finally {
    clearTimeout(forceExit);
    if (exit) process.exit(exitCode);
  }
}

export function registerProcessHandlers(server) {
  process.once("SIGINT", () => shutdown(server, "SIGINT"));
  process.once("SIGTERM", () => shutdown(server, "SIGTERM"));

  process.on("unhandledRejection", (reason) => {
    console.error("Unhandled promise rejection:", reason);
    shutdown(server, "unhandledRejection");
  });

  process.on("uncaughtException", (error) => {
    console.error("Uncaught exception:", error);
    shutdown(server, "uncaughtException");
  });
}

const isMainModule =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  startServer({ registerHandlers: true }).catch((error) => {
    console.error("Unable to start FixMate API:", error?.message || error);
    process.exit(1);
  });
}
