#!/bin/bash

echo "🔐 Quick Authentication Test"
echo "============================"
echo ""

# Wait for server to start
echo "⏳ Waiting for server to start..."
sleep 5

# Test data with valid password format
TEST_DATA='{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "Password123",
  "age": 30,
  "role": "user"
}'

echo "📝 Testing registration with valid password format:"
echo "Password: Password123 (contains uppercase, lowercase, and number)"
echo ""

echo "🚀 Making registration request..."
RESPONSE=$(curl -s -X POST "http://localhost:3000/api/v1/auth/register" \
  -H "Content-Type: application/json" \
  -d "$TEST_DATA")

echo "📥 Response:"
echo "$RESPONSE" | jq '.' 2>/dev/null || echo "$RESPONSE"

echo ""
echo "💡 If successful, you should see a JWT token in the response."
echo "💡 If you get a 400 error, check the validation message."
echo "💡 If you get a 429 error, wait a few minutes for rate limit to reset."
echo ""
echo "🎯 Next steps:"
echo "1. Copy the token from the response"
echo "2. Go to http://localhost:3000/api-docs"
echo "3. Click the Authorize button"
echo "4. Enter: Bearer <your_token>"
echo "5. Test protected endpoints!"
