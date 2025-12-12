# Deployment Guide

## Step 1: Upload Files to Your Server

You have several options:

### Option A: Using Git (Recommended)
```bash
# On your local machine, initialize git if not already
git init
git add .
git commit -m "Initial commit"

# Push to GitHub/GitLab
git remote add origin YOUR_REPO_URL
git push -u origin main

# On your server
git clone YOUR_REPO_URL
cd fugiclone
```

### Option B: Using SCP (Direct file transfer)
```bash
# From your local machine (Windows PowerShell)
scp -r C:\Users\Aferil\Desktop\fugiclone user@your-server-ip:/home/user/
```

### Option C: Using SFTP Client
- Use FileZilla, WinSCP, or similar
- Connect to your server
- Upload the entire `fugiclone` folder

## Step 2: On Your Server - Install Dependencies

```bash
# SSH into your server
ssh user@your-server-ip

# Navigate to project
cd fugiclone

# Install Node.js if not installed
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install dependencies
npm install
```

## Step 3: Create .env File on Server

```bash
# Create .env file
nano .env
```

Add this content (replace `yourdomain.com` with your actual domain):
```env
DISCORD_CLIENT_ID=1370049439418552530
DISCORD_CLIENT_SECRET=kNqFb4xztNV7SfF8h7LqjjiHzBHCyMWJ
DISCORD_CALLBACK_URL=https://yourdomain.com/auth/discord/callback
CLIENT_URL=https://yourdomain.com
SESSION_SECRET=generate_random_string_here
PORT=3001
```

Save with `Ctrl+X`, then `Y`, then `Enter`

## Step 4: Build the Frontend

```bash
npm run build
```

This creates a `dist` folder with the compiled frontend.

## Step 5: Set Up SSL Certificate

```bash
# Install certbot
sudo apt update
sudo apt install certbot

# Get certificate (replace with your domain)
sudo certbot certonly --standalone -d yourdomain.com
```

## Step 6: Set Up Reverse Proxy (Nginx)

```bash
# Install Nginx
sudo apt install nginx

# Create config file
sudo nano /etc/nginx/sites-available/fugiclone
```

Add this configuration:
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # Frontend
    location / {
        root /home/user/fugiclone/dist;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Auth endpoints
    location /auth {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable the site:
```bash
sudo ln -s /etc/nginx/sites-available/fugiclone /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## Step 7: Run the Application

### Option A: Direct (for testing)
```bash
npm start
```

### Option B: Using PM2 (Recommended for production)
```bash
# Install PM2
sudo npm install -g pm2

# Start the app
pm2 start npm --name "fugiclone" -- start

# Make it start on boot
pm2 startup
pm2 save
```

## Step 8: Update Discord OAuth

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Your app → OAuth2 → Redirects
3. Add: `https://yourdomain.com/auth/discord/callback`
4. Save

## Quick Checklist

- [ ] Files uploaded to server
- [ ] Node.js installed
- [ ] `npm install` completed
- [ ] `.env` file created with your domain
- [ ] `npm run build` completed
- [ ] SSL certificate installed
- [ ] Nginx configured and running
- [ ] App running (PM2 or direct)
- [ ] Discord OAuth redirect URI updated
- [ ] Domain DNS points to server

## Troubleshooting

- Check if app is running: `pm2 list` or `ps aux | grep node`
- Check Nginx logs: `sudo tail -f /var/log/nginx/error.log`
- Check app logs: `pm2 logs fugiclone`
- Test backend: `curl http://localhost:3001/auth/user`
- Check firewall: `sudo ufw status`

