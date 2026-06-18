# Smart Attendance System — Local and Production Deployment Guide

This document outlines instructions for building and running the Smart Attendance System.

---

## 🏗️ 1. Build and Bundling

### Backend Server Setup
No compilation is required for the Node.js Express server. Install production dependencies using:
```bash
cd server
npm ci --only=production
```

### Frontend Build
Vite compiles and bundles frontend assets into the `client/dist` directory:
```bash
cd client
npm ci
npm run build
```

---

## 🗄️ 2. Database Integration (MongoDB Atlas)

1. Provision a MongoDB Atlas cluster.
2. Configure **Network Access** IP rules to allow connections from your server hosts.
3. Fetch the connection string:
   `mongodb+srv://<username>:<password>@cluster.mongodb.net/smartattend_db?retryWrites=true&w=majority`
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
   pm2 start src/server.js --name "smart-attendance-backend"
   ```
3. Save startup lists:
   ```bash
   pm2 save
   pm2 startup
   ```
