-- Prix, photos, livraison et précisions des offres (ajout seul). À exécuter sur Neon AVANT de fusionner le code.
ALTER TABLE "member_offers" ADD COLUMN "price" TEXT;
ALTER TABLE "member_offers" ADD COLUMN "imageUrls" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "member_offers" ADD COLUMN "delivery" TEXT;
ALTER TABLE "member_offers" ADD COLUMN "orderInfo" TEXT;
