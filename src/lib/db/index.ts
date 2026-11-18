import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "@/database/schema";

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url) {
  console.warn(
    "[PACIFY] TURSO_DATABASE_URL is not set. Falling back to local file database (file:local.db). Configure Turso for production."
  );
}

const client = createClient({
  url: url || "file:local.db",
  authToken: authToken || undefined,
});

export const db = drizzle(client, { schema });

export type Database = typeof db;
