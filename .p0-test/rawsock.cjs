const net = require("net");
const crypto = require("crypto");
const s = net.createConnection({ host: "127.0.0.1", port: 55432 });
let buf = Buffer.alloc(0);
s.on("data", (d) => { buf = Buffer.concat([buf, d]); console.log("RECV bytes:", d.length, "hex:", d.toString("hex").slice(0,120)); });
s.on("error", (e) => console.log("SOCKET ERROR:", e.message));
s.on("close", (hadErr) => console.log("SOCKET CLOSED, hadError:", hadErr));
s.on("connect", () => {
  console.log("connected, sending startup packet");
  const params = "user\x00postgres\x00database\x00postgres\x00\x00";
  const len = Buffer.alloc(4); len.writeInt32BE(params.length + 8);
  const code = Buffer.alloc(4); code.writeInt32BE(196608);
  s.write(Buffer.concat([len, code, Buffer.from(params, "binary")]));
});
setTimeout(() => { console.log("done"); process.exit(0); }, 4000);
