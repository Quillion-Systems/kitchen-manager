import { type ReactNode, useState } from "react"
import { Button } from "./button"
import { EmptyState } from "./empty-state"
import type { ProductFormSection } from "./product-form"
import { ProductHeader } from "./product-header"
import { ProductHistory, type ProductHistoryEvent } from "./product-history"
import {
  ProductMealPlan,
  type ProductPlanEntry,
  type ProductRecipe,
  ProductRecipes,
} from "./product-meals"
import {
  type LotSwipe,
  type StockLot,
  StockLotList,
  StockSummary,
  type StockSummaryProps,
} from "./product-stock"
import { type ProductUnitConversion, ProductUnits } from "./product-units"
import { hasNutrition, NutritionFacts, type ProductViewData, ShelfLife } from "./product-view"
import { Tabs } from "./tabs"

// Everything the household knows about one product. Stock and its actions stay
// on top; the rest sits in tabs. Presentational: the caller maps synced rows
// onto `ProductDetailData` and handles the actions.
//
// Narrow (phones, and the detail column's own page on tablets): the lots are the
// first tab, and related sections share one ("Meals", "Facts").
// From `lg`, beside the product list: the lots sit in the stock panel and each
// section has its own tab.

export type ProductDetailData = ProductViewData & {
  tags?: ReadonlyArray<string>
  imageUrl?: string | null
  stock: Pick<StockSummaryProps, "total" | "standardTotal" | "useFirst"> & {
    lots: ReadonlyArray<StockLot>
  }
  history: ReadonlyArray<ProductHistoryEvent>
  recipes: { uses: ReadonlyArray<ProductRecipe>; makes: ReadonlyArray<ProductRecipe> }
  mealPlan: ReadonlyArray<ProductPlanEntry>
  conversions: ReadonlyArray<ProductUnitConversion>
}

export type ProductDetailProps = {
  product: ProductDetailData
  // Shows the product's picture beside its name, or an icon when it has none.
  showImage?: boolean
  onUse?: () => void
  onAddStock?: () => void
  onMarkOpened?: (lot: StockLot) => void
  onViewHistory?: () => void
  onOpenRecipe?: (recipe: ProductRecipe) => void
  onOpenPlanEntry?: (entry: ProductPlanEntry) => void
  // Opens the edit form, at one of its sections when the person asked for that.
  onEdit?: (section?: ProductFormSection) => void
  onAddToList?: () => void
  // Whether it's on the shopping list already.
  onList?: boolean
  onDelete?: () => void
  // What swiping a lot does on phones.
  lotSwipe?: LotSwipe
  // Changes one purchase: how much is left, where it is or its date.
  onEditLot?: (lot: StockLot) => void
  // Forces one layout for Storybook previews; production follows the viewport.
  layout?: "responsive" | "compact" | "wide"
  className?: string
}

type Section = { value: string; label: string; body: ReactNode }

