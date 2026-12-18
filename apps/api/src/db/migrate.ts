import { drizzle } from "drizzle-orm/postgres-js"
import { migrate } from "drizzle-orm/postgres-js/migrator"
import postgres from "postgres"

// Applies the SQL migrations in ./drizzle. This is the same migrator
// `drizzle-kit migrate` calls, with the same defaults (drizzle.__drizzle_migrations),
// so either can run against a database the other migrated. Dockerfile.api bundles
// this file into the api-migrate image, which then needs only Node and the SQL
// files, not drizzle-kit and the API's whole dependency tree. Local `pnpm db:migrate`
// stays on drizzle-kit.
const url = process.env.DATABASE_URL
if (!url) throw new Error("Missing required env var: DATABASE_URL")

// The migrator's CREATE SCHEMA/TABLE IF NOT EXISTS raise "already exists" notices
// on every run after the first; they're noise in deploy logs.
const client = postgres(url, { max: 1, onnotice: () => {} })
try {
  console.log("Applying migrations from ./drizzle")
  await migrate(drizzle(client), { migrationsFolder: "./drizzle" })
  console.log("Migrations applied")
} finally {
  await client.end()
}
