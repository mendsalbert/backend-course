#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

BASE_URL="http://localhost:3000"

echo -e "${BLUE}🚀 Testing Node.js Backend Course API${NC}"
echo -e "${BLUE}=====================================${NC}\n"

# Test health endpoint
echo -e "${YELLOW}1. Testing Health Endpoint${NC}"
echo "GET $BASE_URL/api/v1/health"
curl -s "$BASE_URL/api/v1/health" | jq '.' 2>/dev/null || curl -s "$BASE_URL/api/v1/health"
echo -e "\n"

# Test health status endpoint
echo -e "${YELLOW}2. Testing Health Status Endpoint${NC}"
echo "GET $BASE_URL/api/v1/health/status"
curl -s "$BASE_URL/api/v1/health/status" | jq '.' 2>/dev/null || curl -s "$BASE_URL/api/v1/health/status"
echo -e "\n"

# Test get all users
echo -e "${YELLOW}3. Testing Get All Users${NC}"
echo "GET $BASE_URL/api/v1/users"
curl -s "$BASE_URL/api/v1/users" | jq '.' 2>/dev/null || curl -s "$BASE_URL/api/v1/users"
echo -e "\n"

# Test create user
echo -e "${YELLOW}4. Testing Create User${NC}"
echo "POST $BASE_URL/api/v1/users"
curl -s -X POST "$BASE_URL/api/v1/users" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "age": 25
  }' | jq '.' 2>/dev/null || curl -s -X POST "$BASE_URL/api/v1/users" \
  -H "Content-Type: application/json" \
  -d '{"name": "Test User", "email": "test@example.com", "age": 25}'
echo -e "\n"

# Test get user by ID
echo -e "${YELLOW}5. Testing Get User by ID${NC}"
echo "GET $BASE_URL/api/v1/users/1"
curl -s "$BASE_URL/api/v1/users/1" | jq '.' 2>/dev/null || curl -s "$BASE_URL/api/v1/users/1"
echo -e "\n"

# Test update user
echo -e "${YELLOW}6. Testing Update User${NC}"
echo "PUT $BASE_URL/api/v1/users/1"
curl -s -X PUT "$BASE_URL/api/v1/users/1" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Updated Test User",
    "age": 26
  }' | jq '.' 2>/dev/null || curl -s -X PUT "$BASE_URL/api/v1/users/1" \
  -H "Content-Type: application/json" \
  -d '{"name": "Updated Test User", "age": 26}'
echo -e "\n"

# Test get all users again to see the update
echo -e "${YELLOW}7. Testing Get All Users (After Update)${NC}"
echo "GET $BASE_URL/api/v1/users"
curl -s "$BASE_URL/api/v1/users" | jq '.' 2>/dev/null || curl -s "$BASE_URL/api/v1/users"
echo -e "\n"

echo -e "${GREEN}✅ API Testing Complete!${NC}"
echo -e "${BLUE}💡 Tip: Visit $BASE_URL/api-docs for interactive API documentation${NC}"

