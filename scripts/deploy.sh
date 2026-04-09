#!/bin/bash
# Deploy all workflows to n8n Cloud
# Usage: ./scripts/deploy.sh

set -e
source .env

N8N_BASE="https://rethinkautomation.app.n8n.cloud"
WORKFLOWS_DIR="./workflows"

echo "Deploying workflows to n8n Cloud..."

for file in "$WORKFLOWS_DIR"/*.json; do
  name=$(python3 -c "import json; f=open('$file'); d=json.load(f); print(d.get('name',''))")
  echo "  Pushing: $name"

  response=$(curl -s -X POST "$N8N_BASE/rest/workflows" \
    -H "Content-Type: application/json" \
    -d @"$file")

  id=$(echo $response | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('id','ERROR'))")
  echo "    -> ID: $id"
done

echo ""
echo "All workflows deployed."
echo "Next steps:"
echo "  1. Connect credentials in n8n UI for each workflow"
echo "  2. Update .env with actual webhook URLs"
echo "  3. Activate workflows in order: AG-15, AG-01, AG-02, AG-03, AG-00, AG-04, AG-05, AG-06, AG-07, AG-11, AG-12"
