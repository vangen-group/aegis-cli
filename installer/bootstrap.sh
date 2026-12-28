#!/bin/sh
# Double-click bootstrap (install-wizard T1). Runs from an extracted bundle,
# never from a remote pipe. Validates the bundle layout, then starts the
# loopback wizard server with the best node available.
set -eu
bundle=$(CDPATH= cd -P "$(dirname "$0")/.." && pwd)
for f in installer/server.mjs installer/assets.mjs install.sh; do
    [ -f "$bundle/$f" ] || { echo "bootstrap: bundle file missing: $f" >&2; exit 1; }
    [ -L "$bundle/$f" ] && { echo "bootstrap: unsafe symlink in bundle: $f" >&2; exit 1; }
done
NODE_BIN="${AEGIS_INSTALLER_NODE:-}"
[ -z "$NODE_BIN" ] && NODE_BIN="$(command -v node || true)"
if [ -z "$NODE_BIN" ]; then
    # The bundle does not ship Node: a fresh WSL Ubuntu has none yet.
    {
        echo "bootstrap: falta Node.js / Node.js is missing."
        echo "  En esta terminal de Ubuntu (WSL) / in this Ubuntu (WSL) terminal:"
        echo "    sudo apt update && sudo apt install -y nodejs"
        echo "  Despues volve a abrir el instalador / then open the installer again."
        echo "  (O apunta AEGIS_INSTALLER_NODE a un node existente / or point AEGIS_INSTALLER_NODE at an existing node.)"
    } >&2
    exit 1
fi
# The wizard needs Node.js 18+. Ubuntu 22.04's apt ships Node 12, which fails
# inside server.mjs with an unreadable error: refuse it here with a way out.
node_raw="$("$NODE_BIN" -p 'process.versions.node.split(".")[0]' 2>/dev/null || true)"
node_major="$node_raw"
case "$node_major" in ''|*[!0-9]*) node_major=0 ;; esac
if [ "$node_major" -lt 18 ]; then
    {
        echo "bootstrap: se necesita Node.js 18 o mas nuevo / Node.js 18 or newer is required (found: ${node_raw:-unknown})."
        echo "  Instalalo desde NodeSource / install it from NodeSource:"
        echo "    curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt install -y nodejs"
        echo "  (O apunta AEGIS_INSTALLER_NODE a un node 18+ / or point AEGIS_INSTALLER_NODE at a node 18+.)"
    } >&2
    exit 1
fi
# Pre-authenticate sudo NOW, on a clean TTY, before any piped output can
# race with the password prompt (the owner's password failed twice because
# the provisioning log wrote to the same terminal while sudo was reading).
# The sudo timestamp then covers the whole provisioning run.
if command -v sudo >/dev/null 2>&1; then
    echo "One sudo password check (it covers the whole install):"
    sudo -v || echo "warning: sudo was not authenticated — volume provisioning will stop and ask you to reopen the installer"
    # Keep the timestamp fresh while the wizard runs (sudo expires in ~15min).
    # exec below keeps this PID, so $$ is the wizard: the loop ends with it.
    ( while sleep 240 && kill -0 "$$" 2>/dev/null; do sudo -n -v 2>/dev/null || break; done ) &
fi

echo "opening the Aegis CLI installer in your browser..."
exec "$NODE_BIN" "$bundle/installer/server.mjs" "$@"
