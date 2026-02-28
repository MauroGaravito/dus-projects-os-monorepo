#!/bin/sh
set -eu

echo "Bootstrapping backend startup..."
node scripts/wait-for-postgres.mjs

echo "Applying migrations..."
npm run prisma:migrate:deploy

echo "Seeding database..."
npm run prisma:seed

echo "Starting backend..."
exec node dist/src/main.js
