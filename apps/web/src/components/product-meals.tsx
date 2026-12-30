import { ChefHat, ChevronRight, CookingPot, type LucideIcon, ShoppingBasket } from "lucide-react"
import type { ReactNode } from "react"
import { EmptyState } from "./empty-state"

// Where a product gets eaten: the recipes that use or make it, and the upcoming
// meal plan days it's on.

export type ProductRecipe = {
  id: string
  name: string
  // "1 jar for 4 servings", "Makes 2 jars"
  detail?: string | null
}

export type ProductPlanEntry = {
  id: string
  kind: "recipe" | "product"
  name: string
  // "Tue, Dec 29"
  day: string
  // "Dinner"
  slot?: string | null
  // How much of the product it takes: "1 jar".
  needs?: string | null
}

export type ProductRecipesProps = {
  uses: ReadonlyArray<ProductRecipe>
  makes?: ReadonlyArray<ProductRecipe>
  onOpen?: (recipe: ProductRecipe) => void
  className?: string
}

export function ProductRecipes({ uses, makes = [], onOpen, className }: ProductRecipesProps) {
  if (uses.length === 0 && makes.length === 0) {
    return <EmptyState className={className}>No recipes use this yet.</EmptyState>
  }
  const group = (title: string, recipes: ReadonlyArray<ProductRecipe>, makesIt = false) =>
    recipes.length ? (
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-bold text-muted-foreground">{title}</h3>
        <LinkList>
          {recipes.map((recipe) => (
            <LinkRow
              key={recipe.id}
              icon={makesIt ? CookingPot : ChefHat}
              highlight={makesIt}
              title={recipe.name}
              detail={recipe.detail}
              onOpen={onOpen ? () => onOpen(recipe) : undefined}
            />
          ))}
        </LinkList>
      </div>
    ) : null
  return (
    <div className={`flex flex-col gap-4 ${className ?? ""}`}>
      {group("Uses it", uses)}
      {group("Makes it", makes, true)}
    </div>
  )
}

export type ProductMealPlanProps = {
  entries: ReadonlyArray<ProductPlanEntry>
  onOpen?: (entry: ProductPlanEntry) => void
  className?: string
}

export function ProductMealPlan({ entries, onOpen, className }: ProductMealPlanProps) {
  if (entries.length === 0) {
    return <EmptyState className={className}>Not on the meal plan.</EmptyState>
  }
  return (
    <LinkList className={className}>
      {entries.map((entry) => (
        <LinkRow
          key={entry.id}
          icon={entry.kind === "recipe" ? ChefHat : ShoppingBasket}
          eyebrow={[entry.day, entry.slot].filter(Boolean).join(" · ")}
          title={entry.name}
          detail={entry.needs ? `Needs ${entry.needs}` : null}
          onOpen={onOpen ? () => onOpen(entry) : undefined}
        />
      ))}
    </LinkList>
  )
}

function LinkList({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <ul
      className={`overflow-hidden rounded-2xl border border-border bg-input-background ${className ?? ""}`}
    >
      {children}
    </ul>
  )
}

function LinkRow({
  icon: Icon,
  highlight = false,
  eyebrow,
  title,
  detail,
  onOpen,
}: {
  icon: LucideIcon
  highlight?: boolean
  eyebrow?: string
  title: string
  detail?: string | null
  onOpen?: () => void
}) {
  const body = (
    <>
      <span
        aria-hidden="true"
        className={`grid size-8 shrink-0 place-items-center rounded-full text-primary [&_svg]:size-4 ${
          highlight ? "bg-accent" : "bg-soft"
        }`}
      >
        <Icon />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        {eyebrow ? (
          <span className="text-xs font-semibold text-muted-foreground">{eyebrow}</span>
        ) : null}
        <span className="text-sm font-semibold break-words text-foreground">{title}</span>
        {detail ? (
          <span className="text-xs tabular-nums text-muted-foreground">{detail}</span>
        ) : null}
      </span>
    </>
  )
  const rowClass = "flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left"
  return (
    <li className="border-t border-border first:border-t-0">
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          className={`${rowClass} outline-none transition-colors hover:bg-background focus-visible:ring-3 focus-visible:ring-accent focus-visible:ring-inset`}
        >
          {body}
          <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-forest-700" />
        </button>
      ) : (
        <div className={rowClass}>{body}</div>
      )}
    </li>
  )
}
