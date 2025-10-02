const express = require('express');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const Room = require('../models/Room');

const router = express.Router();

// Generate unique room code
const generateRoomCode = () => {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
};

// Create room
router.post('/create', [
  body('name').isLength({ min: 1, max: 50 }).withMessage('Room name must be 1-50 characters'),
  body('description').optional().isLength({ max: 200 }).withMessage('Description must be less than 200 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description } = req.body;
    const createdBy = req.user._id;

    // Generate unique room code
    let roomCode;
    let isUnique = false;
    while (!isUnique) {
      roomCode = generateRoomCode();
      const existingRoom = await Room.findOne({ roomCode });
      if (!existingRoom) {
        isUnique = true;
      }
    }

    // Create room
    const room = new Room({
      roomCode,
      name,
      description,
      createdBy,
      members: [{ user: createdBy }]
    });

    await room.save();
    await room.populate('createdBy', 'username email');
    await room.populate('members.user', 'username email');

    res.status(201).json({
      message: 'Room created successfully',
      room: {
        id: room._id,
        roomCode: room.roomCode,
        name: room.name,
        description: room.description,
        createdBy: room.createdBy,
        members: room.members,
        createdAt: room.createdAt
      }
    });
  } catch (error) {
    console.error('Create room error:', error);
    res.status(500).json({ message: 'Server error creating room' });
  }
});

// Join room
router.post('/join', [
  body('roomCode').isLength({ min: 6, max: 6 }).withMessage('Room code must be 6 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { roomCode } = req.body;
    const userId = req.user._id;

    // Find room
    const room = await Room.findOne({ roomCode: roomCode.toUpperCase() });
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    if (!room.isActive) {
      return res.status(400).json({ message: 'Room is no longer active' });
    }

    // Check if user is already a member
    const isMember = room.members.some(member => 
      member.user.toString() === userId.toString()
    );

    if (!isMember) {
      room.members.push({ user: userId });
      await room.save();
    }

    await room.populate('createdBy', 'username email');
    await room.populate('members.user', 'username email');

    res.json({
      message: 'Joined room successfully',
      room: {
        id: room._id,
        roomCode: room.roomCode,
        name: room.name,
        description: room.description,
        createdBy: room.createdBy,
        members: room.members,
        currentVideo: room.currentVideo,
        createdAt: room.createdAt
      }
    });
  } catch (error) {
    console.error('Join room error:', error);
    res.status(500).json({ message: 'Server error joining room' });
  }
});

// Get room details
router.get('/:roomCode', async (req, res) => {
  try {
    const { roomCode } = req.params;
    const userId = req.user._id;

    const room = await Room.findOne({ roomCode: roomCode.toUpperCase() })
      .populate('createdBy', 'username email')
      .populate('members.user', 'username email');

    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    // Check if user is a member
    const isMember = room.members.some(member => 
      member.user._id.toString() === userId.toString()
    );

    if (!isMember) {
      return res.status(403).json({ message: 'You are not a member of this room' });
    }

    res.json({
      room: {
        id: room._id,
        roomCode: room.roomCode,
        name: room.name,
        description: room.description,
        createdBy: room.createdBy,
        members: room.members,
        currentVideo: room.currentVideo,
        createdAt: room.createdAt
      }
    });
  } catch (error) {
    console.error('Get room error:', error);
    res.status(500).json({ message: 'Server error getting room' });
  }
});

// Leave room
router.post('/:roomCode/leave', async (req, res) => {
  try {
    const { roomCode } = req.params;
    const userId = req.user._id;

    const room = await Room.findOne({ roomCode: roomCode.toUpperCase() });
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    // Remove user from members
    room.members = room.members.filter(member => 
      member.user.toString() !== userId.toString()
    );

    // If no members left, deactivate room
    if (room.members.length === 0) {
      room.isActive = false;
    }

    await room.save();

    res.json({ message: 'Left room successfully' });
  } catch (error) {
    console.error('Leave room error:', error);
    res.status(500).json({ message: 'Server error leaving room' });
  }
});

// Update room video
router.put('/:roomCode/video', [
  body('url').isURL().withMessage('Please provide a valid video URL'),
  body('title').optional().isString(),
  body('thumbnail').optional().isURL(),
  body('duration').optional().isNumeric()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { roomCode } = req.params;
    const { url, title, thumbnail, duration } = req.body;
    const userId = req.user._id;

    const room = await Room.findOne({ roomCode: roomCode.toUpperCase() });
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    // Check if user is a member
    const isMember = room.members.some(member => 
      member.user.toString() === userId.toString()
    );

    if (!isMember) {
      return res.status(403).json({ message: 'You are not a member of this room' });
    }

    room.currentVideo = { url, title, thumbnail, duration };
    await room.save();

    res.json({
      message: 'Video updated successfully',
      currentVideo: room.currentVideo
    });
  } catch (error) {
    console.error('Update video error:', error);
    res.status(500).json({ message: 'Server error updating video' });
  }
});

module.exports = router;