export function ProductDetail({
  product,
  showImage = false,
  onUse,
  onAddStock,
  onMarkOpened,
  onViewHistory,
  onOpenRecipe,
  onOpenPlanEntry,
  onEdit,
  onAddToList,
  onList,
  onDelete,
  lotSwipe,
  onEditLot,
  layout = "responsive",
  className,
}: ProductDetailProps) {
  const { stock, history, isNonFood } = product
  const food = !isNonFood

  const lots = (
    <StockLotList
      lots={stock.lots}
      onMarkOpened={onMarkOpened}
      onEdit={onEditLot}
      swipe={lotSwipe}
    />
  )
  const summary = {
    total: stock.total,
    standardTotal: stock.standardTotal,
    useFirst: stock.useFirst,
    lotCount: stock.lots.length,
    hadStock: history.length > 0,
    onUse,
    onAdd: onAddStock,
    onAddToList,
    onList,
  }
  const plan = <ProductMealPlan entries={product.mealPlan} onOpen={onOpenPlanEntry} />
  const recipes = (
    <ProductRecipes
      uses={product.recipes.uses}
      makes={product.recipes.makes}
      onOpen={onOpenRecipe}
    />
  )
  const log = <ProductHistory events={history} onViewAll={onViewHistory} />
  const nutrition =
    product.nutrition && hasNutrition(product.nutrition) ? (
      <NutritionFacts nutrition={product.nutrition} />
    ) : (
      <EmptyState>
        <span className="block">No nutrition facts yet.</span>
        {onEdit ? (
          <Button variant="ghost" size="sm" onClick={() => onEdit("nutrition")} className="mt-2">
            Add nutrition
          </Button>
        ) : null}
      </EmptyState>
    )
  const shelfLife =
    product.shelfLifeDays == null && product.openedShelfLifeDays == null ? (
      <EmptyState>No shelf life set, so new stock won't get an expiry date.</EmptyState>
    ) : (
      <ShelfLife days={product.shelfLifeDays} openedDays={product.openedShelfLifeDays} />
    )
  const units = <ProductUnits conversions={product.conversions} />

  const compactSections: Section[] = [
    {
      value: "stock",
      label: "Stock",
      body: stock.lots.length ? (
        lots
      ) : (
        <EmptyState>Purchases show up here, each with its own place and expiry date.</EmptyState>
      ),
    },
    ...(food
      ? [
          {
            value: "meals",
            label: "Meals",
            body: (
              <>
                <Titled title="Meal plan">{plan}</Titled>
                <Titled title="Recipes">{recipes}</Titled>
              </>
            ),
          },
        ]
      : []),
    { value: "history", label: "History", body: log },
    {
      value: "facts",
      label: "Facts",
      body: (
        <>
          {food ? nutrition : null}
          <Titled title="Shelf life">{shelfLife}</Titled>
          <Titled title="How it's measured">{units}</Titled>
        </>
      ),
    },
  ]
  const wideSections: Section[] = [
    ...(food
      ? [
          { value: "plan", label: "Meal plan", body: plan },
          { value: "recipes", label: "Recipes", body: recipes },
        ]
      : []),
    { value: "history", label: "History", body: log },
    ...(food ? [{ value: "nutrition", label: "Nutrition", body: nutrition }] : []),
    {
      value: "life",
      label: "Shelf life and measures",
      body: (
        <>
          <Titled title="Shelf life">{shelfLife}</Titled>
          <Titled title="How it's measured">{units}</Titled>
        </>
      ),
    },
  ]

  return (
    <article className={`flex min-w-0 flex-col gap-5 ${className ?? ""}`}>
      <ProductHeader
        name={product.name}
        brand={product.brand}
        isNonFood={isNonFood}
        tags={product.tags}
        imageUrl={product.imageUrl}
        showImage={showImage}
        onEdit={onEdit && (() => onEdit())}
        onDelete={onDelete}
        compact={layout === "compact"}
      />
      {layout === "wide" ? null : (
        <div className={`flex flex-col gap-5 ${layout === "responsive" ? "lg:hidden" : ""}`}>
          <StockSummary {...summary} />
          <SectionTabs sections={compactSections} spread />
        </div>
      )}
      {layout === "compact" ? null : (
        <div className={`flex-col gap-5 ${layout === "responsive" ? "hidden lg:flex" : "flex"}`}>
          <StockSummary {...summary}>{stock.lots.length ? lots : null}</StockSummary>
          <SectionTabs sections={wideSections} />
        </div>
      )}
    </article>
  )
}

function SectionTabs({ sections, spread = false }: { sections: Section[]; spread?: boolean }) {
  const [value, setValue] = useState<string | null>(null)
  // Falls back to the first tab, also when the picked one goes away (a product
  // is marked non-food).
  const current = sections.find((s) => s.value === value) ?? sections[0]
  if (!current) return null
  return (
    <>
      <Tabs
        options={sections}
        value={current.value}
        onValueChange={setValue}
        className={spread ? "justify-between" : undefined}
      />
      <div role="tabpanel" aria-label={current.label} className="flex min-w-0 flex-col gap-5">
        {current.body}
      </div>
    </>
  )
}

function Titled({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h2 className="text-lg font-extrabold text-foreground">{title}</h2>
      {children}
    </section>
  )
}
