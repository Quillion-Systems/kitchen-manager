import { $, expect } from "@wdio/globals"
import { PASSWORD, uniqueEmail } from "../helpers"

// The desktop app is the web UI wrapped by Tauri, served from tauri://localhost
// where cookies aren't sent cross-site — so it authenticates with a bearer token
// (captured from set-auth-token, stored in localStorage). This drives that whole
// path through the real WebKitWebView, the piece Playwright can't reach.
//
// The inputs are labelled by a wrapping <span> (no id/for), so we select on the
// stable `autocomplete` attribute; navigation is client-side <Link> clicks.
describe("desktop auth", () => {
  it("sign up → signed in → sign out → sign in", async () => {
    const email = uniqueEmail("desktop")

    // Launches to the home screen, signed out: the site header offers Get started.
    // (The window is 800px wide, so the md+ desktop header and sidebar render;
    // the hidden mobile copies come later in the DOM, so `$` picks the visible one.)
    await expect($("button=Get started")).toBeDisplayed()

    // Sign up.
    await $("button=Get started").click()
    await $('input[autocomplete="name"]').setValue("Desktop User")
    await $('input[autocomplete="email"]').setValue(email)
    await $('input[autocomplete="new-password"]').setValue(PASSWORD)
    await $('button[type="submit"]').click()

    // Redirected home, authenticated as the new user (bearer token stored). The
    // app nav's account button shows their email; Sign out is in its menu.
    await expect($(`span*=${email}`)).toBeDisplayed()
    await $(`button*=${email}`).click()
    await expect($("button=Sign out")).toBeDisplayed()

    // Sign out clears the token → back to the signed-out home.
    await $("button=Sign out").click()
    await expect($("button=Get started")).toBeDisplayed()

    // Sign back in with the same account — proves the token round-trip, not just
    // a lingering session.
    await $("button=Sign in").click()
    await $('input[autocomplete="email"]').setValue(email)
    await $('input[autocomplete="current-password"]').setValue(PASSWORD)
    await $('button[type="submit"]').click()

    await expect($(`span*=${email}`)).toBeDisplayed()
  })
})
