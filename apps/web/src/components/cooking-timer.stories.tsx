import type { Meta, StoryObj } from "@storybook/react-vite"
import { ActiveCookCard, CookingTimer } from "./cooking-timer"

const meta: Meta<typeof CookingTimer> = {
  title: "Not used yet/CookingTimer",
  component: CookingTimer,
}

export default meta
type Story = StoryObj<typeof CookingTimer>

export const ConcurrentRecipeTimers: Story = {
  render: () => (
    <div className="flex max-w-md flex-col gap-4 rounded-3xl border border-border bg-surface p-6">
      <div className="text-xs uppercase tracking-[0.06em] text-forest-700">
        Active cooking timers
      </div>
      <CookingTimer label="Roast butternut squash" remainingSeconds={1420} totalSeconds={2400} />
      <CookingTimer label="Simmer jasmine rice" remainingSeconds={110} totalSeconds={900} />
      <CookingTimer label="Crisp sage in brown butter" remainingSeconds={-35} totalSeconds={180} />
      <div className="text-2xs uppercase tracking-[0.06em] tabular-nums text-forest-700">
        Running · Under 3 min left · Timer done
      </div>
    </div>
  ),
}

export const CookModeStepCards: Story = {
  render: () => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <ActiveCookCard
        stepLabel="Step 2 · Roast squash"
        recipeTitle="Roasted squash & sage pasta"
        remainingSeconds={1420}
        totalSeconds={2400}
        actionLabel="Mark step done"
        ingredients={[
          { amount: "1.2 kg", name: "Butternut squash", prepNote: "Cubed 2 cm" },
          { amount: "2 tbsp", name: "Olive oil" },
        ]}
      />
      <ActiveCookCard
        stepLabel="Step 3 · Boil pasta"
        recipeTitle="Roasted squash & sage pasta"
        remainingSeconds={95}
        totalSeconds={600}
        actionLabel="Drain pasta"
        ingredients={[
          { amount: "400 g", name: "Rigatoni" },
          { amount: "1 tbsp", name: "Kosher salt", prepNote: "For pasta water" },
        ]}
      />
      <ActiveCookCard
        stepLabel="Step 4 · Brown butter"
        recipeTitle="Roasted squash & sage pasta"
        remainingSeconds={-20}
        totalSeconds={180}
        actionLabel="Dismiss timer"
        ingredients={[
          { amount: "60 g", name: "Unsalted butter" },
          { amount: "12", name: "Fresh sage leaves" },
        ]}
      />
    </div>
  ),
}
