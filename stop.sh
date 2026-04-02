#!/usr/bin/env bash
# Medicine RAG Interaction Checker — Stop Script

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PID_DIR="$SCRIPT_DIR/tmp"

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'
ok()   { echo -e "  ${GREEN}✔${NC} $*"; }
warn() { echo -e "  ${YELLOW}!${NC} $*"; }

# Kill a process and its entire tree (Windows-safe)
kill_tree() {
  local PID=$1
  local LABEL=$2
  if [ -z "$PID" ]; then return; fi

  # taskkill /T kills the entire process tree on Windows
  if taskkill //F //T //PID "$PID" > /dev/null 2>&1; then
    ok "$LABEL stopped (PID $PID, full tree)."
  else
    # Fallback: plain kill
    kill "$PID" 2>/dev/null && ok "$LABEL stopped (PID $PID)." || warn "$LABEL PID $PID not found — may have already exited."
  fi
}

# Kill whatever process is listening on a given port (last-resort cleanup)
kill_port() {
  local PORT=$1
  local LABEL=$2
  local PID
  PID=$(netstat -ano 2>/dev/null | grep ":${PORT} " | grep LISTENING | awk '{print $5}' | head -1)
  if [ -n "$PID" ] && [ "$PID" != "0" ]; then
    taskkill //F //T //PID "$PID" > /dev/null 2>&1 || true
    ok "$LABEL (port $PORT, PID $PID) killed."
  fi
}

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║   Medicine RAG Interaction Checker — Stopping    ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""

# ─── 1. Angular Web ──────────────────────────────────────────────────────────
echo "[ 1 / 3 ]  Stopping Angular Web..."
if [ -f "$PID_DIR/web.pid" ]; then
  kill_tree "$(cat "$PID_DIR/web.pid")" "Angular Web"
  rm -f "$PID_DIR/web.pid"
else
  warn "No PID file — checking port 4200..."
  kill_port 4200 "Angular Web"
fi

# ─── 2. RAG API ──────────────────────────────────────────────────────────────
echo "[ 2 / 3 ]  Stopping RAG API..."
if [ -f "$PID_DIR/rag-api.pid" ]; then
  kill_tree "$(cat "$PID_DIR/rag-api.pid")" "RAG API"
  rm -f "$PID_DIR/rag-api.pid"
else
  warn "No PID file — checking port 3000..."
  kill_port 3000 "RAG API"
fi

# ─── 3. ChromaDB ─────────────────────────────────────────────────────────────
echo "[ 3 / 3 ]  Stopping ChromaDB..."
CHROMA_MODE=""
[ -f "$PID_DIR/chroma.mode" ] && CHROMA_MODE=$(cat "$PID_DIR/chroma.mode")

case "$CHROMA_MODE" in
  docker)
    if docker ps --format '{{.Names}}' 2>/dev/null | grep -q '^med-rag-chroma$'; then
      docker stop med-rag-chroma > /dev/null && docker rm med-rag-chroma > /dev/null
      ok "Docker container stopped and removed."
    else
      warn "Docker container not found."
    fi
    ;;
  pip)
    if [ -f "$PID_DIR/chroma.pid" ]; then
      kill_tree "$(cat "$PID_DIR/chroma.pid")" "ChromaDB (pip)"
      rm -f "$PID_DIR/chroma.pid"
    else
      warn "No ChromaDB PID file — checking port 8000..."
      kill_port 8000 "ChromaDB"
    fi
    ;;
  external)
    warn "ChromaDB was external — not stopping it."
    ;;
  *)
    # Unknown/missing mode — try both
    if command -v docker > /dev/null 2>&1 && docker ps --format '{{.Names}}' 2>/dev/null | grep -q '^med-rag-chroma$'; then
      docker stop med-rag-chroma > /dev/null && docker rm med-rag-chroma > /dev/null
      ok "Docker container stopped."
    elif [ -f "$PID_DIR/chroma.pid" ]; then
      kill_tree "$(cat "$PID_DIR/chroma.pid")" "ChromaDB (pip)"
      rm -f "$PID_DIR/chroma.pid"
    else
      warn "No ChromaDB state found — checking port 8000..."
      kill_port 8000 "ChromaDB"
    fi
    ;;
esac

rm -f "$PID_DIR/chroma.mode"

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║           All services stopped.                  ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
