import "server-only";

// Everybody can read the passwords of the demo accounts on the login page. So
// they only exist where DEMO_SEED_KEY has a value of its own, and the value from
// the old .env.example does not count, because it is public.
const key = process.env.DEMO_SEED_KEY;

export const demoKey = key && key !== "DEMO_SEED_KEY" ? key : null;
