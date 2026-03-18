#!/bin/bash

echo "Creating Daily Tracker Pro monorepo..."

mkdir -p apps/web
mkdir -p apps/api
mkdir -p apps/ai-worker

mkdir -p packages/database
mkdir -p packages/shared-types
mkdir -p packages/ui
mkdir -p packages/config

mkdir -p docs/architecture
mkdir -p docs/api

mkdir -p infrastructure/docker
mkdir -p infrastructure/k8s

mkdir -p scripts
mkdir -p .cursor/rules

touch README.md
touch .env.example
touch .gitignore

echo "Monorepo structure created."