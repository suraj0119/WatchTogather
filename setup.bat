@echo off
echo 🚀 Setting up Watch Video Together App...

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    pause
    exit /b 1
)

echo 📦 Installing dependencies...

REM Install root dependencies
npm install

REM Install server dependencies
cd server
npm install
cd ..

REM Install client dependencies
cd client
npm install
cd ..

echo ✅ Dependencies installed successfully!

echo 🔧 Setting up environment files...

REM Create server .env if it doesn't exist
if not exist server\.env (
    echo PORT=5000 > server\.env
    echo MONGODB_URI=mongodb://localhost:27017/watch-video-together >> server\.env
    echo JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-%RANDOM% >> server\.env
    echo NODE_ENV=development >> server\.env
    echo ✅ Created server\.env
) else (
    echo ℹ️  server\.env already exists
)

REM Create client .env if it doesn't exist
if not exist client\.env (
    echo VITE_SERVER_URL=http://localhost:5000 > client\.env
    echo ✅ Created client\.env
) else (
    echo ℹ️  client\.env already exists
)

echo.
echo 🎉 Setup complete!
echo.
echo To start the application:
echo   npm run dev
echo.
echo This will start:
echo   - Backend server on http://localhost:5000
echo   - Frontend development server on http://localhost:5173
echo.
echo Make sure MongoDB is running before starting the application.
pause
