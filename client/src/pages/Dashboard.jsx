import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Users, Copy, Check } from 'lucide-react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { useSocket } from '../contexts/SocketContext'

const Dashboard = () => {
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [showJoinForm, setShowJoinForm] = useState(false)
  const [createForm, setCreateForm] = useState({
    name: '',
    description: ''
  })
  const [joinCode, setJoinCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [copiedRoomCode, setCopiedRoomCode] = useState('')
  
  const navigate = useNavigate()
  const { isConnected } = useSocket()

  const handleCreateRoom = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await axios.post('/api/room/create', createForm)
      const { room } = response.data

      toast.success('Room created successfully!')
      navigate(`/room/${room.roomCode}`)
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to create room'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  const handleJoinRoom = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await axios.post('/api/room/join', { roomCode: joinCode })
      const { room } = response.data

      toast.success('Joined room successfully!')
      navigate(`/room/${room.roomCode}`)
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to join room'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedRoomCode(text)
      toast.success('Room code copied!')
      setTimeout(() => setCopiedRoomCode(''), 2000)
    } catch (error) {
      toast.error('Failed to copy room code')
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-foreground mb-2">Welcome to Watch Together</h1>
        <p className="text-muted-foreground">Create or join a room to start watching videos with friends</p>
        {!isConnected && (
          <div className="mt-4 p-3 bg-yellow-100 dark:bg-yellow-900/20 border border-yellow-300 dark:border-yellow-700 rounded-md">
            <p className="text-yellow-800 dark:text-yellow-200 text-sm">
              ⚠️ Connection issue detected. Please refresh the page if problems persist.
            </p>
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Create Room Card */}
        <div className="bg-card border border-border rounded-lg p-6">
          <div className="flex items-center space-x-3 mb-4">
            <Plus className="h-6 w-6 text-primary" />
            <h2 className="text-xl font-semibold text-foreground">Create Room</h2>
          </div>
          
          {!showCreateForm ? (
            <button
              onClick={() => setShowCreateForm(true)}
              className="w-full py-3 px-4 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
            >
              Create New Room
            </button>
          ) : (
            <form onSubmit={handleCreateRoom} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Room Name
                </label>
                <input
                  type="text"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Enter room name"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Description (Optional)
                </label>
                <textarea
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Enter room description"
                  rows={3}
                />
              </div>
              
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="flex-1 py-2 px-4 border border-border rounded-md hover:bg-accent transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !createForm.name.trim()}
                  className="flex-1 py-2 px-4 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 transition-colors"
                >
                  {loading ? 'Creating...' : 'Create Room'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Join Room Card */}
        <div className="bg-card border border-border rounded-lg p-6">
          <div className="flex items-center space-x-3 mb-4">
            <Users className="h-6 w-6 text-primary" />
            <h2 className="text-xl font-semibold text-foreground">Join Room</h2>
          </div>
          
          {!showJoinForm ? (
            <button
              onClick={() => setShowJoinForm(true)}
              className="w-full py-3 px-4 border border-border rounded-md hover:bg-accent transition-colors"
            >
              Join Existing Room
            </button>
          ) : (
            <form onSubmit={handleJoinRoom} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Room Code
                </label>
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Enter room code"
                  required
                />
              </div>
              
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setShowJoinForm(false)}
                  className="flex-1 py-2 px-4 border border-border rounded-md hover:bg-accent transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !joinCode.trim()}
                  className="flex-1 py-2 px-4 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 transition-colors"
                >
                  {loading ? 'Joining...' : 'Join Room'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard