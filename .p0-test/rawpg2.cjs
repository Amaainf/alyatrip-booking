const { Client } = require("pg");
const url = "postgresql://postgres:postgres@127.0.0.1:55432/postgres";
async function attempt(label, opts) {
  const c = new Client(opts);
  try {
    await c.connect();
    const r = await c.query("select 1 as x");
    console.log("OK   ", label, "->", JSON.stringify(r.rows[0]));
    await c.end();
  } catch (e) { console.log("FAIL ", label, "->", e.message.slice(0,80)); try{await c.end();}catch{} }
}
(async () => {
  await attempt("sslmode=disable", { connectionString: url + "?sslmode=disable" });
  await attempt("no ssl option",   { connectionString: url });
  await attempt("ssl=false",       { connectionString: url, ssl: false });
  await attempt("host/port/user",  { host:"127.0.0.1", port:55432, user:"postgres", password:"postgres", database:"postgres", ssl:false });
})();
