#!/bin/bash
# Deploy all workflows to n8n Cloud
# Usage: ./scripts/deploy.sh

set -e
source .env

N8N_BASE="https://rethinkautomation.app.n8n.cloud"
WORKFLOWS_DIR="./workflows"

if [ -z "$N8N_API_KEY" ]; then
  echo "Error: N8N_API_KEY is not set in .env"
  exit 1
fi

echo "Deploying workflows to n8n Cloud..."

for file in "$WORKFLOWS_DIR"/*.json; do
  name=$(python3 -c "
import json, sys
try:
    with open('$file') as f:
        d = json.load(f)
    print(d.get('name', ''))
except Exception as e:
    print('ERROR: ' + str(e), file=sys.stderr)
    sys.exit(1)
")
  echo "  Pushing: $name"

  response=$(curl -s -X POST "$N8N_BASE/rest/workflows" \
    -H "Content-Type: application/json" \
    -H "X-N8N-API-KEY: $N8N_API_KEY" \
    -d @"$file")

  id=$(echo "$response" | python3 -c "
import json, sys
try:
    d = json.load(sys.stdin)
    print(d.get('id', 'ERROR'))
except Exception as e:
    print('PARSE_ERROR: ' + str(e), file=sys.stderr)
    print('ERROR')
")
  if [ "$id" = "ERROR" ] || [[ "$id" == PARSE_ERROR* ]]; then
    echo "    -> Warning: Failed to deploy $name"
  else
    echo "    -> ID: $id"
  fi
done

echo ""
echo "All workflows deployed."
echo "Next steps:"
echo "  1. Connect credentials in n8n UI for each workflow"
echo "  2. Update .env with actual webhook URLs"
echo "  3. Activate workflows in order: AG-15, AG-01, AG-02, AG-03, AG-00, AG-04, AG-05, AG-06, AG-07, AG-11, AG-12"
