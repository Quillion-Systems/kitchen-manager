-- Inventory history: an event log per item (used, wasted, adjusted, moved,
-- opened). Clients calculate the amount left from the item's starting qty and
-- these events, so concurrent offline edits never conflict. Hand-written (via
-- drizzle-kit generate --custom) for the checks and the PowerSync publication add.

CREATE TABLE "inventory_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL REFERENCES "household"("id") ON DELETE cascade,
	"inventory_id" uuid NOT NULL REFERENCES "inventory"("id") ON DELETE cascade,
	"kind" text NOT NULL,
	"qty" numeric(20, 10),
	"unit_id" uuid REFERENCES "unit"("id"),
	"reason" text,
	"location_id" uuid REFERENCES "location"("id") ON DELETE set null,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" text REFERENCES "user"("id") ON DELETE set null,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "inventory_event_kind_check"
		CHECK ("kind" IN ('used', 'wasted', 'adjusted', 'moved', 'opened')),
	-- used/wasted remove a positive amount; adjusted is a signed correction;
	-- moved and opened have no amount.
	CONSTRAINT "inventory_event_amount_check" CHECK (
		CASE "kind"
			WHEN 'used' THEN "qty" > 0 AND "unit_id" IS NOT NULL
			WHEN 'wasted' THEN "qty" > 0 AND "unit_id" IS NOT NULL
			WHEN 'adjusted' THEN "qty" <> 0 AND "unit_id" IS NOT NULL
			ELSE "qty" IS NULL AND "unit_id" IS NULL
		END
	),
	CONSTRAINT "inventory_event_reason_check" CHECK (
		"reason" IS NULL OR ("kind" = 'wasted' AND "reason" IN ('expired', 'spoiled', 'other'))
	),
	CONSTRAINT "inventory_event_location_check" CHECK ("location_id" IS NULL OR "kind" = 'moved')
);
--> statement-breakpoint
CREATE INDEX "inventory_event_household_id_idx" ON "inventory_event" USING btree ("household_id");
--> statement-breakpoint
CREATE INDEX "inventory_event_inventory_id_idx" ON "inventory_event" USING btree ("inventory_id");
--> statement-breakpoint
ALTER PUBLICATION powersync ADD TABLE inventory_event;
