import type { Config } from "drizzle-kit";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const {
  DATABASE_HOST = "localhost",
  DATABASE_PORT = "3306",
  DATABASE_USER = "root",
  DATABASE_PASSWORD = "",
  DATABASE_NAME = "bengkel_db",
} = process.env;

export default {
  schema: "./db/schema/index.ts",
  out: "./db/migrations",
  dialect: "mysql",
  dbCredentials: {
    // As an address, because drizzle-kit leaves out the option at its end
    // otherwise. db/index.ts says what it is for.
    url: `mysql://${encodeURIComponent(DATABASE_USER)}:${encodeURIComponent(DATABASE_PASSWORD)}@${DATABASE_HOST}:${DATABASE_PORT}/${DATABASE_NAME}?allowPublicKeyRetrieval=true`,
  },
} satisfies Config;
