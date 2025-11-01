# Deployment Guide - Ubuntu 22.04 VPS

This guide covers deploying "Our Voice, Our Rights" on a fresh Ubuntu 22.04 VPS.

## Prerequisites

- Ubuntu 22.04 LTS server
- Root or sudo access
- Domain name pointed to server IP (optional, for SSL)

## Step 1: Initial Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install essential tools
sudo apt install -y curl wget git build-essential ufw
```

## Step 2: Install Docker and Docker Compose

```bash
# Remove old Docker versions if any
sudo apt remove docker docker-engine docker.io containerd runc

# Install Docker using official script
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Add user to docker group (replace $USER with your username)
sudo usermod -aG docker $USER

# Install Docker Compose v2 (included with Docker 20.10+)
# Verify installation
docker compose version

# Start Docker service
sudo systemctl enable docker
sudo systemctl start docker
```

## Step 3: Install Node.js 20 (for PM2 and local tools)

```bash
# Install Node.js 20 using NodeSource repository
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installation
node --version  # Should be v20.x.x
npm --version
```

## Step 4: Install PM2 (Global)

```bash
sudo npm install -g pm2

# Enable PM2 startup script
pm2 startup systemd
# Follow the command output to enable PM2 on system boot
```

## Step 5: Install Nginx

```bash
sudo apt install -y nginx

# Start and enable Nginx
sudo systemctl enable nginx
sudo systemctl start nginx

# Check status
sudo systemctl status nginx
```

## Step 6: Install Certbot (for SSL)

```bash
sudo apt install -y certbot python3-certbot-nginx
```

## Step 7: Clone and Setup Repository

```bash
# Clone your repository (or upload files)
cd /opt
sudo git clone <your-repo-url> our-voice-rights
# Or if you have files, create directory:
# sudo mkdir -p /opt/our-voice-rights
# cd /opt/our-voice-rights

# Set ownership
sudo chown -R $USER:$USER /opt/our-voice-rights
cd /opt/our-voice-rights
```

## Step 8: Configure Environment Variables

```bash
# Create .env file from template
cp .env.example .env

# Edit .env with your values
nano .env
```

Required environment variables:
```env
# MongoDB
MONGODB_URI=mongodb://mongo:27017/our_voice_rights
MONGODB_DB=our_voice_rights

# Next.js
NEXT_PUBLIC_APP_NAME=Our Voice, Our Rights
NEXT_PUBLIC_APP_URL=https://yourdomain.com
NODE_ENV=production

# Data.gov.in API
DATA_GOV_API_KEY=your_api_key_here
DATA_GOV_DATASET_ID_MGNREGA_MONTHLY=your_dataset_id

# Admin
ADMIN_SYNC_TOKEN=generate_a_secure_random_token_here

# Optional: Cloudinary (for image uploads)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Optional: Analytics
ENABLE_ANALYTICS=true
ENABLE_GEO_ANALYTICS=false
```

Generate secure token:
```bash
openssl rand -hex 32
```

## Step 9: Build and Start Services

```bash
# Make .env readable only by owner
chmod 600 .env

# Build Docker images
make build

# Start all services
make up

# Check logs
make logs
```

## Step 10: Configure Nginx

```bash
# Copy Nginx config to sites-available
sudo cp nginx/our-voice-rights.conf /etc/nginx/sites-available/our-voice-rights

# Create symlink to enable site
sudo ln -s /etc/nginx/sites-available/our-voice-rights /etc/nginx/sites-enabled/

# Remove default site (optional)
sudo rm /etc/nginx/sites-enabled/default

# Test Nginx configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

## Step 11: Setup SSL Certificate (if using domain)

```bash
# Run Certbot (interactive)
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Certbot will automatically configure Nginx and set up auto-renewal
# Verify auto-renewal is scheduled:
sudo certbot renew --dry-run
```

## Step 12: Setup Cron Job for ETL

The cron job is configured in `docker-compose.yml` as a service. It runs nightly at 02:00 IST.

To manually trigger:
```bash
docker compose exec cron node jobs/cron.js
```

Or use PM2 (if running Node.js outside Docker):
```bash
pm2 start jobs/cron.js --name etl-cron --cron "30 20 * * *" --no-autorestart
pm2 save
```

## Step 13: Setup Log Rotation

Create logrotate config:
```bash
sudo nano /etc/logrotate.d/our-voice-rights
```

