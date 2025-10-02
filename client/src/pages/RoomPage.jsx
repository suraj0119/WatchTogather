import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSocket } from '../contexts/SocketContext'
import socketManager from '../utils/socketManager'
import { useAuth } from '../contexts/AuthContext'
import axios from 'axios'
import toast from 'react-hot-toast'
import ReactPlayer from 'react-player'
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Maximize, 
  Share2, 
  Users, 
  MessageCircle,
  Video,
  VideoOff,
  Mic,
  MicOff,
  Monitor,
  Copy,
  ArrowLeft,
  Wifi,
  WifiOff
} from 'lucide-react'

const RoomPage = () => {
  const { roomCode } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { socket, joinRoom, leaveRoom, sendMessage, sendVideoControl, isConnected } = useSocket()
  
  const [room, setRoom] = useState(null)
  const [loading, setLoading] = useState(true)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [isPlaying, setIsPlaying] = useState(false)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [hasJoinedRoom, setHasJoinedRoom] = useState(false)
  
  const playerRef = useRef(null)
  const messagesEndRef = useRef(null)

  const fetchRoomDetails = async () => {
    try {
      const response = await axios.get(`/api/room/${roomCode}`)
      setRoom(response.data.room)
      setVideoUrl(response.data.room.videoUrl || '')
    } catch (error) {
      console.error('Failed to fetch room details:', error)
      toast.error('Room not found')
      navigate('/dashboard')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRoomDetails()
  }, [roomCode])

  useEffect(() => {
    if (socket && room && !hasJoinedRoom && isConnected) {
      joinRoom(roomCode)
      setHasJoinedRoom(true)
    }
  }, [socket, room, hasJoinedRoom, isConnected])

  // Socket event listeners - register globally
  useEffect(() => {
    if (!socket) return

    const handleReceiveMessage = (data) => {
      console.log('Received message in UI:', data)
      setMessages(prev => [...prev, data])
    }

    const handleVideoControl = (data) => {
      // Only process video controls from other users to avoid loops
      if (data.socketId !== socket.id) {
        handleRemoteVideoControl(data)
      }
    }

    const handleUserJoined = (data) => {
      toast.success(`${data.username} joined the room`)
    }

    const handleUserLeft = (data) => {
      toast.success(`${data.username} left the room`)
    }

    const handleError = (error) => {
      toast.error(error.message || 'Connection error')
    }

    socketManager.on('receive_message', handleReceiveMessage)
    socketManager.on('video_control', handleVideoControl)
    socketManager.on('user_joined', handleUserJoined)
    socketManager.on('user_left', handleUserLeft)
    socketManager.on('error', handleError)

    return () => {
      socketManager.off('receive_message', handleReceiveMessage)
      socketManager.off('video_control', handleVideoControl)
      socketManager.off('user_joined', handleUserJoined)
      socketManager.off('user_left', handleUserLeft)
      socketManager.off('error', handleError)
    }
  }, [socket])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (room && hasJoinedRoom) {
        leaveRoom(roomCode)
        setHasJoinedRoom(false)
      }
    }
  }, [])

  const handleRemoteVideoControl = (data) => {
    console.log('Received video control:', data)
    const { action, time, videoUrl: newVideoUrl } = data
    
    if (newVideoUrl && newVideoUrl !== videoUrl) {
      console.log('Changing video URL from', videoUrl, 'to', newVideoUrl)
      setVideoUrl(newVideoUrl)
    }
    
    switch (action) {
      case 'play':
        console.log('Setting video to play')
        setIsPlaying(true)
        break
      case 'pause':
        console.log('Setting video to pause')
        setIsPlaying(false)
        break
      case 'seek':
        console.log('Seeking to time:', time)
        if (playerRef.current) {
          playerRef.current.seekTo(time)
        }
        break
      case 'url_change':
        console.log('URL change event received')
        // URL change is already handled above
        break
      default:
        console.log('Unknown video control action:', action)
        break
    }
  }

  const handlePlayPause = () => {
    const newPlaying = !isPlaying
    setIsPlaying(newPlaying)
    console.log('Sending video control:', { action: newPlaying ? 'play' : 'pause', time: currentTime, url: videoUrl })
    sendVideoControl(roomCode, newPlaying ? 'play' : 'pause', currentTime, videoUrl)
  }

  const handleSeek = (time) => {
    setCurrentTime(time)
    console.log('Sending seek control:', { time, url: videoUrl })
    sendVideoControl(roomCode, 'seek', time, videoUrl)
  }

  const handleManualSeek = (time) => {
    setCurrentTime(time)
    console.log('Sending manual seek control:', { time, url: videoUrl })
    sendVideoControl(roomCode, 'seek', time, videoUrl)
  }

  const handleVolumeChange = (newVolume) => {
    setVolume(newVolume)
    setIsMuted(newVolume === 0)
  }

  const handleMuteToggle = () => {
    const newMuted = !isMuted
    setIsMuted(newMuted)
    if (newMuted) {
      setVolume(0)
    } else {
      setVolume(1)
    }
  }

  const handleVideoUrlChange = (url) => {
    console.log('Changing video URL to:', url)
    setVideoUrl(url)
    sendVideoControl(roomCode, 'url_change', currentTime, url)
  }

  const handleSendMessage = (e) => {
    e.preventDefault()
    if (newMessage.trim() && user) {
      sendMessage(roomCode, newMessage)
      setNewMessage('')
    }
  }

  const handleLeaveRoom = () => {
    leaveRoom(roomCode)
    navigate('/dashboard')
  }

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading room...</p>
        </div>
      </div>
    )
  }

  if (!room) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">Room Not Found</h1>
          <button
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="p-2 hover:bg-accent rounded-md transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-foreground">{room.name}</h1>
              <p className="text-sm text-muted-foreground">Room Code: {room.roomCode}</p>
            </div>
            <button
              onClick={() => navigator.clipboard.writeText(room.roomCode)}
              className="p-2 hover:bg-accent rounded-md transition-colors"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1 text-sm text-muted-foreground">
              <Users className="h-4 w-4" />
              <span>{room.members.length}</span>
            </div>
            <div className="flex items-center space-x-1 text-sm">
              {isConnected ? (
                <div className="flex items-center space-x-1">
                  <Wifi className="h-4 w-4 text-green-500" title="Connected" />
                  <span className="text-green-500 text-xs">Online</span>
                </div>
              ) : (
                <div className="flex items-center space-x-1">
                  <WifiOff className="h-4 w-4 text-red-500" title="Disconnected" />
                  <span className="text-red-500 text-xs">Offline</span>
                </div>
              )}
            </div>
            <button
              onClick={handleLeaveRoom}
              className="px-4 py-2 bg-destructive text-destructive-foreground rounded-md hover:bg-destructive/90 transition-colors"
            >
              Leave Room
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Video Area */}
        <div className="flex-1 flex flex-col">
          {/* Video Player */}
          <div className={`relative bg-black ${isFullscreen ? 'fixed inset-0 z-50' : 'h-96'}`}>
            <ReactPlayer
              ref={playerRef}
              url={videoUrl}
              width="100%"
              height="100%"
              playing={isPlaying}
              volume={volume}
              muted={isMuted}
              onProgress={({ playedSeconds }) => setCurrentTime(playedSeconds)}
              onDuration={setDuration}
              onSeek={(seconds) => setCurrentTime(seconds)}
              config={{
                youtube: {
                  playerVars: { showinfo: 1 }
                }
              }}
            />
            
            {/* Video Controls Overlay */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4">
              <div className="flex items-center space-x-4">
                <button
                  onClick={handlePlayPause}
                  className="p-2 bg-white/20 hover:bg-white/30 rounded-full transition-colors"
                >
                  {isPlaying ? <Pause className="h-6 w-6 text-white" /> : <Play className="h-6 w-6 text-white" />}
                </button>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleMuteToggle}
                    className="p-1 hover:bg-white/20 rounded transition-colors"
                  >
                    {isMuted ? <VolumeX className="h-5 w-5 text-white" /> : <Volume2 className="h-5 w-5 text-white" />}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={volume}
                    onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                    className="w-20"
                  />
                </div>
                
                <div className="flex-1">
                  <input
                    type="range"
                    min="0"
                    max={duration}
                    value={currentTime}
                    onChange={(e) => handleManualSeek(parseFloat(e.target.value))}
                    className="w-full"
                  />
                </div>
                
                <button
                  onClick={toggleFullscreen}
                  className="p-2 bg-white/20 hover:bg-white/30 rounded-full transition-colors"
                >
                  <Maximize className="h-5 w-5 text-white" />
                </button>
              </div>
            </div>
          </div>

          {/* Video URL Input */}
          <div className="p-4 border-b border-border">
            <div className="flex space-x-2">
              <input
                type="text"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="Enter YouTube URL or video link"
                className="flex-1 px-3 py-2 border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                onClick={() => handleVideoUrlChange(videoUrl)}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
              >
                Load Video
              </button>
            </div>
          </div>
        </div>

        {/* Chat Sidebar */}
        <div className="w-80 border-l border-border flex flex-col">
          <div className="p-4 border-b border-border">
            <h3 className="font-semibold text-foreground flex items-center space-x-2">
              <MessageCircle className="h-5 w-5" />
              <span>Chat</span>
            </h3>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((message, index) => {
              const isOwnMessage = message.socketId === socket?.id || message.username === user.username
              return (
                <div key={index} className={`space-y-1 ${isOwnMessage ? 'ml-4' : 'mr-4'}`}>
                  <div className="flex items-center space-x-2">
                    <span className={`text-sm font-medium ${isOwnMessage ? 'text-primary' : 'text-foreground'}`}>
                      {message.username}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(message.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className={`text-sm p-2 rounded-md ${
                    isOwnMessage
                      ? 'text-primary-foreground bg-primary ml-auto'
                      : 'text-foreground bg-accent'
                  }`}>
                    {message.message}
                  </p>
                </div>
              )
            })}
            <div ref={messagesEndRef} />
          </div>
          
          <div className="p-4 border-t border-border">
            <form onSubmit={handleSendMessage} className="flex space-x-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 px-3 py-2 border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="submit"
                disabled={!newMessage.trim()}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default RoomPage