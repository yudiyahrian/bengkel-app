import { createId } from "@paralleldrive/cuid2";
import { hashPassword } from "better-auth/crypto";
import { db } from "./index";
import { account, user } from "./schema";
import type { UserRole } from "@/types";

export interface NewAccount {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

/** Makes a user who can log in. Only for the server: it trusts the role it gets. */
export async function createAccount({ name, email, password, role }: NewAccount) {
  const id = createId();
  const hash = await hashPassword(password);

  await db.transaction(async (tx) => {
    // Better Auth looks for emails in lower case
    await tx.insert(user).values({ id, name, email: email.toLowerCase(), role });
    await tx.insert(account).values({
      id: createId(),
      accountId: id,
      providerId: "credential",
      userId: id,
      password: hash,
    });
  });
}
