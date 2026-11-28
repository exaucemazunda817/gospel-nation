-- Lettre d'information : abonnés et historique des envois (ajout seul).
-- À exécuter sur Neon AVANT de fusionner le code.
CREATE TABLE "newsletter_subscribers" (
  "id" TEXT PRIMARY KEY,
  "email" TEXT NOT NULL,
  "firstName" TEXT,
  "confirmToken" TEXT NOT NULL,
  "unsubscribeToken" TEXT NOT NULL,
  "confirmedAt" TIMESTAMP(3),
  "unsubscribedAt" TIMESTAMP(3),
  "confirmationSentAt" TIMESTAMP(3),
  "source" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "newsletter_subscribers_email_key" ON "newsletter_subscribers"("email");
CREATE UNIQUE INDEX "newsletter_subscribers_confirmToken_key" ON "newsletter_subscribers"("confirmToken");
CREATE UNIQUE INDEX "newsletter_subscribers_unsubscribeToken_key" ON "newsletter_subscribers"("unsubscribeToken");
CREATE INDEX "newsletter_subscribers_confirmedAt_idx" ON "newsletter_subscribers"("confirmedAt");

CREATE TABLE "newsletter_campaigns" (
  "id" TEXT PRIMARY KEY,
  "subject" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "recipients" INTEGER NOT NULL DEFAULT 0,
  "failed" INTEGER NOT NULL DEFAULT 0,
  "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
