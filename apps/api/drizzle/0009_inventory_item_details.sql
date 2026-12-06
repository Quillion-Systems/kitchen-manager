-- Inventory item details: storage locations, opened date, product shelf life,
-- price + household currency, and a required purchase date. Hand-written (via
-- drizzle-kit generate --custom) for the expression index, the seed rows, and
-- the PowerSync publication adds.

-- 1. location --------------------------------------------------------------------

CREATE TABLE "location" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL REFERENCES "household"("id") ON DELETE cascade,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "location_household_id_idx" ON "location" USING btree ("household_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "location_household_name_unique"
	ON "location" USING btree ("household_id", lower("name"));
--> statement-breakpoint
-- Households created before this migration get the same defaults new ones do
-- (see DEFAULT_LOCATIONS in src/db/location.ts).
INSERT INTO "location" ("household_id", "name")
SELECT h."id", d."name"
FROM "household" h
CROSS JOIN (VALUES ('Fridge'), ('Freezer'), ('Pantry')) AS d("name");
--> statement-breakpoint

-- 2. inventory -------------------------------------------------------------------

ALTER TABLE "inventory"
	ADD COLUMN "location_id" uuid REFERENCES "location"("id") ON DELETE set null;
--> statement-breakpoint
ALTER TABLE "inventory" ADD COLUMN "opened_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "inventory" ADD COLUMN "price" numeric(12, 2);
--> statement-breakpoint
ALTER TABLE "inventory" ADD CONSTRAINT "inventory_price_check" CHECK ("price" >= 0);
--> statement-breakpoint
-- One user-facing date: rows without a purchase date take the date they were added.
UPDATE "inventory" SET "purchased_at" = "created_at" WHERE "purchased_at" IS NULL;
--> statement-breakpoint
ALTER TABLE "inventory" ALTER COLUMN "purchased_at" SET DEFAULT now();
--> statement-breakpoint
ALTER TABLE "inventory" ALTER COLUMN "purchased_at" SET NOT NULL;
--> statement-breakpoint

-- 3. product shelf life ----------------------------------------------------------

ALTER TABLE "product" ADD COLUMN "shelf_life_days" integer;
--> statement-breakpoint
ALTER TABLE "product" ADD COLUMN "opened_shelf_life_days" integer;
--> statement-breakpoint
ALTER TABLE "product" ADD CONSTRAINT "product_shelf_life_check"
	CHECK ("shelf_life_days" > 0 AND "opened_shelf_life_days" > 0);
--> statement-breakpoint

-- 4. household currency ----------------------------------------------------------

ALTER TABLE "household" ADD COLUMN "currency" text;
--> statement-breakpoint
ALTER TABLE "household" ADD CONSTRAINT "household_currency_check"
	CHECK ("currency" ~ '^[A-Z]{3}$');
--> statement-breakpoint

-- 5. PowerSync replication -------------------------------------------------------
-- household syncs so devices can read and set the currency offline.

ALTER PUBLICATION powersync ADD TABLE location, household;
