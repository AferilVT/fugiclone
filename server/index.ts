import express from 'express';
import cors from 'cors';
import session from 'express-session';
import passport from 'passport';
import { Strategy as DiscordStrategy } from 'passport-discord';
import { UserGatewayClient } from './discord-gateway';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Store user Gateway clients
const userClients = new Map<string, UserGatewayClient>();

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key-change-this',
  resave: false,
  saveUninitialized: false,
}));
app.use(passport.initialize());
app.use(passport.session());

// Passport Discord Strategy
passport.use(new DiscordStrategy({
  clientID: process.env.DISCORD_CLIENT_ID!,
  clientSecret: process.env.DISCORD_CLIENT_SECRET!,
  callbackURL: process.env.DISCORD_CALLBACK_URL || 'http://localhost:3001/auth/discord/callback',
  scope: ['identify', 'guilds'],
}, (accessToken, refreshToken, profile, done) => {
  // Store access token with profile
  const userData = {
    ...profile,
    accessToken,
    refreshToken,
  };
  return done(null, userData);
}));

passport.serializeUser((user: any, done) => {
  done(null, user);
});

passport.deserializeUser((user: any, done) => {
  done(null, user);
});

// Auth Routes
app.get('/auth/discord', passport.authenticate('discord'));
app.get('/auth/discord/callback',
  passport.authenticate('discord', { failureRedirect: '/' }),
  (req, res) => {
    res.redirect(process.env.CLIENT_URL || 'http://localhost:5173');
  }
);

app.get('/auth/logout', async (req, res) => {
  const user = req.user as any;
  if (user && user.id) {
    // Clean up user's Gateway client
    const client = userClients.get(user.id);
    if (client) {
      await client.destroy();
      userClients.delete(user.id);
    }
  }
  req.logout(() => {
    res.json({ success: true });
  });
});

app.get('/auth/user', (req, res) => {
  if (req.isAuthenticated()) {
    res.json(req.user);
  } else {
    res.status(401).json({ error: 'Not authenticated' });
  }
});

// Helper function to get or create user Gateway client
async function getUserClient(user: any): Promise<UserGatewayClient> {
  if (userClients.has(user.id)) {
    return userClients.get(user.id)!;
  }

  const client = new UserGatewayClient(user.accessToken);
  userClients.set(user.id, client);

  return client;
}

// API Routes
app.get('/api/servers', async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const user = req.user as any;
    
    // Fetch user's guilds from Discord API
    const response = await fetch('https://discord.com/api/v10/users/@me/guilds', {
      headers: {
        'Authorization': `Bearer ${user.accessToken}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch guilds from Discord API');
    }

    const guilds = await response.json();
    
    res.json(guilds.map((guild: any) => ({
      id: guild.id,
      name: guild.name,
      icon: guild.icon ? `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png` : null,
    })));
  } catch (error) {
    console.error('Error fetching servers:', error);
    res.status(500).json({ error: 'Failed to fetch servers' });
  }
});

app.get('/api/voice-channel/:guildId', async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const { guildId } = req.params;
    const user = req.user as any;

    // Get or create user's Gateway client
    const client = await getUserClient(user);
    
    // Get voice channel data
    const data = await client.getVoiceChannels(guildId);
    
    if (!data) {
      return res.status(404).json({ error: 'Server not found' });
    }

    res.json({
      guild: {
        id: data.id,
        name: data.name,
        icon: data.icon,
      },
      voiceChannels: data.voiceChannels,
    });
  } catch (error) {
    console.error('Error fetching voice channel:', error);
    res.status(500).json({ error: 'Failed to fetch voice channel data' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

