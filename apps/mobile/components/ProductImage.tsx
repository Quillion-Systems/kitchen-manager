import { primitives, semantics } from "@kitchen-manager/design-tokens"
import {
  Apple,
  Beef,
  Carrot,
  Croissant,
  type LucideIcon,
  Milk,
  Package,
  Snowflake,
  Soup,
  SprayCan,
  Wheat,
} from "lucide-react-native"
import { useState } from "react"
import { Image, StyleSheet, useWindowDimensions, View } from "react-native"
import { WIDE_LAYOUT_WIDTH } from "./layout"

// RN mirror of apps/web/src/components/product-image.tsx — a product's picture.
// Without one, or when it fails to load, an icon for the product's tags takes
// its place, so rows and headers keep their shape. Decorative: the product's
// name is always next to it.

export type ProductImageProps = {
  src?: string | null
  // Picks the stand-in icon; the first tag with one wins.
  tags?: ReadonlyArray<string>
  isNonFood?: boolean
  // "sm" for list rows, "lg" for the product page (smaller on phones), or its
  // width.
  size?: "sm" | "lg" | number
}

const TAG_ICONS: Record<string, LucideIcon> = {
  baking: Wheat,
  bakery: Croissant,
  canned: Soup,
  cleaning: SprayCan,
  dairy: Milk,
  frozen: Snowflake,
  fruit: Apple,
  meat: Beef,
  sauces: Soup,
  vegetables: Carrot,
}

export function ProductImage({
  src,
  tags = [],
  isNonFood = false,
  size = "sm",
}: ProductImageProps) {
  // The address that failed, so a new `src` gets its own try.
  const [failed, setFailed] = useState<string | null>(null)
  const wide = useWindowDimensions().width >= WIDE_LAYOUT_WIDTH
  const { box, radius, icon } =
    typeof size === "number"
      ? { box: size, radius: size / 4, icon: Math.round(size * 0.42) }
      : size === "sm"
        ? { box: 48, radius: 12, icon: 20 }
        : wide
          ? { box: 112, radius: 24, icon: 40 }
          : { box: 64, radius: 16, icon: 28 }
  const frame = { borderRadius: radius, height: box, width: box }

  if (src && src !== failed) {
    return (
      <View accessible={false} style={[styles.frame, styles.picture, frame]}>
        <Image
          source={{ uri: src }}
          onError={() => setFailed(src)}
          resizeMode="contain"
          style={styles.image}
        />
      </View>
    )
  }
  const tagIcon = tags.map((tag) => TAG_ICONS[tag.toLowerCase()]).find(Boolean)
  const Icon = tagIcon ?? (isNonFood ? SprayCan : Package)
  return (
    <View accessible={false} style={[styles.frame, styles.standIn, frame]}>
      <Icon size={icon} color={primitives.forest[700]} strokeWidth={1.75} />
    </View>
  )
}

const styles = StyleSheet.create({
  frame: {
    borderColor: semantics.border,
    borderWidth: 1,
    flexShrink: 0,
    overflow: "hidden",
  },
  image: { height: "100%", width: "100%" },
  picture: { backgroundColor: semantics.inputBackground, padding: 4 },
  standIn: {
    alignItems: "center",
    backgroundColor: semantics.muted,
    justifyContent: "center",
  },
})
