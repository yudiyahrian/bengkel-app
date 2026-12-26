import { ZodError } from "zod";

/** Something that the person at the counter can put right. They see the message as it is. */
export class UserError extends Error {}

// Drizzle wraps the error of the database into its own, which contains the whole SQL command
const databaseCode = (error: unknown) =>
  (error as { cause?: { code?: string } } | null)?.cause?.code;

export const isDuplicate = (error: unknown) =>
  databaseCode(error) === "ER_DUP_ENTRY";

/**
 * The message to show for an error. Everything that only a developer
 * understands goes to the log of the server instead.
 */
export function errorMessage(
  error: unknown,
  otherwise: string,
  stillInUse = otherwise,
): string {
  if (error instanceof UserError) return error.message;
  if (error instanceof ZodError) return error.issues[0]?.message ?? otherwise;
  if (databaseCode(error) === "ER_ROW_IS_REFERENCED_2") return stillInUse;

  console.error(otherwise, error);
  return otherwise;
}
