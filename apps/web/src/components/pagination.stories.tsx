import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { Pagination } from "./pagination"

const meta: Meta<typeof Pagination> = {
  title: "Not used yet/Pagination",
  component: Pagination,
}

export default meta
type Story = StoryObj<typeof Pagination>

export const Interactive: Story = {
  render: () => {
    const [page, setPage] = useState(1)
    return <Pagination page={page} totalPages={5} onPageChange={setPage} />
  },
}

export const ManyPagesWithEllipsis: Story = {
  render: () => {
    const [page, setPage] = useState(5)
    return <Pagination page={page} totalPages={12} onPageChange={setPage} />
  },
}
