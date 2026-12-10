-- Product tags ("Soda", "Cheese") for filtering, and the links putting them on
-- products. Hand-written (via drizzle-kit generate --custom) for the expression
-- index, the seed rows, and the PowerSync publication add.

CREATE TABLE "product_tag" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL REFERENCES "household"("id") ON DELETE cascade,
	"name" text NOT NULL,
	"merged_into_id" uuid REFERENCES "product_tag"("id") ON DELETE set null,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "product_tag_merged_is_deleted_check"
		CHECK ("merged_into_id" IS NULL OR "deleted_at" IS NOT NULL)
);
--> statement-breakpoint
CREATE INDEX "product_tag_household_id_idx" ON "product_tag" USING btree ("household_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "product_tag_household_name_unique"
	ON "product_tag" USING btree ("household_id", lower("name"))
	WHERE "deleted_at" IS NULL;
--> statement-breakpoint
CREATE TABLE "product_tag_link" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL REFERENCES "household"("id") ON DELETE cascade,
	"product_id" uuid NOT NULL REFERENCES "product"("id") ON DELETE cascade,
	"tag_id" uuid NOT NULL REFERENCES "product_tag"("id") ON DELETE cascade,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_tag_link_product_tag_unique" UNIQUE ("product_id", "tag_id")
);
--> statement-breakpoint
CREATE INDEX "product_tag_link_household_id_idx" ON "product_tag_link" USING btree ("household_id");
--> statement-breakpoint
CREATE INDEX "product_tag_link_tag_id_idx" ON "product_tag_link" USING btree ("tag_id");
--> statement-breakpoint
-- Households created before this migration get the same defaults new ones do
-- (see DEFAULT_TAGS in src/db/product-tag.ts).
INSERT INTO "product_tag" ("household_id", "name")
SELECT h."id", d."name"
FROM "household" h
CROSS JOIN (VALUES
	('Dairy'), ('Cheese'), ('Produce'), ('Meat'), ('Seafood'), ('Bakery'), ('Baking'),
	('Spices'), ('Condiments'), ('Snacks'), ('Soda'), ('Drinks'), ('Frozen'), ('Canned'),
	('Cleaning'), ('Personal care')
) AS d("name");
--> statement-breakpoint
ALTER PUBLICATION powersync ADD TABLE product_tag, product_tag_link;
