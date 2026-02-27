-- AlterTable
ALTER TABLE "product_feature_details" ADD COLUMN     "mode" TEXT NOT NULL DEFAULT 'imageText',
ALTER COLUMN "title" DROP NOT NULL,
ALTER COLUMN "description" DROP NOT NULL;
