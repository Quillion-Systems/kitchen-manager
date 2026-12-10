import { Clock } from "lucide-react"
import { type ReactNode, useState } from "react"
import { Alert } from "./alert"
import { Badge } from "./badge"
import { EmptyState } from "./empty-state"
import { FactTile } from "./fact-tile"
import { StepList } from "./step-list"
import { Stepper } from "./stepper"

// Single-recipe detail card: title, description, time + servings facts, tags,
// an ingredient list that scales with a servings stepper, and numbered steps.
// Presentational and props-driven like ShoppingList / ProductView; the caller
// maps a stored recipe onto `RecipeViewData`.
//
// Layout is mobile-first: one column (facts, ingredients, steps), and from the
// `lg` breakpoint the ingredients become a sticky side column next to the
// steps, so you can keep them in view while cooking.

export type RecipeIngredient = {
  id: string
  name: string
  // Amount for `servings` servings; scaled when the stepper changes. Omit for
  // "to taste" style ingredients.
  quantity?: number | null
  unit?: string
  // Prep note shown after the name ("finely chopped").
  note?: string
  // Pantry status, shown as a badge so you can see what's missing at a glance.
  stock?: "in-stock" | "low" | "out"
}

export type RecipeStep = {
  id: string
  text: string
}

export type RecipeViewData = {
  title: string
  description?: string
  // Image URL; the header image is skipped when omitted.
  imageUrl?: string
  prepMinutes?: number | null
  cookMinutes?: number | null
  // The servings the ingredient quantities are written for.
  servings: number
  tags?: string[]
  ingredients: RecipeIngredient[]
  steps: RecipeStep[]
  notes?: string
}

export type RecipeViewProps = {
  recipe: RecipeViewData
  // Slot for edit / add-to-shopping-list buttons in the header.
  actions?: ReactNode
  className?: string
}

const MIN_SERVINGS = 1
const MAX_SERVINGS = 99

const STOCK_BADGE = {
  "in-stock": { label: "In stock", variant: "success" },
  low: { label: "Low", variant: "warning" },
  out: { label: "Out", variant: "danger" },
} as const

export function RecipeView({ recipe, actions, className }: RecipeViewProps) {
  const [servings, setServings] = useState(recipe.servings)
  const scale = servings / recipe.servings
  const totalMinutes = (recipe.prepMinutes ?? 0) + (recipe.cookMinutes ?? 0)

  return (
    <article
      className={`flex w-full flex-col gap-6 rounded-3xl border border-border bg-surface p-4 sm:p-6 ${className ?? ""}`}
    >
      {recipe.imageUrl ? (
        <img
          src={recipe.imageUrl}
          alt=""
          className="aspect-video w-full rounded-2xl border border-border object-cover sm:aspect-[21/9]"
        />
      ) : null}

      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-2">
          <h2 className="text-2xl font-extrabold text-foreground sm:text-3xl">{recipe.title}</h2>
          {recipe.description ? (
            <p className="text-[15px] leading-relaxed text-muted-foreground">
              {recipe.description}
            </p>
          ) : null}
          {recipe.tags?.length ? (
            <ul className="flex flex-wrap gap-2">
              {recipe.tags.map((tag) => (
                <li key={tag}>
                  <Badge variant="soft">{tag}</Badge>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </header>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {recipe.prepMinutes != null ? (
          <FactTile label="Prep" value={formatMinutes(recipe.prepMinutes)} />
        ) : null}
        {recipe.cookMinutes != null ? (
          <FactTile label="Cook" value={formatMinutes(recipe.cookMinutes)} />
        ) : null}
        {recipe.prepMinutes != null && recipe.cookMinutes != null ? (
          <FactTile label="Total" value={formatMinutes(totalMinutes)} icon={<Clock />} />
        ) : null}
        <FactTile
          label="Serves"
          value={servings}
          className="col-span-2 sm:col-span-1"
          action={
            <Stepper
              value={servings}
              onChange={setServings}
              min={MIN_SERVINGS}
              max={MAX_SERVINGS}
              decrementLabel="Fewer servings"
              incrementLabel="More servings"
            />
          }
        />
      </dl>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-8">
        <section
          aria-label="Ingredients"
          className="flex flex-col gap-3 lg:sticky lg:top-6 lg:self-start"
        >
          <h3 className="text-lg font-extrabold text-foreground">Ingredients</h3>
          {recipe.ingredients.length === 0 ? (
            <EmptyState>No ingredients listed.</EmptyState>
          ) : (
            <ul className="overflow-hidden rounded-2xl border border-border bg-input-background">
              {recipe.ingredients.map((ingredient) => (
                <IngredientRow key={ingredient.id} ingredient={ingredient} scale={scale} />
              ))}
            </ul>
          )}
        </section>

        <section aria-label="Method" className="flex flex-col gap-3">
          <h3 className="text-lg font-extrabold text-foreground">Method</h3>
          {recipe.steps.length === 0 ? (
            <EmptyState>No steps yet.</EmptyState>
          ) : (
            <StepList steps={recipe.steps.map((step) => ({ id: step.id, content: step.text }))} />
          )}
          {recipe.notes ? <Alert variant="info" message={`Notes: ${recipe.notes}`} /> : null}
        </section>
      </div>
    </article>
  )
}

function IngredientRow({ ingredient, scale }: { ingredient: RecipeIngredient; scale: number }) {
  const amount =
    ingredient.quantity != null
      ? `${formatQuantity(ingredient.quantity * scale)}${ingredient.unit ? ` ${ingredient.unit}` : ""}`
      : null
  const stock = ingredient.stock ? STOCK_BADGE[ingredient.stock] : null
  return (
    <li className="flex min-h-[52px] items-center gap-3 border-t border-border px-3 py-2 first:border-t-0 sm:px-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-[15px] text-foreground">
          <span className="font-bold">{ingredient.name}</span>
          {ingredient.note ? (
            <span className="text-muted-foreground">, {ingredient.note}</span>
          ) : null}
        </span>
        {stock ? (
          <Badge variant={stock.variant} dot className="self-start">
            {stock.label}
          </Badge>
        ) : null}
      </div>
      {amount ? (
        <span className="shrink-0 text-right font-mono text-sm font-medium text-foreground">
          {amount}
        </span>
      ) : null}
    </li>
  )
}

function formatQuantity(value: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value)
}

function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`
}
