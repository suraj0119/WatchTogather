#!/bin/bash

echo "🚀 Setting up Watch Video Together App..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if MongoDB is running
if ! pgrep -x "mongod" > /dev/null; then
    echo "⚠️  MongoDB is not running. Please start MongoDB first."
    echo "   On Windows: net start MongoDB"
    echo "   On macOS: brew services start mongodb-community"
    echo "   On Linux: sudo systemctl start mongod"
fi

echo "📦 Installing dependencies..."

# Install root dependencies
npm install

# Install server dependencies
cd server
npm install
cd ..

# Install client dependencies
cd client
npm install
cd ..

echo "✅ Dependencies installed successfully!"

echo "🔧 Setting up environment files..."

# Create server .env if it doesn't exist
if [ ! -f server/.env ]; then
    cat > server/.env << EOF
PORT=5000
MONGODB_URI=mongodb://localhost:27017/watch-video-together
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-$(date +%s)
NODE_ENV=development
EOF
    echo "✅ Created server/.env"
else
    echo "ℹ️  server/.env already exists"
fi

# Create client .env if it doesn't exist
if [ ! -f client/.env ]; then
    cat > client/.env << EOF
VITE_SERVER_URL=http://localhost:5000
EOF
    echo "✅ Created client/.env"
else
    echo "ℹ️  client/.env already exists"
fi

echo ""
echo "🎉 Setup complete!"
echo ""
echo "To start the application:"
echo "  npm run dev"
echo ""
echo "This will start:"
echo "  - Backend server on http://localhost:5000"
echo "  - Frontend development server on http://localhost:5173"
echo ""
echo "Make sure MongoDB is running before starting the application."
