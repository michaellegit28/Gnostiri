#!/usr/bin/env bash
# Install the agent's memory MCP servers — pinned, at fixed paths, outside the
# app's node_modules.
#
# Why this exists: every local MCP server used to launch through `npx -y
# <package>`, which means each session had to resolve the package from the npm
# registry before the server could answer a single byte. On this box those cold
# starts exceeded the MCP connect timeout and the servers came up "failed:
# Request timed out" — configured, but never actually reachable.
#
# Installing once at a fixed path makes every launch instant. Nothing is
# downloaded at session start, so no registry outage can take memory away.
#
# Usage: tools/setup-agentmemory.sh
set -euo pipefail

VERSION="0.9.34"
INSTALL_DIR="${HOME}/.local/share/opencode/mcp-node"
MCP_MEMORY_VERSION="2.2.3"
POSTGRES_VERSION="0.6.2"
SEQTHINK_VERSION="2.2.1"
GITHUB_MCP_VERSION="2025.4.8"

mkdir -p "$INSTALL_DIR"
cd "$INSTALL_DIR"
[ -f package.json ] || npm init -y >/dev/null

echo "installing pinned MCP servers into $INSTALL_DIR"
npm install --no-audit --no-fund \
  "@agentmemory/agentmemory@${VERSION}" \
  "@agentmemory/mcp@${VERSION}" \
  "@modelcontextprotocol/server-memory@${MCP_MEMORY_VERSION}" \
  "@modelcontextprotocol/server-postgres@${POSTGRES_VERSION}" \
  "@modelcontextprotocol/server-sequential-thinking@${SEQTHINK_VERSION}" \
  "@modelcontextprotocol/server-github@${GITHUB_MCP_VERSION}"

# The graph store and agentmemory's own store both live outside node_modules so
# an npm reinstall cannot delete the memory. When a package is reinstalled, npm
# prunes its node_modules tree — that previously sat where the graph file lived.
mkdir -p "${HOME}/.local/share/opencode/memory"

echo
echo "installed:"
ls node_modules/.bin/ | sed 's/^/  /'
echo
echo "memory graph:   ${HOME}/.local/share/opencode/memory/gnostiri.jsonl"
echo "agentmemory:    ${HOME}/.agentmemory/standalone.json"
echo
echo "NOTE: agentmemory runs in engine-free standalone mode on this box. The"
echo "iii-engine has no android/arm64 build, so the REST daemon (port 3111) and"
echo "its 47 extra tools cannot run here. On a Linux/macOS/WSL machine run:"
echo "  npx -y @agentmemory/agentmemory@latest"
echo "then point AGENTMEMORY_URL at it to unlock the full 54 tools."