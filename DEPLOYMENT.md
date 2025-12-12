# Deployment Guide for Your Domain

## Step 1: Point Your Domain to Your Server

1. Log into **Namecheap**
2. Go to **Domain List** → Select your domain → **Advanced DNS**
3. Add an **A Record**:
   - **Host**: `@` (or `fugiclone` for a subdomain)
   - **Value**: Your KVM server's public IP address
   - **TTL**: Automatic (or 300)
4. If using a subdomain, also add:
   - **Host**: `fugiclone`
   - **Value**: Your KVM server's public IP address

## Step 2: Get Your Server's Public IP

SSH into your KVM server and run:
```bash
curl ifconfig.me
```

Or check your hosting provider's control panel.

## Step 3: Configure Discord OAuth

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Select your application
3. Go to **OAuth2** → **Redirects**
4. Add your redirect URI:
   ```
   https://yourdomain.com/auth/discord/callback
   ```
   (Replace `yourdomain.com` with your actual domain)
5. **Important**: Use `https://` not `http://`
6. Click **Save Changes**

## Step 4: Set Up SSL Certificate (Required for HTTPS)

You'll need SSL for OAuth to work. Options:

### Option A: Using Let's Encrypt (Free)
```bash
# Install certbot
sudo apt update
sudo apt install certbot

# Get certificate (replace with your domain)
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com
```

### Option B: Using a Reverse Proxy (Nginx/Caddy)
This is recommended for production.

## Step 5: Create .env File on Your Server

Create a `.env` file in your project directory:

```env
DISCORD_CLIENT_ID=1370049439418552530
DISCORD_CLIENT_SECRET=kNqFb4xztNV7SfF8h7LqjjiHzBHCyMWJ
DISCORD_CALLBACK_URL=https://yourdomain.com/auth/discord/callback
CLIENT_URL=https://yourdomain.com
SESSION_SECRET=your_random_session_secret_here
PORT=3001
```

**Replace `yourdomain.com` with your actual domain!**

## Step 6: Set Up Reverse Proxy (Recommended)

### Using Nginx:

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # Frontend (Vite build)
    location / {
        root /path/to/fugiclone/dist;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # Auth endpoints
    location /auth {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Using Caddy (Easier, auto HTTPS):

Create `Caddyfile`:
```
yourdomain.com {
    reverse_proxy /api localhost:3001
    reverse_proxy /auth localhost:3001
    file_server / {
        root /path/to/fugiclone/dist
    }
}
```

## Step 7: Build and Deploy

On your server:

```bash
# Install dependencies
npm install

# Build frontend
npm run build

# Start server (or use PM2 for production)
npm start
```

## Quick Checklist

- [ ] Domain DNS points to server IP
- [ ] SSL certificate installed (HTTPS working)
- [ ] Discord OAuth redirect URI added: `https://yourdomain.com/auth/discord/callback`
- [ ] `.env` file created with correct domain
- [ ] Server running on port 3001
- [ ] Reverse proxy configured (if using)
- [ ] Firewall allows ports 80, 443, and 3001

## Testing

1. Visit `https://yourdomain.com`
2. Click "Login with Discord"
3. Should redirect to Discord and back successfully

