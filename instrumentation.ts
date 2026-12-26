// Next.js runs this once when the server starts
export function register() {
  if (process.env.NODE_ENV !== "production") return;

  // This secret signs the login cookies. The values from the README and from the
  // old .env.example are public, so with them anybody could forge an admin.
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.startsWith("your-") || secret === "RANDOM_64_CHAR_STRING") {
    throw new Error(
      "BETTER_AUTH_SECRET needs a secret value of your own. Make one with: " +
        `node -p "crypto.randomBytes(32).toString('hex')"`,
    );
  }
}
