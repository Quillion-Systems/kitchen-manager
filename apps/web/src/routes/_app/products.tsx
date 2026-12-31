import { createFileRoute, redirect } from "@tanstack/react-router"

// Products and Pantry are one page now: every product is a row of the Pantry,
// in stock or out. Old links land there.
export const Route = createFileRoute("/_app/products")({
  beforeLoad: () => {
    throw redirect({ to: "/inventory" })
  },
})
