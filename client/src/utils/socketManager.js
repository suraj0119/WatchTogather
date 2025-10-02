import { io } from 'socket.io-client'

class SocketManager {
  constructor() {
    this.socket = null
    this.isConnected = false
    this.listeners = new Map()
  }

  connect(token) {
    if (this.socket && this.socket.connected) {
      return this.socket
    }

    if (this.socket) {
      this.socket.disconnect()
    }

    this.socket = io(import.meta.env.VITE_SERVER_URL || 'http://localhost:5000', {
      auth: { token },
      transports: ['websocket', 'polling'],
      timeout: 10000,
      forceNew: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 3
    })

    this.socket.on('connect', () => {
      this.isConnected = true
      this.emit('connect')
    })

    this.socket.on('disconnect', (reason) => {
      this.isConnected = false
      this.emit('disconnect', reason)
    })

    this.socket.on('connect_error', (error) => {
      this.isConnected = false
      this.emit('connect_error', error)
    })

    // Forward room events
    const roomEvents = ['receive_message', 'video_control', 'user_joined', 'user_left', 'error']
    roomEvents.forEach(event => {
      this.socket.on(event, (data) => {
        console.log(`SocketManager: Received ${event} event:`, data)
        this.emit(event, data)
      })
    })

    return this.socket
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
    this.isConnected = false
    this.listeners.clear()
  }

  joinRoom(roomCode, username) {
    if (this.socket && this.isConnected) {
      this.socket.emit('join_room', { roomCode })
    }
  }

  leaveRoom(roomCode, username) {
    if (this.socket) {
      this.socket.emit('leave_room', { roomCode })
    }
  }

  sendMessage(roomCode, message, username) {
    if (this.socket && this.isConnected) {
      this.socket.emit('send_message', {
        roomCode,
        message
      })
    }
  }

  sendVideoControl(roomCode, action, time, videoUrl) {
    if (this.socket && this.isConnected) {
      this.socket.emit('video_control', {
        roomCode,
        action,
        time,
        videoUrl
      })
    }
  }

  // Event management
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event).add(callback)
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(callback)
    }
  }

  emit(event, ...args) {
    console.log(`SocketManager: Emitting ${event} event to ${this.listeners.get(event)?.size || 0} listeners:`, args)
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(...args)
        } catch (error) {
          console.error('Error in socket event callback:', error)
        }
      })
    }
  }

  getSocket() {
    return this.socket
  }

  getConnectionStatus() {
    return this.isConnected && this.socket && this.socket.connected
  }
}

const socketManager = new SocketManager()
export default socketManager