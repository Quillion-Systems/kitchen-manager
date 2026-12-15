import path from "node:path"
import { fileURLToPath } from "node:url"
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin"
import tailwindcss from "@tailwindcss/vite"
import viteReact from "@vitejs/plugin-react"
import { playwright } from "@vitest/browser-playwright"
import { defineConfig } from "vitest/config"

const dirname = path.dirname(fileURLToPath(import.meta.url))

// Runs every story as a test in headless Chromium, including its `play`
// function if it has one. Deliberately not built on vite.config.ts: that loads
// TanStack Start and Nitro, which can't run outside the app (see the matching
// note in .storybook/main.ts). Tailwind stays so responsive `hidden`/`flex`
// classes apply and visibility assertions mean what they say.
export default defineConfig({
  plugins: [tailwindcss(), viteReact()],
  test: {
    projects: [
      {
        extends: true,
        plugins: [storybookTest({ configDir: path.join(dirname, ".storybook") })],
        test: {
          name: "storybook",
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
})
