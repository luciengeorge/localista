#!/bin/bash
# ? This script generates a formatted copy of schema in /tmp after removing any lines...
# ? ... that prisma schema editor/viewer (https://prisma-editor.vercel.app/) doesn't like (prevent the schema from rendering)

SCRIPT_PATH=$(pwd)
SCHEMA_RELATIVE_PATH="prisma/schema.prisma"
OUTPUT_FOLDER_RELATIVE_PATH="tmp"
OUTPUT_FILE_NAME="schema-formatted.prisma"

OUTPUT_FOLDER_PATH="$SCRIPT_PATH/${OUTPUT_FOLDER_RELATIVE_PATH}"
OUTPUT_PATH="$OUTPUT_FOLDER_PATH/$OUTPUT_FILE_NAME"

formatted_schema=$(cat "$SCRIPT_PATH/$SCHEMA_RELATIVE_PATH" | \
grep -v '^\s*@@index' | \
grep -v 'previewFeatures = \[.*\]' | \
grep -v 'extensions = \[.*\]' | \
grep -v '^//')

if [ ! -d "$OUTPUT_FOLDER_PATH" ]; then
    mkdir -p "$OUTPUT_FOLDER_PATH"
fi
rm -f "$OUTPUT_PATH"
echo "$formatted_schema" > "$OUTPUT_PATH"

if command -v xclip &> /dev/null; then
    xclip -sel clip < "$OUTPUT_PATH"
    echo "Formatted schema copied to clipboard."
elif command -v pbcopy &> /dev/null; then
    pbcopy < "$OUTPUT_PATH"
    echo "Formatted schema copied to clipboard."
else
    echo "Could not copy to clipboard: neither xclip nor pbcopy is available on this system."
fi

echo "Formatted schema saved to $OUTPUT_PATH."
