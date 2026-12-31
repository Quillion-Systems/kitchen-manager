import { Redirect } from "expo-router"

// Products live in the Pantry now: every product is a row there, in stock or
// out. Old links land on it.
export default function Products() {
  return <Redirect href="/inventory" />
}
