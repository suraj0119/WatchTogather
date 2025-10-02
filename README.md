# Watch Video Together App

A real-time video watching and meeting application built with React, Node.js, Socket.IO, and WebRTC.

## Features

- 🎥 **Synchronized Video Playback** - Watch videos together with real-time sync
- 📹 **Video Calling** - WebRTC-based video calls with multiple participants
- 💬 **Real-time Chat** - Instant messaging during video sessions
- 🖥️ **Screen Sharing** - Share your screen with other participants
- 🔐 **JWT Authentication** - Secure user authentication
- 🌙 **Dark/Light Mode** - Toggle between themes
- 📱 **Responsive Design** - Works on desktop and mobile devices
- 🎮 **Room Management** - Create and join rooms with unique codes

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Socket.IO Client
- **Backend**: Node.js, Express.js, Socket.IO
- **Database**: MongoDB with Mongoose
- **Real-time**: Socket.IO, WebRTC
- **Video Player**: React Player (supports YouTube, Vimeo, direct video files)

## Prerequisites

- Node.js (v16 or higher)
- MongoDB (local installation or MongoDB Atlas)
- npm or yarn

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd watch-video-together
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Environment Setup**
   
   **Backend (.env in server/ directory):**
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/watch-video-together
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   NODE_ENV=development
   ```

   **Frontend (.env in client/ directory):**
   ```env
   VITE_SERVER_URL=http://localhost:5000
   ```

4. **Start MongoDB**
   - Make sure MongoDB is running on your system
   - Default connection: `mongodb://localhost:27017`

5. **Run the application**
   ```bash
   npm run dev
   ```

   This will start both the backend server (port 5000) and frontend development server (port 5173).

## Usage

1. **Open your browser** and go to `http://localhost:5173`

2. **Create an account** or sign in with existing credentials

3. **Create a room** or join an existing one using a room code

4. **Paste a video URL** (YouTube, Vimeo, or direct video file)

5. **Invite friends** by sharing the room code

6. **Enjoy synchronized watching** with real-time chat and video calling!

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Rooms
- `POST /api/room/create` - Create new room
- `POST /api/room/join` - Join existing room
- `GET /api/room/:roomCode` - Get room details
- `POST /api/room/:roomCode/leave` - Leave room
- `PUT /api/room/:roomCode/video` - Update room video

## Socket.IO Events

### Client to Server
- `join_room` - Join a room
- `leave_room` - Leave a room
- `send_message` - Send chat message
- `video_control` - Control video playback
- `start_screen_share` - Start screen sharing
- `stop_screen_share` - Stop screen sharing
- `offer` - WebRTC offer
- `answer` - WebRTC answer
- `ice-candidate` - WebRTC ICE candidate

### Server to Client
- `receive_message` - Receive chat message
- `video_control` - Video control event
- `user_joined` - User joined room
- `user_left` - User left room
- `screen_share_started` - Screen share started
- `screen_share_stopped` - Screen share stopped

## Project Structure

```
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── contexts/      # React contexts
│   │   ├── pages/         # Page components
│   │   ├── utils/         # Utility functions
│   │   └── main.jsx      # App entry point
│   ├── package.json
│   └── vite.config.js
├── server/                # Node.js backend
│   ├── models/           # MongoDB models
│   ├── routes/           # API routes
│   ├── middleware/       # Custom middleware
│   ├── index.js          # Server entry point
│   └── package.json
├── package.json          # Root package.json
└── README.md
```

## Development

### Backend Development
```bash
cd server
npm run dev
```

### Frontend Development
```bash
cd client
npm run dev
```

### Building for Production
```bash
npm run build
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

If you encounter any issues or have questions, please open an issue on GitHub.

## Roadmap

- [ ] Enhanced WebRTC features
- [ ] Mobile app (React Native)
- [ ] Video recording
- [ ] Playlist support
- [ ] User profiles and avatars
- [ ] Room persistence
- [ ] Advanced chat features (emojis, reactions)
- [ ] Push notifications