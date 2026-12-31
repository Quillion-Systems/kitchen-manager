import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, waitFor } from "storybook/test"
import { ProductImage } from "./product-image"
import { SAMPLE_PRODUCTS } from "./product-samples"

const meta: Meta<typeof ProductImage> = {
  title: "Primitives/ProductImage",
  component: ProductImage,
  parameters: { layout: "padded" },
  args: { src: SAMPLE_PRODUCTS.full.imageUrl, tags: ["Sauces"], size: "lg" },
}
export default meta

type Story = StoryObj<typeof ProductImage>

export const WithPicture: Story = {}

export const Small: Story = { args: { size: "sm" } }

// No picture: an icon for the first tag that has one.
export const NoPicture: Story = { args: { src: null, tags: ["Vegetables"] } }

export const NoPictureNoTags: Story = { args: { src: null, tags: [] } }

// A broken link falls back to the icon too.
export const BrokenLink: Story = {
  args: { src: "data:image/png;base64,broken" },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector("img")).toBeNull())
    await expect(canvasElement.querySelector("svg")).toBeVisible()
  },
}
