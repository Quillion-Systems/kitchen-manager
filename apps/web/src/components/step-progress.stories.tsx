import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { Button } from "./button"
import { EmptyStateCard, Skeleton, StepProgress } from "./step-progress"

const IMPORT_STEP_NAMES = ["Clip recipe URL", "Match pantry items", "Save to cookbook"]

const meta: Meta<typeof StepProgress> = {
  title: "Not used yet/StepProgress",
  component: StepProgress,
}

export default meta
type Story = StoryObj<typeof StepProgress>

export const RecipeClipperProgressAndSkeleton: Story = {
  render: () => {
    const [step, setStep] = useState(2)
    return (
      <div className="flex max-w-md flex-col gap-6 rounded-3xl border border-border bg-surface p-6">
        <StepProgress currentStep={step} totalSteps={3} stepLabel={IMPORT_STEP_NAMES[step - 1]} />
        <div className="flex gap-2">
          <Button
            variant="white"
            size="sm"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="border-input"
          >
            Back
          </Button>
          <Button variant="primary" size="sm" onClick={() => setStep((s) => Math.min(3, s + 1))}>
            Next
          </Button>
        </div>
        <div className="border-t border-border pt-4">
          <div className="mb-2 text-2xs uppercase tracking-[0.06em] text-forest-700">Skeleton</div>
          <Skeleton />
        </div>
      </div>
    )
  },
}

export const EmptyMealPlanCard: Story = {
  render: () => (
    <div className="max-w-sm rounded-3xl bg-primary p-6 pb-0">
      <EmptyStateCard
        title="No meals planned yet"
        description="Schedule a few recipes from your cookbook to auto-build this week’s shopping list."
        actionLabel="Plan this week"
        className="rounded-b-none"
      />
    </div>
  ),
}
