#!/bin/bash

files=(
 "app/components/combox_select.tsx"
 "app/components/contacts/contact-header.tsx"
 "app/components/contacts/contact_custom_field_new_value.tsx"
 "app/components/contacts/contact_tag_form.tsx"
 "app/components/email-template-fieldset.tsx"
 "app/components/enrichment-progress.tsx"
 "app/components/enrichments/notes.tsx"
 "app/components/events/config-form.tsx"
 "app/components/events/details/cancel.tsx"
 "app/components/events/details/event-logo-form.tsx"
 "app/components/events/mobile-toolbox.tsx"
 "app/components/events/registration-form-builder/field.tsx"
 "app/components/events/registration-form-builder/index.tsx"
 "app/components/forms.tsx"
 "app/components/guests/guest-sheet/about.tsx"
 "app/components/guests/guest-sheet/inner.tsx"
 "app/components/guests/guest-sheet/mini-form/mini-guest-form-field-fieldset.tsx"
 "app/components/guests/guest-sheet/notes/index.tsx"
 "app/components/import_contact_table.tsx"
 "app/components/multi_select.tsx"
 "app/components/possible_values_fieldset.tsx"
 "app/components/rsvp_field.tsx"
 "app/components/ui/combobox-input.tsx"
 "app/components/ui/multichoice_input.tsx"
 "app/components/workshop_guest_card.tsx"
 "app/routes/events+/\$id+/communication+/summary.\$guestId.tsx"
 "app/routes/import.tsx"
)

for file in "${files[@]}"; do
 if [ -f "$file" ]; then
   # Check if XCrossIcon import already exists
   if ! grep -q "import XCrossIcon" "$file"; then
     # Add import as the very first line
     sed -i '1i import XCrossIcon from "@/components/icons/xcross-icon";' "$file"
     echo "Added import to $file"
   else
     echo "Import already exists in $file"
   fi
 else
   echo "File not found: $file"
 fi
done

echo "Done!"
