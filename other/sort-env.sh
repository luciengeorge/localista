#!/bin/bash

# Sort .env file with DATABASE_URL vars at top
sort-env() {
  local env_file=".env"
  local temp_file=$(mktemp)

  grep '^#' "$env_file" | grep -v "# ---- DB ----" | grep -v "# ---------" > "$temp_file.comments"

  echo "# ---- DB ----" >> "$temp_file"
  grep -E '^(DATABASE_URL|ACCELERATE_DATABASE_URL|DATABASE_URL_UNPOOLED)=' "$env_file" | sort >> "$temp_file"
  echo "# ---------" >> "$temp_file"

  grep -v '^#' "$env_file" | grep -v -E '^(DATABASE_URL|ACCELERATE_DATABASE_URL|DATABASE_URL_UNPOOLED)=' | sort >> "$temp_file"

  cat "$temp_file.comments" "$temp_file" > "$env_file"

  rm "$temp_file" "$temp_file.comments" 2>/dev/null

  echo "Environment variables sorted"
}

sort-env
