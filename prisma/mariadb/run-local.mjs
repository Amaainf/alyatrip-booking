import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import mariadb from "mariadb";

let secret = "";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const home = path.join(os.tmpdir(), "alya-mariadb-step12");
const port = 3307;
const urls = [
  "https://archive.mariadb.org/mariadb-11.4.8/winx64-packages/mariadb-11.4.8-winx64.zip",
  "https://archive.mariadb.org/mariadb-11.4.9/winx64-packages/mariadb-11.4.9-winx64.zip",
];

function redact(value) {
  return String(value)
    .split(secret).join("redacted")
    .replace(/mysql:\/\/\S+/gi, "mysql://redacted")
    .replace(/IDENTIFIED BY '[^']*'/gi, "IDENTIFIED BY 'redacted'");
}

function waitPort() {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      const socket = net.connect(port, "127.0.0.1");
      socket.once("connect", () => {
        socket.end();
        resolve();
      });
      socket.once("error", () => {
        socket.destroy();
        if (Date.now() - started > 90_000) reject(new Error("MariaDB did not open its local port."));
        else setTimeout(tick, 400);
      });
    };
    tick();
  });
}

async function downloadZip(destination) {
  mkdirSync(path.dirname(destination), { recursive: true });
  let last = "no mirror";
  for (const url of urls) {
    const response = await fetch(url);
    if (!response.ok || !response.body) {
      last = `${response.status}`;
      continue;
    }
    await pipeline(response.body, createWriteStream(destination));
    return;
  }
  throw new Error(`MariaDB archive was not downloaded (${last}).`);
}

async function expand(zip, destination) {
  await new Promise((resolve, reject) => {
    const child = spawn("powershell", ["-NoProfile", "-Command", `Expand-Archive -Force -LiteralPath '${zip}' -DestinationPath '${destination}'`], { stdio: "inherit" });
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error("Could not extract MariaDB."))));
  });
}

function findBinary(folder, name) {
  const direct = path.join(folder, "bin", name);
  if (existsSync(direct)) return direct;
  return "";
}

async function main() {
  mkdirSync(home, { recursive: true });
  const zip = path.join(home, "server.zip");
  const extracted = path.join(home, "server");
  if (!existsSync(zip)) await downloadZip(zip);
  const present = existsSync(extracted) && (findBinary(extracted, "mariadbd.exe") || readdirSync(extracted).some((name) => existsSync(path.join(extracted, name, "bin", "mariadbd.exe"))));
  if (!present) await expand(zip, extracted);
  const base = existsSync(path.join(extracted, "bin", "mariadbd.exe"))
    ? extracted
    : readdirSync(extracted).map((name) => path.join(extracted, name)).find((folder) => existsSync(path.join(folder, "bin", "mariadbd.exe"))) ?? "";
  const server = path.join(base, "bin", "mariadbd.exe");
  if (!existsSync(server)) throw new Error("mariadbd.exe was not found after extraction.");
  const data = path.join(home, "data");
  const secretFile = path.join(home, "secret.txt");
  if (!existsSync(path.join(data, "mysql")) || !existsSync(secretFile)) {
    await rm(data, { recursive: true, force: true });
    mkdirSync(data, { recursive: true });
    secret = randomBytes(18).toString("hex");
    writeFileSync(secretFile, secret);
    const installer = path.join(base, "bin", "mysql_install_db.exe");
    await new Promise((resolve, reject) => {
      const child = spawn(installer, ["--datadir", data, "--port", String(port), "--password", secret, "--allow-remote-root-access"], { stdio: "ignore" });
      child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error("MariaDB initialize failed."))));
    });
  } else {
    secret = readFileSync(secretFile, "utf8").trim();
  }
  const child = spawn(server, [
    "--no-defaults",
    `--basedir=${base}`,
    `--datadir=${data}`,
    "--bind-address=127.0.0.1",
    `--port=${port}`,
  ], { stdio: "ignore" });
  try {
    await waitPort();
    const setup = await mariadb.createConnection({ host: "127.0.0.1", port, user: "root", password: secret, connectTimeout: 10_000 });
    await setup.query("CREATE DATABASE IF NOT EXISTS alyatrip_step12 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    await setup.end();
    const testUrl = `mysql://root:${encodeURIComponent(secret)}@127.0.0.1:${port}/alyatrip_step12`;
    const code = await new Promise((resolve) => {
      const vitest = spawn(process.execPath, [path.join(root, "node_modules", "vitest", "vitest.mjs"), "run", "src/lib/booking/step12-mariadb.test.ts"], {
        cwd: root,
        env: { ...process.env, MARIADB_TEST_URL: testUrl },
        stdio: "inherit",
      });
      vitest.on("exit", (status) => resolve(status ?? 1));
    });
    if (code !== 0) process.exitCode = code;
  } finally {
    child.kill();
  }
}

main().catch((error) => {
  console.error(redact(error instanceof Error ? error.message : error));
  process.exit(1);
});
