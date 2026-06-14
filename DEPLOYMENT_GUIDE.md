# SmartAttend ERP — Production VPS & Docker Deployment Guide

This guide details steps to deploy SmartAttend ERP in production environments (Local VPS and Docker Containerization).

---

## 🔑 Environment Variables Template

Before starting the application, ensure `/server/.env` (or server container environment variables) are configured:

```env
# Node configs
PORT=5000
NODE_ENV=production
APP_URL=https://smartattend.edu
API_BASE_URL=https://smartattend.edu

# Database configs
MONGODB_URI=mongodb+srv://shivanshushukla335_db_user:SmartAttend2026@cluster0.smtrz0t.mongodb.net/smartattend_erp?retryWrites=true&w=majority
MONGODB_DB_NAME=smartattend_erp
MONGODB_MAX_POOL_SIZE=20

# JWT Token Secret Configurations (Minimum 32 bytes required in production)
JWT_ACCESS_SECRET=production_access_secret_256bit_key_do_not_share_1234
JWT_REFRESH_SECRET=production_refresh_secret_256bit_key_do_not_share_5678
JWT_PASSWORD_RESET_SECRET=production_pwd_reset_secret_256bit_key_9012
JWT_EMAIL_VERIFICATION_SECRET=production_email_verify_secret_256bit_key_3456
COOKIE_SECRET=production_cookie_secret_256bit_key_do_not_share_7890

# SMTP Mailing Configs
SMTP_HOST=smtp.brevo.com
SMTP_PORT=587
SMTP_USER=your-smtp-user@brevo.com
SMTP_PASS=your-smtp-password
SMTP_FROM=noreply@smartattend.edu
SMTP_SECURE=false
```

---

## 💻 1. VPS Production Deployment (PM2 & Nginx)

### Step 1: Install Node, PM2, and Certbot
```bash
sudo apt update
sudo apt install -y nodejs npm nginx certbot python3-certbot-nginx
sudo npm install -y pm2 -g
```

### Step 2: Configure PM2 Startup
In `/server`, create `ecosystem.config.json`:
```json
{
  "apps": [
    {
      "name": "smartattend-server",
      "script": "src/server.js",
      "instances": "max",
      "exec_mode": "cluster",
      "env_production": {
        "NODE_ENV": "production",
        "PORT": 5000
      }
    }
  ]
}
```
Launch server:
```bash
pm2 start ecosystem.config.json --env production
pm2 save
pm2 startup
```

### Step 3: Configure SSL with Let's Encrypt
Run certbot to generate and install SSL certificates for Nginx automatically:
```bash
sudo certbot --nginx -d smartattend.edu -d www.smartattend.edu
```

### Step 4: Configure Nginx Reverse Proxy
Place the configuration in `/etc/nginx/sites-available/smartattend` and symlink to `sites-enabled`:
```nginx
server {
    listen 80;
    server_name smartattend.edu www.smartattend.edu;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name smartattend.edu www.smartattend.edu;

    ssl_certificate /etc/letsencrypt/live/smartattend.edu/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/smartattend.edu/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN";
    add_header X-XSS-Protection "1; mode=block";
    add_header X-Content-Type-Options "nosniff";
    add_header Referrer-Policy "no-referrer-when-downgrade";
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline' 'unsafe-eval'" always;

    # Frontend Static Files
    location / {
        root /var/www/smartattend/client/dist;
        index index.html index.htm;
        try_files $uri $uri/ /index.html;
    }

    # Face Model Serving
    location /models/ {
        alias /var/www/smartattend/client/dist/models/;
        add_header Access-Control-Allow-Origin *;
        expires 7d;
    }

    # Backend API reverse proxy
    location /api/v1/ {
        proxy_pass http://localhost:5000/api/v1/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # WebSockets / Socket.io
    location /socket.io/ {
        proxy_pass http://localhost:5000/socket.io/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## 💾 2. Automated MongoDB Backup Strategy

Create a backup shell script `scripts/db_backup.sh`:
```bash
#!/bin/bash
BACKUP_DIR="/var/backups/smartattend"
MONGO_URI="mongodb+srv://shivanshushukla335_db_user:SmartAttend2026@cluster0.smtrz0t.mongodb.net/smartattend_erp"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")

mkdir -p "$BACKUP_DIR"
mongodump --uri="$MONGO_URI" --out="$BACKUP_DIR/backup_$TIMESTAMP"
tar -czf "$BACKUP_DIR/backup_$TIMESTAMP.tar.gz" -C "$BACKUP_DIR" "backup_$TIMESTAMP"
rm -rf "$BACKUP_DIR/backup_$TIMESTAMP"

# Remove backups older than 7 days
find "$BACKUP_DIR" -type f -name "*.tar.gz" -mtime +7 -delete
```

Set as cron job (`crontab -e`):
```cron
0 2 * * * /bin/bash /var/www/smartattend/scripts/db_backup.sh
```
