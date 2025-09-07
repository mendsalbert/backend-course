#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🐳 Setting up MongoDB for Node.js Backend Course${NC}"
echo -e "${BLUE}================================================${NC}\n"

# Check if MongoDB is installed
if ! command -v mongod &> /dev/null; then
    echo -e "${YELLOW}📦 MongoDB is not installed. Installing...${NC}"
    
    # Detect OS and install MongoDB
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        echo -e "${BLUE}🍎 Detected macOS. Installing MongoDB via Homebrew...${NC}"
        if ! command -v brew &> /dev/null; then
            echo -e "${RED}❌ Homebrew not found. Please install Homebrew first:${NC}"
            echo -e "${YELLOW}   /bin/bash -c \"\$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)\"${NC}"
            exit 1
        fi
        
        brew tap mongodb/brew
        brew install mongodb-community
        
        echo -e "${GREEN}✅ MongoDB installed successfully!${NC}"
        
    elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
        # Linux
        echo -e "${BLUE}🐧 Detected Linux. Installing MongoDB...${NC}"
        echo -e "${YELLOW}Please follow the official MongoDB installation guide:${NC}"
        echo -e "${BLUE}https://docs.mongodb.com/manual/administration/install-on-linux/${NC}"
        exit 1
        
    elif [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "cygwin" ]]; then
        # Windows
        echo -e "${BLUE}🪟 Detected Windows. Please install MongoDB manually:${NC}"
        echo -e "${BLUE}https://docs.mongodb.com/manual/administration/install-enterprise/${NC}"
        exit 1
        
    else
        echo -e "${RED}❌ Unsupported operating system: $OSTYPE${NC}"
        exit 1
    fi
else
    echo -e "${GREEN}✅ MongoDB is already installed${NC}"
fi

# Start MongoDB service
echo -e "\n${YELLOW}🚀 Starting MongoDB service...${NC}"

if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    brew services start mongodb/brew/mongodb-community
    echo -e "${GREEN}✅ MongoDB service started${NC}"
    
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    # Linux
    sudo systemctl start mongod
    sudo systemctl enable mongod
    echo -e "${GREEN}✅ MongoDB service started and enabled${NC}"
fi

# Wait for MongoDB to start
echo -e "\n${YELLOW}⏳ Waiting for MongoDB to start...${NC}"
sleep 5

# Test MongoDB connection
echo -e "\n${YELLOW}🧪 Testing MongoDB connection...${NC}"
if mongosh --eval "db.runCommand('ping')" &> /dev/null; then
    echo -e "${GREEN}✅ MongoDB is running and accessible${NC}"
else
    echo -e "${RED}❌ MongoDB connection failed${NC}"
    echo -e "${YELLOW}Please check if MongoDB is running and try again${NC}"
    exit 1
fi

# Create database and collection
echo -e "\n${YELLOW}🗄️ Setting up database...${NC}"
mongosh --eval "
use backend_course
db.createCollection('users')
db.users.createIndex({ email: 1 }, { unique: true })
db.users.createIndex({ name: 1 })
print('Database and collection created successfully')
"

echo -e "\n${GREEN}🎉 MongoDB setup complete!${NC}"
echo -e "${BLUE}💡 You can now start your Node.js server with: npm run dev${NC}"
echo -e "${BLUE}🔗 MongoDB will be accessible at: mongodb://localhost:27017/backend_course${NC}"
echo -e "\n${YELLOW}📚 Useful MongoDB commands:${NC}"
echo -e "${BLUE}   - Connect to database: mongosh backend_course${NC}"
echo -e "${BLUE}   - View collections: show collections${NC}"
echo -e "${BLUE}   - View users: db.users.find()${NC}"
echo -e "${BLUE}   - Stop MongoDB: brew services stop mongodb/brew/mongodb-community${NC}"

