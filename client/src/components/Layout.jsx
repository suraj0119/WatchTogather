import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { useSocket } from '../contexts/SocketContext'
import { Moon, Sun, LogOut, User, Wifi, WifiOff } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const Layout = ({ children }) => {
  const { user, logout } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const { isConnected } = useSocket()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/auth')
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h1 className="text-xl font-bold text-primary">Watch Together</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            {user && (
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <User className="h-4 w-4" />
                <span>{user.username}</span>
              </div>
            )}
            
            {user && (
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
            )}
            
            <button
              onClick={toggleTheme}
              className="p-2 rounded-md hover:bg-accent transition-colors"
              aria-label="Toggle theme"
            >
              {isDark ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </button>
            
            {user && (
              <button
                onClick={handleLogout}
                className="p-2 rounded-md hover:bg-accent transition-colors"
                aria-label="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  )
}

export default Layout
