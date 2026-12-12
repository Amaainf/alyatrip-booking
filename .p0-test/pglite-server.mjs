// Isolated local test database: a real PostgreSQL 17 (PGlite) served over
// TCP on 127.0.0.1:55432. Never touches production or Hostinger.
// maxConnections must exceed the Prisma pool size, otherwise extra pooled
// connections are refused and the client sees ECONNRESET.
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const db = await PGlite.create();
const server = new PGLiteSocketServer({ db, port: 55432, host: "127.0.0.1", maxConnections: 50 });
await server.start();
console.log("PGLITE_SOCKET_READY " + server.getServerConn());
process.on("SIGINT", async () => { await server.stop(); await db.close(); process.exit(0); });
