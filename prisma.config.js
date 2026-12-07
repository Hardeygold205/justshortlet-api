import { defineConfig } from "@prisma/config";
import ENV from "./src/config/env";

export default defineConfig({
  schema: "prisma/schema",
  migrations: {
    seed: "node prisma/seed-superadmin.js",
  },
  datasource: {
    url: ENV.POSTGRES_DATABASE_URL,
    directUrl: ENV.POSTGRES_DIRECT_URL,
  },
});
