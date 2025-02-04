-- AlterTable: Guest
ALTER TABLE "Guest" RENAME COLUMN "consentedToRegistrationPoliciesAt" TO "consentedToTermsAt";

ALTER TABLE "Guest" ADD COLUMN "consentedToMarkettingAt" TIMESTAMP(3);

-- AlterTable: RegistrationForm
ALTER TABLE "RegistrationForm" RENAME COLUMN "termsConsentUrl" TO "termsConsentUrl";

ALTER TABLE "RegistrationForm" ADD COLUMN "termsConsentText" TEXT;

ALTER TABLE "RegistrationForm" ADD COLUMN "markettingConsentUrl" TEXT;

ALTER TABLE "RegistrationForm" ADD COLUMN "markettingConsentText" TEXT;
