#!/usr/bin/env bash
# Medicine RAG Interaction Checker — Start Script
# Supports: Docker (preferred) or pip chromadb (fallback)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PID_DIR="$SCRIPT_DIR/tmp"
mkdir -p "$PID_DIR"

# ─── Colours ────────────────────────────────────────────────────────────────
GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
ok()   { echo -e "  ${GREEN}✔${NC} $*"; }
warn() { echo -e "  ${YELLOW}!${NC} $*"; }
die()  { echo -e "  ${RED}✘${NC} $*"; exit 1; }

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║   Medicine RAG Interaction Checker — Starting    ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""

# ─── 0. Prerequisites check ─────────────────────────────────────────────────
echo "[ 0 / 3 ]  Checking prerequisites..."

# Node
node --version > /dev/null 2>&1 || die "Node.js not found. Install from https://nodejs.org"
ok "Node.js $(node --version)"

# npm deps
[ -d "$SCRIPT_DIR/node_modules" ] || die "node_modules missing — run: npm install"
ok "node_modules present"

# .env
[ -f "$SCRIPT_DIR/apps/rag-api/.env" ] || die ".env missing — copy apps/rag-api/.env.example to apps/rag-api/.env and fill in ANTHROPIC_API_KEY"
ANTHROPIC_KEY=$(grep -E '^ANTHROPIC_API_KEY=' "$SCRIPT_DIR/apps/rag-api/.env" | cut -d= -f2-)
[ -n "$ANTHROPIC_KEY" ] || die "ANTHROPIC_API_KEY is not set in apps/rag-api/.env"
ok ".env present with ANTHROPIC_API_KEY"

# ─── 1. ChromaDB ─────────────────────────────────────────────────────────────
echo ""
echo "[ 1 / 3 ]  Starting ChromaDB (port 8000)..."

USE_DOCKER=false
CHROMA_MODE=""

# Check if already responding (any mode)
if curl -sf http://localhost:8000/api/v1/heartbeat > /dev/null 2>&1; then
  ok "ChromaDB already running on port 8000."
  CHROMA_MODE="external"
else
  # Try Docker first
  if command -v docker > /dev/null 2>&1 && docker info > /dev/null 2>&1; then
    USE_DOCKER=true
    ok "Docker detected — using Docker for ChromaDB."

    if docker ps --format '{{.Names}}' 2>/dev/null | grep -q '^med-rag-chroma$'; then
      ok "Container already running."
    elif docker ps -a --format '{{.Names}}' 2>/dev/null | grep -q '^med-rag-chroma$'; then
      docker start med-rag-chroma > /dev/null
      ok "Restarted existing container."
    else
      docker run -d \
        --name med-rag-chroma \
        -p 8000:8000 \
        -v "$SCRIPT_DIR/.chroma-data:/chroma/chroma" \
        chromadb/chroma:latest > /dev/null
      ok "Container started."
    fi
    CHROMA_MODE="docker"

  # Fallback: pip chromadb
  elif command -v python > /dev/null 2>&1 || command -v python3 > /dev/null 2>&1; then
    PYTHON=$(command -v python3 2>/dev/null || command -v python)
    warn "Docker not available — using pip chromadb (Python fallback)."

    # Install if missing
    if ! $PYTHON -c "import chromadb" > /dev/null 2>&1; then
      echo "      Installing chromadb via pip..."
      $PYTHON -m pip install "chromadb>=0.4" --quiet || die "Failed to install chromadb. Run: pip install chromadb"
    fi
    ok "chromadb pip package ready."

    # Resolve chroma binary — Python's Scripts dir is often not on bash PATH in MINGW
    PYTHON_SCRIPTS="$($PYTHON -c 'import sys, os; print(os.path.join(sys.prefix, "Scripts"))')"
    PYTHON_SCRIPTS_UNIX="$(cygpath -u "$PYTHON_SCRIPTS" 2>/dev/null || echo "$PYTHON_SCRIPTS" | sed 's|\\|/|g; s|^\([A-Za-z]\):|/\L\1|')"
    export PATH="$PYTHON_SCRIPTS_UNIX:$PATH"

    # Start chroma server
    chroma run \
      --path "$SCRIPT_DIR/.chroma-data" \
      --port 8000 \
      > "$PID_DIR/chroma.log" 2>&1 &
    echo $! > "$PID_DIR/chroma.pid"
    ok "ChromaDB (pip) started. PID: $(cat "$PID_DIR/chroma.pid") — logs: tmp/chroma.log"
    CHROMA_MODE="pip"

  else
    die "Neither Docker nor Python found. Install Docker Desktop: https://www.docker.com/products/docker-desktop"
  fi

  # Wait for ChromaDB to be ready
  echo "      Waiting for ChromaDB to be ready..."
  READY=false
  for i in $(seq 1 30); do
    if curl -sf http://localhost:8000/api/v1/heartbeat > /dev/null 2>&1; then
      READY=true
      break
    fi
    sleep 1
  done
  if $READY; then
    ok "ChromaDB is ready."
  else
    warn "ChromaDB did not respond after 30s — continuing anyway. Check tmp/chroma.log if using pip mode."
  fi
