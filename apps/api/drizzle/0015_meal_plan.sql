-- Meal plans: a household's meal slots, and plan entries on either the
-- household plan or one person's personal plan. Hand-written (via drizzle-kit
-- generate --custom) for the expression index, the unit trigger, the seed rows
-- and the PowerSync publication add.

CREATE TABLE "meal_slot" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL REFERENCES "household"("id") ON DELETE cascade,
	"name" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "meal_slot_household_id_idx" ON "meal_slot" USING btree ("household_id");
--> statement-breakpoint
-- Personal entries find their slot by name after their owner switches
-- households, so names must be unique within a household.
CREATE UNIQUE INDEX "meal_slot_household_name_unique"
	ON "meal_slot" USING btree ("household_id", lower("name"));
--> statement-breakpoint
CREATE TABLE "meal_plan_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid REFERENCES "household"("id") ON DELETE cascade,
	"owner_id" text REFERENCES "user"("id") ON DELETE cascade,
	"added_by" text REFERENCES "user"("id") ON DELETE set null,
	"date" date NOT NULL,
	"slot_id" uuid REFERENCES "meal_slot"("id") ON DELETE set null,
	"slot_name" text,
	"position" integer DEFAULT 0 NOT NULL,
	"recipe_id" uuid REFERENCES "recipe"("id") ON DELETE set null,
	"product_id" uuid REFERENCES "product"("id") ON DELETE set null,
	"name" text NOT NULL,
	"servings" integer,
	"amount" double precision,
	"unit_id" uuid REFERENCES "unit"("id") ON DELETE set null,
	"unit_name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	-- On the household plan or a personal plan, never both.
	CONSTRAINT "meal_plan_entry_one_plan_check"
		CHECK (("household_id" IS NULL) <> ("owner_id" IS NULL)),
	CONSTRAINT "meal_plan_entry_recipe_or_product_check"
		CHECK ("recipe_id" IS NULL OR "product_id" IS NULL)
);
--> statement-breakpoint
CREATE INDEX "meal_plan_entry_household_date_idx" ON "meal_plan_entry" USING btree ("household_id", "date");
--> statement-breakpoint
CREATE INDEX "meal_plan_entry_owner_date_idx" ON "meal_plan_entry" USING btree ("owner_id", "date");
--> statement-breakpoint
CREATE INDEX "meal_plan_entry_slot_id_idx" ON "meal_plan_entry" USING btree ("slot_id");
--> statement-breakpoint
CREATE INDEX "meal_plan_entry_recipe_id_idx" ON "meal_plan_entry" USING btree ("recipe_id");
--> statement-breakpoint
CREATE INDEX "meal_plan_entry_product_id_idx" ON "meal_plan_entry" USING btree ("product_id");
--> statement-breakpoint
-- A product's own units go only with that product, as on recipes. Checked
-- only when the unit is set: a product link cleared by a delete (SET NULL)
-- must not fail, and the API turns that unit into text at the same time.
CREATE FUNCTION "meal_plan_entry_unit_check"() RETURNS trigger
	LANGUAGE plpgsql AS $$
	BEGIN
		IF NOT "recipe_unit_matches_product"(NEW."unit_id", NEW."product_id") THEN
			RAISE EXCEPTION 'A product''s own unit can only be used with that product'
				USING ERRCODE = 'check_violation';
		END IF;
		RETURN NEW;
	END
	$$;
--> statement-breakpoint
CREATE TRIGGER "meal_plan_entry_unit_check"
	BEFORE INSERT OR UPDATE OF "unit_id" ON "meal_plan_entry"
	FOR EACH ROW EXECUTE FUNCTION "meal_plan_entry_unit_check"();
--> statement-breakpoint
-- Households created before this migration get the same defaults new ones do
-- (see DEFAULT_MEAL_SLOTS in src/db/meal-plan.ts).
INSERT INTO "meal_slot" ("household_id", "name", "position")
SELECT h."id", d."name", d."position"
FROM "household" h
CROSS JOIN (VALUES ('Breakfast', 0), ('Lunch', 1), ('Dinner', 2), ('Snack', 3)) AS d("name", "position");
--> statement-breakpoint
ALTER PUBLICATION powersync ADD TABLE meal_slot, meal_plan_entry;
