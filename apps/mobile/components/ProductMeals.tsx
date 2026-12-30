import { fontSizes, mobileFonts, primitives, semantics } from "@kitchen-manager/design-tokens"
import {
  ChefHat,
  ChevronRight,
  CookingPot,
  type LucideIcon,
  ShoppingBasket,
} from "lucide-react-native"
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native"
import { EmptyState } from "./EmptyState"

// RN mirror of apps/web/src/components/product-meals.tsx — where a product gets
// eaten: the recipes that use or make it, and the upcoming meal plan days it's on.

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
  style?: ViewStyle
}

export function ProductRecipes({ uses, makes = [], onOpen, style }: ProductRecipesProps) {
  if (uses.length === 0 && makes.length === 0) {
    return (
      <EmptyState style={style}>
        <Text>No recipes use this yet.</Text>
      </EmptyState>
    )
  }
  const group = (title: string, recipes: ReadonlyArray<ProductRecipe>, makesIt = false) =>
    recipes.length ? (
      <View style={styles.group}>
        <Text accessibilityRole="header" style={styles.groupTitle}>
          {title}
        </Text>
        <View accessibilityRole="list" style={styles.list}>
          {recipes.map((recipe, index) => (
            <LinkRow
              key={recipe.id}
              first={index === 0}
              icon={makesIt ? CookingPot : ChefHat}
              highlight={makesIt}
              title={recipe.name}
              detail={recipe.detail}
              onOpen={onOpen ? () => onOpen(recipe) : undefined}
            />
          ))}
        </View>
      </View>
    ) : null
  return (
    <View style={[styles.groups, style]}>
      {group("Uses it", uses)}
      {group("Makes it", makes, true)}
    </View>
  )
}

export type ProductMealPlanProps = {
  entries: ReadonlyArray<ProductPlanEntry>
  onOpen?: (entry: ProductPlanEntry) => void
  style?: ViewStyle
}

export function ProductMealPlan({ entries, onOpen, style }: ProductMealPlanProps) {
  if (entries.length === 0) {
    return (
      <EmptyState style={style}>
        <Text>Not on the meal plan.</Text>
      </EmptyState>
    )
  }
  return (
    <View accessibilityRole="list" style={[styles.list, style]}>
      {entries.map((entry, index) => (
        <LinkRow
          key={entry.id}
          first={index === 0}
          icon={entry.kind === "recipe" ? ChefHat : ShoppingBasket}
          eyebrow={[entry.day, entry.slot].filter(Boolean).join(" · ")}
          title={entry.name}
          detail={entry.needs ? `Needs ${entry.needs}` : null}
          onOpen={onOpen ? () => onOpen(entry) : undefined}
        />
      ))}
    </View>
  )
}

function LinkRow({
  first,
  icon: Icon,
  highlight = false,
  eyebrow,
  title,
  detail,
  onOpen,
}: {
  first: boolean
  icon: LucideIcon
  highlight?: boolean
  eyebrow?: string
  title: string
  detail?: string | null
  onOpen?: () => void
}) {
  return (
    <Pressable
      accessible
      accessibilityRole={onOpen ? "button" : undefined}
      disabled={!onOpen}
      onPress={onOpen}
      style={({ pressed }) => [styles.row, !first && styles.divider, pressed && styles.rowPressed]}
    >
      <View style={[styles.icon, highlight && styles.iconHighlight]}>
        <Icon size={16} color={semantics.primary} />
      </View>
      <View style={styles.rowBody}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title}>{title}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {onOpen ? <ChevronRight size={16} color={primitives.forest[700]} /> : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  detail: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansRegular,
    fontSize: fontSizes.xs,
    fontVariant: ["tabular-nums"],
  },
  divider: { borderTopColor: semantics.border, borderTopWidth: 1 },
  eyebrow: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.xs,
  },
  group: { gap: 8 },
  groups: { gap: 16 },
  groupTitle: {
    color: semantics.mutedForeground,
    fontFamily: mobileFonts.sansBold,
    fontSize: fontSizes.sm,
  },
  icon: {
    alignItems: "center",
    backgroundColor: semantics.soft,
    borderRadius: 999,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  iconHighlight: { backgroundColor: semantics.accent },
  list: {
    backgroundColor: semantics.inputBackground,
    borderColor: semantics.border,
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  rowBody: { flex: 1, minWidth: 0 },
  rowPressed: { backgroundColor: semantics.background },
  title: {
    color: semantics.foreground,
    fontFamily: mobileFonts.sansSemibold,
    fontSize: fontSizes.sm,
  },
})
