-- Nutrition facts can be per 1 of a unit ("per 1 egg", "per 1 cup") as well as
-- per 100 g or 100 ml. nutrition_basis 'unit' means per 1 nutrition_unit_id,
-- which is also the unit of serving_size. Hand-written: the drizzle-kit
-- snapshots don't track the product table.

ALTER TABLE "product"
	ADD COLUMN "nutrition_unit_id" uuid REFERENCES "unit"("id");
--> statement-breakpoint
ALTER TABLE "product" ADD CONSTRAINT "product_nutrition_basis_check" CHECK (
	"nutrition_basis" IS NULL OR "nutrition_basis" IN ('g', 'ml', 'unit')
);
--> statement-breakpoint
ALTER TABLE "product" ADD CONSTRAINT "product_nutrition_unit_check" CHECK (
	CASE WHEN "nutrition_basis" = 'unit' THEN "nutrition_unit_id" IS NOT NULL
	ELSE "nutrition_unit_id" IS NULL END
);
