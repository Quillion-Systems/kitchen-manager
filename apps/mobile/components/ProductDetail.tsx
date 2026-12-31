import { fontSizes, mobileFonts, semantics } from "@kitchen-manager/design-tokens"
import { type ReactNode, useState } from "react"
import { StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from "react-native"
import { Button } from "./Button"
import { EmptyState } from "./EmptyState"
import { WIDE_LAYOUT_WIDTH } from "./layout"
import type { ProductFormSection } from "./ProductForm"
import { ProductHeader } from "./ProductHeader"
import { ProductHistory, type ProductHistoryEvent } from "./ProductHistory"
import {
  ProductMealPlan,
  type ProductPlanEntry,
  type ProductRecipe,
  ProductRecipes,
} from "./ProductMeals"
import {
  type LotSwipe,
  type StockLot,
  StockLotList,
  StockSummary,
  type StockSummaryProps,
} from "./ProductStock"
import { type ProductUnitConversion, ProductUnits } from "./ProductUnits"
import { hasNutrition, NutritionFacts, type ProductViewData, ShelfLife } from "./ProductView"
import { Tabs } from "./Tabs"

// RN mirror of apps/web/src/components/product-detail.tsx — everything the
// household knows about one product. Stock and its actions stay on top; the rest
// sits in tabs. Presentational: the caller maps synced rows onto
// `ProductDetailData` and handles the actions.
//
// On phones the lots are the first tab, and related sections share one ("Meals",
// "Facts"). From 1024, beside the product list, the lots sit in the stock panel
// and each section has its own tab.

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
  // "compact" is for a Drawer. The other two follow the screen or force one.
  layout?: "responsive" | "compact" | "wide"
  style?: ViewStyle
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
  style,
}: ProductDetailProps) {
  const roomy = useWindowDimensions().width >= WIDE_LAYOUT_WIDTH
  const wide = layout === "responsive" ? roomy : layout === "wide"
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
      <View style={styles.addNutrition}>
        <EmptyState>
          <Text>No nutrition facts yet.</Text>
        </EmptyState>
        {onEdit ? (
          <Button variant="ghost" size="sm" onPress={() => onEdit("nutrition")}>
            Add nutrition
          </Button>
        ) : null}
      </View>
    )
  const shelfLife =
    product.shelfLifeDays == null && product.openedShelfLifeDays == null ? (
      <EmptyState>
        <Text>No shelf life set, so new stock won't get an expiry date.</Text>
      </EmptyState>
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
        <EmptyState>
          <Text>Purchases show up here, each with its own place and expiry date.</Text>
        </EmptyState>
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
    <View style={[styles.root, style]}>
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
      <StockSummary
        total={stock.total}
        standardTotal={stock.standardTotal}
        useFirst={stock.useFirst}
        lotCount={stock.lots.length}
        hadStock={history.length > 0}
        onUse={onUse}
        onAdd={onAddStock}
        onAddToList={onAddToList}
        onList={onList}
      >
        {wide && stock.lots.length ? lots : null}
      </StockSummary>
      <SectionTabs sections={wide ? wideSections : compactSections} spread={!wide} />
    </View>
  )
}

function SectionTabs({ sections, spread }: { sections: Section[]; spread: boolean }) {
  const [value, setValue] = useState<string | null>(null)
  // Falls back to the first tab, also when the picked one goes away (a product
  // is marked non-food, or a tablet is turned).
  const current = sections.find((s) => s.value === value) ?? sections[0]
  if (!current) return null
  return (
    <>
      <Tabs options={sections} value={current.value} onValueChange={setValue} spread={spread} />
      <View style={styles.panel}>{current.body}</View>
    </>
  )
}

function Titled({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.titled}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  addNutrition: { alignItems: "stretch", gap: 8 },
  panel: { gap: 20 },
  root: { gap: 20, width: "100%" },
  title: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansExtrabold,
    fontSize: fontSizes.lg,
  },
  titled: { gap: 12 },
})
