import { $, $$, browser } from "@wdio/globals"
import { PASSWORD, uniqueEmail } from "../helpers"

// The desktop app is the web UI wrapped by Tauri, served from tauri://localhost
// where cookies aren't sent cross-site — so it authenticates with a bearer token
// (captured from set-auth-token, stored in localStorage). This drives that whole
// path through the real WebKitWebView, the piece Playwright can't reach.
//
// The inputs are labelled by a wrapping <span> (no id/for), so we select on the
// stable `autocomplete` attribute; navigation is client-side <Link> clicks.
// The nav renders both a desktop and a mobile layout and hides one with CSS,
// depending on the window width. Wait for the copy of an element that is
// actually displayed, so the test works whichever layout the window gets.
async function displayed(selector: string) {
  return browser.waitUntil(
    async () => {
      for (const el of await $$(selector)) {
        if (await el.isDisplayed()) return el
      }
      return false
    },
    { timeoutMsg: `no displayed element for ${selector}` },
  )
}

describe("desktop auth", () => {
  it("sign up → signed in → sign out → sign in", async () => {
    const email = uniqueEmail("desktop")

    // Launches to the home screen, signed out: the site header offers Get started.
    await (await displayed("button=Get started")).click()

    // Sign up.
    await $('input[autocomplete="name"]').setValue("Desktop User")
    await $('input[autocomplete="email"]').setValue(email)
    await $('input[autocomplete="new-password"]').setValue(PASSWORD)
    await $('button[type="submit"]').click()

    // Redirected home, authenticated as the new user (bearer token stored). The
    // app nav's account menu shows their email and holds Sign out.
    await (await displayed('button[aria-haspopup="menu"]')).click()
    await displayed(`div*=${email}`)

    // Sign out clears the token → back to the signed-out home.
    await (await displayed("button=Sign out")).click()
    await (await displayed("button=Get started")).click()

    // Sign back in with the same account — proves the token round-trip, not just
    // a lingering session. From the sign-up page, the link under the form.
    await (await displayed("a=Sign in")).click()
    await $('input[autocomplete="email"]').setValue(email)
    await $('input[autocomplete="current-password"]').setValue(PASSWORD)
    await $('button[type="submit"]').click()

    await (await displayed('button[aria-haspopup="menu"]')).click()
    await displayed(`div*=${email}`)
  })
})
