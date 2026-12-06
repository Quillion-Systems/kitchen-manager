import { eq } from "drizzle-orm"
import { household } from "../../db/household"
import { updateHouseholdSchema } from "../../domain"
import { householdProcedure, router } from "../init"

export const householdsRouter = router({
  // Updates the signed-in user's household. Only the currency is editable today.
  update: householdProcedure.input(updateHouseholdSchema).mutation(async ({ ctx, input }) => {
    const [row] = await ctx.db
      .update(household)
      .set({ currency: input.currency })
      .where(eq(household.id, ctx.householdId))
      .returning({ id: household.id, name: household.name, currency: household.currency })
    return row
  }),
})
