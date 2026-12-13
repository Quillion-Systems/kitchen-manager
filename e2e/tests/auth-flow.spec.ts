import { expect, test } from "@playwright/test"
import { PASSWORD, uniqueEmail } from "./helpers"

// The one test that drives the auth UI end to end through a real browser.
test("sign up → signed in → sign out → sign in (through the UI)", async ({ page }) => {
  const email = uniqueEmail("flow")

  await page.goto("/sign-up")
  await page.getByLabel("Name").fill("Flow User")
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD)
  await page.getByRole("button", { name: "Create account" }).click()

  // Redirected home, authenticated as the new user: the app nav's account
  // button shows their name and email.
  const account = page.getByRole("button", { name: new RegExp(email) })
  await expect(account).toBeVisible()

  // Sign out lives in the account menu.
  await account.click()
  await page.getByRole("menuitem", { name: "Sign out" }).click()
  await expect(page.getByRole("button", { name: "Get started" })).toBeVisible()

  await page.goto("/sign-in")
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD)
  await page.getByRole("button", { name: "Sign in" }).click()

  await expect(page.getByRole("button", { name: new RegExp(email) })).toBeVisible()
})
