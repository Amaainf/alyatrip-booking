const { Client } = require("pg");
(async () => {
  const c = new Client({ connectionString: "postgresql://postgres:postgres@127.0.0.1:55432/postgres?sslmode=disable" });
  try {
    await c.connect();
    console.log("CONNECTED");
    const r = await c.query("select current_database(), version()");
    console.log("QUERY OK:", r.rows[0].current_database, "|", r.rows[0].version.slice(0,40));
    await c.end();
  } catch (e) {
    console.log("RAW PG ERROR:", e.message);
    console.log("CODE:", e.code, "SEVERITY:", e.severity);
  }
})();
