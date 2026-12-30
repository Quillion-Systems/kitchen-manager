import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn, waitFor, within } from "storybook/test"
import { ProductList } from "./product-list"
import { SAMPLE_LIST, SAMPLE_LONG_LIST } from "./product-samples"

// Below 768px the search box and filters get their own bar, which stays in view.
const meta: Meta<typeof ProductList> = {
  title: "Primitives/ProductList",
  component: ProductList,
  parameters: { layout: "padded" },
  args: {
    products: SAMPLE_LIST,
    onSelect: fn(),
    onShowAll: fn(),
    onAdd: fn(),
    onScan: fn(),
  },
}
export default meta

type Story = StoryObj<typeof ProductList>
type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"]

// The box is on the page twice, above the list and in the phone bar; CSS shows one.
const visible = (elements: HTMLElement[]) =>
  elements.find((element) => element.checkVisibility()) as HTMLElement
const box = (canvas: Canvas) => visible(canvas.getAllByRole("searchbox"))
const rows = (canvas: Canvas) => canvas.getAllByRole("listitem")

export const WithImages: Story = {
  play: async ({ args, canvas, canvasElement, userEvent, step }) => {
    await step("pictures are on by default", async () => {
      await expect(canvasElement.querySelectorAll("li img").length).toBeGreaterThan(0)
    })
    await step("columns are titled where there's room for columns", async () => {
      const title = canvas.getByText("On hand")
      if (window.matchMedia("(min-width: 64rem)").matches) await expect(title).toBeVisible()
      else await expect(title).not.toBeVisible()
    })
    await step("titles sort, and reverse on a second click", async () => {
      const title = canvas.queryByRole("button", { name: /^Product/ })
      if (!title) return
      await userEvent.click(title)
      await expect(rows(canvas)[0]).toHaveTextContent("Penne")
      await userEvent.click(title)
      await expect(rows(canvas)[0]).toHaveTextContent("Baby spinach")
      await userEvent.click(canvas.getByRole("button", { name: "Tags" }))
      await expect(rows(canvas)[0]).toHaveTextContent("Paper towels")
      await expect(rows(canvas).at(-1)).toHaveTextContent("Mystery jar")
      await userEvent.click(title)
    })
    await step("search matches tags as well as names", async () => {
      await userEvent.type(box(canvas), "pasta")
      await expect(rows(canvas)).toHaveLength(2)
    })
    await step("a row opens its product", async () => {
      await userEvent.click(canvas.getByRole("button", { name: /Penne/ }))
      await expect(args.onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "penne" }))
    })
    await userEvent.clear(box(canvas))
  },
}

export const WithoutImages: Story = {
  args: { showImages: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("li img")).toBeNull()
  },
}

// Beside an open product (see Layouts/ProductsLayout).
export const ProductOpen: Story = {
  args: { selectedId: "bolognese", className: "max-w-[300px]" },
}

export const ProductOpenWithoutImages: Story = {
  args: { ...ProductOpen.args, showImages: false },
}

export const AddByName: Story = {
  play: async ({ args, canvas, userEvent, step }) => {
    await step("Enter doesn't add while something matches", async () => {
      await userEvent.type(box(canvas), "penn{Enter}")
      await expect(args.onAdd).not.toHaveBeenCalled()
    })
    await step("Enter opens an exact match", async () => {
      await userEvent.type(box(canvas), "e{Enter}")
      await expect(args.onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "penne" }))
      await expect(args.onAdd).not.toHaveBeenCalled()
    })
    await step("a new name is added and the box clears", async () => {
      await userEvent.clear(box(canvas))
      await userEvent.type(box(canvas), "Saffron")
      await userEvent.click(visible(canvas.getAllByRole("button", { name: "Add “Saffron”" })))
      await expect(args.onAdd).toHaveBeenCalledWith("Saffron")
      await expect(box(canvas)).toHaveValue("")
    })
  },
}

export const FilterAndSort: Story = {
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    // On phones the panel is a sheet outside the canvas.
    const page = within(canvasElement.ownerDocument.body)
    const open = () =>
      userEvent.click(visible(canvas.getAllByRole("button", { name: /^Filter and sort/ })))
    const inPanel = () => within(page.getByRole("dialog", { name: "Filter and sort" }))

    await step("tags narrow the list, and dead ends are disabled", async () => {
      await open()
      await userEvent.click(inPanel().getByRole("button", { name: /^Pasta night/ }))
      await expect(rows(canvas)).toHaveLength(2)
      await userEvent.click(inPanel().getByRole("button", { name: /^Sauces/ }))
      await expect(rows(canvas)).toHaveLength(1)
      await expect(inPanel().getByRole("button", { name: /^Vegetables/ })).toBeDisabled()
    })
    await step("Escape closes the panel and returns to its button", async () => {
      await userEvent.keyboard("{Escape}")
      await waitFor(() => expect(page.queryByRole("dialog")).toBeNull())
      await expect(canvasElement.ownerDocument.activeElement).toHaveAccessibleName(
        "Filter and sort, 2 tags on",
      )
    })
    await step("a tag above the list drops its filter", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Remove Sauces filter" }))
      await expect(rows(canvas)).toHaveLength(2)
      await userEvent.click(canvas.getByRole("button", { name: "Remove Pasta night filter" }))
    })
    await step("sorts by soonest expiry", async () => {
      await open()
      await userEvent.click(inPanel().getByRole("radio", { name: "Expiry" }))
      await expect(rows(canvas)[0]).toHaveTextContent("Baby spinach")
      await userEvent.click(inPanel().getByRole("button", { name: /^Show \d+ products$/ }))
    })
  },
}

export const NoMatches: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(box(canvas), "saffron")
    await expect(canvas.getByText("No products match “saffron”")).toBeVisible()
  },
}

export const FirstRun: Story = {
  args: { products: [] },
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add Milk" }))
    await expect(args.onAdd).toHaveBeenCalledWith("Milk")
    await userEvent.click(canvas.getByRole("button", { name: "Add a product" }))
    const page = within(canvasElement.ownerDocument.body)
    await userEvent.type(page.getByLabelText("Name"), "Capers{Enter}")
    await expect(args.onAdd).toHaveBeenCalledWith("Capers")
  },
}

export const LongList: Story = { args: { products: SAMPLE_LONG_LIST } }
