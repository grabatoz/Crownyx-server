-- CreateTable
CREATE TABLE "sub_catalogue_items" (
    "id" TEXT NOT NULL,
    "catalogue_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "title_ar" TEXT,
    "description" TEXT,
    "description_ar" TEXT,
    "cover_image" TEXT NOT NULL,
    "media_type" "CatalogueMediaType" NOT NULL DEFAULT 'IMAGE',
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "created_by_id" TEXT,
    "updated_by_id" TEXT,

    CONSTRAINT "sub_catalogue_items_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "sub_catalogue_items" ADD CONSTRAINT "sub_catalogue_items_catalogue_id_fkey" FOREIGN KEY ("catalogue_id") REFERENCES "catalogue_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sub_catalogue_items" ADD CONSTRAINT "sub_catalogue_items_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sub_catalogue_items" ADD CONSTRAINT "sub_catalogue_items_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
