#!/bin/bash

files=(
 "app/components/ui/multichoice_input.tsx"
 "app/components/ui/combobox-input.tsx"
 "app/components/events/registration-form-builder/index.tsx"
 "app/components/template-nav.tsx"
 "app/components/contacts/contact_custom_field_new_value.tsx"
 "app/components/contacts/contacts_bulk_actions.tsx"
 "app/components/dialog-mapping-crm-fields.tsx"
 "app/components/guests/guests-list/guest-plus-one-form.tsx"
)

for file in "${files[@]}"; do
 if [ -f "$file" ]; then
   echo "Processing $file..."

   # Check if PlusSignIcon import from our components already exists
   if ! grep -q "import PlusSignIcon from '@/components/icons/plus-sign-icon'" "$file"; then

     # Check if there's an import from @hugeicons/react that includes PlusSignIcon
     if grep -q "import.*PlusSignIcon.*from '@hugeicons/react'" "$file"; then

       # Get the current import line
       current_import=$(grep "import.*from '@hugeicons/react'" "$file")

       # Check if PlusSignIcon is the only import
       if echo "$current_import" | grep -q "import { *PlusSignIcon *} from '@hugeicons/react'"; then
         # Remove the entire line if it's the only import
         sed -i "/import { *PlusSignIcon *} from '@hugeicons\/react'/d" "$file"
         echo "Removed entire HugeIcons import line from $file"
       else
         # Remove just PlusSignIcon from the import list
         sed -i "s/import { *PlusSignIcon *, */import { /g" "$file"
         sed -i "s/import { *, *PlusSignIcon */import { /g" "$file"
         sed -i "s/import { *PlusSignIcon *}/import { }/g" "$file"
         sed -i "s/, *PlusSignIcon *,/,/g" "$file"
         sed -i "s/, *PlusSignIcon *}/}/g" "$file"
         sed -i "s/{ *PlusSignIcon *, */{ /g" "$file"
         echo "Removed PlusSignIcon from HugeIcons import in $file"
       fi
     fi

     # Add our custom import at the top
     sed -i '1i import PlusSignIcon from "@/components/icons/plus-sign-icon";' "$file"
     echo "Added custom PlusSignIcon import to $file"

   else
     echo "Custom PlusSignIcon import already exists in $file"
   fi

 else
   echo "File not found: $file"
 fi
done

echo "Done!"
