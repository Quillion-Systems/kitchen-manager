import { newProductTagLinkSchema } from "../../domain"
import { tagsRouter } from "./tags"

// Product tags ("Soda", "Cheese") and the links putting them on products.
export const productTagsRouter = tagsRouter(
  { tag: "product_tag", link: "product_tag_link", item: "product", itemColumn: "product_id" },
  newProductTagLinkSchema,
  (input) => input.productId,
)
