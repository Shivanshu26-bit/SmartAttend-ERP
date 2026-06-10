# SmartAttend ERP — Deployment Guide

This guide details steps to deploy SmartAttend ERP in production environments (Local, VPS, and Docker containerization).

---

## 🔑 Environment Variables Checklist

Ensure the following variables are configured in the environment before startup:

```env
# Node configs
PORT=5000
NODE_ENV=production

# Database configs
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/smartattend_erp?retryWrites=true&w=majority
MONGODB_MAX_POOL_SIZE=20

# JWT Token Secret Configurations (Minimum 32 bytes required in production)
JWT_ACCESS_SECRET=production_access_secret_do_not_share_key_value
JWT_REFRESH_SECRET=production_refresh_secret_do_not_share_key_value

# Sockets horizontal scaling (Redis adapter)
REDIS_URL=redis://default:authpwd@your-redis-host.cloud.redislabs.com:16379
```

---

## 💻 1. VPS Production Deployment (PM2 & Nginx)

### Step 1: Install Node & PM2
```bash
sudo apt update
sudo apt install -y nodejs npm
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
```

### Step 3: Configure Reverse Proxy (Nginx)
Configure Nginx site settings:
```nginx
server {
    listen 80;
    server_name erp.smartattend.edu;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## 🐳 2. Docker Containerization Deployment

### Backend Dockerfile
Create [server/Dockerfile](file:///c:/Users/Shivanshu/Documents/Codex/2026-06-05/you-are-my-senior-software-architect/work/SmartAttend-ERP/server/Dockerfile):
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["node", "src/server.js"]
```

### Docker Compose
Create `docker-compose.yml` in project root:
```yaml
version: '3.8'
services:
  server:
    build: ./server
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - PORT=5000
      - MONGODB_URI=mongodb+srv://...
```
Build and launch:
```bash
docker-compose up --build -d
```
