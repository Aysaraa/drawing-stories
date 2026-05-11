#!/bin/sh
set -e

echo "Running database migrations..."
node scripts/migrate-prod.mjs

echo "Starting server..."
exec node server.js