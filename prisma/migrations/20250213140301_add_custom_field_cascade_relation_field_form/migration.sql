-- AddForeignKey
ALTER TABLE "FormField" ADD CONSTRAINT "FormField_customFieldId_fkey" FOREIGN KEY ("customFieldId") REFERENCES "CustomField"("id") ON DELETE CASCADE ON UPDATE CASCADE;
