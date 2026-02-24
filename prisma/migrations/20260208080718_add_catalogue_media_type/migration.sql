-- CreateEnum
CREATE TYPE "CatalogueMediaType" AS ENUM ('IMAGE', 'VIDEO');

-- AlterTable
ALTER TABLE "catalogue_items" ADD COLUMN     "media_type" "CatalogueMediaType" NOT NULL DEFAULT 'IMAGE';
