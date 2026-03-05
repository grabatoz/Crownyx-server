-- Migrate existing data: merge label into value where label was non-empty, then drop label
UPDATE "product_key_features"
SET "value" = CASE
  WHEN "label" IS NOT NULL AND TRIM("label") != '' THEN TRIM("label") || ': ' || "value"
  ELSE "value"
END;

-- AlterTable: drop label column
ALTER TABLE "product_key_features" DROP COLUMN "label";
