-- AlterEnum
ALTER TYPE "ProductStatus" ADD VALUE 'COMING_SOON';

-- AlterTable
ALTER TABLE "products" ALTER COLUMN "price" DROP NOT NULL;
