-- DropForeignKey
ALTER TABLE "products" DROP CONSTRAINT "products_catalogueId_fkey";

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "sub_catalogue_id" TEXT,
ALTER COLUMN "catalogueId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_catalogueId_fkey" FOREIGN KEY ("catalogueId") REFERENCES "catalogue_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_sub_catalogue_id_fkey" FOREIGN KEY ("sub_catalogue_id") REFERENCES "sub_catalogue_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;
