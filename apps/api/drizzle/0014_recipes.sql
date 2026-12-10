-- Recipes: the recipe, its ingredients and steps, and recipe tags with their
-- links. Hand-written (via drizzle-kit generate --custom) for the expression
-- index, the unit trigger, the seed rows, and the PowerSync publication add.

CREATE TABLE "recipe" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL REFERENCES "household"("id") ON DELETE cascade,
	"created_by" text REFERENCES "user"("id") ON DELETE set null,
	"title" text NOT NULL,
	"description" text,
	"servings" integer,
	"prep_minutes" integer,
	"cook_minutes" integer,
	"notes" text,
	"image_url" text,
	"source_url" text,
	"yields_product_id" uuid REFERENCES "product"("id") ON DELETE cascade,
	"yield_amount" double precision,
	"yield_unit_id" uuid REFERENCES "unit"("id") ON DELETE set null,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	-- Servings may be empty only when the recipe makes a product.
	CONSTRAINT "recipe_servings_or_yield_check"
		CHECK ("servings" IS NOT NULL OR "yields_product_id" IS NOT NULL),
	CONSTRAINT "recipe_yield_needs_product_check"
		CHECK ("yields_product_id" IS NOT NULL OR ("yield_amount" IS NULL AND "yield_unit_id" IS NULL))
);
--> statement-breakpoint
CREATE INDEX "recipe_household_id_idx" ON "recipe" USING btree ("household_id");
--> statement-breakpoint
CREATE TABLE "recipe_ingredient" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL REFERENCES "household"("id") ON DELETE cascade,
	"recipe_id" uuid NOT NULL REFERENCES "recipe"("id") ON DELETE cascade,
	"product_id" uuid REFERENCES "product"("id") ON DELETE cascade,
	"name" text,
	"amount" double precision,
	"unit_id" uuid REFERENCES "unit"("id") ON DELETE set null,
	"unit_text" text,
	"note" text,
	"section" text,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	-- A tracked product or a plain name, never both.
	CONSTRAINT "recipe_ingredient_product_or_name_check"
		CHECK (("product_id" IS NULL) <> ("name" IS NULL)),
	CONSTRAINT "recipe_ingredient_one_unit_check"
		CHECK ("unit_id" IS NULL OR "unit_text" IS NULL)
);
--> statement-breakpoint
CREATE INDEX "recipe_ingredient_household_id_idx" ON "recipe_ingredient" USING btree ("household_id");
--> statement-breakpoint
CREATE INDEX "recipe_ingredient_recipe_id_idx" ON "recipe_ingredient" USING btree ("recipe_id");
--> statement-breakpoint
CREATE INDEX "recipe_ingredient_product_id_idx" ON "recipe_ingredient" USING btree ("product_id");
--> statement-breakpoint
CREATE TABLE "recipe_step" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL REFERENCES "household"("id") ON DELETE cascade,
	"recipe_id" uuid NOT NULL REFERENCES "recipe"("id") ON DELETE cascade,
	"text" text NOT NULL,
	"section" text,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "recipe_step_household_id_idx" ON "recipe_step" USING btree ("household_id");
--> statement-breakpoint
CREATE INDEX "recipe_step_recipe_id_idx" ON "recipe_step" USING btree ("recipe_id");
--> statement-breakpoint
-- A product's own units ("slice") only go with that product: on an ingredient
-- linked to it, or as the unit of a recipe that makes it. Standard units
-- (product_id null) go anywhere. Raised as a check violation (23514), which
-- the API reports as a bad request.
CREATE FUNCTION "recipe_unit_matches_product"(p_unit_id uuid, p_product_id uuid) RETURNS boolean
	LANGUAGE sql STABLE AS $$
		SELECT p_unit_id IS NULL OR NOT EXISTS (
			SELECT 1 FROM "unit" u
			WHERE u."id" = p_unit_id AND u."product_id" IS NOT NULL
				AND u."product_id" IS DISTINCT FROM p_product_id
		)
	$$;
--> statement-breakpoint
CREATE FUNCTION "recipe_ingredient_unit_check"() RETURNS trigger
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
CREATE TRIGGER "recipe_ingredient_unit_check"
	BEFORE INSERT OR UPDATE OF "unit_id", "product_id" ON "recipe_ingredient"
	FOR EACH ROW EXECUTE FUNCTION "recipe_ingredient_unit_check"();
--> statement-breakpoint
CREATE FUNCTION "recipe_yield_unit_check"() RETURNS trigger
	LANGUAGE plpgsql AS $$
	BEGIN
		IF NOT "recipe_unit_matches_product"(NEW."yield_unit_id", NEW."yields_product_id") THEN
			RAISE EXCEPTION 'A product''s own unit can only be used with that product'
				USING ERRCODE = 'check_violation';
		END IF;
		RETURN NEW;
	END
	$$;
--> statement-breakpoint
CREATE TRIGGER "recipe_yield_unit_check"
	BEFORE INSERT OR UPDATE OF "yield_unit_id", "yields_product_id" ON "recipe"
	FOR EACH ROW EXECUTE FUNCTION "recipe_yield_unit_check"();
--> statement-breakpoint
CREATE TABLE "recipe_tag" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL REFERENCES "household"("id") ON DELETE cascade,
	"name" text NOT NULL,
	"merged_into_id" uuid REFERENCES "recipe_tag"("id") ON DELETE set null,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "recipe_tag_merged_is_deleted_check"
		CHECK ("merged_into_id" IS NULL OR "deleted_at" IS NOT NULL)
);
--> statement-breakpoint
CREATE INDEX "recipe_tag_household_id_idx" ON "recipe_tag" USING btree ("household_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "recipe_tag_household_name_unique"
	ON "recipe_tag" USING btree ("household_id", lower("name"))
	WHERE "deleted_at" IS NULL;
--> statement-breakpoint
CREATE TABLE "recipe_tag_link" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL REFERENCES "household"("id") ON DELETE cascade,
	"recipe_id" uuid NOT NULL REFERENCES "recipe"("id") ON DELETE cascade,
	"tag_id" uuid NOT NULL REFERENCES "recipe_tag"("id") ON DELETE cascade,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recipe_tag_link_recipe_tag_unique" UNIQUE ("recipe_id", "tag_id")
);
--> statement-breakpoint
CREATE INDEX "recipe_tag_link_household_id_idx" ON "recipe_tag_link" USING btree ("household_id");
--> statement-breakpoint
CREATE INDEX "recipe_tag_link_tag_id_idx" ON "recipe_tag_link" USING btree ("tag_id");
--> statement-breakpoint
-- Households created before this migration get the same defaults new ones do
-- (see DEFAULT_RECIPE_TAGS in src/db/recipe.ts).
INSERT INTO "recipe_tag" ("household_id", "name")
SELECT h."id", d."name"
FROM "household" h
CROSS JOIN (VALUES
	('Breakfast'), ('Lunch'), ('Dinner'), ('Dessert'), ('Snack'), ('Side'), ('Drink'),
	('Baking'), ('Vegetarian'), ('Vegan'), ('Quick'), ('Meal prep')
) AS d("name");
--> statement-breakpoint
ALTER PUBLICATION powersync ADD TABLE recipe, recipe_ingredient, recipe_step, recipe_tag, recipe_tag_link;
