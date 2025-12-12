# FugiClone

A clone of reactive.fugi.tech featuring Discord integration to display real voice channel participants with avatar status indicators. Shows mute, speaking, deafened, and not talking states with toggleable username display and verification checkmarks.

## Features

- 🔐 **Discord OAuth Authentication**: Login with your Discord account (no bot required!)
- 🎭 **Avatar Status Indicators**: Visual indicators for different user states:
  - 🔇 **Mute**: Red indicator
  - 🎤 **Speaking**: Green indicator with pulsing animation
  - 🔊 **Deafened**: Orange indicator
  - 💤 **Not Talking**: Gray indicator
- 🖼️ **Real Discord Avatars**: Displays actual Discord user avatars
- 👤 **Server Nicknames**: Shows server-specific nicknames when available
- 👤 **Username Display**: Toggle usernames on/off with a checkbox in the header
- ✓ **Verification Checkmarks**: Click the checkmark next to each username to toggle verification status (verified users have a green checkmark)
- 🎨 **Modern UI**: Beautiful gradient background with glassmorphism effects
- 🔄 **Real-time Updates**: Automatically refreshes voice channel data every 2 seconds

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- A Discord Application (OAuth2) - **No bot required!**

## Discord Setup

### 1. Create a Discord Application

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application" and give it a name
3. Go to the "OAuth2" section
4. Add a redirect URI: `http://localhost:3001/auth/discord/callback` (or your production URL)
5. Copy the **Client ID** and **Client Secret**

**Note**: You don't need to create a bot! This application uses your own Discord account's OAuth token to access voice channel information.

### 2. Environment Variables

1. Copy `env.example` to `.env`:
```bash
cp env.example .env
```

2. Fill in your Discord credentials:
```env
DISCORD_CLIENT_ID=your_discord_client_id
DISCORD_CLIENT_SECRET=your_discord_client_secret
DISCORD_CALLBACK_URL=http://localhost:3001/auth/discord/callback
SESSION_SECRET=your_random_session_secret_here
CLIENT_URL=http://localhost:5173
PORT=3001
```

**Important**: 
- Replace all placeholder values with your actual Discord credentials
- Generate a random string for `SESSION_SECRET` (you can use any random string generator)
- **No bot token needed!** The app uses your own Discord account

## Installation

1. Install dependencies:
```bash
npm install
```

2. Make sure your `.env` file is configured (see Discord Setup above)

3. Start the development server (runs both frontend and backend):
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:5173`

## Usage

1. **Login**: Click "Login with Discord" to authenticate with your Discord account
2. **Select Server**: Choose a Discord server from the list (servers you're a member of)
3. **View Voice Channels**: See all active voice channels and their participants
4. **Toggle Usernames**: Use the checkbox in the header to show/hide all usernames
5. **Toggle Verification**: Click the checkmark circle next to any username to toggle their verification status
6. **View Status**: Each avatar displays a colored indicator showing their current voice status

## How It Works

This application uses Discord OAuth2 to authenticate users and then connects to Discord's Gateway API using the user's access token. This allows the app to:
- View servers the user is a member of
- Monitor voice channel activity in real-time
- Display user avatars and status information

**No bot invitation required!** The app works entirely through your Discord account's permissions.

## Project Structure

```
fugiclone/
├── server/                # Backend Express server
│   ├── index.ts           # Server with Discord OAuth and API endpoints
│   └── discord-gateway.ts # Gateway client for voice state monitoring
├── src/                   # Frontend React application
│   ├── components/        # React components
│   ├── App.tsx            # Main app component
│   └── main.tsx           # Entry point
├── package.json           # Dependencies and scripts
└── README.md              # This file
```

## Technologies Used

- **Frontend**: React 18, TypeScript, Vite
- **Backend**: Express, Node.js, TypeScript
- **Discord Integration**: @discordjs/ws, @discordjs/rest, passport-discord
- **Styling**: CSS3 (with animations and glassmorphism effects)

## Troubleshooting

### Authentication not working
- Verify your Discord OAuth redirect URI matches exactly in the Discord Developer Portal
- Check that `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET` are correct
- Ensure `SESSION_SECRET` is set

### No voice channels showing
- Make sure there are users currently in voice channels
- The app can only see servers you're a member of
- Check server console for any error messages

### Voice states not updating
- The Gateway connection may take a few seconds to establish
- Try refreshing or selecting a different server
- Check that your Discord account has proper permissions in the server

## License

MIT