Add:
```
/opt/our-voice-rights/logs/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    create 0644 $USER $USER
    sharedscripts
    postrotate
        docker compose restart web || true
    endscript
}
```

## Step 14: Firewall Configuration

```bash
# Enable UFW
sudo ufw enable

# Allow SSH (important!)
sudo ufw allow 22/tcp

# Allow HTTP
sudo ufw allow 80/tcp

# Allow HTTPS
sudo ufw allow 443/tcp

# Check status
sudo ufw status
```

## Step 15: Initial Data Setup (Optional)

```bash
# Seed states and districts
make seed

# Run initial ETL backfill (if needed)
make backfill
```

## Common Operations

### Using Makefile

```bash
# Build Docker images
make build

# Start all services
make up

# Stop all services
make down

# View logs
make logs

# View logs for specific service
make logs SERVICE=web

# Seed database
make seed

# Run backfill ETL
make backfill

# Restart services
make restart

# Clean Docker resources
make clean
```

### Manual Docker Compose Commands

```bash
# Start services
docker compose up -d

# Stop services
docker compose down

# View logs
docker compose logs -f

# Restart a service
docker compose restart web

# Execute command in container
docker compose exec web npm run build
```

### PM2 Commands (if using Node.js outside Docker)

```bash
# Start application
pm2 start npm --name "our-voice-rights" -- start

# View status
pm2 status

# View logs
pm2 logs

# Restart
pm2 restart our-voice-rights

# Stop
pm2 stop our-voice-rights

# Save PM2 process list
pm2 save
```

## Monitoring

### Check Service Status

```bash
# Docker services
docker compose ps

# Nginx
sudo systemctl status nginx

# PM2 (if used)
pm2 status

# System resources
htop
df -h
```

### View Application Logs

```bash
# Docker logs
make logs

# Nginx access logs
sudo tail -f /var/log/nginx/access.log

# Nginx error logs
sudo tail -f /var/log/nginx/error.log
```

## Troubleshooting

### Application not accessible

1. Check if containers are running: `docker compose ps`
2. Check Nginx status: `sudo systemctl status nginx`
3. Check Nginx config: `sudo nginx -t`
4. Check firewall: `sudo ufw status`
5. Check application logs: `make logs`

### MongoDB connection issues

1. Check MongoDB container: `docker compose logs mongo`
2. Verify MONGODB_URI in .env matches docker-compose.yml
3. Check network connectivity: `docker compose exec web ping mongo`

### SSL Certificate issues

1. Check certificate expiry: `sudo certbot certificates`
2. Manually renew: `sudo certbot renew`
3. Check Nginx SSL config: `sudo nginx -t`

### ETL Cron not running

1. Check cron container logs: `docker compose logs cron`
2. Verify cron schedule in docker-compose.yml
3. Manually test: `docker compose exec cron node jobs/cron.js`

## Backup

### MongoDB Backup

```bash
# Create backup
docker compose exec mongo mongodump --out /backup/$(date +%Y%m%d)

# Restore backup
docker compose exec -T mongo mongorestore /backup/YYYYMMDD
```

### Application Data Backup

```bash
# Backup snapshots directory
tar -czf snapshots-backup-$(date +%Y%m%d).tar.gz public/snapshots/

# Backup .env (keep secure!)
cp .env .env.backup
```

## Updates and Maintenance

### Update Application

```bash
# Pull latest code
git pull origin main

# Rebuild and restart
make build
make restart
```

### Update Dependencies

```bash
# Update npm packages
docker compose exec web npm update

# Rebuild
make build
```

## Security Checklist

- [ ] Strong ADMIN_SYNC_TOKEN set
- [ ] .env file permissions: 600 (read-only by owner)
- [ ] Firewall configured (UFW)
- [ ] SSL certificate installed and auto-renewal working
- [ ] Nginx security headers configured
- [ ] Regular backups scheduled
- [ ] Logs rotated
- [ ] Non-root user for deployment
- [ ] SSH key authentication (disable password auth)

## Performance Optimization

- Nginx gzip and HTTP/2 enabled
- Static assets cached (1 year)
- Docker images optimized
- Next.js standalone output
- Service worker caching enabled

## Support

For issues or questions, refer to:
- Application logs: `make logs`
- Nginx logs: `/var/log/nginx/`
- System logs: `journalctl -u docker`
