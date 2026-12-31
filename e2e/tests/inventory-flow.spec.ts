import { expect, test } from "@playwright/test"
import { PASSWORD, uniqueEmail } from "./helpers"

// Full offline-first flow through the Pantry: add → list → use → delete.
// Writes land in local SQLite immediately; the connector replays them to the
// API in the background. The list is a live PowerSync query, so each assertion
// after a write reflects the local state right away without a reload.
//
// Skipped on CI for now: the e2e job (see .github/workflows/deploy.yml) only
// spins up Postgres — no PowerSync service — so client-side wa-sqlite can't
// hydrate products / units into local SQLite, which leaves the Add inventory
// button disabled forever. Same reason /products has no e2e today. Re-enable
// when the e2e harness gains a PowerSync container (separate infra ticket).
test.skip("inventory CRUD through the UI", async ({ page }) => {
  const email = uniqueEmail("inventory")

  // Sign up — hands us an authenticated session via the signUp success path.
  await page.goto("/sign-up")
  await page.getByLabel("Name").fill("Inventory Flow")
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD)
  await page.getByRole("button", { name: "Create account" }).click()
  await expect(page.getByText(email)).toBeVisible()

  // The Pantry adds the product and its first purchase in one go.
  await page.goto("/inventory")
  await page.getByRole("button", { name: "Add an item" }).click()
  const form = page.getByRole("dialog")
  await form.getByLabel("What is it?").fill("Flour")
  await form.getByLabel("Unit").click()
  await page.getByRole("option", { name: "g", exact: true }).click()
  await form.getByRole("button", { name: "Add", exact: true }).click()

  // One row per product, with how much there is.
  await expect(page.getByText("Flour", { exact: true })).toBeVisible()
  await expect(page.getByText(/500\s+g/)).toBeVisible()

  // Use some from the product page.
  await page.getByText("Flour", { exact: true }).click()
  await page.getByRole("button", { name: "Use some" }).click()
  await page.getByRole("dialog").last().getByRole("button", { name: /^Use / }).click()
  await expect(page.getByText(/300\s+g/).first()).toBeVisible()

  // Delete it from the product page, which asks first.
  await page
    .getByRole("button", { name: /More|actions/i })
    .first()
    .click()
  await page.getByRole("menuitem", { name: /Delete/ }).click()
  await page.getByRole("button", { name: "Delete product" }).click()
  await expect(page.getByText("What's in your kitchen?")).toBeVisible()
})
