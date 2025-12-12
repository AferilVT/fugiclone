import { User } from '../App'
import './Avatar.css'

interface AvatarProps {
  user: User
  showUsername: boolean
  onToggleVerification: () => void
}

export default function Avatar({ user, showUsername, onToggleVerification }: AvatarProps) {
  const getStatusClass = () => {
    return `avatar-status avatar-status--${user.status}`
  }

  const getStatusIcon = () => {
    switch (user.status) {
      case 'mute':
        return '🔇'
      case 'speaking':
        return '🎤'
      case 'deafened':
        return '🔊'
      case 'not-talking':
        return '💤'
      default:
        return ''
    }
  }

  return (
    <div className="avatar-container">
      <div className="avatar-wrapper">
        <div className={`avatar ${getStatusClass()}`}>
          <img 
            src={user.avatar} 
            alt={user.displayName}
            className="avatar-image"
            onError={(e) => {
              // Fallback to default avatar if image fails to load
              const target = e.target as HTMLImageElement;
              target.src = `https://cdn.discordapp.com/embed/avatars/${parseInt(user.id) % 5}.png`;
            }}
          />
          <div className="avatar-status-indicator">
            <span className="status-icon">{getStatusIcon()}</span>
          </div>
        </div>
        {showUsername && (
          <div className="username-container">
            <span className="username">{user.displayName}</span>
            <button
              className={`checkmark ${user.verified ? 'checkmark--verified' : ''}`}
              onClick={onToggleVerification}
              aria-label={user.verified ? 'Remove verification' : 'Verify user'}
            >
              {user.verified ? '✓' : ''}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

