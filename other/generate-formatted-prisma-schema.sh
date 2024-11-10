#!/bin/bash
# ? This script generates a formatted copy of schema in /tmp after removing any lines...
# ? ... that prisma schema editor/viewer (https://prisma-editor.vercel.app/) doesnt like (prevent the schema from rendering)

SCRIPT_PATH=$(pwd)
SCHEMA_RELATIVE_PATH="prisma/schema.prisma"
OUTPUT_FOLDER_RELATIVE_PATH="tmp"
OUTPUT_BASE_FILE_NAME="schema-formatted"
OUTPUT_FILE_NAME_EXT=".prisma"

# Copy the contents of the prisma schema and modify it
formatted_schema=$(cat "$SCRIPT_PATH/$SCHEMA_RELATIVE_PATH" | grep -v '^@@index' | \
grep -v 'previewFeatures = \[.*\]')

counter=0
OUTPUT_PATH="$SCRIPT_PATH/$OUTPUT_FOLDER_RELATIVE_PATH/$OUTPUT_BASE_FILE_NAME$OUTPUT_FILE_NAME_EXT"
while [ -e "$OUTPUT_PATH" ]; do
    OUTPUT_PATH="$SCRIPT_PATH/$OUTPUT_FOLDER_RELATIVE_PATH/$OUTPUT_BASE_FILE_NAME-$counter$OUTPUT_FILE_NAME_EXT"
    ((counter++))
done

echo "$formatted_schema" > "$OUTPUT_PATH"
echo "Formatted schema saved to $OUTPUT_PATH"
