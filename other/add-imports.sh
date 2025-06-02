#!/bin/bash

files=(
 "app/components/billing/plan-marketing-feature.tsx"
 "app/components/combox_select.tsx"
 "app/components/enrichments/notes.tsx"
 "app/components/events/config-form.tsx"
 "app/components/events/form/address-select.tsx"
 "app/components/font-select.tsx"
 "app/components/font_size_select.tsx"
 "app/components/forms.tsx"
 "app/components/guests/guest-sheet/about.tsx"
 "app/components/guests/guest-sheet/inner.tsx"
 "app/components/guests/guest-sheet/notes/index.tsx"
 "app/components/import_contact_table.tsx"
 "app/components/multi_select.tsx"
 "app/components/rsvp_field.tsx"
 "app/components/ui/combobox-input.tsx"
 "app/components/virtualized_combobox.tsx"
 "app/routes/events+/\$id+/\$workshopType+/\$workshopId+/sessions+/\$sessionId+/route.tsx"
 "app/routes/events+/\$id+/pages.tsx"
)

for file in "${files[@]}"; do
 if [ -f "$file" ]; then
   echo "Processing $file..."

   # Check if TickMarkIcon import from our components already exists
   if ! grep -q "import TickMarkIcon from '@/components/icons/tick-mark-icon'" "$file"; then

     # Check if there's an import from @hugeicons/react that includes TickMarkIcon
     if grep -q "import.*TickMarkIcon.*from '@hugeicons/react'" "$file"; then

       # Get the current import line
       current_import=$(grep "import.*from '@hugeicons/react'" "$file")

       # Check if TickMarkIcon is the only import
       if echo "$current_import" | grep -q "import { *TickMarkIcon *} from '@hugeicons/react'"; then
         # Remove the entire line if it's the only import
         sed -i "/import { *TickMarkIcon *} from '@hugeicons\/react'/d" "$file"
         echo "Removed entire HugeIcons import line from $file"
       else
         # Remove just TickMarkIcon from the import list
         sed -i "s/import { *TickMarkIcon *, */import { /g" "$file"
         sed -i "s/import { *, *TickMarkIcon */import { /g" "$file"
         sed -i "s/import { *TickMarkIcon *}/import { }/g" "$file"
         sed -i "s/, *TickMarkIcon *,/,/g" "$file"
         sed -i "s/, *TickMarkIcon *}/}/g" "$file"
         sed -i "s/{ *TickMarkIcon *, */{ /g" "$file"
         echo "Removed TickMarkIcon from HugeIcons import in $file"
       fi
     fi

     # Add our custom import at the top
     sed -i '1i import TickMarkIcon from "@/components/icons/tick-mark-icon";' "$file"
     echo "Added custom TickMarkIcon import to $file"

   else
     echo "Custom TickMarkIcon import already exists in $file"
   fi

 else
   echo "File not found: $file"
 fi
done

echo "Done!"
