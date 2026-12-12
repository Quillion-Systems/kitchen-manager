-- Devices need to know who's in their household: the meal plan shows its
-- Personal / Household tabs only once there's a second person. Only ids sync
-- (see powersync/sync-config.yaml), not names or emails.
ALTER PUBLICATION powersync ADD TABLE household_member;
