#!/bin/bash

# Sort .env file with DATABASE_URL vars at top
sort-env() {
  local env_file=".env"

  # Create a temporary file
  local temp_file=$(mktemp)

  # Extract and save comments
  grep '^#' "$env_file" | grep -v "# ---- DB ----" | grep -v "# ---------" > "$temp_file.comments"

  # Add DB section header and database URLs
  echo "# ---- DB ----" >> "$temp_file"
  grep -E '^(DATABASE_URL|ACCELERATE_DATABASE_URL|DATABASE_URL_UNPOOLED)=' "$env_file" | sort >> "$temp_file"
  echo "# ---------" >> "$temp_file"

  # Add remaining sorted variables
  grep -v '^#' "$env_file" | grep -v -E '^(DATABASE_URL|ACCELERATE_DATABASE_URL|DATABASE_URL_UNPOOLED)=' | sort >> "$temp_file"

  # Combine comments with sorted content
  cat "$temp_file.comments" "$temp_file" > "$env_file"

  # Clean up
  rm "$temp_file" "$temp_file.comments" 2>/dev/null

  echo "Environment variables sorted"
}

sort-env
