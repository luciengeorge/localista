-- CreateIndex
CREATE INDEX "Contact_clientId_firstName_idx" ON "Contact"("clientId", "firstName");

-- CreateIndex
CREATE INDEX "Contact_clientId_lastName_idx" ON "Contact"("clientId", "lastName");

-- CreateIndex
CREATE INDEX "Contact_clientId_email_idx" ON "Contact"("clientId", "email");

-- CreateIndex
CREATE INDEX "Contact_clientId_instagramHandle_idx" ON "Contact"("clientId", "instagramHandle");

-- CreateIndex
CREATE INDEX "Contact_clientId_createdAt_idx" ON "Contact"("clientId", "createdAt");

-- CreateIndex
CREATE INDEX "Contact_clientId_updatedAt_idx" ON "Contact"("clientId", "updatedAt");

CREATE INDEX "idx_contact_name_search" ON "Contact" USING GIN (to_tsvector('english', "firstName" || ' ' || "lastName"));
CREATE INDEX "idx_contact_custom_fields" ON "ContactCustomField" USING GIN ((data->'value'));
