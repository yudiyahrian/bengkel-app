import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import * as schema from "@/db/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "mysql",
    schema,
    // schema: {
    //   // user: schema.user,
    //   // session: schema.session,
    //   // account: schema.account,
    //   // verification: schema.verification,
    //   ...schema,
    // },
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    // Nobody can register through the web. Accounts are made with
    // `npm run user:create`, see db/create-user.ts
    disableSignUp: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh every 24h
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        defaultValue: "cashier",
        // The browser can never choose a role, not at sign-up and not later
        input: false,
      },
    },
  },
  secret: process.env.BETTER_AUTH_SECRET!,
  baseURL: process.env.BETTER_AUTH_URL!,
});

export type Session = typeof auth.$Infer.Session;
export type User = typeof auth.$Infer.Session.user;