fi

# Save chroma mode for stop.sh
echo "$CHROMA_MODE" > "$PID_DIR/chroma.mode"

# ─── 2. RAG API ──────────────────────────────────────────────────────────────
echo ""
echo "[ 2 / 3 ]  Starting RAG API (port 3000)..."

# Kill anything already on port 3000
EXISTING=$(netstat -ano 2>/dev/null | grep ':3000 ' | grep LISTENING | awk '{print $5}' | head -1 || true)
if [ -n "$EXISTING" ]; then
  warn "Port 3000 in use (PID $EXISTING) — killing it..."
  taskkill //F //PID "$EXISTING" > /dev/null 2>&1 || true
  sleep 1
fi

cd "$SCRIPT_DIR"
npx nx serve rag-api > "$PID_DIR/rag-api.log" 2>&1 &
echo $! > "$PID_DIR/rag-api.pid"
ok "RAG API started. PID: $(cat "$PID_DIR/rag-api.pid") — logs: tmp/rag-api.log"

# Wait for RAG API
echo "      Waiting for RAG API to be ready..."
READY=false
for i in $(seq 1 30); do
  if curl -sf http://localhost:3000/health > /dev/null 2>&1 || \
     curl -sf http://localhost:3000/api/v1/interactions > /dev/null 2>&1; then
    READY=true
    break
  fi
  sleep 1
done
$READY && ok "RAG API is ready." || warn "RAG API not yet responding — still starting up. Check tmp/rag-api.log."

# ─── 3. Angular Web ──────────────────────────────────────────────────────────
echo ""
echo "[ 3 / 3 ]  Starting Angular Web (port 4200)..."

# Kill anything already on port 4200
EXISTING=$(netstat -ano 2>/dev/null | grep ':4200 ' | grep LISTENING | awk '{print $5}' | head -1 || true)
if [ -n "$EXISTING" ]; then
  warn "Port 4200 in use (PID $EXISTING) — killing it..."
  taskkill //F //PID "$EXISTING" > /dev/null 2>&1 || true
  sleep 1
fi

cd "$SCRIPT_DIR"
npx nx serve web > "$PID_DIR/web.log" 2>&1 &
echo $! > "$PID_DIR/web.pid"
ok "Angular Web started. PID: $(cat "$PID_DIR/web.pid") — logs: tmp/web.log"

# Wait for Angular dev server (takes longer to compile)
echo "      Waiting for Angular to compile (this takes ~30s on first run)..."
READY=false
for i in $(seq 1 90); do
  if curl -sf http://localhost:4200 > /dev/null 2>&1; then
    READY=true
    break
  fi
  sleep 1
done
$READY && ok "Angular Web is ready." || warn "Angular not yet responding — still compiling. Check tmp/web.log."

# ─── Done ────────────────────────────────────────────────────────────────────
echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║              All services started!               ║"
echo "╠══════════════════════════════════════════════════╣"
echo "║  Web:      http://localhost:4200                 ║"
echo "║  RAG API:  http://localhost:3000                 ║"
echo "║  ChromaDB: http://localhost:8000                 ║"
echo "╠══════════════════════════════════════════════════╣"
echo "║  Stop:     ./stop.sh                             ║"
echo "║  Logs:     tail -f tmp/rag-api.log tmp/web.log   ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
