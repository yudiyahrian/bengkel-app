import "./env";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createAccount } from "./accounts";
import { db } from "./index";
import { user } from "./schema";

// Makes an account and asks for everything it needs: npm run user:create

let hidden = false;

const input = createInterface({
  input: process.stdin,
  output: new Writable({
    write(text, _encoding, done) {
      if (!hidden) process.stdout.write(text);
      done();
    },
  }),
  terminal: process.stdin.isTTY,
});
const lines = input[Symbol.asyncIterator]();

/** Asks until the answer fits. A secret answer is not shown while it is typed. */
async function ask<T>(question: string, schema: z.ZodType<T>, secret = false) {
  for (;;) {
    if (process.stdin.isTTY) {
      input.setPrompt(question);
      input.prompt();
    } else {
      // Input from a file is already closed here, while its lines still wait
      process.stdout.write(question);
    }
    hidden = secret;
    const line = await lines.next();
    hidden = false;
    if (secret || !process.stdin.isTTY) console.log();
    if (line.done) throw new Error("Stopped. No account was made.");

    const answer = await schema.safeParseAsync(secret ? line.value : line.value.trim());
    if (answer.success) return answer.data;
    console.log(`  ${answer.error.issues[0].message}`);
  }
}

async function isFree(email: string) {
  const found = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  return found.length === 0;
}

async function main() {
  const name = await ask("Name: ", z.string().min(2, "Please write a name."));
  const email = await ask(
    "Email: ",
    z
      .email("This is not an email address.")
      .toLowerCase()
      .refine(isFree, "There is already an account with this email."),
  );
  const role = await ask(
    "Role (admin or cashier): ",
    z.enum(["admin", "cashier"], "Please write admin or cashier."),
  );
  const password = await ask(
    "Password (at least 8 characters): ",
    z.string().min(8, "This password is too short.").max(128, "This password is too long."),
    true,
  );

  await createAccount({ name, email, password, role });
  console.log(`\n✅ ${name} can now log in with ${email} as ${role}.`);
  process.exit(0);
}

main().catch((err) => {
  // When the database says no, the reason is inside the error of Drizzle
  const reason = err.cause ?? err;
  console.error("\n❌", reason.message || reason.code || reason);
  process.exit(1);
});
