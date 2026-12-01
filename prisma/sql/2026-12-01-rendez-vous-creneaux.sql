-- Rendez-vous par créneaux, entretien ou suivi (ajouts seuls, aucune donnée effacée).
-- Généré par `prisma migrate diff` depuis le schéma de main.
-- À exécuter sur Neon AVANT de fusionner le code.

CREATE TYPE "AppointmentKind" AS ENUM ('ENTRETIEN', 'SUIVI');

ALTER TYPE "AppointmentStatus" ADD VALUE 'CANCELLED';

ALTER TABLE "appointments" ADD COLUMN     "cancelToken" TEXT,
ADD COLUMN     "cancelledAt" TIMESTAMP(3),
ADD COLUMN     "kind" "AppointmentKind" NOT NULL DEFAULT 'ENTRETIEN',
ADD COLUMN     "pastor" TEXT,
ADD COLUMN     "pastorAlertSentAt" TIMESTAMP(3),
ADD COLUMN     "phoneKey" TEXT,
ADD COLUMN     "slotKey" TEXT,
ADD COLUMN     "slotTime" TEXT;

CREATE UNIQUE INDEX "appointments_slotKey_key" ON "appointments"("slotKey");
CREATE UNIQUE INDEX "appointments_cancelToken_key" ON "appointments"("cancelToken");
CREATE INDEX "appointments_phoneKey_idx" ON "appointments"("phoneKey");
CREATE INDEX "appointments_preferredDate_idx" ON "appointments"("preferredDate");

-- Anciennes demandes : clé du téléphone, pour la règle « un seul entretien par personne ».
UPDATE "appointments"
SET "phoneKey" = right(regexp_replace("requesterPhone", '\D', '', 'g'), 9)
WHERE length(regexp_replace("requesterPhone", '\D', '', 'g')) >= 9;
