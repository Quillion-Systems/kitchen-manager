import { router } from "./init"
import { brandsRouter } from "./routers/brands"
import { exampleRouter } from "./routers/example"
import { householdsRouter } from "./routers/households"
import { inventoryRouter } from "./routers/inventory"
import { inventoryEventsRouter } from "./routers/inventory-events"
import { locationsRouter } from "./routers/locations"
import { mealPlanRouter, mealSlotsRouter } from "./routers/meal-plan"
import { notesRouter } from "./routers/notes"
import { productConversionsRouter } from "./routers/product-conversions"
import { productTagsRouter } from "./routers/product-tags"
import { productUnitsRouter } from "./routers/product-units"
import { productsRouter } from "./routers/products"
import { recipesRouter, recipeTagsRouter } from "./routers/recipes"
import { unitsRouter } from "./routers/units"

export const appRouter = router({
  brands: brandsRouter,
  example: exampleRouter,
  households: householdsRouter,
  inventory: inventoryRouter,
  inventoryEvents: inventoryEventsRouter,
  locations: locationsRouter,
  mealPlan: mealPlanRouter,
  mealSlots: mealSlotsRouter,
  notes: notesRouter,
  productConversions: productConversionsRouter,
  productTags: productTagsRouter,
  productUnits: productUnitsRouter,
  products: productsRouter,
  recipes: recipesRouter,
  recipeTags: recipeTagsRouter,
  units: unitsRouter,
})

// The single type the clients import (@kitchen-manager/api/router) to get
// end-to-end type safety against this server — no codegen, no duplication.
export type AppRouter = typeof appRouter
