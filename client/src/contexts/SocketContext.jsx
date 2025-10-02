import { createContext, useContext, useState, useEffect } from 'react'
import { useAuth } from './AuthContext'
import socketManager from '../utils/socketManager'

const SocketContext = createContext()

export const useSocket = () => {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider')
  }
  return context
}

export const SocketProvider = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false)
  const { user } = useAuth()

  useEffect(() => {
    if (user?.id) {
      const token = localStorage.getItem('token')
      if (token) {
        socketManager.connect(token)
      }
    } else {
      socketManager.disconnect()
      setIsConnected(false)
    }

    const handleConnect = () => setIsConnected(true)
    const handleDisconnect = () => setIsConnected(false)
    const handleConnectError = () => setIsConnected(false)

    socketManager.on('connect', handleConnect)
    socketManager.on('disconnect', handleDisconnect)
    socketManager.on('connect_error', handleConnectError)

    return () => {
      socketManager.off('connect', handleConnect)
      socketManager.off('disconnect', handleDisconnect)
      socketManager.off('connect_error', handleConnectError)
    }
  }, [user?.id])

  const joinRoom = (roomCode) => {
    if (user && isConnected) {
      socketManager.joinRoom(roomCode, user.username)
    }
  }

  const leaveRoom = (roomCode) => {
    if (user) {
      socketManager.leaveRoom(roomCode, user.username)
    }
  }

  const sendMessage = (roomCode, message) => {
    if (user && isConnected) {
      socketManager.sendMessage(roomCode, message, user.username)
    }
  }

  const sendVideoControl = (roomCode, action, time, videoUrl) => {
    if (isConnected) {
      socketManager.sendVideoControl(roomCode, action, time, videoUrl)
    }
  }

  const value = {
    socket: socketManager.getSocket(),
    isConnected,
    joinRoom,
    leaveRoom,
    sendMessage,
    sendVideoControl
  }

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  )
}