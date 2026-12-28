import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn, screen } from "storybook/test"
import { ProductHeader } from "./product-header"
import { SAMPLE_PRODUCTS } from "./product-samples"

const { full, nonFood, longName } = SAMPLE_PRODUCTS

const meta: Meta<typeof ProductHeader> = {
  title: "Primitives/ProductHeader",
  component: ProductHeader,
  parameters: { layout: "padded" },
  args: {
    name: full.name,
    brand: full.brand,
    barcode: full.barcode,
    tags: full.tags,
    onEdit: fn(),
    onEditUnits: fn(),
    onDelete: fn(),
    className: "max-w-[640px]",
  },
}
export default meta

type Story = StoryObj<typeof ProductHeader>

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit Bolognese sauce" }))
    await expect(args.onEdit).toHaveBeenCalledOnce()
  },
}

export const WithImage: Story = {
  args: { showImage: true, imageUrl: full.imageUrl },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("img")).toBeVisible()
  },
}

// No picture yet: an icon for the product's tags holds the spot.
export const WithoutPicture: Story = { args: { showImage: true, imageUrl: null } }

export const LongNameWithImage: Story = {
  args: {
    name: longName.name,
    brand: longName.brand,
    tags: longName.tags,
    imageUrl: longName.imageUrl,
    showImage: true,
  },
}

// Deleting asks first, and can be backed out of.
export const ConfirmDelete: Story = {
  play: async ({ args, canvas, userEvent, step }) => {
    const askToDelete = async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Product options" }))
      await userEvent.click(canvas.getByRole("menuitem", { name: "Delete product" }))
    }
    await step("Keep product closes without deleting", async () => {
      await askToDelete()
      await userEvent.click(await screen.findByRole("button", { name: "Keep product" }))
      await expect(args.onDelete).not.toHaveBeenCalled()
    })
    await step("Delete product deletes", async () => {
      await askToDelete()
      await userEvent.click(await screen.findByRole("button", { name: "Delete product" }))
      await expect(args.onDelete).toHaveBeenCalledOnce()
    })
  },
}

export const NonFood: Story = {
  args: { name: nonFood.name, brand: nonFood.brand, isNonFood: true, tags: nonFood.tags },
}

export const NameOnly: Story = {
  args: { name: "Mystery jar", brand: null, barcode: null, tags: [] },
}

export const LongNameManyTags: Story = {
  args: { name: longName.name, brand: longName.brand, tags: longName.tags },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.queryByText("Contains pork")).toBeNull()
    await userEvent.click(canvas.getByRole("button", { name: "+5 more" }))
    await expect(canvas.getByText("Contains pork")).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: "Show fewer" }))
    await expect(canvas.queryByText("Contains pork")).toBeNull()
  },
}
