-- Retail partners for the landing "Available at" section, managed from the CMS.
CREATE TABLE "retail_partners" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "logo_url" TEXT NOT NULL,
    "link_url" TEXT NOT NULL,
    "background_color" TEXT NOT NULL DEFAULT '#ffffff',
    "logo_fit" TEXT NOT NULL DEFAULT 'contain',
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "created_by_id" TEXT,
    "updated_by_id" TEXT,

    CONSTRAINT "retail_partners_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "retail_partners" ADD CONSTRAINT "retail_partners_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "retail_partners" ADD CONSTRAINT "retail_partners_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- The three partners that were previously hardcoded on the landing page,
-- so they appear in the CMS ready to edit. Logos ship in public/partners/.
INSERT INTO "retail_partners" ("id", "name", "logo_url", "link_url", "background_color", "logo_fit", "display_order", "is_active", "created_at", "updated_at") VALUES
    ('seed-retail-partner-amazon', 'Amazon', '/public/partners/amazon-logo.png', 'https://www.amazon.ae/stores/CROWNYX/page/D39BB82E-DD09-42C5-BB73-C9822545CE83?lp_asin=B0GZW6LXXC&ref_=ast_bln', '#ffffff', 'contain', 0, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('seed-retail-partner-noon', 'Noon', '/public/partners/noon-logo.png', 'https://www.noon.com/uae-en/~crownyx/', '#fcec00', 'cover', 1, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('seed-retail-partner-microless', 'Microless', '/public/partners/microless-logo.svg', 'https://uae.microless.com/search/?query=CROWNYX', '#ffffff', 'contain', 2, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
