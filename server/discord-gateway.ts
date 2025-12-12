import { WebSocketManager, WebSocketShardEvents } from '@discordjs/ws';
import { REST } from '@discordjs/rest';
import { GatewayDispatchEvents, GatewayVoiceState } from 'discord-api-types/v10';

interface VoiceChannelData {
  id: string;
  name: string;
  members: any[];
}

interface GuildData {
  id: string;
  name: string;
  icon: string | null;
  voiceChannels: VoiceChannelData[];
}

export class UserGatewayClient {
  private ws: WebSocketManager | null = null;
  private rest: REST;
  private token: string;
  private guilds: Map<string, any> = new Map();
  private voiceStates: Map<string, GatewayVoiceState> = new Map();
  private channels: Map<string, any> = new Map();
  private ready: boolean = false;
  private readyPromise: Promise<void>;

  constructor(token: string) {
    this.token = token;
    this.rest = new REST({ version: '10' }).setToken(token);
    this.readyPromise = this.initialize();
  }

  private async initialize(): Promise<void> {
    try {
      // Get gateway URL
      const gatewayResponse = await fetch('https://discord.com/api/v10/gateway');
      const gateway = await gatewayResponse.json();

      // Create WebSocket manager
      this.ws = new WebSocketManager({
        token: this.token,
        intents: 513, // Guilds + GuildVoiceStates
        rest: this.rest,
        gatewayInformation: {
          url: gateway.url,
          shards: 1,
          sessionStartLimit: {
            total: 1000,
            remaining: 1000,
            resetAfter: 86400000,
            maxConcurrency: 1,
          },
        },
        shardCount: 1,
      });

      // Set up event handlers
      this.ws.on(WebSocketShardEvents.Dispatch, (event) => {
        this.handleEvent(event.data);
      });

      // Start WebSocket connection first
      await this.ws.connect();

      // Wait for ready
      await new Promise<void>((resolve) => {
        this.ws!.on(WebSocketShardEvents.Ready, () => {
          this.ready = true;
          resolve();
        });
      });
    } catch (error) {
      console.error('Failed to initialize Gateway client:', error);
      throw error;
    }
  }

  private handleEvent(data: any) {
    if (!data.t) return;

    switch (data.t) {
      case GatewayDispatchEvents.GuildCreate:
        this.guilds.set(data.d.id, data.d);
        // Cache channels
        if (data.d.channels) {
          data.d.channels.forEach((channel: any) => {
            this.channels.set(channel.id, channel);
          });
        }
        break;
      case GatewayDispatchEvents.VoiceStateUpdate:
        const voiceState = data.d as GatewayVoiceState;
        if (voiceState.channel_id) {
          this.voiceStates.set(voiceState.user_id, voiceState);
        } else {
          this.voiceStates.delete(voiceState.user_id);
        }
        break;
      case GatewayDispatchEvents.ChannelCreate:
      case GatewayDispatchEvents.ChannelUpdate:
        this.channels.set(data.d.id, data.d);
        break;
    }
  }

  async waitForReady(): Promise<void> {
    await this.readyPromise;
    // Wait a bit more for initial data to load
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  async getVoiceChannels(guildId: string): Promise<GuildData | null> {
    await this.waitForReady();

    let guild = this.guilds.get(guildId);
    if (!guild) {
      // Try to fetch from REST API
      try {
        guild = await this.rest.get(`/guilds/${guildId}`) as any;
        this.guilds.set(guildId, guild);
      } catch (error) {
        return null;
      }
    }

    // Fetch channels from REST API
    let channels: any[] = [];
    try {
      channels = await this.rest.get(`/guilds/${guildId}/channels`) as any[];
      channels.forEach(channel => {
        this.channels.set(channel.id, channel);
      });
    } catch (error) {
      console.error('Failed to fetch channels:', error);
    }

    // Fetch members for the guild
    let members: any[] = [];
    try {
      // Try to get members from Gateway first
      if (guild.members) {
        members = Array.isArray(guild.members) ? guild.members : Object.values(guild.members);
      }
      
      // If no members, try REST API (requires bot or proper permissions)
      if (members.length === 0) {
        // For user tokens, we might not have access to members endpoint
        // So we'll work with what we have from voice states
      }
    } catch (error) {
      console.error('Failed to fetch members:', error);
    }

    // Get voice channels
    const voiceChannelsMap = new Map<string, any[]>();
    
    // Get all voice states for this guild
    this.voiceStates.forEach((voiceState, userId) => {
      if (voiceState.guild_id === guildId && voiceState.channel_id) {
        const channelId = voiceState.channel_id;
        if (!voiceChannelsMap.has(channelId)) {
          voiceChannelsMap.set(channelId, []);
        }

        // Try to get user info from members or fetch it
        let member = members.find((m: any) => m.user?.id === userId);
        let user = member?.user;
        
        // If we don't have user info, we'll need to construct it from voice state
        // or fetch from REST API
        if (!user) {
          // For now, use a placeholder - in production you'd fetch user info
          user = { id: userId, username: 'User', bot: false };
        }

        const avatarUrl = user.avatar
          ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`
          : `https://cdn.discordapp.com/embed/avatars/${parseInt(userId) % 5}.png`;

        voiceChannelsMap.get(channelId)!.push({
          id: userId,
          username: user.username || 'Unknown',
          displayName: member?.nick || user.username || 'Unknown',
          avatar: avatarUrl,
          status: this.getVoiceStatus(voiceState),
          bot: user.bot || false,
          verified: false,
        });
      }
    });

    // Build voice channels array
    const voiceChannels = Array.from(voiceChannelsMap.entries())
      .map(([channelId, members]) => {
        const channel = this.channels.get(channelId);
        if (!channel || channel.type !== 2) { // Type 2 is voice channel
          return null;
        }

        return {
          id: channel.id,
          name: channel.name,
          members: members,
        };
      })
      .filter(channel => channel !== null && channel.members.length > 0) as VoiceChannelData[];

    const guildIcon = guild.icon
      ? `https://cdn.discordapp.com/icons/${guildId}/${guild.icon}.png`
      : null;

    return {
      id: guildId,
      name: guild.name || 'Unknown Server',
      icon: guildIcon,
      voiceChannels,
    };
  }

  private getVoiceStatus(voiceState: GatewayVoiceState): 'mute' | 'speaking' | 'deafened' | 'not-talking' {
    if (voiceState.deaf || voiceState.self_deaf) {
      return 'deafened';
    }
    
    if (voiceState.mute || voiceState.self_mute) {
      return 'mute';
    }
    
    return 'not-talking';
  }

  async destroy(): Promise<void> {
    if (this.ws) {
      await this.ws.destroy();
      this.ws = null;
    }
    this.ready = false;
  }
}

