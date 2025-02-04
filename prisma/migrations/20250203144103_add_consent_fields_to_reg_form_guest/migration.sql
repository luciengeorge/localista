-- AlterTable
ALTER TABLE "Guest" ADD COLUMN     "consentedToRegistrationPoliciesAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "RegistrationForm" ADD COLUMN     "termsConsentUrl" TEXT;
