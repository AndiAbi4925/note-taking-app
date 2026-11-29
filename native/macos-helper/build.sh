#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT_DIR="${SCRIPT_DIR}/bin"
mkdir -p "${OUT_DIR}"

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "Skipping macOS Swift helper compilation on non-macOS host."
  exit 0
fi

swiftc \
  -O \
  -framework Foundation \
  -framework AppKit \
  -framework ApplicationServices \
  -framework AVFoundation \
  -framework Carbon \
  "${SCRIPT_DIR}/main.swift" \
  -o "${OUT_DIR}/nome-macos-helper"

chmod +x "${OUT_DIR}/nome-macos-helper"
echo "Built native macOS helper: ${OUT_DIR}/nome-macos-helper"
