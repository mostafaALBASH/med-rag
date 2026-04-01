#!/bin/bash
# Hook: PostEdit — runs after Claude Code modifies a file
# Auto-formats with prettier

FILE="$1"
if [[ "$FILE" == *.ts || "$FILE" == *.html || "$FILE" == *.scss ]]; then
  npx prettier --write "$FILE"
  echo "Auto-formatted: $FILE"
fi
