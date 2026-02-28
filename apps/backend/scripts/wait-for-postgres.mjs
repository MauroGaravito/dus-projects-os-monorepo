import net from "node:net";

function parseDatabaseUrl(raw) {
  if (!raw) {
    throw new Error("DATABASE_URL is not set");
  }
  const url = new URL(raw);
  return {
    host: url.hostname,
    port: Number(url.port || "5432"),
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function canConnect(host, port, timeoutMs) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;

    const done = (ok) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(ok);
    };

    socket.setTimeout(timeoutMs);
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
    socket.connect(port, host);
  });
}

async function main() {
  const { host, port } = parseDatabaseUrl(process.env.DATABASE_URL);
  const maxAttempts = Number(process.env.DB_WAIT_MAX_ATTEMPTS || "60");
  const delayMs = Number(process.env.DB_WAIT_DELAY_MS || "2000");
  const timeoutMs = Number(process.env.DB_WAIT_CONNECT_TIMEOUT_MS || "1500");

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    if (await canConnect(host, port, timeoutMs)) {
      console.log(`Postgres reachable at ${host}:${port}`);
      return;
    }
    console.log(`Waiting for Postgres (${attempt}/${maxAttempts})...`);
    await sleep(delayMs);
  }

  throw new Error(`Postgres is not reachable at ${host}:${port}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
