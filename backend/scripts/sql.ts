import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import { config } from "../src/config.js";

/** Dossier partagé avec Docker : les mêmes scripts servent à l'init du conteneur et ici. */
export const SQL_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../db/init",
);

export async function runSqlFiles(database: string, files: string[]) {
  const conn = await mysql.createConnection({
    ...config.db,
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: Number(process.env.DB_PORT ?? 3307),
    user: process.env.DB_USER ?? "salon",
    password: process.env.DB_PASSWORD ?? "salon_secret",
    database,
    multipleStatements: true,
  });
  try {
    await conn.query("SET time_zone = '+00:00'");
    for (const file of files) {
      await conn.query(await readFile(path.join(SQL_DIR, file), "utf8"));
    }
  } finally {
    await conn.end();
  }
}
