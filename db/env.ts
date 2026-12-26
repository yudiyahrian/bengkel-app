import { config } from "dotenv";

// For commands that run without Next.js. The same order as there: .env.local
// comes first, then .env
config({ path: [".env.local", ".env"] });
