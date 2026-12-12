import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
const db = await PGlite.create();
const server = new PGLiteSocketServer({ db, port: 55433, host: "127.0.0.1", debug: true, maxConnections: 10 });
await server.start();
console.log("READY");
