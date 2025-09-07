#!/bin/bash

# Test script for authentication endpoints
# This script demonstrates how to use the register and login endpoints

echo "🔐 Testing Authentication Endpoints"
echo "=================================="
echo ""

# Base URL
BASE_URL="http://localhost:3000/api/v1"

# Test data
TEST_EMAIL="demo@example.com"
TEST_PASSWORD="DemoPass123"
TEST_NAME="Demo User"
TEST_AGE=28

echo "📝 Step 1: Register a new user"
echo "Endpoint: POST $BASE_URL/auth/register"
echo "Data: {\"name\":\"$TEST_NAME\",\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASSWORD\",\"age\":$TEST_AGE}"
echo ""

REGISTER_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"$TEST_NAME\",\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASSWORD\",\"age\":$TEST_AGE}")

echo "Response:"
echo "$REGISTER_RESPONSE" | jq '.' 2>/dev/null || echo "$REGISTER_RESPONSE"
echo ""

# Extract token from registration response
TOKEN=$(echo "$REGISTER_RESPONSE" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$TOKEN" ]; then
    echo "✅ Registration successful! Token received."
    echo ""
    
    echo "🔑 Step 2: Login with the same credentials"
    echo "Endpoint: POST $BASE_URL/auth/login"
    echo "Data: {\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASSWORD\"}"
    echo ""
    
    LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
      -H "Content-Type: application/json" \
      -d "{\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASSWORD\"}")
    
    echo "Response:"
    echo "$LOGIN_RESPONSE" | jq '.' 2>/dev/null || echo "$LOGIN_RESPONSE"
    echo ""
    
    # Extract new token from login response
    NEW_TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
    
    if [ -n "$NEW_TOKEN" ]; then
        echo "✅ Login successful! New token received."
        echo ""
        
        echo "👤 Step 3: Get user profile (authenticated request)"
        echo "Endpoint: GET $BASE_URL/auth/profile"
        echo "Authorization: Bearer $NEW_TOKEN"
        echo ""
        
        PROFILE_RESPONSE=$(curl -s -X GET "$BASE_URL/auth/profile" \
          -H "Authorization: Bearer $NEW_TOKEN")
        
        echo "Response:"
        echo "$PROFILE_RESPONSE" | jq '.' 2>/dev/null || echo "$PROFILE_RESPONSE"
        echo ""
        
        echo "🎯 Step 4: Test Swagger Documentation"
        echo "Open your browser and navigate to: http://localhost:3000/api-docs"
        echo "You can now:"
        echo "  1. Use the Authorize button to set your JWT token"
        echo "  2. Test all protected endpoints"
        echo "  3. See the complete API documentation"
        echo ""
        
    else
        echo "❌ Login failed - no token received"
    fi
    
else
    echo "❌ Registration failed - no token received"
    echo ""
    echo "Troubleshooting:"
    echo "1. Make sure the server is running on localhost:3000"
    echo "2. Check if the email is already taken"
    echo "3. Verify password meets requirements (uppercase, lowercase, number)"
fi

echo "🏁 Test completed!"
