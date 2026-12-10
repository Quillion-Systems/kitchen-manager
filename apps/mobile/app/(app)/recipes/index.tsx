import {
  formatMinutes,
  matchesTags,
  RECIPE_TAG_LINKS_QUERY,
  RECIPES_QUERY,
  type RecipeListRow,
  type TagLinkRow,
  tagsByItem,
  tagsInUse,
  toggleTag,
  totalMinutes,
} from "@kitchen-manager/powersync"
import { useQuery as usePowerSyncQuery } from "@powersync/react"
import { Link } from "expo-router"
import { useState } from "react"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { TagChips, TagFilter } from "../../../components/Tags"

// Every recipe, live from the local database, with the same tag filter as
// Products.
export default function Recipes() {
  const { data: recipes, isLoading } = usePowerSyncQuery<RecipeListRow>(RECIPES_QUERY)
  const { data: links } = usePowerSyncQuery<TagLinkRow>(RECIPE_TAG_LINKS_QUERY)
  // Tag ids to filter by; forgotten when leaving the screen.
  const [filter, setFilter] = useState<ReadonlySet<string>>(new Set())
  const tagsOf = tagsByItem(links)
  const filterTags = tagsInUse(
    links,
    recipes.map((r) => r.id),
  )
  const active = new Set([...filter].filter((id) => filterTags.some((t) => t.id === id)))
  const shown = recipes.filter((r) => matchesTags(tagsOf.get(r.id), active))

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.scroll}>
      <Link href="/" style={styles.back}>
        ← Just in Thyme
      </Link>
      <Text style={styles.title}>Recipes</Text>
      <Link href="/recipes/new" asChild>
        <Pressable accessibilityRole="button" style={styles.newButton}>
          <Text style={styles.newButtonText}>New recipe</Text>
        </Pressable>
      </Link>

      {isLoading ? (
        <Text style={styles.hint}>Loading…</Text>
      ) : recipes.length === 0 ? (
        <Text style={styles.hint}>No recipes yet. Add your first one.</Text>
      ) : (
        <View style={styles.list}>
          <TagFilter
            tags={filterTags}
            selected={active}
            onToggle={(id) => setFilter(toggleTag(active, id))}
            onClear={() => setFilter(new Set())}
            shown={shown.length}
            total={recipes.length}
          />
          {shown.length === 0 ? <Text style={styles.hint}>No recipes with these tags.</Text> : null}
          {shown.map((r) => {
            const minutes = totalMinutes(r)
            const facts = [
              minutes !== null ? formatMinutes(minutes) : null,
              r.servings ? `Serves ${r.servings}` : null,
              r.yields_name ? `Makes ${r.yields_name}` : null,
            ].filter(Boolean)
            return (
              <Link key={r.id} href={`/recipes/${r.id}`} asChild>
                <Pressable accessibilityRole="link" style={styles.row}>
                  <Text style={styles.rowName}>{r.title}</Text>
                  {facts.length ? <Text style={styles.hint}>{facts.join(" · ")}</Text> : null}
                  <TagChips tags={tagsOf.get(r.id) ?? []} />
                </Pressable>
              </Link>
            )
          })}
        </View>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  root: { backgroundColor: "#0a0a0a", flex: 1 },
  scroll: { gap: 16, padding: 24, paddingTop: 72 },
  back: { color: "#737373", fontSize: 12, letterSpacing: 2, textTransform: "uppercase" },
  title: { color: "#e5e5e5", fontSize: 24, fontWeight: "600", marginTop: 4 },
  newButton: {
    alignSelf: "flex-start",
    backgroundColor: "#0ea5e9",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  newButtonText: { color: "#0a0a0a", fontSize: 15, fontWeight: "600" },
  hint: { color: "#737373", fontSize: 13 },
  list: { gap: 8 },
  row: {
    backgroundColor: "#171717",
    borderColor: "#262626",
    borderRadius: 10,
    borderWidth: 1,
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowName: { color: "#e5e5e5", fontSize: 15 },
})
