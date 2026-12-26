import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  connection: mysql.Pool | undefined;
};

const connection =
  globalForDb.connection ??
  mysql.createPool({
    host: process.env.DATABASE_HOST || "localhost",
    port: parseInt(process.env.DATABASE_PORT || "3306"),
    user: process.env.DATABASE_USER || "root",
    password: process.env.DATABASE_PASSWORD || "",
    database: process.env.DATABASE_NAME || "bengkel_db",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    // Without this the driver refuses the usual login of MySQL 8. It is fine for
    // a database on this machine or in a private network, not over the internet.
    allowPublicKeyRetrieval: true,
  });

// Drizzle takes every time from the database as UTC, so MySQL has to give it in
// UTC. On a server with Indonesian time, new invoices were 7 hours in the future.
if (!globalForDb.connection) {
  connection.on("connection", (it) => it.query("SET time_zone = '+00:00'"));
}

if (process.env.NODE_ENV !== "production") globalForDb.connection = connection;

export const db = drizzle(connection, { schema, mode: "default" });
export type Database = typeof db;
export type Transaction = Parameters<
  Parameters<Database["transaction"]>[0]
>[0];
