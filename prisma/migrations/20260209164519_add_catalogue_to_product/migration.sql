-- Step 1: Add the column as nullable first
ALTER TABLE "products" ADD COLUMN "catalogueId" TEXT;

-- Step 2: If there are existing products, create a default catalogue item and assign them
DO $$
DECLARE
  default_catalogue_id TEXT;
BEGIN
  IF EXISTS (SELECT 1 FROM "products" WHERE "catalogueId" IS NULL) THEN
    default_catalogue_id := gen_random_uuid()::TEXT;
    INSERT INTO "catalogue_items" ("id", "title", "cover_image", "cta_link", "display_order", "is_active", "created_at", "updated_at")
    VALUES (default_catalogue_id, 'Uncategorised', '', '', 0, true, NOW(), NOW());
    UPDATE "products" SET "catalogueId" = default_catalogue_id WHERE "catalogueId" IS NULL;
  END IF;
END $$;

-- Step 3: Make the column required
ALTER TABLE "products" ALTER COLUMN "catalogueId" SET NOT NULL;

-- Step 4: Add foreign key constraint
ALTER TABLE "products" ADD CONSTRAINT "products_catalogueId_fkey" FOREIGN KEY ("catalogueId") REFERENCES "catalogue_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
