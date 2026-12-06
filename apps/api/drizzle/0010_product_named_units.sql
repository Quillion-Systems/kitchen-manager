-- Named units per product ("bottle", "big bag") and a conversion table that can
-- use them on either side. Replaces 0008's single global "package" unit: each
-- product that used it gets its own named unit "Package" instead. Hand-written
-- (via drizzle-kit generate --custom) for the data moves, expression index, and
-- checks.

-- 1. unit: named units belong to one product -------------------------------------

ALTER TABLE "unit"
	ADD COLUMN "household_id" uuid REFERENCES "household"("id") ON DELETE cascade;
--> statement-breakpoint
ALTER TABLE "unit"
	ADD COLUMN "product_id" uuid REFERENCES "product"("id") ON DELETE cascade;
--> statement-breakpoint
CREATE INDEX "unit_product_id_idx" ON "unit" USING btree ("product_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "unit_product_name_unique"
	ON "unit" USING btree ("product_id", lower("name"))
	WHERE "product_id" IS NOT NULL;
--> statement-breakpoint
ALTER TABLE "unit" DROP CONSTRAINT "unit_category_check";
--> statement-breakpoint

-- 2. move "pkg" to a per-product "Package" ---------------------------------------

INSERT INTO "unit" ("name", "abbreviation", "category", "to_base_factor", "household_id", "product_id")
SELECT 'Package', 'Package', 'product', 1, p."household_id", p."id"
FROM "product" p
WHERE p."id" IN (
	SELECT c."product_id" FROM "product_conversion" c
	JOIN "unit" u ON u."id" IN (c."from_unit_id", c."to_unit_id")
	WHERE u."abbreviation" = 'pkg' AND u."product_id" IS NULL
	UNION
	SELECT i."product_id" FROM "inventory" i
	JOIN "unit" u ON u."id" = i."unit_id"
	WHERE u."abbreviation" = 'pkg' AND u."product_id" IS NULL
);
--> statement-breakpoint
UPDATE "product_conversion" c SET "from_unit_id" = n."id"
FROM "unit" n, "unit" pkg
WHERE pkg."abbreviation" = 'pkg' AND pkg."product_id" IS NULL
	AND c."from_unit_id" = pkg."id"
	AND n."product_id" = c."product_id" AND n."name" = 'Package';
--> statement-breakpoint
UPDATE "product_conversion" c SET "to_unit_id" = n."id"
FROM "unit" n, "unit" pkg
WHERE pkg."abbreviation" = 'pkg' AND pkg."product_id" IS NULL
	AND c."to_unit_id" = pkg."id"
	AND n."product_id" = c."product_id" AND n."name" = 'Package';
--> statement-breakpoint
UPDATE "inventory" i SET "unit_id" = n."id"
FROM "unit" n, "unit" pkg
WHERE pkg."abbreviation" = 'pkg' AND pkg."product_id" IS NULL
	AND i."unit_id" = pkg."id"
	AND n."product_id" = i."product_id" AND n."name" = 'Package';
--> statement-breakpoint
DELETE FROM "unit" WHERE "abbreviation" = 'pkg' AND "product_id" IS NULL;
--> statement-breakpoint

-- 3. unit checks -------------------------------------------------------------------

ALTER TABLE "unit" ADD CONSTRAINT "unit_category_check"
	CHECK ("category" IN ('mass', 'volume', 'count', 'product'));
--> statement-breakpoint
-- Named units, and only named units, belong to a product (and its household).
ALTER TABLE "unit" ADD CONSTRAINT "unit_named_check" CHECK (
	("category" = 'product') = ("product_id" IS NOT NULL)
	AND ("product_id" IS NULL) = ("household_id" IS NULL)
);
--> statement-breakpoint

-- 4. product_conversion: one row per (product, from, to); cascade with units -------

ALTER TABLE "product_conversion" DROP CONSTRAINT "product_conversion_product_from_unique";
--> statement-breakpoint
ALTER TABLE "product_conversion" ADD CONSTRAINT "product_conversion_product_from_to_unique"
	UNIQUE ("product_id", "from_unit_id", "to_unit_id");
--> statement-breakpoint
ALTER TABLE "product_conversion" ADD CONSTRAINT "product_conversion_different_units_check"
	CHECK ("from_unit_id" <> "to_unit_id");
--> statement-breakpoint
ALTER TABLE "product_conversion" DROP CONSTRAINT "product_conversion_from_unit_id_fkey";
--> statement-breakpoint
ALTER TABLE "product_conversion" ADD CONSTRAINT "product_conversion_from_unit_id_fkey"
	FOREIGN KEY ("from_unit_id") REFERENCES "unit"("id") ON DELETE cascade;
--> statement-breakpoint
ALTER TABLE "product_conversion" DROP CONSTRAINT "product_conversion_to_unit_id_fkey";
--> statement-breakpoint
ALTER TABLE "product_conversion" ADD CONSTRAINT "product_conversion_to_unit_id_fkey"
	FOREIGN KEY ("to_unit_id") REFERENCES "unit"("id") ON DELETE cascade;
