#!/usr/bin/env bash
# Add a product via API (requires server running and seeded catalogue).
# Usage: ./scripts/curl-add-product.sh [BASE_URL]
# Example: ./scripts/curl-add-product.sh http://localhost:3000

BASE_URL="${1:-http://localhost:3000}"
API="${BASE_URL}/api/v1"

echo "=== 1. Login (get JWT) ==="
LOGIN_RESPONSE=$(curl -s -X POST "${API}/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@crown-excel.com","password":"password123"}')

TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)
if [ -z "$TOKEN" ]; then
  echo "Login failed. Response: $LOGIN_RESPONSE"
  exit 1
fi
echo "Logged in. Token: ${TOKEN:0:20}..."

echo ""
echo "=== 2. Get a catalogue ID (optional; use one from seed) ==="
# After seed: seed-catalogue-power-tools or seed-catalogue-safety
CATALOGUE_ID="${CATALOGUE_ID:-seed-catalogue-power-tools}"

echo ""
echo "=== 3. Create product ==="
RESPONSE=$(curl -s -X POST "${API}/products" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{
    \"name\": \"Wireless Impact Wrench IW-300\",
    \"sku\": \"IW-300-$(date +%s)\",
    \"price\": 189.99,
    \"catalogueId\": \"$CATALOGUE_ID\",
    \"tagline\": \"High torque, cordless\",
    \"description\": \"Compact impact wrench for automotive and construction.\",
    \"discount\": 5,
    \"brand\": \"Crown Pro\",
    \"status\": \"DRAFT\",
    \"images\": [\"/uploads/placeholder.png\"],
    \"specs\": [\"Torque:350Nm\", \"Battery:20V\"],
    \"specifications\": [
      {\"label\": \"Max Torque\", \"value\": \"350 Nm\", \"order\": 0},
      {\"label\": \"Warranty\", \"value\": \"2 years\", \"order\": 1}
    ]
  }")
if command -v jq >/dev/null 2>&1; then echo "$RESPONSE" | jq .; else echo "$RESPONSE"; fi
echo ""
echo "Done. Use CATALOGUE_ID=seed-catalogue-safety ./scripts/curl-add-product.sh to add to the other catalogue."
