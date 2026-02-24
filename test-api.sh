#!/bin/bash

# Step 1: Login to get JWT token
echo "Step 1: Logging in..."
LOGIN_RESPONSE=$(curl -s -X POST 'http://localhost:3000/api/v1/auth/login' \
  -H 'Content-Type: application/json' \
  -H 'Origin: http://127.0.0.1:3001' \
  --data-raw '{"email":"admin@crown-excel.com","password":"password123"}')

echo "Login Response: $LOGIN_RESPONSE"

# Extract token (requires jq - install with: brew install jq)
TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.accessToken')

if [ "$TOKEN" = "null" ] || [ -z "$TOKEN" ]; then
  echo "❌ Failed to get token. Please check your credentials."
  exit 1
fi

echo "✅ Token received: ${TOKEN:0:50}..."

# Step 2: Use token to access reviews
echo ""
echo "Step 2: Fetching reviews..."
curl -X GET 'http://localhost:3000/api/v1/reviews' \
  -H 'Accept: application/json' \
  -H 'Origin: http://127.0.0.1:3001' \
  -H "Authorization: Bearer $TOKEN"

echo ""
echo "✅ Done!"
