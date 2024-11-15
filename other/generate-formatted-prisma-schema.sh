#!/bin/bash
# ? This script generates a formatted copy of schema in /tmp after removing any lines...
# ? ... that prisma schema editor/viewer (https://prisma-editor.vercel.app/) doesnt like (prevent the schema from rendering)

SCRIPT_PATH=$(pwd)
SCHEMA_RELATIVE_PATH="prisma/schema.prisma"
OUTPUT_FOLDER_RELATIVE_PATH="tmp"
OUTPUT_BASE_FILE_NAME="schema-formatted.prisma"

OUTPUT_PATH="$SCRIPT_PATH/${OUTPUT_FOLDER_RELATIVE_PATH}/schema-formatted.prisma"

formatted_schema=$(cat "$SCRIPT_PATH/$SCHEMA_RELATIVE_PATH" | grep -v '^\s*@@index' | \
grep -v 'previewFeatures = \[.*\]' | grep -v 'extensions = \[.*\]' | grep -v '^//')

rm -f "$OUTPUT_PATH"
echo "$formatted_schema" > "$OUTPUT_PATH"

xclip -sel clip < "$OUTPUT_PATH"
echo "Formatted schema saved to $OUTPUT_PATH and copied to clipboard!"
