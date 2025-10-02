const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const roomRoutes = require('./routes/room');
const { authenticateToken } = require('./middleware/auth');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/watch-video-together')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/room', authenticateToken, roomRoutes);

// Socket.IO authentication middleware
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return next(new Error('Authentication error: Invalid token'));
    }

    socket.userId = user._id;
    socket.username = user.username;
    next();
  } catch (error) {
    next(new Error('Authentication error: Invalid or expired token'));
  }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.username} (${socket.id})`)
  
  // Rate limiting for all socket events
  const eventAttempts = new Map()
  const RATE_LIMIT = 30 // Max 30 events per minute per socket
  const RATE_LIMIT_WINDOW = 60000 // 1 minute
  const lastEventTime = new Map() // Track last event time for throttling
  const THROTTLE_DELAY = 100 // Minimum 100ms between same events

  // Generic rate limiting function
  const checkRateLimit = (eventType) => {
    const now = Date.now()
    const socketKey = `${socket.id}_${eventType}`
    
    // Check throttle delay
    const lastTime = lastEventTime.get(socketKey) || 0
    if (now - lastTime < THROTTLE_DELAY) {
      return false
    }
    
    // Check rate limit
    const userAttempts = eventAttempts.get(socketKey) || []
    const recentAttempts = userAttempts.filter(time => now - time < RATE_LIMIT_WINDOW)
    
    if (recentAttempts.length >= RATE_LIMIT) {
      console.log(`Rate limit exceeded for socket ${socket.id} on event ${eventType}`)
      return false
    }
    
    // Update tracking
    recentAttempts.push(now)
    eventAttempts.set(socketKey, recentAttempts)
    lastEventTime.set(socketKey, now)
    
    return true
  }

  // Join room
  socket.on('join_room', (data) => {
    if (!checkRateLimit('join_room')) {
      socket.emit('error', { message: 'Too many requests. Please wait.' })
      return
    }
    
    const { roomCode } = data
    const username = socket.username || data.username
    socket.join(roomCode)
    socket.to(roomCode).emit('user_joined', { username, socketId: socket.id })
    console.log(`${username} joined room ${roomCode}`)
  })

  // Leave room
  socket.on('leave_room', (data) => {
    if (!checkRateLimit('leave_room')) {
      // Don't emit error for leave_room to prevent loops
      return
    }
    
    const { roomCode } = data
    const username = socket.username || data.username
    socket.leave(roomCode);
    socket.to(roomCode).emit('user_left', { username, socketId: socket.id });
    console.log(`${username} left room ${roomCode}`);
  });

  // Chat messages
  socket.on('send_message', (data) => {
    if (!checkRateLimit('send_message')) {
      console.log(`Rate limit blocked send_message from ${socket.id}`)
      return
    }
    
    const { roomCode, message } = data
    const username = socket.username
    const timestamp = new Date().toISOString()
    console.log(`Broadcasting message from ${username} to room ${roomCode}: ${message}`)
    
    // Broadcast to ALL users in the room including the sender
    io.to(roomCode).emit('receive_message', {
      message,
      username,
      timestamp,
      socketId: socket.id
    });
  });

  // Video control events
  socket.on('video_control', (data) => {
    if (!checkRateLimit('video_control')) {
      console.log(`Rate limit blocked video_control from ${socket.id}`)
      return
    }
    
    const { roomCode, action, time, videoUrl } = data;
    console.log(`Broadcasting video control ${action} to room ${roomCode} from ${socket.id}`)
    
    // Broadcast to other users only to avoid loops
    socket.to(roomCode).emit('video_control', {
      action,
      time,
      videoUrl,
      socketId: socket.id
    });
  });

  // Screen sharing
  socket.on('start_screen_share', (data) => {
    const { roomCode } = data;
    socket.to(roomCode).emit('screen_share_started', { socketId: socket.id });
  });

  socket.on('stop_screen_share', (data) => {
    const { roomCode } = data;
    socket.to(roomCode).emit('screen_share_stopped', { socketId: socket.id });
  });

  // WebRTC signaling
  socket.on('offer', (data) => {
    socket.to(data.roomCode).emit('offer', {
      offer: data.offer,
      socketId: socket.id
    });
  });

  socket.on('answer', (data) => {
    socket.to(data.roomCode).emit('answer', {
      answer: data.answer,
      socketId: socket.id
    });
  });

  socket.on('ice-candidate', (data) => {
    socket.to(data.roomCode).emit('ice-candidate', {
      candidate: data.candidate,
      socketId: socket.id
    });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    
    // Clean up rate limiting data for this socket
    const socketPrefix = `${socket.id}_`
    for (const [key] of eventAttempts) {
      if (key.startsWith(socketPrefix)) {
        eventAttempts.delete(key)
      }
    }
    for (const [key] of lastEventTime) {
      if (key.startsWith(socketPrefix)) {
        lastEventTime.delete(key)
      }
    }
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
