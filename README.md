# Node.js Backend Course - Module 2

## 🚀 Node.js & TypeScript Setup

This module covers setting up a Node.js project with TypeScript, including project structure, configuration files, and basic API endpoints.

## 📁 Project Structure

```
src/
├── controllers/          # Business logic and request handling
│   └── UserController.ts
├── middleware/           # Custom middleware functions
│   ├── errorHandler.ts
│   └── notFoundHandler.ts
├── models/              # Data models and interfaces
│   └── User.ts
├── routes/              # API route definitions
│   ├── healthRoutes.ts
│   └── userRoutes.ts
└── index.ts             # Main application entry point
```

## 🛠️ Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Configuration

Copy the example environment file and configure your variables:

```bash
cp env.example .env
```

Edit `.env` file with your configuration:

```env
PORT=3000
NODE_ENV=development
```

### 3. Development

```bash
# Start development server with hot reload
npm run dev

# Build the project
npm run build

# Start production server
npm start
```

## 📚 Available Scripts

- `npm run dev` - Start development server with nodemon
- `npm run build` - Compile TypeScript to JavaScript
- `npm start` - Start production server
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues automatically

## 🌐 API Endpoints

### Interactive API Documentation

- **Swagger UI**: `http://localhost:3000/api-docs` - Interactive API documentation and testing interface

### Health Check

- `GET /api/v1/health` - Basic health check
- `GET /api/v1/health/status` - Detailed health status

### Users

- `GET /api/v1/users` - Get all users
- `GET /api/v1/users/:id` - Get user by ID
- `POST /api/v1/users` - Create new user
- `PUT /api/v1/users/:id` - Update user
- `DELETE /api/v1/users/:id` - Delete user

## 🔧 Configuration Files

### TypeScript (tsconfig.json)

- Target: ES2020
- Module: CommonJS
- Strict mode enabled
- Source maps for debugging

### Nodemon (nodemon.json)

- Watches `src` directory
- Executes with `ts-node`
- Ignores test files

## 🧪 Testing Your API

### Option 1: Swagger UI (Recommended for Course)

The easiest way to test your API is through the built-in Swagger interface:

1. Start your server: `npm run dev`
2. Open: `http://localhost:3000/api-docs`
3. Click on any endpoint and use the "Try it out" button
4. Fill in the required parameters and click "Execute"

### Option 2: Command Line (curl)

```bash
# Test health endpoint
curl http://localhost:3000/api/v1/health

# Create a user
curl -X POST http://localhost:3000/api/v1/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "age": 30
  }'

# Get all users
curl http://localhost:3000/api/v1/users

# Get user by ID
curl http://localhost:3000/api/v1/users/1

# Update user
curl -X PUT http://localhost:3000/api/v1/users/1 \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Updated",
    "age": 31
  }'

# Delete user
curl -X DELETE http://localhost:3000/api/v1/users/1
```

### Option 3: Other Tools

- **Thunder Client** (VS Code extension) - Lightweight API client
- **Insomnia** - Free API testing tool
- **Postman** - Full-featured API development platform

## 🎯 Learning Objectives

- ✅ Node.js project setup with TypeScript
- ✅ Project structure organization
- ✅ TypeScript configuration
- ✅ Express.js server setup
- ✅ Middleware implementation
- ✅ Route organization
- ✅ Controller pattern
- ✅ Error handling
- ✅ Environment configuration

## 🚦 Next Steps

This module provides the foundation for:

- ✅ **Database integration** (Module 5) - MongoDB with Mongoose
- Authentication & authorization
- Input validation
- Testing setup
- API documentation
- Deployment configuration

## 📖 Additional Resources

- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Express.js Documentation](https://expressjs.com/)
- [Node.js Documentation](https://nodejs.org/docs/)
