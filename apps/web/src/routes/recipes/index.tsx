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
import { createFileRoute, Link } from "@tanstack/react-router"
import { useState } from "react"
import { SignedInPage } from "#/components/signed-in-page"
import { TagChips, TagFilter } from "#/components/tags"

export const Route = createFileRoute("/recipes/")({ component: Recipes })

function Recipes() {
  return (
    <SignedInPage title="Recipes" signedOutText="to see your household's recipes.">
      <RecipeList />
    </SignedInPage>
  )
}

// Local-first and live, like Products: the list re-runs whenever a recipe or
// tag changes, on this device or synced down.
function RecipeList() {
  const { data: recipes, isLoading } = usePowerSyncQuery<RecipeListRow>(RECIPES_QUERY)
  const { data: links } = usePowerSyncQuery<TagLinkRow>(RECIPE_TAG_LINKS_QUERY)
  // Tag ids to filter by; forgotten when leaving the page.
  const [filter, setFilter] = useState<ReadonlySet<string>>(new Set())

  const tagsOf = tagsByItem(links)
  const filterTags = tagsInUse(
    links,
    recipes.map((r) => r.id),
  )
  const active = new Set([...filter].filter((id) => filterTags.some((t) => t.id === id)))
  const shown = recipes.filter((r) => matchesTags(tagsOf.get(r.id), active))

  return (
    <section>
      <Link
        to="/recipes/new"
        className="mb-6 inline-block rounded-lg bg-sky-500 px-4 py-2 font-medium text-neutral-950 transition hover:bg-sky-400"
      >
        New recipe
      </Link>

      {isLoading ? (
        <p className="text-sm text-neutral-500">Loading…</p>
      ) : recipes.length === 0 ? (
        <p className="text-sm text-neutral-500">No recipes yet. Add your first one.</p>
      ) : (
        <>
          <TagFilter
            tags={filterTags}
            selected={active}
            onToggle={(id) => setFilter(toggleTag(active, id))}
            onClear={() => setFilter(new Set())}
            shown={shown.length}
            total={recipes.length}
          />
          {shown.length === 0 ? (
            <p className="text-sm text-neutral-500">No recipes with these tags.</p>
          ) : (
            <ul className="space-y-2">
              {shown.map((r) => {
                const minutes = totalMinutes(r)
                const facts = [
                  minutes !== null ? formatMinutes(minutes) : null,
                  r.servings ? `Serves ${r.servings}` : null,
                  r.yields_name ? `Makes ${r.yields_name}` : null,
                ].filter(Boolean)
                return (
                  <li key={r.id}>
                    <Link
                      to="/recipes/$recipeId"
                      params={{ recipeId: r.id }}
                      className="block space-y-1 rounded-lg border border-neutral-800 bg-neutral-900 px-4 py-3 transition hover:border-neutral-600"
                    >
                      <span className="block text-neutral-100">{r.title}</span>
                      {facts.length ? (
                        <span className="block text-xs text-neutral-500">{facts.join(" · ")}</span>
                      ) : null}
                      <TagChips tags={tagsOf.get(r.id) ?? []} />
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
