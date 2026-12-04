-- Non-food flag + nutrition facts for products. Existing rows become food items
-- with unknown (NULL) nutrition. Hand-written because the drizzle-kit snapshots
-- don't track the product table.

ALTER TABLE "product"
	ADD COLUMN "is_non_food" boolean DEFAULT false NOT NULL,
	ADD COLUMN "nutrition_basis" text,
	ADD COLUMN "serving_size" double precision,
	ADD COLUMN "calories_kcal" double precision,
	ADD COLUMN "protein_g" double precision,
	ADD COLUMN "carbs_g" double precision,
	ADD COLUMN "sugar_g" double precision,
	ADD COLUMN "fiber_g" double precision,
	ADD COLUMN "fat_g" double precision,
	ADD COLUMN "saturated_fat_g" double precision,
	ADD COLUMN "sodium_mg" double precision;
