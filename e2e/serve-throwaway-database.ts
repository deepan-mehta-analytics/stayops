// ── Test database on this PC, filled with fresh demo data ──
// Lives in memory only. Stops with the program. The app connects through DATABASE_URL.
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";        // lets the app connect over a port
import { rebuildDemoData } from "../lib/demo/demo-data";                 // the real demo refresh
import { openThrowawayDatabase } from "./throwaway-database";            // Postgres in memory

const PORT = Number(process.env.TEST_DATABASE_PORT ?? 5439);             // the tests use another port than a preview

async function main() {
  const { db, client } = await openThrowawayDatabase();                  // tables are ready
  console.log("demo data", JSON.stringify(await rebuildDemoData(db)));   // homes, bookings, conflicts
  const server = new PGLiteSocketServer({ db: client, port: PORT, host: "127.0.0.1", maxConnections: 200 }); // this PC only
  await server.start();                                                  // ready for the app
  console.log(`test database ready on 127.0.0.1:${PORT}`);                  // for the log
}

main().catch((error) => {                                                // could not start
  console.error(error);                                                  // why
  process.exit(1);                                                       // tell the caller
});
