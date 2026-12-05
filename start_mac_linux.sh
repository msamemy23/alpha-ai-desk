#!/bin/bash
echo "================================"
echo " Alpha AI Desk - Local Setup"
echo "================================"

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed."
    echo "Install it from: https://nodejs.org"
    exit 1
fi

echo "Node.js found. Installing dependencies..."
cd "$(dirname "$0")/web" || exit 1
npx --yes pnpm@10.34.9 install --frozen-lockfile || exit 1

echo ""
echo "Starting Alpha AI Desk..."
echo "Open your browser to: http://localhost:3000"
echo "Press Ctrl+C to stop."
echo ""
npx --yes pnpm@10.34.9 dev
