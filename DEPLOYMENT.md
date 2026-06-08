# SmartAttend ERP — Deployment Guide

This document outlines instructions for deploying SmartAttend ERP to production environments.

---

## 🏗️ 1. Build and Bundling

### Backend Compilation
No compilation is required for the Node.js Express server. Ensure all production dependencies are installed using:
```bash
cd server
npm ci --only=production
```

### Frontend Build
Vite bundles assets into the `client/dist` directory:
```bash
cd client
npm ci
npm run build
```

---

## 🗄️ 2. Database Integration (MongoDB Atlas)

1. Provision a MongoDB Atlas cluster (M10+ recommended for production).
2. Configure **Network Access** IP rules to allow connections from your server hosts.
3. Fetch the connection string:
   `mongodb+srv://<username>:<password>@cluster.mongodb.net/smartattend_erp?retryWrites=true&w=majority`
4. Set the `MONGODB_URI` environment variable inside your production host configuration.

---

## 📦 3. Server Management (PM2 Daemon)

To run the backend server continuously in the background, use the [PM2 Process Manager](https://pm2.keymetrics.io/):

1. Install PM2 globally:
   ```bash
   npm install pm2 -g
   ```
2. Start the process:
   ```bash
   cd server
   pm2 start src/server.js --name "smartattend-backend"
   ```
3. Save startup lists:
   ```bash
   pm2 save
   pm2 startup
   ```

---

## 🐋 4. Docker Containerization (Optional)

The frontend contains a standard Dockerfile and Nginx configuration.

### Build and run the Frontend Container
```bash
cd client
docker build -t smartattend-frontend:latest .
docker run -d -p 80:80 smartattend-frontend:latest
```
*The default Nginx configuration handles Single Page App (SPA) history fallback routes internally.*
