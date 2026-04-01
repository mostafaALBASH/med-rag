#!/bin/bash
# Hook: PreCommit — runs before Claude Code makes a git commit
# Ensures all tests pass before allowing commit

echo "Running pre-commit checks..."
cd server && npx jest --bail --silent
if [ $? -ne 0 ]; then
  echo "BLOCKED: Server tests failing. Fix before committing."
  exit 1
fi
echo "All checks passed."
