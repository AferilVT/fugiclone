import { useState, useEffect } from 'react'
import Avatar from './components/Avatar'
import './App.css'

export type AvatarStatus = 'mute' | 'speaking' | 'deafened' | 'not-talking'

export interface User {
  id: string
  username: string
  displayName: string
  avatar: string
  status: AvatarStatus
  verified: boolean
  bot?: boolean
}

export interface Server {
  id: string
  name: string
  icon: string | null
}

export interface VoiceChannel {
  id: string
  name: string
  members: User[]
}

export interface VoiceChannelData {
  guild: {
    id: string
    name: string
    icon: string | null
  }
  voiceChannels: VoiceChannel[]
}

function App() {
  const [user, setUser] = useState<any>(null)
  const [servers, setServers] = useState<Server[]>([])
  const [selectedServer, setSelectedServer] = useState<string | null>(null)
  const [voiceChannelData, setVoiceChannelData] = useState<VoiceChannelData | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [showUsernames, setShowUsernames] = useState(true)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    checkAuth()
  }, [])

  useEffect(() => {
    if (user) {
      fetchServers()
    }
  }, [user])

  useEffect(() => {
    if (selectedServer) {
      fetchVoiceChannelData(selectedServer)
      const interval = setInterval(() => {
        fetchVoiceChannelData(selectedServer)
      }, 2000) // Refresh every 2 seconds
      return () => clearInterval(interval)
    }
  }, [selectedServer])

  useEffect(() => {
    if (voiceChannelData && voiceChannelData.voiceChannels.length > 0) {
      // Get all members from all active voice channels
      const allMembers = voiceChannelData.voiceChannels.flatMap(channel => channel.members)
      setUsers(allMembers)
    } else {
      setUsers([])
    }
  }, [voiceChannelData])

  const checkAuth = async () => {
    try {
      const response = await fetch('/auth/user', { credentials: 'include' })
      if (response.ok) {
        const userData = await response.json()
        setUser(userData)
      } else {
        setUser(null)
      }
    } catch (err) {
      console.error('Auth check failed:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchServers = async () => {
    try {
      const response = await fetch('/api/servers', { credentials: 'include' })
      if (response.ok) {
        const data = await response.json()
        setServers(data)
      } else {
        setError('Failed to fetch servers')
      }
    } catch (err) {
      console.error('Failed to fetch servers:', err)
      setError('Failed to fetch servers')
    }
  }

  const fetchVoiceChannelData = async (guildId: string) => {
    try {
      const response = await fetch(`/api/voice-channel/${guildId}`, { credentials: 'include' })
      if (response.ok) {
        const data = await response.json()
        setVoiceChannelData(data)
        setError(null)
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Failed to fetch voice channel data')
      }
    } catch (err) {
      console.error('Failed to fetch voice channel data:', err)
      setError('Failed to fetch voice channel data')
    }
  }

  const handleLogin = () => {
    window.location.href = '/auth/discord'
  }

  const handleLogout = async () => {
    try {
      await fetch('/auth/logout', { credentials: 'include' })
      setUser(null)
      setServers([])
      setSelectedServer(null)
      setVoiceChannelData(null)
      setUsers([])
    } catch (err) {
      console.error('Logout failed:', err)
    }
  }

  const toggleUsernameVisibility = () => {
    setShowUsernames(!showUsernames)
  }

  const toggleUserVerification = (userId: string) => {
    setUsers(users.map(user => 
      user.id === userId ? { ...user, verified: !user.verified } : user
    ))
  }

  if (loading) {
    return (
      <div className="app">
        <div className="loading">Loading...</div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="app">
        <div className="login-container">
          <h1>FugiClone</h1>
          <p>Connect with Discord to view voice channel participants</p>
          <button className="login-button" onClick={handleLogin}>
            Login with Discord
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <h1>FugiClone</h1>
          {voiceChannelData && (
            <div className="server-info">
              <img 
                src={voiceChannelData.guild.icon || '/default-server.png'} 
                alt={voiceChannelData.guild.name}
                className="server-icon"
              />
              <span className="server-name">{voiceChannelData.guild.name}</span>
            </div>
          )}
        </div>
        <div className="controls">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={showUsernames}
              onChange={toggleUsernameVisibility}
            />
            <span>Show Usernames</span>
          </label>
          <button className="logout-button" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      {!selectedServer && (
        <div className="server-selection">
          <h2>Select a Server</h2>
          <div className="server-grid">
            {servers.map(server => (
              <div
                key={server.id}
                className="server-card"
                onClick={() => setSelectedServer(server.id)}
              >
                {server.icon ? (
                  <img src={server.icon} alt={server.name} className="server-card-icon" />
                ) : (
                  <div className="server-card-icon-placeholder">{server.name[0]}</div>
                )}
                <span className="server-card-name">{server.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedServer && voiceChannelData && voiceChannelData.voiceChannels.length === 0 && (
        <div className="no-voice-channels">
          <p>No active voice channels found in this server.</p>
          <button onClick={() => setSelectedServer(null)}>Select Different Server</button>
        </div>
      )}

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {users.length > 0 && (
        <main className="main-content">
          {voiceChannelData && voiceChannelData.voiceChannels.length > 1 && (
            <div className="channel-info">
              {voiceChannelData.voiceChannels.map(channel => (
                <div key={channel.id} className="channel-section">
                  <h3 className="channel-name">📢 {channel.name}</h3>
                  <div className="avatar-grid">
                    {channel.members.map(member => (
                      <Avatar
                        key={member.id}
                        user={member}
                        showUsername={showUsernames}
                        onToggleVerification={() => toggleUserVerification(member.id)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {voiceChannelData && voiceChannelData.voiceChannels.length === 1 && (
            <div className="avatar-grid">
              {users.map(user => (
                <Avatar
                  key={user.id}
                  user={user}
                  showUsername={showUsernames}
                  onToggleVerification={() => toggleUserVerification(user.id)}
                />
              ))}
            </div>
          )}
        </main>
      )}
    </div>
  )
}

export default App
