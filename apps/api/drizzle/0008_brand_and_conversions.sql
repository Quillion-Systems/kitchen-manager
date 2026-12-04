-- Brands, per-product unit conversions, and a "package" unit. Hand-written (via
-- drizzle-kit generate --custom) for the expression index, the seed row, and the
-- PowerSync publication adds. Numbered 0008 because 0007 is product_nutrition.

-- 1. brand ---------------------------------------------------------------------

CREATE TABLE "brand" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL REFERENCES "household"("id") ON DELETE cascade,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "brand_household_name_unique"
	ON "brand" USING btree ("household_id", lower("name"));
--> statement-breakpoint
ALTER TABLE "product" ADD COLUMN "brand_id" uuid REFERENCES "brand"("id") ON DELETE set null;
--> statement-breakpoint

-- 2. "package" unit --------------------------------------------------------------
-- Its own category: units in one category convert via to_base_factor, and a
-- package must never be treated as 1 each.

ALTER TABLE "unit" DROP CONSTRAINT "unit_category_check";
--> statement-breakpoint
ALTER TABLE "unit" ADD CONSTRAINT "unit_category_check"
	CHECK ("category" IN ('mass', 'volume', 'count', 'package'));
--> statement-breakpoint
INSERT INTO "unit" ("name", "abbreviation", "category", "to_base_factor")
SELECT 'package', 'pkg', 'package', 1.0
WHERE NOT EXISTS (SELECT 1 FROM "unit" WHERE "abbreviation" = 'pkg');
--> statement-breakpoint

-- 3. product_conversion ----------------------------------------------------------

CREATE TABLE "product_conversion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL REFERENCES "household"("id") ON DELETE cascade,
	"product_id" uuid NOT NULL REFERENCES "product"("id") ON DELETE cascade,
	"from_unit_id" uuid NOT NULL REFERENCES "unit"("id"),
	"amount" double precision NOT NULL,
	"to_unit_id" uuid NOT NULL REFERENCES "unit"("id"),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_conversion_product_from_unique" UNIQUE ("product_id", "from_unit_id"),
	CONSTRAINT "product_conversion_amount_check" CHECK ("amount" > 0)
);
--> statement-breakpoint
CREATE INDEX "product_conversion_household_id_idx"
	ON "product_conversion" USING btree ("household_id");
--> statement-breakpoint

-- 4. PowerSync replication -------------------------------------------------------

ALTER PUBLICATION powersync ADD TABLE brand, product_conversion;
