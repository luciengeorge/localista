-- AlterTable
ALTER TABLE "RegistrationForm" ADD COLUMN     "marketingConsentRequired" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "termsConsentRequired" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "RegistrationForm" RENAME COLUMN "markettingConsentUrl" TO "marketingConsentUrl";
ALTER TABLE "RegistrationForm" RENAME COLUMN "markettingConsentText" TO "marketingConsentText";
